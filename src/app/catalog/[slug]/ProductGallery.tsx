"use client";
import {useState} from "react";
type GalleryImage={id:string;url:string;alt:string};
export default function ProductGallery({images,productName,category="pantry"}:{images:GalleryImage[];productName:string;category?:string}){
 const [selected,setSelected]=useState(0);
 const [failed,setFailed]=useState(false);
 if(!images.length){const marker:Record<string,string>={drinks:"🥤",chocolate:"🍫",sweets:"🍬",chips:"🥔",biscuits:"🍪",pantry:"✨"};return <div className="wt-catalog-detail-main"><div className={"wt-pending-art wt-pending-"+category}><span aria-hidden="true">{marker[category]||"✨"}</span><strong>{productName}</strong><small>Exact product photograph is being reviewed</small></div></div>;}
 const active=images[Math.min(selected,images.length-1)];
 return <div><div className="wt-catalog-detail-main">{failed?<span>Image unavailable</span>:<img src={active.url} alt={active.alt||productName} onError={()=>setFailed(true)}/>}</div>
 {images.length>1&&<div className="wt-catalog-thumbnails" aria-label="Product photos">{images.map((img,i)=><button type="button" className="wt-catalog-thumbnail" key={img.id} onClick={()=>{setSelected(i);setFailed(false)}} aria-pressed={i===selected} aria-label={`View photo ${i+1} of ${images.length} for ${productName}`}><img src={img.url} alt="" loading="lazy"/></button>)}</div>}</div>;
}
