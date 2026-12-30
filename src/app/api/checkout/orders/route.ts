import {after,NextRequest,NextResponse} from "next/server";
import {allowOrderRequest} from "@/lib/customer-auth-rate-limit";
import {currentCustomer} from "@/lib/customer-session-cookie";
import {dispatchPendingNotifications} from "@/lib/notification-outbox";
import {orderCreationEnabled,placeUnpaidOrder} from "@/lib/order-creation";
import {CheckoutRejected,parseOrderRequest} from "@/lib/order-request";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:object,status:number)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});

/** Saves an unpaid order. No payment is started or recorded here. */
export async function POST(req:NextRequest){
 if(!orderCreationEnabled())return reply({error:"Online ordering is not open yet."},503);
 if(req.headers.get("origin")!==req.nextUrl.origin||!req.headers.get("content-type")?.startsWith("application/json"))
  return reply({error:"Bad request"},403);
 try{
  const raw=await req.text();
  if(raw.length>20000)return reply({error:"Bad request"},400);
  let body:unknown;
  try{body=JSON.parse(raw);}catch{return reply({error:"Bad request"},400);}
  const request=parseOrderRequest(body);
  if(!await allowOrderRequest(request.email,req))
   return reply({error:"Too many orders were sent from this address. Please try again in an hour."},429);
  const {order,created}=await placeUnpaidOrder(request,await currentCustomer());
  // The order is already saved: an email problem must never undo it. The daily job retries.
  if(created)after(async()=>{try{await dispatchPendingNotifications(5);}catch{/* kept in the outbox */}});
  return reply({order:{orderNumber:order.orderNumber,status:order.status,subtotalCents:order.subtotalCents,
   shippingFeeCents:order.shippingFeeCents,totalCents:order.totalCents}},created?201:200);
 }catch(error){
  if(error instanceof CheckoutRejected)
   return reply({error:error.message,code:error.code},error.code==="INVALID_DETAILS"?400:409);
  console.error("Order could not be saved:",error instanceof Error?error.name:"unknown error");
  return reply({error:"Your order could not be saved, and nothing was charged. Please try again."},503);
 }
}
