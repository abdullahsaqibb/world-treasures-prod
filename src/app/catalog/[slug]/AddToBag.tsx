"use client";
import {useState} from "react";
import Link from "next/link";

/** Adds to the same saved bag the homepage uses (CartExperience). */
export default function AddToBag({variantId,name,stock}:{variantId:string;name:string;stock:number}){
 const [message,setMessage]=useState("");
 function add(){
  try{
   const saved=JSON.parse(localStorage.getItem("wt-cart-v1")||"{}") as unknown;
   const cart:Record<string,unknown>=saved&&typeof saved==="object"&&!Array.isArray(saved)?{...saved}:{};
   const current=Number.isInteger(cart[variantId])?Number(cart[variantId]):0;
   const limit=Math.min(99,stock);
   if(current>=limit){setMessage("Your bag already has all we can offer.");return;}
   cart[variantId]=current+1;
   localStorage.setItem("wt-cart-v1",JSON.stringify(cart));
   setMessage(current+1+" in your bag.");
  }catch{setMessage("Your browser blocked the bag. Please allow site storage.");}
 }
 return <div className="wt-add-to-bag">
  <button type="button" onClick={add} disabled={stock<1} aria-label={"Add "+name+" to your bag"}>{stock<1?"Out of stock":"Add to bag"}</button>
  <span role="status">{message}{message.endsWith("in your bag.")&&<> <Link href="/#bag">Open bag</Link></>}</span>
 </div>;
}
