import {ensureAdminPage} from "@/lib/admin-access";
import {db} from "@/lib/db";
import {saveDeliveryService,updateDeliveryRate,createDeliveryLocker,setDeliveryLockerActive} from "../actions";
import {deliveryServiceLabel} from "@/lib/delivery-services";
import {localDeliveryPolicy} from "@/lib/local-delivery-policy";
export const dynamic="force-dynamic";
export default async function DeliveryPage(){
 await ensureAdminPage();
 const now=new Date();
 const cities=await db.city.findMany({
  include:{rates:{where:{service:{in:["DOOR_TO_DOOR","LOCKER_TO_LOCKER","LOCAL","NATIONAL","STANDARD"]}},orderBy:{createdAt:"desc"}}},
  orderBy:[{province:"asc"},{name:"asc"}]
 });
 const lockers=await db.deliveryLocker.findMany({include:{city:{select:{name:true,province:true}}},orderBy:{createdAt:"desc"},take:250});
 const entries=cities.flatMap(city=>{
  const seen=new Set<string>();
  return city.rates.filter(rate=>{if(seen.has(rate.service))return false;seen.add(rate.service);return true;}).map(rate=>({
    city,rate,active:city.active&&rate.active&&rate.validFrom<=now&&(!rate.validUntil||rate.validUntil>=now)
  }));
 });
 const activeLocal=entries.filter(e=>e.active&&e.rate.service==="DOOR_TO_DOOR").length;
 const activeNational=entries.filter(e=>e.active&&e.rate.service==="LOCKER_TO_LOCKER").length;
 return <div>
  <span className="wt-eyebrow">FULFILLMENT / DELIVERY OPTIONS</span>
  <div className="wt-head"><div><h1>Delivery & shipping</h1><p className="wt-lede">Manage door-to-door delivery and locker-to-locker delivery independently, including their respective courier companies, verified fees and locker points.</p></div><span className="wt-badge amber">Checkout disabled</span></div>
  <div className="wt-help"><strong>Confirmed local boundary:</strong> {localDeliveryPolicy.maxDistanceKm} km from {localDeliveryPolicy.originAddress}. This is a coverage limit, not a delivery fee. We have not connected verified address-level distance checks, so local rates may be saved as drafts but cannot yet be published. Nationwide courier settings are managed separately.</div>
  <div className="wt-help"><strong>Do not invent coverage or prices.</strong> Save delivery destinations as drafts until a courier or local driver confirms fees. A published city is only available for its explicitly enabled service. National courier coverage here is city-based, not a blanket promise to serve every South African postal address.</div>
  <div className="wt-grid"><div className="wt-stat"><small>Door-to-door destinations</small><b>{activeLocal}</b><span>Active door-to-door rates</span></div><div className="wt-stat"><small>Locker-to-locker destinations</small><b>{activeNational}</b><span>Active locker collection rates</span></div><div className="wt-stat"><small>Prepared delivery rates</small><b>{entries.filter(x=>!x.active).length}</b><span>Hidden from customers</span></div></div>
  <div className="wt-2col"><section className="wt-card"><div className="wt-cardhead"><h2>Destination rates</h2><span className="wt-badge">{entries.length} configured</span></div>
   {entries.length?<div className="wt-stack">{entries.map(({city,rate,active})=><form key={rate.id} action={updateDeliveryRate} className="wt-card" style={{padding:16,marginBottom:0}}>
    <div className="wt-cardhead"><div><h3>{city.name}, {city.province}</h3><span className="wt-muted">{deliveryServiceLabel(rate.service)} · {rate.courier||"Courier not configured"}</span></div><span className={"wt-badge "+(active?"green":"amber")}>{active?"Published":"Draft / inactive"}</span></div>
    <input type="hidden" name="rateId" value={rate.id}/>
    <div className="wt-formgrid"><label className="wt-field">Delivery fee (ZAR)<input name="feeZar" type="number" required min="0" step=".01" defaultValue={(rate.feeCents/100).toFixed(2)}/></label><div className="wt-field"><span>Availability</span><label className="wt-check"><input name="active" type="checkbox" defaultChecked={active} disabled={rate.service==="LOCAL"}/> Publish rate</label></div></div>
    <div className="wt-actions" style={{marginTop:14}}><button type="submit" className="wt-btn light">Save changes</button></div>
   </form>)}</div>:<div className="wt-empty"><h3>No rates configured</h3><p>Add the first local or courier destination as a draft when the area and fee are confirmed.</p></div>}
  </section><section className="wt-card"><h2>Add a delivery destination</h2><p className="wt-lede">Create a specific city and its fee for one delivery method. You can add the same city twice with different local and courier rates.</p>
   <form action={saveDeliveryService} className="wt-stack">
    <label className="wt-field">Delivery method<select name="service" required defaultValue="DOOR_TO_DOOR"><option value="DOOR_TO_DOOR">Door-to-door delivery</option><option value="LOCKER_TO_LOCKER">Locker-to-locker delivery</option><option value="LOCAL">Legacy local delivery (draft only)</option><option value="NATIONAL">Legacy national courier</option></select></label>
    <label className="wt-field">Assigned courier company<input name="courier" maxLength={100} placeholder="Contracted courier name"/></label>
    <label className="wt-field">Destination city<input name="city" required maxLength={100} placeholder="Enter confirmed city"/></label>
    <label className="wt-field">Province<input name="province" required maxLength={100} placeholder="Enter province"/></label>
    <label className="wt-field">Confirmed delivery fee (ZAR)<input name="feeZar" required type="number" min="0" step=".01" placeholder="Enter actual quote"/></label>
    <label className="wt-check"><input name="active" type="checkbox"/> Publish only after courier, fee and service availability are confirmed; locker method additionally requires an approved active locker</label>
    <button className="wt-btn orange" type="submit">Save destination</button>
   </form>
   <div className="wt-help">Recommended: leave Publish unchecked at first. If shipping refrigerated products, arrange a temperature-controlled service before offering them for courier shipping.</div>
  </section></div>
  <section className="wt-card" style={{marginTop:24}}><div className="wt-cardhead"><h2>Locker collection points</h2><span className="wt-badge">{lockers.length} configured</span></div>
   <p className="wt-lede">Add a real, courier-approved destination. Each locker is associated with one city and one courier. Do not publish guessed locations.</p>
   <form action={createDeliveryLocker} className="wt-formgrid">
    <label className="wt-field">City<select name="cityId" required defaultValue=""><option value="">Choose configured city</option>{cities.map(city=><option key={city.id} value={city.id}>{city.name}, {city.province}</option>)}</select></label>
    <label className="wt-field">Courier<input name="courier" maxLength={100} required placeholder="Exact locker courier"/></label>
    <label className="wt-field">Locker name<input name="name" maxLength={120} required placeholder="Approved pickup point"/></label>
    <label className="wt-field">Full locker address<input name="address" maxLength={250} required/></label>
    <label className="wt-field">Courier locker code (optional)<input name="externalCode" maxLength={100}/></label>
    <label className="wt-check"><input type="checkbox" name="active"/> Approved and ready to publish</label>
    <button type="submit" className="wt-btn orange">Save locker</button>
   </form>
   <div className="wt-stack" style={{marginTop:20}}>{lockers.map(locker=><form key={locker.id} action={setDeliveryLockerActive} className="wt-feature-row">
    <input type="hidden" name="lockerId" value={locker.id}/>
    <div><strong>{locker.name}</strong><p>{locker.city.name} · {locker.courier} · {locker.address}</p></div>
    <label className="wt-check"><input name="active" type="checkbox" defaultChecked={locker.active}/> Active</label><button className="wt-btn light" type="submit">Save</button>
   </form>)}</div>
  </section>
 </div>;
}
