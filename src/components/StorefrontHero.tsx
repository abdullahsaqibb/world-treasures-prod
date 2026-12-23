"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import type {StorefrontItem} from "@/lib/storefront-products";
const previewShowcase:StorefrontItem[]=[
 {id:"preview-takis",slug:"preview-takis",name:"GLOBAL SNACKS",category:"SNACKS",image:"/products/takis.webp",priceCents:0,stock:0},
 {id:"preview-berry",slug:"preview-berry",name:"SWEET DISCOVERIES",category:"SWEETS",image:"/products/berry.webp",priceCents:0,stock:0},
 {id:"preview-pop",slug:"preview-pop",name:"WORLDWIDE TREATS",category:"DISCOVER",image:"/products/pop.webp",priceCents:0,stock:0},
 {id:"preview-cocoa",slug:"preview-cocoa",name:"CHOCOLATE FINDS",category:"CHOCOLATE",image:"/products/cocoa.webp",priceCents:0,stock:0},
 {id:"preview-guava",slug:"preview-guava",name:"BOLD FLAVOURS",category:"DRINKS",image:"/products/guava.webp",priceCents:0,stock:0}
];
const money=new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"});
/**
 * Keep the actual image visible in the approved server-rendered hero. Previously
 * the client portal hid the original product photograph before the portal photo
 * finished loading, leaving only the large background text. A single durable
 * photo surface is now preloaded before each change. The existing hero design
 * and navigation controls remain in the approved DOM.
 */
export function StorefrontHero({products,recoveredPreview=[]}:{products:StorefrontItem[];recoveredPreview?:StorefrontItem[]}){
 const isPreview=products.length===0;
 const featured=useMemo(()=>{
  const seen=new Set<string>();
  const prioritized=[...products].sort((a,b)=>Number(b.image.startsWith("/products/"))-Number(a.image.startsWith("/products/")));
  const verified=prioritized.filter(p=>{if(!p.image||p.illustrative||seen.has(p.slug))return false;seen.add(p.slug);return true}).slice(0,7);
  if(verified.length)return verified;
  const recovered=recoveredPreview.filter(p=>p.image).slice(0,5);
  return recovered.length?recovered:previewShowcase;
 },[products,recoveredPreview]);
 const [active,setActive]=useState(0);
 const [paused,setPaused]=useState(false);
 const [mounted,setMounted]=useState(false);
 const [dots,setDots]=useState<HTMLElement|null>(null);
 const touch=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>{setMounted(true);setDots(document.getElementById("stageDots"));},[]);
 useEffect(()=>{
  if(!mounted||paused||featured.length<2)return;
  const id=window.setInterval(()=>setActive(a=>(a+1)%featured.length),5500);
  return()=>clearInterval(id);
 },[mounted,paused,featured.length]);
 useEffect(()=>{
  if(!mounted||!featured.length)return;
  const item=featured[active%featured.length];
  const photo=document.querySelector<HTMLImageElement>("#stageDeck .wt-stage-fallback img");
  if(photo&&item.image){
   let cancelled=false;
   const setPhoto=()=>{
    if(cancelled||!photo.isConnected)return;
    // Update the pre-existing, styled photo rather than hiding it for a portal.
    photo.src=item.image;
    photo.alt=item.name;
   };
   if(photo.getAttribute("src")!==item.image){
    const preload=new Image();
    preload.onload=setPhoto;
    preload.onerror=()=>{ /* Preserve the last successfully loaded photograph. */ };
    preload.src=item.image;
   }else photo.alt=item.name;
   return()=>{cancelled=true};
  }
 },[active,featured,mounted]);
 useEffect(()=>{
  if(!mounted||!featured.length)return;
  const item=featured[active%featured.length];
  const update=(id:string,value:string)=>{const el=document.getElementById(id);if(el)el.textContent=value};
  update("stageWord",item.category.toUpperCase());
  update("stageName",item.name);
  update("stageOrigin",isPreview?"WORLD TREASURES / SHOWCASE":"WORLD TREASURES / FEATURED PRODUCTS");
  update("stagePrice",isPreview?"PRICE TO BE CONFIRMED":money.format(item.priceCents/100));
  update("stageCounter",String(active+1).padStart(2,"0")+" / "+String(featured.length).padStart(2,"0"));
  const change=(step:number)=>setActive(a=>(a+step+featured.length)%featured.length);
  const prev=document.getElementById("heroPrev"),next=document.getElementById("heroNext"),pause=document.getElementById("heroPause"),shop=document.getElementById("stageShop");
  const stage=document.getElementById("heroArt");
  const onPrev=(e:Event)=>{e.stopImmediatePropagation();change(-1)};
  const onNext=(e:Event)=>{e.stopImmediatePropagation();change(1)};
  const onPause=(e:Event)=>{e.stopImmediatePropagation();setPaused(p=>!p)};
  const onShop=(e:Event)=>{e.stopImmediatePropagation();document.getElementById("shop")?.scrollIntoView({behavior:"smooth"})};
  const onStart=(e:TouchEvent)=>{if(e.touches.length===1)touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY}};
  const onEnd=(e:TouchEvent)=>{
   const from=touch.current;touch.current=null;
   if(!from||!e.changedTouches.length)return;
   const dx=e.changedTouches[0].clientX-from.x,dy=e.changedTouches[0].clientY-from.y;
   if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25)change(dx<0?1:-1);
  };
  prev?.addEventListener("click",onPrev,true);
  next?.addEventListener("click",onNext,true);
  pause?.addEventListener("click",onPause,true);
  shop?.addEventListener("click",onShop,true);
  stage?.addEventListener("touchstart",onStart,{passive:true});
  stage?.addEventListener("touchend",onEnd,{passive:true});
  if(pause)pause.textContent=paused?"Play":"Pause";
  return()=>{
   prev?.removeEventListener("click",onPrev,true);next?.removeEventListener("click",onNext,true);
   pause?.removeEventListener("click",onPause,true);shop?.removeEventListener("click",onShop,true);
   stage?.removeEventListener("touchstart",onStart);stage?.removeEventListener("touchend",onEnd);
  };
 },[mounted,featured,active,paused,isPreview]);
 if(!mounted||!dots)return null;
 return createPortal(featured.map((item,index)=><button key={item.slug} type="button"
  aria-label={"Show "+item.name} aria-pressed={index===active} onClick={()=>setActive(index)}/>),dots);
}
