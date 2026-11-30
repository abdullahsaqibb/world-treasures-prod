"use server";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import {recordInventoryAdjustment} from "@/lib/inventory-audit";

/** Guard stock against concurrent reservations inside the SQL UPDATE itself.
 * A failed write aborts the enclosing transaction so price/catalog changes roll back too.
 */
async function updateInventoryWithoutDroppingReservations(
 tx:Prisma.TransactionClient,variantId:string,onHand:number,actorEmail:string
){
 const original=await tx.inventory.findUnique({where:{variantId},select:{onHand:true,reserved:true}});
 if(original){
  const updated=await tx.inventory.updateMany({
   where:{variantId,onHand:original.onHand,reserved:{lte:onHand}},
   data:{onHand}
  });
  if(updated.count!==1)throw new Error("Stock changed or is below reserved units; reload the product");
  await recordInventoryAdjustment(tx,{
   variantId,actorEmail,reason:"Product editor stock correction",
   before:original.onHand,after:onHand,reserved:original.reserved
  });
  return;
 }
 await tx.inventory.create({data:{variantId,onHand,reserved:0}});
 if(onHand>0)await recordInventoryAdjustment(tx,{
  variantId,actorEmail,reason:"Product editor initial stock entry",
  before:0,after:onHand,reserved:0
 });
}

import { requireAdmin } from "@/auth";
import {galleryFromForm} from "@/lib/catalog-images";
import { revalidatePath } from "next/cache";
import {parseDeliveryService,isNewDeliveryMethod} from "@/lib/delivery-services";
import { money,qty,clean,optionalText,slugify,imagePath,checkAvailableStock,checkPublishEligibility } from "@/lib/catalog-validation";

export async function saveProduct(form:FormData){
 const admin=await requireAdmin();
 const productId=clean(form.get("productId"),128);
 const name=clean(form.get("name"));
 const priceCents=money(form.get("priceZar"));
 const stock=qty(form.get("stock"));
 const product=await db.product.findUnique({where:{id:productId},include:{variants:{include:{inventory:true},take:1}}});
 if(!product||!product.variants[0])throw new Error("Unknown product");
 const variant=product.variants[0];
 checkAvailableStock(stock,variant.inventory?.reserved??0);
 await db.$transaction(async tx=>{
  // Check again within the transaction to avoid silently reducing stock beneath reservations.
  await tx.product.update({where:{id:productId},data:{name}});
  await tx.productVariant.update({where:{id:variant.id},data:{priceCents}});
  await updateInventoryWithoutDroppingReservations(tx,variant.id,stock,admin.user?.email||"");
 });
 revalidatePath("/admin/products");
}
export async function saveDeliveryCity(form:FormData){
 await requireAdmin();
 const name=clean(form.get("city"),100);
 const province=clean(form.get("province"),100);
 const normalizedName=name.toLocaleLowerCase("en-ZA").replace(/\s+/g," ");
 const feeCents=money(form.get("feeZar"));
 const active=form.get("active")==="on";
 const city=await db.city.upsert({where:{province_normalizedName:{province,normalizedName}},create:{name,province,normalizedName,active,aliases:[]},update:{name,active}});
 const old=await db.shippingRate.findFirst({where:{cityId:city.id,service:"STANDARD",courier:null},orderBy:{createdAt:"desc"}});
 if(old){await db.shippingRate.update({where:{id:old.id},data:{feeCents,active}});}
 else{await db.shippingRate.create({data:{cityId:city.id,feeCents,active,service:"STANDARD"}});}
 revalidatePath("/admin/delivery");revalidatePath("/admin/readiness");
}
/** Separate rate books for local driver delivery and intercity courier shipping. */
export async function saveDeliveryService(form:FormData){
 await requireAdmin();
 const name=clean(form.get("city"),100);
 const province=clean(form.get("province"),100);
 const service=parseDeliveryService(form.get("service"));
 const courier=optionalText(form.get("courier"),100).trim();
 const normalizedName=name.toLocaleLowerCase("en-ZA").replace(/\s+/g," ");
 const feeCents=money(form.get("feeZar"));
 const publish=form.get("active")==="on";
 if(service==="LOCAL"&&publish)throw new Error("Local delivery requires verified address-distance checking before publication");
 if(isNewDeliveryMethod(service)&&publish&&!courier)throw new Error("Name the contracted courier before publishing a rate");
 await db.$transaction(async tx=>{
  const city=await tx.city.upsert({
   where:{province_normalizedName:{province,normalizedName}},
   create:{name,province,normalizedName,active:publish,aliases:[]},
   update:{name}
  });
  if(service==="LOCKER_TO_LOCKER"&&publish){
   const approved=await tx.deliveryLocker.count({where:{cityId:city.id,courier,active:true}});
   if(approved===0)throw new Error("Publish at least one approved locker for this courier and city first");
  }
  const existing=await tx.shippingRate.findFirst({where:{cityId:city.id,service,courier:isNewDeliveryMethod(service)?courier:null},orderBy:{createdAt:"desc"}});
  if(existing)await tx.shippingRate.update({where:{id:existing.id},data:{feeCents,active:publish}});
  else await tx.shippingRate.create({data:{cityId:city.id,service,feeCents,active:publish,courier:isNewDeliveryMethod(service)?courier:null}});
  if(publish)await tx.city.update({where:{id:city.id},data:{active:true}});
 });
 revalidatePath("/admin/delivery");revalidatePath("/admin/readiness");
}
export async function updateDeliveryRate(form:FormData){
 await requireAdmin();
 const rateId=clean(form.get("rateId"),128);
 const feeCents=money(form.get("feeZar"));
 const active=form.get("active")==="on";
 await db.$transaction(async tx=>{
  const rate=await tx.shippingRate.findUnique({where:{id:rateId},select:{cityId:true,service:true,courier:true}});
  if(!rate)throw new Error("Invalid delivery rate");
  if(active&&rate.service==="LOCAL")throw new Error("Local delivery requires verified address-distance checking before publication");
  if(active&&isNewDeliveryMethod(rate.service)&&!rate.courier)throw new Error("Courier must be confirmed before publishing");
  if(active&&rate.service==="LOCKER_TO_LOCKER"&&await tx.deliveryLocker.count({where:{cityId:rate.cityId,courier:rate.courier!,active:true}})===0)throw new Error("Publish a confirmed locker location for this courier first");
  await tx.shippingRate.update({where:{id:rateId},data:{feeCents,active}});
  // A draft city remains hidden until its first rate is explicitly enabled.
  // Enabling a previously drafted rate must also enable the parent city.
  if(active)await tx.city.update({where:{id:rate.cityId},data:{active:true}});
 });
 revalidatePath("/admin/delivery");revalidatePath("/admin/readiness");
}

export async function createCatalogProduct(form:FormData){
 await requireAdmin();
 const name=clean(form.get("name"),150);
 const slug=slugify(optionalText(form.get("slug"),150)||name);
 if(!slug)throw new Error("Please provide a valid product URL slug");
 const categoryId=clean(form.get("categoryId"),128);
 const sku=(optionalText(form.get("sku"),100)||"WT-"+slug).toUpperCase();
 if(!/^[A-Z0-9][A-Z0-9._-]*$/.test(sku))throw new Error("SKU may contain letters, numbers, dots, dashes and underscores");
 const priceCents=money(form.get("priceZar"));
 const stock=qty(form.get("stock"));
 const description=optionalText(form.get("description"),3000);
 const image=imagePath(optionalText(form.get("image"),1200));
 const gallery=galleryFromForm(form);
 const weight=optionalText(form.get("weightGrams"),12);
 const weightGrams=weight?qty(weight):null;
 const category=await db.category.findUnique({where:{id:categoryId}});
 if(!category)throw new Error("Choose a valid category");
 const id=crypto.randomUUID();
 await db.$transaction(async tx=>{
  await tx.product.create({data:{id,name,slug,description,categoryId,status:"DRAFT",verified:false}});
  for(let i=0;i<gallery.length;i++)await tx.productImage.create({data:{productId:id,url:gallery[i],alt:name,sortOrder:i}});
  const variant=await tx.productVariant.create({data:{productId:id,sku,label:"Standard",priceCents,weightGrams}});
  await tx.inventory.create({data:{variantId:variant.id,onHand:stock,reserved:0}});
 });
 revalidatePath("/admin/products");revalidatePath("/admin");
 return id;
}
export async function updateCatalogProduct(form:FormData){
 const admin=await requireAdmin();
 const id=clean(form.get("productId"),128);
 const name=clean(form.get("name"),150);
 const slug=slugify(clean(form.get("slug"),150));
 if(!slug)throw new Error("Please provide a valid product URL slug");
 const categoryId=clean(form.get("categoryId"),128);
 const priceCents=money(form.get("priceZar"));
 const stock=qty(form.get("stock"));
 const description=optionalText(form.get("description"),3000);
 const image=imagePath(optionalText(form.get("image"),1200));
 const gallery=galleryFromForm(form);
 const weight=optionalText(form.get("weightGrams"),12);
 const weightGrams=weight?qty(weight):null;
 const sku=clean(form.get("sku"),100).toUpperCase();
 if(!/^[A-Z0-9][A-Z0-9._-]*$/.test(sku))throw new Error("SKU may contain letters, numbers, dots, dashes and underscores");
 const status=form.get("status")==="ACTIVE"?"ACTIVE":form.get("status")==="ARCHIVED"?"ARCHIVED":"DRAFT";
 const verified=form.get("verified")==="on";
 const existing=await db.product.findUnique({where:{id},include:{variants:{include:{inventory:true},orderBy:{id:"asc"}},images:{orderBy:{sortOrder:"asc"}}}});
 if(!existing?.variants[0])throw new Error("Product not found");
 const variant=existing.variants[0];
 checkAvailableStock(stock,variant.inventory?.reserved??0);
 if(!await db.category.findUnique({where:{id:categoryId}}))throw new Error("Choose a valid category");
 if(status==="ACTIVE")checkPublishEligibility({
  verified,name,description,images:gallery,
  variants:existing.variants.map(v=>({
   sku:v.id===variant.id?sku:v.sku,
   priceCents:v.id===variant.id?priceCents:v.priceCents,
   onHand:v.id===variant.id?stock:v.inventory?.onHand??0,
   reserved:v.inventory?.reserved??0
  }))
 });
 await db.$transaction(async tx=>{
  await tx.product.update({where:{id},data:{name,slug,description,categoryId,status,verified}});
  await tx.productVariant.update({where:{id:variant.id},data:{sku,priceCents,weightGrams}});
  await updateInventoryWithoutDroppingReservations(tx,variant.id,stock,admin.user?.email||"");
  // Reuse existing gallery records whenever possible; remove only URLs explicitly removed in the editor.
  for(let i=0;i<gallery.length;i++){
   const prior=existing.images.find(x=>x.url===gallery[i]);
   if(prior)await tx.productImage.update({where:{id:prior.id},data:{sortOrder:i,alt:name}});
   else await tx.productImage.create({data:{productId:id,url:gallery[i],alt:name,sortOrder:i}});
  }
  const unwanted=existing.images.filter(x=>!gallery.includes(x.url)).map(x=>x.id);
  if(unwanted.length)await tx.productImage.deleteMany({where:{id:{in:unwanted},productId:id}});
 });
 revalidatePath("/admin");revalidatePath("/admin/products");revalidatePath("/admin/products/"+encodeURIComponent(id));revalidatePath("/catalog");revalidatePath("/catalog/"+encodeURIComponent(slug));revalidatePath("/");
}

export async function createCategory(form:FormData){
 await requireAdmin();
 const name=clean(form.get("name"),90);
 const slug=slugify(optionalText(form.get("slug"),90)||name);
 if(!slug)throw new Error("Invalid category slug");
 await db.category.create({data:{name,slug}});
 revalidatePath("/admin/categories");revalidatePath("/admin/products/new");revalidatePath("/admin/products");
}
export async function renameCategory(form:FormData){
 await requireAdmin();
 const id=clean(form.get("categoryId"),128);
 const name=clean(form.get("name"),90);
 await db.category.update({where:{id},data:{name}});
 revalidatePath("/admin/categories");revalidatePath("/admin/products");
}

export async function saveStorefrontCopy(form:FormData){
 await requireAdmin();
 const {copyFields}=await import("@/lib/storefront-copy");
 const intent=form.get("intent")==="publish"?"publish":"draft";
 await db.$transaction(async tx=>{
  for(const field of copyFields){
   const text=optionalText(form.get(field.key),500);
   if(!text)throw new Error("Content cannot be empty: "+field.label);
   const existing=await tx.storeContent.findUnique({where:{key:field.key}});
   if(existing)await tx.storeContent.update({where:{key:field.key},data:{draftValue:text,...(intent==="publish"?{publishedValue:text}:{})}});
   else await tx.storeContent.create({data:{key:field.key,draftValue:text,publishedValue:intent==="publish"?text:null}});
  }
 });
 revalidatePath("/admin/storefront");revalidatePath("/");
}

/** Form actions that return client-safe, actionable feedback instead of generic 500 pages. */
export type CatalogFormState={ok:boolean;message:string;productId?:string};
function catalogError(error:unknown):string{
 const e=error as {code?:string;message?:string;meta?:{target?:string[]}};
 if(e?.code==="P2002"){
  const target=(e.meta?.target??[]).join(" ").toLowerCase();
  if(target.includes("sku"))return "This SKU is already used by another item. Enter a different product code.";
  if(target.includes("slug"))return "This product URL is already used. Try a different handle.";
  return "A product already uses one of these identifiers. Check the SKU or URL.";
 }
 const message=e?.message??"";
 const allowedPrefixes=["Enter ","Invalid ","Stock ","Choose ","Please ","Product ","SKU ","Amount ","Image ","Text ","Unknown "];
 if(allowedPrefixes.some(prefix=>message.startsWith(prefix)))return message;
 return "We couldn't save your changes. Please try again. If this continues, contact the store administrator.";
}
export async function createCatalogProductState(_previous:CatalogFormState,form:FormData):Promise<CatalogFormState>{
 try {
  const id=await createCatalogProduct(form);
  return {ok:true,message:"Your draft product was created successfully.",productId:id};
 }catch(error){return {ok:false,message:catalogError(error)};}
}
export async function updateCatalogProductState(_previous:CatalogFormState,form:FormData):Promise<CatalogFormState>{
 try {
  await updateCatalogProduct(form);
  return {ok:true,message:"Product changes saved successfully."};
 }catch(error){return {ok:false,message:catalogError(error)};}
}

/** Manage named locker destinations without exposing unverified pickup sites. */
export async function createDeliveryLocker(form:FormData){
 await requireAdmin();
 const cityId=clean(form.get("cityId"),128);
 const courier=clean(form.get("courier"),100);
 const name=clean(form.get("name"),120);
 const address=clean(form.get("address"),250);
 const externalCode=optionalText(form.get("externalCode"),100).trim()||null;
 const active=form.get("active")==="on";
 const city=await db.city.findUnique({where:{id:cityId}});
 if(!city)throw new Error("Choose a configured delivery city");
 await db.deliveryLocker.create({data:{cityId,courier,name,address,externalCode,active}});
 revalidatePath("/admin/delivery");revalidatePath("/api/shipping/lockers");
}
export async function setDeliveryLockerActive(form:FormData){
 await requireAdmin();
 const id=clean(form.get("lockerId"),128);
 const active=form.get("active")==="on";
 await db.deliveryLocker.update({where:{id},data:{active}});
 revalidatePath("/admin/delivery");revalidatePath("/api/shipping/lockers");
}
