import {ensureAdminPage} from "@/lib/admin-access";
import {db} from "@/lib/db";
import Link from "next/link";
import {runNotificationDispatch} from "./actions";
export const dynamic="force-dynamic";
export default async function NotificationQueue({searchParams}:{searchParams:Promise<{result?:string}>}){
 await ensureAdminPage();
 const {result}=await searchParams;
 const now=new Date();
 const [counts,pending,stuck,recent]=await Promise.all([
  db.notificationOutbox.groupBy({by:["status"],_count:{_all:true}}),
  db.notificationOutbox.count({where:{status:{in:["PENDING","FAILED"]},nextAttemptAt:{lte:now},attempts:{lt:5}}}),
  db.notificationOutbox.count({where:{status:"PROCESSING",lockedAt:{lt:new Date(now.getTime()-15*60*1000)}}}),
  db.notificationOutbox.findMany({select:{id:true,kind:true,status:true,attempts:true,createdAt:true,sentAt:true,lockedAt:true,nextAttemptAt:true},
   orderBy:{createdAt:"desc"},take:40})
 ]);
 const totals=Object.fromEntries(counts.map(x=>[x.status,x._count._all])) as Record<string,number>;
 return <div>
  <span className="wt-eyebrow">OPERATIONS / TRANSACTIONAL EMAIL</span>
  <div className="wt-head"><div><h1>Notification delivery</h1><p className="wt-lede">Monitor email delivery for trusted account and order events. No marketing campaigns or messages from cart clicks.</p></div>
   <Link className="wt-btn light" href="/admin/email">← Email settings</Link></div>
  <div className="wt-grid">
   {(["PENDING","PROCESSING","SENT","FAILED"] as const).map(status=><div key={status} className="wt-stat"><small>{status.toLowerCase()}</small><b>{totals[status]||0}</b></div>)}
  </div>
  <section className="wt-card"><h2>Processing controls</h2>
   <p>{pending} queued messages are due for delivery. {stuck} processing records need manual reconciliation.</p>
   <p className="wt-help">A missing provider response can mean the message was accepted. Stale processing records are never automatically resent to avoid duplicate customer emails.</p>
   {result==="sent"&&<p role="status">Delivery run finished. Refresh to review updated statuses.</p>}
   {result==="error"&&<p role="alert">Delivery run could not complete. Review configuration and logs.</p>}
   <form action={runNotificationDispatch}><button className="wt-btn orange" type="submit" disabled={pending===0||process.env.CUSTOMER_EMAIL_DELIVERY_ENABLED!=="true"}>Dispatch due notifications</button></form>
  </section>
  <section className="wt-card"><h2>Recent delivery events</h2>
   {recent.length?<div className="wt-tablewrap"><table className="wt-table">
    <thead><tr><th>Event type</th><th>Status</th><th>Attempts</th><th>Created</th><th>Sent</th></tr></thead>
    <tbody>{recent.map(event=><tr key={event.id}><td>{event.kind}</td><td>{event.status}</td><td>{event.attempts}</td>
      <td>{event.createdAt.toLocaleString("en-ZA")}</td><td>{event.sentAt?.toLocaleString("en-ZA")||"—"}</td></tr>)}</tbody>
   </table></div>:<div className="wt-empty">No order notifications queued. The store has not accepted any paid orders yet.</div>}
  </section>
 </div>;
}
