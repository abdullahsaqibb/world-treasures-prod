import type {Prisma} from "@prisma/client";
export function validateInventoryChange(before:number,after:number,reserved:number,reason:string){
 if(!Number.isSafeInteger(before)||before<0||!Number.isSafeInteger(after)||after<0||after>10000000
    ||!Number.isSafeInteger(reserved)||reserved<0||after<reserved)
  throw new Error("Stock cannot be negative or lower than reserved units");
 const note=reason.trim();
 if(note.length<5||note.length>250)throw new Error("Provide an inventory adjustment reason (5–250 characters)");
 return {delta:after-before,reason:note};
}
export async function recordInventoryAdjustment(tx:Prisma.TransactionClient,
 params:{variantId:string;actorEmail:string;reason:string;before:number;after:number;reserved:number}){
 const {delta,reason}=validateInventoryChange(params.before,params.after,params.reserved,params.reason);
 if(delta===0)return;
 if(!params.actorEmail||params.actorEmail.length>254)throw new Error("Missing authenticated stock editor");
 await tx.inventoryAdjustment.create({data:{
  variantId:params.variantId,actorEmail:params.actorEmail,reason,
  beforeOnHand:params.before,afterOnHand:params.after,delta
 }});
}
