import {createHash} from "node:crypto";
import type {Prisma} from "@prisma/client";

/** ProductImage.alt also carries the photo's source, licence and changes (or the "Illustrative image" label).
 * These helpers make sure editing a product never loses that credit.
 */
type Tx=Pick<Prisma.TransactionClient,"productImage"|"storeContent">;
type GalleryImage={id:string;url:string;alt:string|null};

const isPlain=(alt:string|null|undefined,name:string)=>{const text=(alt||"").trim();return !text||text===name;};
/** Caption to store after a save. Only a leading product name follows a rename; everything else is kept. */
export function captionAfterSave(current:string|null|undefined,oldName:string,newName:string):string{
 const text=(current||"").trim();
 if(isPlain(text,oldName))return newName;
 if(oldName&&(text.startsWith(oldName+". ")||text.startsWith(oldName+" product pack photo.")))return newName+text.slice(oldName.length);
 return text;
}
/** Credits of removed pictures are kept as unpublished StoreContent rows, which no public page reads. */
export const removedCreditKey=(url:string)=>"image-credit:"+createHash("sha256").update(url).digest("hex");
async function keepCredit(tx:Tx,image:GalleryImage,name:string){
 if(isPlain(image.alt,name))return;
 const key=removedCreditKey(image.url),draftValue=JSON.stringify({name,alt:image.alt});
 await tx.storeContent.upsert({where:{key},create:{key,draftValue},update:{draftValue}});
}
/** Caption for a picture being added: its earlier credit if it was removed before, otherwise the product name. */
export async function captionForAddedImage(tx:Tx,url:string,name:string):Promise<string>{
 const kept=await tx.storeContent.findUnique({where:{key:removedCreditKey(url)}});
 if(!kept)return name;
 const {name:oldName,alt}=JSON.parse(kept.draftValue) as {name:string;alt:string};
 return captionAfterSave(alt,oldName,name);
}
/** Save the editor's picture order: reuse existing records with their credits, and remove only pictures taken out in the editor. */
export async function saveGallery(
 tx:Tx,
 {productId,oldName,newName,existing,gallery}:{productId:string;oldName:string;newName:string;existing:GalleryImage[];gallery:string[]}
):Promise<void>{
 for(let i=0;i<gallery.length;i++){
  const prior=existing.find(x=>x.url===gallery[i]);
  if(prior){
   const alt=captionAfterSave(prior.alt,oldName,newName);
   await tx.productImage.update({where:{id:prior.id},data:alt===prior.alt?{sortOrder:i}:{sortOrder:i,alt}});
  }else await tx.productImage.create({data:{productId,url:gallery[i],alt:await captionForAddedImage(tx,gallery[i],newName),sortOrder:i}});
 }
 const unwanted=existing.filter(x=>!gallery.includes(x.url));
 for(const image of unwanted)await keepCredit(tx,image,oldName);
 if(unwanted.length)await tx.productImage.deleteMany({where:{id:{in:unwanted.map(x=>x.id)},productId}});
}
