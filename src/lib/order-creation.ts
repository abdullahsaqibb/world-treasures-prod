import {Prisma} from "@prisma/client";
import {db} from "./db";
import {requireIsolatedPreviewDatabase} from "./preview-database-guard";
import {prepareVerifiedCheckoutQuote} from "./checkout-preflight";
import {reserveOrderInventory,releaseOrderInventory} from "./order-inventory";
import {queueVerifiedNotification} from "./notification-outbox";
import {buildOrderPlacedNotice,buildOrderLifecyclePreview} from "./notification-workflows";
import {CheckoutRejected,orderIdentity,type OrderRequest} from "./order-request";

/** Off unless switched on for the environment. Payment has its own separate gate in payfast.ts. */
export function orderCreationEnabled(env:NodeJS.ProcessEnv=process.env){
 return env.CHECKOUT_ORDERS_ENABLED==="true";
}
/** Unpaid orders hold stock, so the daily job cancels them after this long. */
export const UNPAID_ORDER_HOLD_MS=48*60*60*1000;

const summary={id:true,orderNumber:true,status:true,subtotalCents:true,shippingFeeCents:true,totalCents:true} as const;
export type PlacedOrder=Prisma.OrderGetPayload<{select:typeof summary}>;

/**
 * Saves an unpaid order and reserves its stock, or does neither.
 * It never takes a payment and never marks an order as paid.
 */
export async function placeUnpaidOrder(request:OrderRequest,customer:{id:string}|null,now=new Date()):Promise<{order:PlacedOrder;created:boolean}>{
 if(!orderCreationEnabled())throw new Error("Order creation is not enabled");
 await requireIsolatedPreviewDatabase();
 const {id,orderNumber}=orderIdentity(request,now);
 const existing=()=>db.order.findUnique({where:{id},select:summary});
 const earlier=await existing();
 if(earlier)return {order:earlier,created:false};
 try{
  const order=await db.$transaction(async tx=>{
   // Prices, fee and availability are read again here; the browser's figures are only compared.
   const quote=await prepareVerifiedCheckoutQuote(request,now,tx);
   if(quote.totalCents!==request.expectedTotalCents)
    throw new CheckoutRejected("TOTAL_CHANGED","A price or the delivery fee has changed. Refresh the page and check the new total before ordering.");
   const city=await tx.city.findUniqueOrThrow({where:{id:quote.cityId},select:{name:true,province:true}});
   const saved=await tx.order.create({data:{
    id,orderNumber,userId:customer?.id??null,email:request.email,status:"PENDING_PAYMENT",
    cityId:quote.cityId,shippingRateId:quote.rateId,
    shippingFeeCents:quote.shippingFeeCents,subtotalCents:quote.subtotalCents,totalCents:quote.totalCents,
    addressSnapshot:{
     service:quote.service,courier:quote.courier,recipient:request.name,phone:request.phone,
     city:city.name,province:city.province,country:"ZA",
     ...(quote.locker?{locker:quote.locker}:{line1:request.line1,line2:request.line2,postalCode:request.postalCode})
    },
    items:{create:quote.items.map(item=>({
     variantId:item.variantId,sku:item.sku,productName:item.productName,quantity:item.quantity,
     unitPriceCents:item.unitPriceCents,lineTotalCents:item.lineTotalCents
    }))}
   },select:summary});
   try{await reserveOrderInventory(tx,request.lines);}
   catch(error){
    if(error instanceof Error&&error.message==="Insufficient verified stock")
     throw new CheckoutRejected("PRODUCT_UNAVAILABLE","Someone else just took the last of an item in your bag. Refresh the page and check the quantities.");
    throw error;
   }
   const notice=buildOrderPlacedNotice(orderNumber,request.name);
   await queueVerifiedNotification(tx,{
    eventKey:"order:"+id+":PLACED",kind:"ORDER_PLACED",recipient:request.email,...notice
   },true);
   return saved;
  },{timeout:15000});
  return {order,created:true};
 }catch(error){
  // Two identical requests at the same moment: the second finds the first one's order.
  if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==="P2002"){
   const winner=await existing();
   if(winner)return {order:winner,created:false};
  }
  throw error;
 }
}

/** Daily job: cancel old unpaid orders and give their stock back, one order at a time. */
export async function cancelExpiredUnpaidOrders(now=new Date(),limit=50):Promise<{cancelled:number;failed:number}>{
 await requireIsolatedPreviewDatabase();
 const where={
  status:"PENDING_PAYMENT" as const,createdAt:{lt:new Date(now.getTime()-UNPAID_ORDER_HOLD_MS)},
  // Anything a payment provider has reported on is left for a person to look at.
  payments:{none:{OR:[{status:"COMPLETED" as const},{events:{some:{}}}]}}
 };
 const expired=await db.order.findMany({where,select:{id:true},orderBy:{createdAt:"asc"},take:limit});
 let cancelled=0,failed=0;
 for(const {id} of expired){
  try{
   const done=await db.$transaction(async tx=>{
    const claimed=await tx.order.updateMany({where:{...where,id},data:{status:"CANCELLED"}});
    if(claimed.count!==1)return false;
    const order=await tx.order.findUniqueOrThrow({where:{id},include:{items:true,city:true}});
    await releaseOrderInventory(tx,order.items.map(item=>{
     if(!item.variantId)throw new Error("Order item lacks durable stock identity");
     return {variantId:item.variantId,quantity:item.quantity};
    }));
    const notice=buildOrderLifecyclePreview("ORDER_CANCELLED",{
     orderNumber:order.orderNumber,customerName:orderRecipient(order.addressSnapshot).recipient||"Customer",
     items:order.items.map(i=>({name:i.productName,quantity:i.quantity,unitPriceCents:i.unitPriceCents})),
     subtotalCents:order.subtotalCents,shippingCents:order.shippingFeeCents,totalCents:order.totalCents,
     deliveryCity:order.city.name,deliveryProvince:order.city.province
    });
    // Same key as an admin cancellation, so the customer can never get two notices.
    await queueVerifiedNotification(tx,{eventKey:"order:"+id+":CANCEL_UNPAID",kind:"ORDER_CANCELLED",recipient:order.email,...notice},true);
    return true;
   });
   if(done)cancelled++;
  }catch{failed++;}
 }
 return {cancelled,failed};
}

/** Reads the saved delivery details of an order for display. */
export function orderRecipient(snapshot:Prisma.JsonValue){
 const s=(snapshot&&typeof snapshot==="object"&&!Array.isArray(snapshot)?snapshot:{}) as Record<string,unknown>;
 const str=(v:unknown)=>typeof v==="string"?v:"";
 const locker=(s.locker&&typeof s.locker==="object"?s.locker:{}) as Record<string,unknown>;
 return {
  recipient:str(s.recipient),phone:str(s.phone),service:str(s.service),courier:str(s.courier),
  address:[str(locker.name),str(locker.address),str(s.line1),str(s.line2),str(s.city),str(s.province),str(s.postalCode)].filter(Boolean).join(", ")
 };
}
