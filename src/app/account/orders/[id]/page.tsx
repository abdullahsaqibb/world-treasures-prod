import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {currentCustomer} from "@/lib/customer-session-cookie";
import {db} from "@/lib/db";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Order details",robots:{index:false,follow:false}};
const zar=(cents:number)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(cents/100);
export default async function CustomerOrderDetail({params}:{params:Promise<{id:string}>}){
 const customer=await currentCustomer();
 if(!customer)redirect("/account/login");
 const {id}=await params;
 if(!/^[A-Za-z0-9_-]{8,128}$/.test(id))notFound();
 // User ownership is part of the DB WHERE clause: no IDOR/cross-account leakage.
 const order=await db.order.findFirst({
  where:{id,userId:customer.id},
  include:{items:true,city:{select:{name:true,province:true}}}
 });
 if(!order)notFound();
 const status=order.status.replaceAll("_"," ");
 const safeTracking=order.trackingUrl&&(()=>{try{const u=new URL(order.trackingUrl);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}})();
 return <main style={{maxWidth:900,margin:"7vh auto",padding:"24px 5%"}}>
  <Link href="/account">← My account</Link>
  <h1 style={{fontSize:"clamp(32px,5vw,48px)",margin:"28px 0 12px"}}>ORDER {order.orderNumber}</h1>
  <p role="status" style={{fontWeight:700}}>Status: {status}</p>
  <p style={{margin:"14px 0 28px"}}>Placed: {order.createdAt.toLocaleDateString("en-ZA")} · Destination: {order.city.name}, {order.city.province}</p>
  <section style={{borderTop:"1px solid #ccc",paddingTop:22}}>
   <h2>Items</h2>
   {order.items.map(item=><div key={item.id} style={{display:"flex",justifyContent:"space-between",gap:20,padding:"12px 0",borderBottom:"1px solid #ddd"}}>
    <span>{item.productName} · {item.sku} × {item.quantity}</span><strong>{zar(item.lineTotalCents)}</strong>
   </div>)}
   <p style={{marginTop:20}}>Items: {zar(order.subtotalCents)}</p>
   <p>Delivery: {zar(order.shippingFeeCents)}</p>
   <p style={{fontSize:22,fontWeight:800}}>Total: {zar(order.totalCents)}</p>
  </section>
  {order.trackingNumber&&<section style={{marginTop:36,borderTop:"1px solid #ddd",paddingTop:24}}>
   <h2>Shipment tracking</h2>
   <p>{order.trackingCourier||"Courier"} · {order.trackingNumber}</p>
   {safeTracking&&<a href={safeTracking} target="_blank" rel="noopener noreferrer" style={{textDecoration:"underline"}}>Open courier tracking</a>}
  </section>}
  {order.status==="PENDING_PAYMENT"&&<p style={{marginTop:30}}>This order is awaiting verified payment. It is not a paid receipt or shipping confirmation.</p>}
  <Link href="/account" style={{display:"inline-block",marginTop:30,textDecoration:"underline"}}>Back to my account</Link>
 </main>;
}
