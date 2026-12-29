"use client";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import type {StorefrontItem} from "@/lib/storefront-products";
import {heroPriceLabel,heroOriginLabel} from "@/lib/hero-copy";

/**
 * Drives the approved, server-rendered banner and the "A closer look" section below it.
 * The first product is already in the HTML. Every change waits until the next photograph has
 * loaded and then swaps photo, name, category and price together, so they always match.
 */
export function StorefrontHero({products}:{products:StorefrontItem[]}){
 const [active,setActive]=useState(0);
 const [paused,setPaused]=useState(false);
 const [dots,setDots]=useState<HTMLElement|null>(null);
 const touch=useRef<{x:number;y:number}|null>(null);
 const count=products.length;
 useEffect(()=>{
  setDots(document.getElementById("stageDots"));
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)setPaused(true);
 },[]);
 useEffect(()=>{
  if(!dots||paused||count<2)return;
  const id=window.setInterval(()=>setActive(a=>(a+1)%count),5500);
  return()=>clearInterval(id);
 },[dots,paused,count,active]);
 useEffect(()=>{
  const item=products[active%count];
  if(!dots||!item)return;
  const picture=item.cutout||item.image;
  let cancelled=false;
  const show=()=>{
   if(cancelled)return;
   const text=(id:string,value:string)=>{const el=document.getElementById(id);if(el)el.textContent=value};
   document.querySelectorAll<HTMLImageElement>("#stageDeck .wt-stage-fallback img,#inspectPhoto").forEach(photo=>{
    if(photo.getAttribute("src")!==picture)photo.src=picture;
    photo.alt=item.name;
   });
   text("stageWord",item.category.toUpperCase());
   text("stageName",item.name);
   text("stageOrigin",heroOriginLabel(item));
   text("stagePrice",heroPriceLabel(item));
   text("stageCounter",String(active+1).padStart(2,"0")+" / "+String(count).padStart(2,"0"));
   text("inspectName",item.name);
   text("inspectFlavor",item.category);
   text("inspectOrigin",heroPriceLabel(item));
  };
  const preload=new Image();
  preload.onload=show;
  // A photo that cannot load leaves the previous product, photo and name together, on screen.
  preload.src=picture;
  const next=products[(active+1)%count];
  if(count>1)new Image().src=next.cutout||next.image;
  return()=>{cancelled=true};
 },[active,products,count,dots]);
 useEffect(()=>{
  const item=products[active%count];
  if(!dots||!item)return;
  const change=(step:number)=>setActive(a=>(a+step+count)%count);
  const open=()=>window.location.assign("/catalog/"+encodeURIComponent(item.slug));
  const pause=document.getElementById("heroPause"),stage=document.getElementById("heroArt");
  const clicks:Array<[HTMLElement|null,()=>void]>=[
   [document.getElementById("heroPrev"),()=>change(-1)],[document.getElementById("heroNext"),()=>change(1)],
   [pause,()=>setPaused(p=>!p)],[document.getElementById("stageShop"),open],[document.getElementById("inspectShop"),open]
  ];
  const onStart=(e:TouchEvent)=>{if(e.touches.length===1)touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY}};
  const onEnd=(e:TouchEvent)=>{
   const from=touch.current;touch.current=null;
   if(!from||!e.changedTouches.length)return;
   const dx=e.changedTouches[0].clientX-from.x,dy=e.changedTouches[0].clientY-from.y;
   if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25)change(dx<0?1:-1);
  };
  clicks.forEach(([el,fn])=>el?.addEventListener("click",fn));
  stage?.addEventListener("touchstart",onStart,{passive:true});
  stage?.addEventListener("touchend",onEnd,{passive:true});
  if(pause)pause.textContent=paused?"Play":"Pause";
  return()=>{
   clicks.forEach(([el,fn])=>el?.removeEventListener("click",fn));
   stage?.removeEventListener("touchstart",onStart);stage?.removeEventListener("touchend",onEnd);
  };
 },[active,products,count,paused,dots]);
 if(!dots||!count)return null;
 return createPortal(products.map((item,index)=><button key={item.id} type="button"
  aria-label={"Show "+item.name} aria-pressed={index===active} onClick={()=>setActive(index)}/>),dots);
}
