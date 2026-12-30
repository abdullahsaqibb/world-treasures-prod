import type {Prisma} from "@prisma/client";
import {db} from "./db";
import {CheckoutRejected} from "./order-request";
import {normalizeReservationLines,type ReservationLine} from "./order-inventory";
import {isNewDeliveryMethod} from "./delivery-services";

/** Read-only order preflight; no orders, reservations or payments are created. */
export type CheckoutDeliveryMethod="DOOR_TO_DOOR"|"LOCKER_TO_LOCKER";
export type VerifiedCheckoutLine={
 variantId:string;sku:string;productName:string;quantity:number;
 unitPriceCents:number;lineTotalCents:number;
};
export function verifiedSubtotal(lines:VerifiedCheckoutLine[]):number{
 if(lines.length===0||lines.length>100)throw new Error("Invalid checkout basket");
 let total=0;
 for(const line of lines){
  if(!Number.isSafeInteger(line.quantity)||line.quantity<1||
   !Number.isSafeInteger(line.unitPriceCents)||line.unitPriceCents<0||
   line.lineTotalCents!==line.unitPriceCents*line.quantity)
   throw new Error("Invalid verified checkout line");
  total+=line.lineTotalCents;
  if(!Number.isSafeInteger(total)||total>100000000)throw new Error("Checkout amount exceeds limit");
 }
 return total;
}
export async function prepareVerifiedCheckoutQuote(input:{
 lines:ReservationLine[];cityId:string;service:CheckoutDeliveryMethod;lockerId?:string;
},now=new Date(),client:Pick<Prisma.TransactionClient,"deliveryLocker"|"shippingRate"|"productVariant">=db){
 if(!isNewDeliveryMethod(input.service))throw new Error("Unsupported delivery method");
 if(!input.cityId||input.cityId.length>128)throw new Error("Invalid delivery city");
 const lines=normalizeReservationLines(input.lines);
 let courier:string|null=null;
 let locker: {id:string;name:string;address:string}|null=null;
 if(input.service==="LOCKER_TO_LOCKER"){
  if(!input.lockerId||input.lockerId.length>128)throw new Error("Confirmed locker required");
  const location=await client.deliveryLocker.findFirst({
   where:{id:input.lockerId,cityId:input.cityId,active:true,city:{active:true}},
   select:{id:true,name:true,address:true,courier:true}
  });
  if(!location)throw new CheckoutRejected("DELIVERY_UNAVAILABLE","That collection locker is no longer available. Choose another one.");
  locker={id:location.id,name:location.name,address:location.address};
  courier=location.courier;
 }
 const rate=await client.shippingRate.findFirst({
  where:{cityId:input.cityId,service:input.service,active:true,city:{active:true},
   validFrom:{lte:now},OR:[{validUntil:null},{validUntil:{gte:now}}],
   ...(courier?{courier}:{courier:{not:null}})
  },orderBy:{createdAt:"desc"},select:{id:true,courier:true,feeCents:true}
 });
 if(!rate?.courier||!Number.isSafeInteger(rate.feeCents)||rate.feeCents<0)
  throw new CheckoutRejected("DELIVERY_UNAVAILABLE","We cannot deliver to that city with this delivery method right now.");
 const variants=await client.productVariant.findMany({
  where:{id:{in:lines.map(x=>x.variantId)}},
  select:{id:true,sku:true,priceCents:true,product:{select:{name:true,status:true,verified:true}},
   inventory:{select:{onHand:true,reserved:true}}}
 });
 if(variants.length!==lines.length)throw new CheckoutRejected("PRODUCT_UNAVAILABLE","An item in your bag is no longer sold. Refresh the page and check your bag.");
 const byId=new Map(variants.map(v=>[v.id,v]));
 const items:VerifiedCheckoutLine[]=lines.map(line=>{
  const v=byId.get(line.variantId);
  if(!v||v.product.status!=="ACTIVE"||!v.product.verified||
    !v.inventory||v.inventory.onHand-v.inventory.reserved<line.quantity)
   throw new CheckoutRejected("PRODUCT_UNAVAILABLE",(v?v.product.name:"An item in your bag")+" is not available in that quantity. Please change your bag.");
  if(!Number.isSafeInteger(v.priceCents)||v.priceCents<1)
   throw new CheckoutRejected("PRODUCT_UNAVAILABLE",v.product.name+" does not have a confirmed price yet. Please remove it from your bag.");
  return {variantId:v.id,sku:v.sku,productName:v.product.name,quantity:line.quantity,
   unitPriceCents:v.priceCents,lineTotalCents:v.priceCents*line.quantity};
 });
 const subtotalCents=verifiedSubtotal(items);
 const totalCents=subtotalCents+rate.feeCents;
 if(!Number.isSafeInteger(totalCents)||totalCents>100000000)throw new Error("Order total exceeds limit");
 return {items,service:input.service,cityId:input.cityId,locker,rateId:rate.id,
  courier:rate.courier,subtotalCents,shippingFeeCents:rate.feeCents,totalCents};
}
/**
 * Future PayFast connection MUST re-read price/rates/stock inside the order
 * creation transaction and reserve each item atomically. This quote is never
 * payment authorization and is not an excuse to enable the current checkout.
 */
