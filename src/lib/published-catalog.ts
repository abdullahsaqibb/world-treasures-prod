import {db} from "@/lib/db";
import {publicProductWhere} from "@/lib/product-visibility";

/** Public reads are intentionally restricted to both verified and published records. */
export {publicProductWhere} from "@/lib/product-visibility";

export async function getPublishedProducts(){
 return db.product.findMany({
  where:publicProductWhere,
  orderBy:[{updatedAt:"desc"}],
  include:{
   category:true,
   images:{orderBy:{sortOrder:"asc"}},
   variants:{orderBy:{id:"asc"},include:{inventory:true}}
  }
 });
}
export async function getPublishedProduct(slug:string){
 return db.product.findFirst({
  where:{...publicProductWhere,slug},
  include:{
   category:true,
   images:{orderBy:{sortOrder:"asc"}},
   variants:{orderBy:{id:"asc"},include:{inventory:true}}
  }
 });
}
/**
 * Public, non-orderable imported listing with unverified content. These are
 * deliberately excluded from getPublishedProducts (home hero/cart/orders)
 * and from the search-engine sitemap until photographed and verified.
 */
export async function getPublicImportedProduct(slug:string){
 if(!/^wt26-\\d{4}$/.test(slug))return null;
 return db.product.findFirst({
  where:{id:slug,slug,status:"ACTIVE",verified:false},
  include:{category:true,images:{orderBy:{sortOrder:"asc"}},
   variants:{orderBy:{id:"asc"},include:{inventory:true}}}
 });
}
export function zar(cents:number){
 return new Intl.NumberFormat("en-ZA",{currency:"ZAR",style:"currency"}).format(cents/100);
}
