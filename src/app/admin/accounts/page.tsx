import {ensureAdminPage} from "@/lib/admin-access";
import {db} from "@/lib/db";
import {customerEmailTransportReady} from "@/lib/customer-email-transport";
import Link from "next/link";
export const dynamic="force-dynamic";
export default async function CustomerAccountOperations(){
 await ensureAdminPage();
 const now=new Date();
 const [customers,activeSessions,unexpiredChallenges,expiredChallenges,recent]=await Promise.all([
  db.user.count({where:{role:"CUSTOMER"}}),
  db.customerSession.count({where:{revokedAt:null,expiresAt:{gt:now}}}),
  db.customerLoginChallenge.count({where:{consumedAt:null,expiresAt:{gt:now}}}),
  db.customerLoginChallenge.count({where:{consumedAt:null,expiresAt:{lte:now}}}),
  db.user.findMany({where:{role:"CUSTOMER"},select:{id:true,email:true,createdAt:true,_count:{select:{orders:true}}},
   orderBy:{createdAt:"desc"},take:10})
 ]);
 const accountsEnabled=process.env.CUSTOMER_ACCOUNTS_ENABLED==="true";
 const mailEnabled=customerEmailTransportReady();
 return <div>
  <span className="wt-eyebrow">IDENTITY / CUSTOMER ACCOUNTS</span>
  <div className="wt-head"><div><h1>Customer account operations</h1><p className="wt-lede">Customer identity is separate from admin credentials and authenticator MFA. One-time links are consumed only after explicit confirmation.</p></div>
   <Link className="wt-btn light" href="/admin/customers">Customer directory →</Link></div>
  <div className="wt-grid">
   <div className="wt-stat"><small>Customers</small><b>{customers}</b><span>Verified email-link accounts</span></div>
   <div className="wt-stat"><small>Active sessions</small><b>{activeSessions}</b><span>Not expired or revoked</span></div>
   <div className="wt-stat"><small>Unexpired sign-in links</small><b>{unexpiredChallenges}</b><span>Unused one-time challenges</span></div>
   <div className="wt-stat"><small>Expired unused links</small><b>{expiredChallenges}</b><span>Unavailable for sign-in</span></div>
  </div>
  <section className="wt-card"><h2>Authentication readiness</h2><div className="wt-feature-stack">
   <div className="wt-feature-row"><div><strong>Customer sign-in</strong><small>Separate, passwordless account endpoint</small></div><span className={"wt-state-pill"+(accountsEnabled?" ready":"")}>{accountsEnabled?"Enabled":"Disabled"}</span></div>
   <div className="wt-feature-row"><div><strong>Verification emails</strong><small>Resend sender with separate delivery flag and rate limits</small></div><span className={"wt-state-pill"+(mailEnabled?" ready":"")}>{mailEnabled?"Configured":"Disabled"}</span></div>
   <div className="wt-feature-row"><div><strong>Purchase checkout</strong><small>Remains blocked until PayFast, confirmed fees and provider callbacks pass QA</small></div><span className="wt-state-pill">Disabled</span></div>
  </div>
  <p className="wt-help">These are application/database signals, not a substitute for a complete real-browser acceptance test. Never ask customers to send one-time login URLs or passwords to staff.</p></section>
  <section className="wt-card"><div className="wt-cardhead"><h2>Recent customer accounts</h2><Link className="wt-btn light" href="/admin/customers">All customers →</Link></div>
   {recent.length?<div className="wt-tablewrap"><table className="wt-table"><thead><tr><th>Customer email</th><th>Orders</th><th>Created</th></tr></thead>
    <tbody>{recent.map(user=><tr key={user.id}><td>{user.email}</td><td>{user._count.orders}</td><td>{user.createdAt.toLocaleDateString("en-ZA")}</td></tr>)}</tbody>
   </table></div>:<p>No verified customer accounts yet.</p>}
  </section>
 </div>;
}
