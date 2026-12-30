import {createHash} from "node:crypto";
import {normalizeReservationLines,type ReservationLine} from "./order-inventory";
import {normalizedCustomerEmail} from "./customer-auth-tokens";
import type {CheckoutDeliveryMethod} from "./checkout-preflight";

/** Pure validation of what a browser sends. Prices in it are never used to charge. */
export type OrderRequest={
 key:string;lines:ReservationLine[];service:CheckoutDeliveryMethod;cityId:string;lockerId?:string;
 name:string;email:string;phone:string;line1:string;line2:string;postalCode:string;
 expectedTotalCents:number;
};
export type CheckoutRejection="INVALID_DETAILS"|"DELIVERY_UNAVAILABLE"|"PRODUCT_UNAVAILABLE"|"TOTAL_CHANGED";
/** The message is written for the shopper and is safe to show. */
export class CheckoutRejected extends Error{
 constructor(readonly code:CheckoutRejection,message:string){super(message);this.name="CheckoutRejected";}
}
const invalid=(message:string)=>new CheckoutRejected("INVALID_DETAILS",message);
function text(value:unknown,max:number,message:string,min=1){
 const clean=typeof value==="string"?value.replace(/[\u0000-\u001f\u007f]+/g," ").replace(/\s+/g," ").trim():"";
 if(clean.length<min||clean.length>max)throw invalid(message);
 return clean;
}
/** South African numbers only; stored as +27 followed by nine digits. */
export function normalizeSouthAfricanPhone(value:unknown){
 const digits=typeof value==="string"&&value.length<=30?value.replace(/[\s().-]/g,""):"";
 const match=/^(?:\+27|0027|27|0)([1-9]\d{8})$/.exec(digits);
 if(!match)throw invalid("Enter a South African phone number, for example 082 123 4567.");
 return "+27"+match[1];
}
export function parseOrderRequest(input:unknown):OrderRequest{
 if(!input||typeof input!=="object"||Array.isArray(input))throw invalid("Check your order details and try again.");
 const body=input as Record<string,unknown>;
 if(typeof body.key!=="string"||!/^[A-Za-z0-9-]{20,64}$/.test(body.key))throw invalid("Refresh the page and try again.");
 if(body.service!=="DOOR_TO_DOOR"&&body.service!=="LOCKER_TO_LOCKER")throw invalid("Choose how to receive your order.");
 let lines:ReservationLine[];
 try{lines=normalizeReservationLines(body.lines as ReservationLine[]);}catch{throw invalid("Your bag is empty or has an invalid quantity.");}
 let email:string;
 try{email=normalizedCustomerEmail(typeof body.email==="string"?body.email:"");}catch{throw invalid("Enter a valid email address.");}
 const door=body.service==="DOOR_TO_DOOR";
 if(!Number.isSafeInteger(body.expectedTotalCents)||Number(body.expectedTotalCents)<1)throw invalid("Wait for the delivery fee, then try again.");
 const postalCode=door?text(body.postalCode,4,"Enter a four-digit postal code."):"";
 if(door&&!/^\d{4}$/.test(postalCode))throw invalid("Enter a four-digit postal code.");
 return {
  key:body.key,lines,service:body.service,email,
  cityId:text(body.cityId,128,"Choose a delivery city."),
  ...(door?{}:{lockerId:text(body.lockerId,128,"Choose a collection locker.")}),
  name:text(body.name,120,"Enter your full name.",2),
  phone:normalizeSouthAfricanPhone(body.phone),
  line1:door?text(body.line1,200,"Enter your street address.",4):"",
  line2:door&&body.line2?text(body.line2,200,"The apartment or unit is too long.",0):"",
  postalCode,expectedTotalCents:Number(body.expectedTotalCents)
 };
}
/**
 * The order's id and number come from the browser's one-time key plus what was
 * ordered, so sending the same request twice can only ever make one order.
 */
export function orderIdentity(request:OrderRequest,now=new Date()){
 const {expectedTotalCents:_ignored,...content}=request;
 const hash=createHash("sha256").update("wt-order\0"+JSON.stringify(content)).digest("hex");
 const letters="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
 const suffix=Array.from({length:8},(_,i)=>letters[parseInt(hash.slice(40+i*2,42+i*2),16)%letters.length]).join("");
 return {id:"ord_"+hash.slice(0,32),orderNumber:"WT-"+now.toISOString().slice(2,10).replaceAll("-","")+"-"+suffix};
}
