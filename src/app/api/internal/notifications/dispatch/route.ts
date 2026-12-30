import {NextRequest,NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import {dispatchPendingNotifications} from "@/lib/notification-outbox";
import {cancelExpiredUnpaidOrders} from "@/lib/order-creation";
import {pruneExpiredAccountArtifacts} from "@/lib/account-maintenance";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 const configured=process.env.CRON_SECRET||"";
 const auth=req.headers.get("authorization")||"";
 const expected="Bearer "+configured;
 const valid=configured.length>=32&&Buffer.byteLength(auth)===Buffer.byteLength(expected)&&
  timingSafeEqual(Buffer.from(auth),Buffer.from(expected));
 if(!valid)return new NextResponse("Unauthorized",{status:401});
 try{
  // Account retention maintenance runs even when email delivery is disabled.
  // Cleanup and email sending are independently error-isolated.
  let maintenance;
  try{maintenance=await pruneExpiredAccountArtifacts();}
  catch{maintenance={error:"Maintenance temporarily unavailable"};}
  // Runs even when new orders are switched off, so held stock is always given back.
  let unpaidOrders;
  try{unpaidOrders=await cancelExpiredUnpaidOrders();}
  catch{unpaidOrders={error:"Unpaid order clean-up temporarily unavailable"};}
  const outcome=process.env.CUSTOMER_EMAIL_DELIVERY_ENABLED==="true"
   ?await dispatchPendingNotifications(10)
   :{claimed:0,sent:0,failed:0,disabled:true};
  return NextResponse.json({...outcome,maintenance,unpaidOrders},{headers:{"Cache-Control":"no-store"}});
 }catch{
  return NextResponse.json({error:"Notification worker unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
 }
}
