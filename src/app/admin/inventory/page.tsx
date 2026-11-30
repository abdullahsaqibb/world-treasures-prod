import {ensureAdminPage} from "@/lib/admin-access";
import {db} from "@/lib/db";
import Link from "next/link";
import {adjustVariantInventory} from "./actions";
export const dynamic="force-dynamic";
export default async function InventoryDashboard({searchParams}:{searchParams:Promise<{result?:string}>}){
 await ensureAdminPage();
 const {result}=await searchParams;
 const [variants,history]=await Promise.all([
  db.productVariant.findMany({include:{inventory:true,product:{select:{id:true,name:true,status:true}}},
   orderBy:{product:{name:"asc"}},take:1000}),
  db.inventoryAdjustment.findMany({orderBy:{createdAt:"desc"},take:60,
   include:{variant:{select:{sku:true,product:{select:{name:true}}}}}})
 ]);
 const tracked=variants.filter(v=>v.inventory);
 const low=tracked.filter(v=>{const stock=v.inventory!.onHand-v.inventory!.reserved;return stock>0&&stock<=5});
 const out=tracked.filter(v=>v.inventory!.onHand-v.inventory!.reserved<=0);
 const exposed=tracked.filter(v=>v.product.status==="ACTIVE"&&v.inventory!.onHand-v.inventory!.reserved<=5);
 return <div>
  <span className="wt-eyebrow">MERCHANDISE / INVENTORY</span>
  <div className="wt-head"><div><h1>Stock control</h1><p className="wt-lede">Monitor available stock separately from reserved inventory. Every correction made on this page records who changed the count and why.</p></div>
  <Link href="/admin/products" className="wt-btn light">Products →</Link></div>
  {result==="updated"&&<p role="status" className="wt-help">Stock correction saved with its audit record.</p>}
  <div className="wt-grid">
   <div className="wt-stat"><small>Tracked variants</small><b>{tracked.length}</b><span>First 1,000 SKUs</span></div>
   <div className="wt-stat"><small>Low stock</small><b>{low.length}</b><span>1–5 units available</span></div>
   <div className="wt-stat"><small>Out of stock</small><b>{out.length}</b><span>No units available</span></div>
   <div className="wt-stat"><small>Published stock alerts</small><b>{exposed.length}</b><span>Active listings with five or fewer units</span></div>
  </div>
  <section className="wt-card"><h2>Available inventory and corrections</h2><p className="wt-lede">Corrections cannot reduce on-hand stock below reserved units. Recounts and receipts should have a clear reason.</p>
   <div className="wt-stack">{tracked.map(v=>{
    const inventory=v.inventory!;const available=inventory.onHand-inventory.reserved;
    return <form key={v.id} action={adjustVariantInventory} className="wt-feature-row" style={{alignItems:"flex-start"}}>
     <input type="hidden" name="variantId" value={v.id}/>
     <div style={{minWidth:170,flex:1}}><strong>{v.product.name}</strong><small>{v.sku} · {v.product.status}</small>
      <small>On hand: {inventory.onHand} · Reserved: {inventory.reserved} · Available: {available}</small>
      {available<=5&&<span className={"wt-badge "+(available===0?"red":"amber")}>{available===0?"Out of stock":"Low stock"}</span>}
     </div>
     <div style={{display:"grid",gap:7,flex:1,minWidth:160}}>
      <label className="wt-field">Correct on-hand count<input name="newOnHand" type="number" min={inventory.reserved} max={10000000} step="1" defaultValue={inventory.onHand} required/></label>
      <label className="wt-field">Reason<input name="reason" maxLength={250} minLength={5} placeholder="e.g. Physical stock count" required/></label>
      <button className="wt-btn light" type="submit">Save with audit</button>
     </div>
    </form>;
   })}</div>
  </section>
  <section className="wt-card"><h2>Recent audited stock corrections</h2>
   {history.length?<div className="wt-tablewrap"><table className="wt-table"><thead><tr><th>When</th><th>Product / SKU</th><th>Before → After</th><th>Change</th><th>Reason</th><th>Editor</th></tr></thead>
    <tbody>{history.map(event=><tr key={event.id}><td>{event.createdAt.toLocaleString("en-ZA")}</td><td>{event.variant.product.name} · {event.variant.sku}</td>
     <td>{event.beforeOnHand} → {event.afterOnHand}</td><td>{event.delta>0?"+":""}{event.delta}</td><td>{event.reason}</td><td>{event.actorEmail}</td></tr>)}</tbody></table></div>
    :<p>No corrections recorded through this audited workflow yet. Earlier catalog edits are not retroactively audited.</p>}
  </section>
 </div>;
}
