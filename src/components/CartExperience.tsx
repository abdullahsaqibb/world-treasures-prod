"use client";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type {ShowcaseItem} from "@/lib/homepage-showcase";
import {CardImageCredit} from "./ImageCredits";
import "./cart-experience.css";

export type StorefrontItem={id:string;slug:string;name:string;category:string;image:string;priceCents:number;stock:number;illustrative?:boolean;browseOnly?:boolean;imageAlt?:string|null};
type Product=StorefrontItem;
type DeliveryCity={id:string;name:string;province:string};
type LockerPoint={id:string;name:string;address:string;courier:string};
type DeliveryMode="DOOR_TO_DOOR"|"LOCKER_TO_LOCKER";
type Cart = Record<string,number>;
type Step="bag"|"delivery"|"payment";
const zar=(cents:number)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(cents/100);
function readCart(catalog:Map<string,Product>):Cart {
 try {
  const value=JSON.parse(localStorage.getItem("wt-cart-v1")||"{}") as unknown;
  if(!value||typeof value!=="object"||Array.isArray(value))return {};
  const entries=Object.entries(value).filter(([id,n])=>catalog.has(id)&&Number.isInteger(n)&&Number(n)>0).map(([id,n])=>[id,Math.min(99,catalog.get(id)!.stock,Number(n))]).filter(([,n])=>Number(n)>0);
  return Object.fromEntries(entries);
 }catch{return {};}
}
export function CartExperience({products,showcase=[]}:{products:Product[];showcase?:ShowcaseItem[]}){
 const catalog=useMemo(()=>new Map(products.map(p=>[p.id,p])),[products]);
 const [mounted,setMounted]=useState(false);
 const [cart,setCart]=useState<Cart>({});
 const [bagOpen,setBagOpen]=useState(false);
 const [checkoutOpen,setCheckoutOpen]=useState(false);
 const [step,setStep]=useState<Step>("bag");
 const [expanded,setExpanded]=useState(false);
 const [notice,setNotice]=useState("");
 const [filter,setFilter]=useState("All");
 const [guestEmail,setGuestEmail]=useState("");
 const [guestName,setGuestName]=useState("");
 const [guestPhone,setGuestPhone]=useState("");
 const [addressLine1,setAddressLine1]=useState("");
 const [addressLine2,setAddressLine2]=useState("");
 const [postalCode,setPostalCode]=useState("");
 const [cityId,setCityId]=useState("");
 const [deliveryMode,setDeliveryMode]=useState<DeliveryMode>("DOOR_TO_DOOR");
 const [lockerId,setLockerId]=useState("");
 const [lockers,setLockers]=useState<LockerPoint[]>([]);
 const [deliveryCourier,setDeliveryCourier]=useState("");
 const [guestCity,setGuestCity]=useState("");
 const [cities,setCities]=useState<DeliveryCity[]>([]);
 const [shippingCents,setShippingCents]=useState<number|null>(null);
 const [deliveryError,setDeliveryError]=useState("");
 const [targets,setTargets]=useState<{grid:HTMLElement|null;contents:HTMLElement|null;checkout:HTMLElement|null;filters:HTMLElement|null;arrivals:HTMLElement|null;categories:HTMLElement|null}>({grid:null,contents:null,checkout:null,filters:null,arrivals:null,categories:null});
 useEffect(()=>{
  setCart(readCart(catalog));
  setTargets({grid:document.getElementById("productGrid"),contents:document.getElementById("cartContents"),checkout:document.getElementById("checkoutContent"),filters:document.getElementById("filters"),arrivals:document.getElementById("newProducts"),categories:document.getElementById("countryCards")});
  setMounted(true);
 },[catalog]);
 useEffect(()=>{if(mounted)localStorage.setItem("wt-cart-v1",JSON.stringify(cart));},[cart,mounted]);
 const items=useMemo(()=>Object.entries(cart).map(([id,qty])=>({product:catalog.get(id)!,qty:Math.min(qty,catalog.get(id)?.stock??0)})).filter(x=>x.product&&x.qty>0),[cart,catalog]);
 const categories=useMemo(()=>["All",...new Set([...products,...showcase].map(p=>p.category))],[products,showcase]);
 const shown=filter==="All"?products:products.filter(p=>p.category===filter);
 const shownShowcase=filter==="All"?showcase:showcase.filter(p=>p.category===filter);
 const count=items.reduce((sum,i)=>sum+i.qty,0);
 const total=items.reduce((sum,i)=>sum+i.qty*i.product.priceCents,0);
 useEffect(()=>{
  if(!mounted)return;
  const counter=document.getElementById("cartCount");
  if(counter)counter.textContent=String(count);
  const header=document.getElementById("openCart");
  header?.setAttribute("aria-label", "Open shopping bag, "+count+" items");
 },[count,mounted]);
 useEffect(()=>{
  if(!mounted)return;
  const original=document.getElementById("openCart");
  const handler=(e:Event)=>{e.preventDefault();e.stopImmediatePropagation();setExpanded(false);setBagOpen(true);};
  original?.addEventListener("click",handler,true);
  return()=>original?.removeEventListener("click",handler,true);
 },[mounted]);
 useEffect(()=>{
  const returnCleanup: Array<()=>void>=[];
  const dialogs=[{id:"cartDialog",open:bagOpen,close:()=>setBagOpen(false)},{id:"checkoutDialog",open:checkoutOpen,close:()=>setCheckoutOpen(false)}];
  for(const item of dialogs){const dialog=document.getElementById(item.id) as HTMLDialogElement|null;if(!dialog)continue;
   if(item.open&&!dialog.open)dialog.showModal();
   else if(!item.open&&dialog.open)dialog.close();
   const onClose=()=>item.close();
   dialog.addEventListener("close",onClose);
   const onBackdrop=(e:MouseEvent)=>{if(e.target===dialog)item.close();};
   dialog.addEventListener("click",onBackdrop);
   const closer=dialog.querySelector(".close");
   const onButton=(e:Event)=>{e.preventDefault();item.close();};
   closer?.addEventListener("click",onButton,true);
   returnCleanup.push(()=>{dialog.removeEventListener("close",onClose);dialog.removeEventListener("click",onBackdrop);closer?.removeEventListener("click",onButton,true);});
  }
  return()=>{returnCleanup.forEach(fn=>fn());};
 },[bagOpen,checkoutOpen,mounted]);
 function change(id:string,delta:number){
  const p=catalog.get(id);if(!p||p.stock<=0)return;
  setCart(prev=>{const next={...prev},qty=Math.max(0,Math.min(99,p.stock,(prev[id]||0)+delta));if(qty)next[id]=qty;else delete next[id];return next;});
 }
 function add(p:Product){change(p.id,1);setNotice(p.name+" added to bag");}
 function startCheckout(){setBagOpen(false);setStep("bag");setExpanded(false);setCheckoutOpen(true);}
 useEffect(()=>{
  if(!checkoutOpen)return;
  const controller=new AbortController();
  fetch("/api/shipping/cities?service="+encodeURIComponent(deliveryMode),{signal:controller.signal,cache:"no-store"}).then(r=>r.ok?r.json():Promise.reject(new Error("Cities unavailable"))).then(data=>setCities(Array.isArray(data.cities)?data.cities:[])).catch(()=>{if(!controller.signal.aborted)setDeliveryError("Delivery destinations are not available yet.")});
  return()=>controller.abort();
 },[checkoutOpen,deliveryMode]);
 useEffect(()=>{
  setShippingCents(null);setDeliveryError("");
  if(!checkoutOpen||!cityId||deliveryMode==="LOCKER_TO_LOCKER"&&!lockerId)return;
  const controller=new AbortController();
  fetch("/api/shipping/quote?cityId="+encodeURIComponent(cityId)+"&service="+encodeURIComponent(deliveryMode)+(deliveryMode==="LOCKER_TO_LOCKER"?"&lockerId="+encodeURIComponent(lockerId):""),{signal:controller.signal,cache:"no-store"}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error||"Shipping rate unavailable");return body;}).then(data=>{setShippingCents(Number(data.feeCents));setDeliveryCourier(String(data.courier||""));}).catch(e=>{if(!controller.signal.aborted)setDeliveryError(e instanceof Error?e.message:"Could not load delivery rate")});
  return()=>controller.abort();
 },[cityId,checkoutOpen,deliveryMode,lockerId]);
 useEffect(()=>{
  setLockers([]);setLockerId("");
  if(!checkoutOpen||deliveryMode!=="LOCKER_TO_LOCKER"||!cityId)return;
  const controller=new AbortController();
  fetch("/api/shipping/lockers?cityId="+encodeURIComponent(cityId),{cache:"no-store",signal:controller.signal})
   .then(async r=>{if(!r.ok)throw new Error("Locker locations unavailable");return r.json();})
   .then(data=>setLockers(Array.isArray(data.lockers)?data.lockers:[]))
   .catch(()=>{if(!controller.signal.aborted)setLockers([]);});
  return()=>controller.abort();
 },[cityId,deliveryMode,checkoutOpen]);
 const itemList=(editable:boolean)=><div className="wt-cart-list">{items.map(({product:p,qty})=><div className="wt-cart-line" key={p.id}>
  <img src={p.image} alt="" /><div className="wt-cart-desc"><strong>{p.name}</strong><span>{zar(p.priceCents)} each</span></div>
  {editable?<div className="wt-cart-qty"><button aria-label={"Remove one "+p.name} onClick={()=>change(p.id,-1)}>−</button><b>{qty}</b><button aria-label={"Add one "+p.name} onClick={()=>change(p.id,1)}>+</button></div>:<b>× {qty}</b>}
  <b className="wt-line-price">{zar(p.priceCents*qty)}</b></div>)}</div>;
 const basket=<div className="wt-basket-visual" aria-hidden="true"><div className="wt-basket-packets">{items.slice(0,5).map(({product:p},idx)=><img key={p.id} src={p.image} alt="" style={{transform:`translateX(-50%) rotate(${(idx-(Math.min(items.length,5)-1)/2)*18}deg)`,left:`${50+(idx-(Math.min(items.length,5)-1)/2)*13}%`,animationDelay:`${idx*95}ms`}}/>)}</div><div className="wt-basket-box"><span>WORLD TREASURES</span><small>{count} {count===1?"ITEM":"ITEMS"} COLLECTED</small></div></div>;
 const filters=<div className="wt-cart-filter-set" role="group" aria-label="Filter published products">{categories.map(category=><button key={category} type="button" className={category===filter?"is-active":""} aria-pressed={category===filter} onClick={()=>setFilter(category)}>{category}</button>)}</div>;
 const productCard=(p:Product,featured=false)=><article className="product wt-prototype-product" key={p.id}>
  <div className="product-art" style={{"--tile":p.category==="Drinks"?"#dce7e8":p.category==="Chocolate"?"#e8d6ca":p.category==="Chips"?"#e7e4d2":"#efdfd8"} as CSSProperties}>
   {p.browseOnly?<span className="badge wt-browse-only">BROWSE ONLY</span>:featured&&<span className="badge hot">NEW ARRIVAL</span>}
   <Link href={"/catalog/"+encodeURIComponent(p.slug)} aria-label={"View "+p.name} className={"wt-prototype-image-link"+(p.browseOnly?" wt-photo-tile":"")}>
    {p.image?<img src={p.image} alt={p.name} loading="lazy" draggable={false}/>:<span>Photo coming soon</span>}
   </Link>
   <Link href={"/catalog/"+encodeURIComponent(p.slug)} className="quick">Discover this product ↗</Link>
  </div>
  <div className="product-info">
   <p className="origin">{p.category.toUpperCase()} · WORLD TREASURES{p.illustrative&&" · ILLUSTRATIVE IMAGE"}</p>
   <h3><Link href={"/catalog/"+encodeURIComponent(p.slug)}>{p.name}</Link></h3>
   <div className="product-bottom"><span>{zar(p.priceCents)}</span>{p.browseOnly?<Link className="wt-browse-link" href={"/catalog/"+encodeURIComponent(p.slug)} aria-label={"View "+p.name+". Browse only, cannot be ordered yet"}>View →</Link>:<button type="button" className="add" disabled={p.stock===0} onClick={()=>add(p)} title={p.stock>0?"Add "+p.name+" to preview bag":"Currently unavailable"} aria-label={p.stock>0?"Add "+p.name+" to preview bag":"Currently unavailable"}>{p.stock>0?"+":"×"}</button>}</div>
   {p.browseOnly&&<CardImageCredit image={{url:p.image,alt:p.imageAlt??null}}/>}
  </div>
 </article>;
 const verifiedGrid=shown.length?<>{shown.map(p=>productCard(p))}</>:null;
 const showcaseGrid=shownShowcase.length?<>{shownShowcase.map(p=>productCard(p))}</>:null;
 const productsGrid=<>{verifiedGrid}{showcaseGrid}{!verifiedGrid&&!showcaseGrid&&<div className="wt-cart-empty-catalog"><h3>Browse our imported range.</h3><p>See every product we currently list in the catalogue.</p><Link href="/catalog">Open the catalogue →</Link></div>}</>;
 const newestProducts:Product[]=[...products.slice(0,8),...[...showcase].sort((a,b)=>b.addedAt-a.addedAt)].slice(0,8);
 const arrivalsCards=<>{newestProducts.map(p=>productCard(p,true))}</>;
 const categoryCards=<>{[...new Map(showcase.map(p=>[p.categorySlug,p.category]))].map(([slug,name],i)=><Link key={slug} className="country" href={"/catalog?category="+encodeURIComponent(slug)}><span className="craving-number" aria-hidden="true">{String(i+1).padStart(2,"0")}</span><strong>{name}</strong><small>Browse {name.toLowerCase()} →</small></Link>)}</>;
 useEffect(()=>{
  if(!mounted)return;
  // Arrows of the two sideways-scrolling rows: categories and new listings.
  const undo=["arrivals","countries"].flatMap(id=>{
   const section=document.getElementById(id),row=section?.querySelector<HTMLElement>(".carousel,.country-carousel");
   if(!section||!row)return [];
   return [...section.querySelectorAll<HTMLButtonElement>(".arrows .arrow")].map((arrow,i)=>{
    const move=()=>row.scrollBy({left:(i?1:-1)*Math.max(250,row.clientWidth*.8),behavior:"smooth"});
    arrow.addEventListener("click",move);
    return()=>arrow.removeEventListener("click",move);
   });
  });
  return()=>undo.forEach(fn=>fn());
 },[mounted]);
 const basketDetails=<div className="wt-cart-popup-shade" onClick={()=>setExpanded(false)} role="presentation"><section className="wt-cart-popup" role="dialog" aria-modal="true" aria-label="Products inside your basket" onClick={e=>e.stopPropagation()}><div className="wt-cart-popup-head"><div><strong>Inside your basket</strong><span>{count} {count===1?"item":"items"} selected</span></div><button type="button" aria-label="Close basket details" onClick={()=>setExpanded(false)}>×</button></div>{itemList(false)}<div className="wt-cart-total"><span>Products subtotal</span><strong>{zar(total)}</strong></div><button className="wt-cart-primary" onClick={()=>setExpanded(false)}>Back to your bag</button></section></div>;
 const bagContents=<div className="wt-cart-panel wt-cart-page">
 {items.length? <><div className="cart-page-layout">
  <section className="wt-bag-items" aria-label="Products in your bag">
   <p className="cart-caption">{count} {count===1?"item":"items"} in your bag</p>
   {itemList(true)}
   <button className="wt-bag-back-shopping" type="button" onClick={()=>{setBagOpen(false);document.getElementById("shop")?.scrollIntoView({behavior:"smooth"})}}>← Continue shopping</button>
  </section>
  <aside className="order-summary wt-bag-order-summary" aria-label="Order summary">
   <h3>ORDER SUMMARY</h3>
   <div className="wt-bag-summary-row"><span>Subtotal</span><strong>{zar(total)}</strong></div>
   <p>Delivery and collection charges will be confirmed before real checkout is enabled.</p>
   <p className="wt-bag-delivery-note">Delivery rates are confirmed during checkout.</p>
   <button className="wt-cart-primary" type="button" onClick={startCheckout} title="Review your checkout details. Payments remain unavailable.">Review checkout →</button>
   <div className="wt-bag-payfast"><strong>Payment placeholder</strong><small>Payments are not enabled</small></div>
   <p className="wt-cart-disclaimer">Browse-only preview: you may review checkout details, but no order or payment can be submitted.</p>
   <div className="wt-cart-bag-bottom">
    <p className="wt-cart-bag-label">YOUR ORDER, PACKED TOGETHER</p>
    <button type="button" className="wt-cart-basket-toggle wt-cart-bag-basket" aria-label="Open the products inside your basket" aria-expanded={expanded} onClick={()=>setExpanded(true)}>
     <span className={bagOpen?"wt-cart-basket-animate":""}>{basket}</span>
     <strong>What's in your bag?</strong>
     <span>Click to see all {count} {count===1?"item":"items"} inside ↗</span>
    </button>
   </div>
  </aside>
 </div>{expanded&&basketDetails}</>:<div className="wt-cart-blank"><div className="wt-cart-empty-icon">🛍️</div><h3>Your bag is empty</h3><p>{products.length?"Find something delicious and add it to your basket.":"Our products are browse only for now. Online ordering is not open yet."}</p><button onClick={()=>{setBagOpen(false);document.getElementById("shop")?.scrollIntoView({behavior:"smooth"})}}>Explore snacks →</button></div>}
 </div>;
 const checkoutContents=<div className="wt-cart-checkout">
 <div className="wt-cart-progress"><span className={step==="bag"?"current":""}>01 · Bag</span><span className={step==="delivery"?"current":""}>02 · Delivery</span><span className={step==="payment"?"current":""}>03 · Payment</span></div>
 <h2>Review your order</h2>
 <p className="wt-cart-help">Everything you've selected, packed together. Click the basket to expand your item list.</p>
 <button className="wt-cart-basket-toggle" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}>{basket}<strong>{count} items in your World Treasures basket</strong><span>{expanded?"Hide items −":"View everything inside +"}</span></button>
 {expanded&&basketDetails}
 <div className="wt-cart-total"><span>Products subtotal</span><strong>{zar(total)}</strong></div>
 {step==="bag"&&<><button className="wt-cart-primary" onClick={()=>setStep("delivery")} disabled={!count}>Continue to delivery →</button><button className="wt-cart-secondary" onClick={()=>{setCheckoutOpen(false);setBagOpen(true)}}>← Edit your bag</button></>}
 {step==="delivery"&&<form className="wt-cart-step wt-checkout-guest" onSubmit={e=>{e.preventDefault();if(!e.currentTarget.reportValidity())return;setStep("payment");}}>
  <h3>Guest checkout preview</h3><p>You can review delivery without creating an account. No details are sent to the server or saved as an order.</p>
  <fieldset className="wt-delivery-modes"><legend>Choose how to receive your order</legend>
    <label><input type="radio" name="deliveryMode" checked={deliveryMode==="DOOR_TO_DOOR"} onChange={()=>{setDeliveryMode("DOOR_TO_DOOR");setCityId("");setLockerId("");setShippingCents(null);setDeliveryCourier("");setCities([]);}}/> Door-to-door — delivered to your address</label>
    <label><input type="radio" name="deliveryMode" checked={deliveryMode==="LOCKER_TO_LOCKER"} onChange={()=>{setDeliveryMode("LOCKER_TO_LOCKER");setCityId("");setLockerId("");setShippingCents(null);setDeliveryCourier("");setCities([]);}}/> Locker-to-locker — collect from a courier locker</label>
  </fieldset>
  <label>Your name<input type="text" autoComplete="name" required maxLength={120} value={guestName} onChange={e=>setGuestName(e.target.value)} placeholder="Full name"/></label>
  <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={guestEmail} onChange={e=>setGuestEmail(e.target.value)} placeholder="name@example.com"/></label>
  <label>Phone number<input type="tel" autoComplete="tel" required maxLength={30} value={guestPhone} onChange={e=>setGuestPhone(e.target.value)} placeholder="South African contact number"/></label>
  {deliveryMode==="DOOR_TO_DOOR"&&<label>Street address<input type="text" autoComplete="address-line1" required maxLength={200} value={addressLine1} onChange={e=>setAddressLine1(e.target.value)} placeholder="Street address"/></label>}
  {deliveryMode==="DOOR_TO_DOOR"&&<label>Apartment or unit (optional)<input type="text" autoComplete="address-line2" maxLength={200} value={addressLine2} onChange={e=>setAddressLine2(e.target.value)} placeholder="Unit, floor or building"/></label>}
  {deliveryMode==="DOOR_TO_DOOR"&&<label>Postal code<input type="text" autoComplete="postal-code" required maxLength={12} value={postalCode} onChange={e=>setPostalCode(e.target.value)} placeholder="Postal code"/></label>}
  {cities.length?<label>Delivery city<select value={cityId} required onChange={e=>{setCityId(e.target.value);setLockerId("");setShippingCents(null);}}><option value="">Choose city</option>{cities.map(city=><option key={city.id} value={city.id}>{city.name}, {city.province}</option>)}</select></label>:<label>Delivery city<input type="text" required maxLength={100} value={guestCity} onChange={e=>setGuestCity(e.target.value)} placeholder="Enter your city (quote unavailable)"/></label>}
  {deliveryMode==="LOCKER_TO_LOCKER"&&<label>Collection locker<select value={lockerId} required={lockers.length>0} onChange={e=>setLockerId(e.target.value)}><option value="">Select an approved collection locker</option>{lockers.map(locker=><option key={locker.id} value={locker.id}>{locker.name} — {locker.address} ({locker.courier})</option>)}</select></label>}
  {deliveryMode==="LOCKER_TO_LOCKER"&&cityId&&lockers.length===0&&<p role="status">No confirmed locker locations for this city yet.</p>}
  {shippingCents!==null?<p role="status">{deliveryMode==="LOCKER_TO_LOCKER"?"Locker-to-locker":"Door-to-door"} quote from {deliveryCourier||"selected courier"}: <strong>{zar(shippingCents)}</strong></p>:<p role="status">Delivery fee is not confirmed yet. No charge can be placed from this preview.</p>}
  {deliveryError&&<p role="alert">{deliveryError}</p>}
  <button className="wt-cart-primary" type="submit">Review payment placeholder →</button>
  <button className="wt-cart-secondary" type="button" onClick={()=>setStep("bag")}>← Back to bag</button>
 </form>}
 {step==="payment"&&<div className="wt-cart-step"><h3>Payment is not enabled</h3><p>Selected method: {deliveryMode==="LOCKER_TO_LOCKER"?"Locker-to-locker":"Door-to-door"}{deliveryCourier?" · "+deliveryCourier:" · Courier confirmation pending"}.</p><p>Your guest details remain only in this browser session. No order has been placed, no email has been sent, and no payment has been collected.</p><div className="wt-cart-total"><span>Items</span><strong>{zar(total)}</strong></div>{shippingCents!==null&&<div className="wt-cart-total"><span>Delivery estimate</span><strong>{zar(shippingCents)}</strong></div>}<div className="wt-cart-total"><span>{shippingCents===null?"Subtotal only — delivery pending":"Estimated total"}</span><strong>{zar(total+(shippingCents??0))}</strong></div><button type="button" className="wt-cart-primary" disabled>Payments coming soon — unavailable</button><button className="wt-cart-secondary" onClick={()=>setStep("delivery")}>← Back to delivery</button></div>}
 </div>;
 if(!mounted)return null;
 return <>{targets.grid&&createPortal(productsGrid,targets.grid)}{targets.arrivals&&createPortal(arrivalsCards,targets.arrivals)}{targets.categories&&createPortal(categoryCards,targets.categories)}{targets.filters&&createPortal(filters,targets.filters)}{targets.contents&&createPortal(bagContents,targets.contents)}{targets.checkout&&createPortal(checkoutContents,targets.checkout)}
 <div className="wt-cart-live" role="status" aria-live="polite">{notice}</div></>;
}
