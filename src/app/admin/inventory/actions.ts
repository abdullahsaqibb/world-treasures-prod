"use server";
import {requireAdmin} from "@/auth";
import {db} from "@/lib/db";
import {validateInventoryChange,recordInventoryAdjustment} from "@/lib/inventory-audit";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";

export async function adjustVariantInventory(form:FormData){
 const actor=await requireAdmin();
 const variantId=String(form.get("variantId")||"").trim();
 const raw=String(form.get("newOnHand")||"").trim();
 const reason=String(form.get("reason")||"").trim();
 if(!/^[A-Za-z0-9_-]{5,128}$/.test(variantId)||
    !/^\d{1,8}$/.test(raw))throw new Error("Invalid variant or stock quantity");
 const next=Number(raw);
 if(!actor.user?.email)throw new Error("Account email required for audit");
 const variant=await db.productVariant.findUnique({where:{id:variantId},select:{productId:true,product:{select:{slug:true}}}});
 if(!variant)throw new Error("Inventory variant not found");
 await db.$transaction(async tx=>{
  const inventory=await tx.inventory.findUnique({where:{variantId},select:{onHand:true,reserved:true}});
  if(!inventory)throw new Error("Inventory record missing");
  validateInventoryChange(inventory.onHand,next,inventory.reserved,reason);
  const result=await tx.inventory.updateMany({
   where:{variantId,onHand:inventory.onHand,reserved:{lte:next}},
   data:{onHand:next}
  });
  if(result.count!==1)throw new Error("Stock changed concurrently; reload and retry");
  await recordInventoryAdjustment(tx,{variantId,actorEmail:actor.user!.email!,reason,
   before:inventory.onHand,after:next,reserved:inventory.reserved});
 });
 for(const path of ["/admin","/admin/inventory","/admin/products","/admin/products/"+variant.productId,
  "/catalog","/catalog/"+variant.product.slug,"/"])revalidatePath(path);
 redirect("/admin/inventory?result=updated");
}
