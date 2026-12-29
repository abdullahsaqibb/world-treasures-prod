import {isIllustrativeImage} from "./image-attribution";
import type {StorefrontItem} from "./storefront-products";
import previewSample from "@/data/homepage-preview-sample.json";

/**
 * Browse-only products shown on the home page: 16 of the 17 that passed every content check in the
 * readiness audit of 2026-12-29 (identity, barcode, photo and its rights, description, category, pack size,
 * price, clean name, no duplicate). Left out: wt26-0773 Mike & Ike Tropical Typhoon 0.78 oz, because its photo
 * shows the 5 oz (141 g) box. Add it back once the photo shows the right pack. They are NOT stock-checked, so they are never orderable and stay verified=false.
 * The order is the display order; the banner uses the first ones.
 */
export const homepageShowcaseIds=[
 "wt26-1356","wt26-0911","wt26-1252","wt26-1327","wt26-0396","wt26-0618","wt26-0753",
 "wt26-0704","wt26-0515","wt26-1280","wt26-0607","wt26-1340","wt26-0859","wt26-1282",
 "wt26-0398","wt26-1293"
] as const;

/**
 * Background-free copies for the banner (public/products/hero/<id>.webp), with the photo each was made from.
 * If a product's photo is replaced, its old cut-out stops being used until a new one is made.
 */
const cutoutSource:Record<string,string>={
 "wt26-1356":"src-row-1311-f975e106503d","wt26-0911":"src-row-0967-b3c094f50b9b","wt26-1252":"src-row-0032-b31725cb59ee",
 "wt26-1327":"src-row-1179-b8b41b5e321e","wt26-0396":"src-row-0423-e13f3775d58e","wt26-0618":"src-row-0652-05814e9d35ce",
 "wt26-0753":"src-row-0791-3136a538058f"
};
export type ShowcaseItem=StorefrontItem&{browseOnly:true;imageAlt:string|null;categorySlug:string;addedAt:number};
type ShowcaseRow={
 id:string;name:string;slug:string;status:string;createdAt:Date;category:{name:string;slug:string};
 images:Array<{url:string;alt?:string|null}>;variants:Array<{priceCents:number}>;
};
/** Name, photo, price and link always come from the same product row. A product that was unpublished, or lost its photo or price, drops out. */
export function toShowcaseItems(rows:ShowcaseRow[]):ShowcaseItem[]{
 const byId=new Map(rows.map(row=>[row.id,row]));
 return homepageShowcaseIds.flatMap(id=>{
  const p=byId.get(id),image=p?.images[0],priceCents=p?.variants[0]?.priceCents??0;
  if(!p||p.status!=="ACTIVE"||p.slug!==id||!image?.url.startsWith("https://")||!Number.isSafeInteger(priceCents)||priceCents<=0)return [];
  return [{id:p.id,slug:p.slug,name:p.name,category:p.category.name,categorySlug:p.category.slug,image:image.url,priceCents,
   stock:0,browseOnly:true as const,imageAlt:image.alt??null,addedAt:p.createdAt.getTime(),...(cutoutSource[id]&&image.url.includes(cutoutSource[id])?{cutout:`/products/hero/${id}.webp`}:{}),...(isIllustrativeImage(image.alt)?{illustrative:true}:{})}];
 });
}
/**
 * Vercel previews read an isolated test database that holds only old prototypes. So that a preview shows the page as
 * shoppers would see it, it may use a saved copy (2026-12-29) of these products. Never used in production or locally.
 */
export function getPreviewShowcase(environment=process.env.VERCEL_ENV):ShowcaseItem[]{
 if(environment!=="preview")return [];
 return toShowcaseItems(previewSample.map(row=>({...row,createdAt:new Date(row.createdAt)})));
}
export async function getHomepageShowcase():Promise<ShowcaseItem[]>{
 const {db}=await import("./db");
 return toShowcaseItems(await db.product.findMany({
  where:{id:{in:[...homepageShowcaseIds]},status:"ACTIVE"},
  include:{category:true,images:{orderBy:{sortOrder:"asc"},take:1},variants:{orderBy:{id:"asc"},take:1}}
 }));
}
