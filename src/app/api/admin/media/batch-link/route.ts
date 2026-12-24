import {requireAdmin} from "@/auth";
import {db} from "@/lib/db";
import {captionForAddedImage} from "@/lib/product-gallery";
import {NextRequest,NextResponse} from "next/server";
import {revalidatePath} from "next/cache";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const MAX_BATCH=10;
const ROOT="world-treasures/product-images/";
const ID_PATTERN=/^wt26-\d{4}$/;
const PUBLIC_ID_PATTERN=/^world-treasures\/product-images\/[0-9a-f-]{36}$/;
type Entry={productId:string;publicId:string};
type CloudinaryAsset={public_id?:string;secure_url?:string;bytes?:number;format?:string;resource_type?:string;type?:string};
const FORMATS=new Set(["jpg","jpeg","png","webp","avif"]);

function reply(body:unknown,status=200){
 return NextResponse.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
function credentials(){
 const cloud=process.env.CLOUDINARY_CLOUD_NAME?.trim();
 const key=process.env.CLOUDINARY_API_KEY?.trim();
 const secret=process.env.CLOUDINARY_API_SECRET?.trim();
 if(!cloud||!key||!secret||!/^[a-zA-Z0-9_-]+$/.test(cloud)||!/^[0-9]+$/.test(key))return null;
 return {cloud,key,secret};
}
async function verifiedAsset(publicId:string,c:{cloud:string;key:string;secret:string}):Promise<string>{
 const path=publicId.split("/").map(encodeURIComponent).join("/");
 const response=await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/resources/image/upload/${path}`,{
  cache:"no-store",
  headers:{Authorization:"Basic "+Buffer.from(c.key+":"+c.secret).toString("base64")},
  signal:AbortSignal.timeout(12000)
 });
 if(!response.ok)throw new Error("Cloudinary rejected or could not verify "+publicId);
 const asset=await response.json() as CloudinaryAsset;
 if(asset.public_id!==publicId||asset.resource_type!=="image"||asset.type!=="upload"||
  !FORMATS.has((asset.format??"").toLowerCase())||typeof asset.bytes!=="number"||
  asset.bytes<=0||asset.bytes>8*1024*1024)throw new Error("Image fails media rules: "+publicId);
 let url:URL;
 try{url=new URL(asset.secure_url??"");}catch{throw new Error("Invalid Cloudinary URL");}
 if(url.protocol!=="https:"||url.hostname!=="res.cloudinary.com"||
   !url.pathname.startsWith("/"+c.cloud+"/image/upload/"))throw new Error("Unexpected image origin");
 return url.toString();
}
/** Link already-uploaded, Cloudinary-verified assets to draft WT26 products.
 * Explicit apply=true is required; omission performs a dry-run.
 * This endpoint cannot upload local files or approve/verify product packaging.
 */
export async function POST(req:NextRequest){
 try{await requireAdmin();}catch{return reply({error:"Unauthorized"},401);}
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Invalid request origin"},403);
 if(Number(req.headers.get("content-length")||0)>10000)return reply({error:"Request too large"},413);
 const c=credentials();
 if(!c)return reply({error:"Cloudinary is not configured"},503);
 let body:unknown;
 try{body=await req.json();}catch{return reply({error:"Invalid JSON"},400);}
 if(!body||typeof body!=="object"||Array.isArray(body))return reply({error:"Invalid body"},400);
 const data=body as {items?:unknown;apply?:unknown};
 if(!Array.isArray(data.items)||data.items.length===0||data.items.length>MAX_BATCH)
  return reply({error:"Supply 1 to 10 product/image pairs"},400);
 if(data.apply!==undefined&&typeof data.apply!=="boolean")return reply({error:"apply must be boolean"},400);
 const items:Entry[]=[];
 for(const v of data.items){
  if(!v||typeof v!=="object"||Array.isArray(v))return reply({error:"Invalid item"},400);
  const entry=v as Record<string,unknown>;
  if(typeof entry.productId!=="string"||!ID_PATTERN.test(entry.productId)||
   typeof entry.publicId!=="string"||!PUBLIC_ID_PATTERN.test(entry.publicId))
   return reply({error:"Expected WT26 product ID and authorized Cloudinary public ID"},400);
  items.push({productId:entry.productId,publicId:entry.publicId});
 }
 if(new Set(items.map(x=>x.productId)).size!==items.length||
    new Set(items.map(x=>x.publicId)).size!==items.length)
  return reply({error:"Duplicate product IDs or image IDs in batch"},400);
 try{
  const products=await db.product.findMany({
   where:{id:{in:items.map(x=>x.productId)},status:"DRAFT",verified:false},
   select:{id:true,name:true,images:{select:{url:true}}}
  });
  if(products.length!==items.length)return reply({error:"All batch products must exist as unverified drafts"},409);
  const productById=new Map(products.map(p=>[p.id,p]));
  const resolved=[] as Array<{productId:string;publicId:string;url:string;name:string;alreadyLinked:boolean}>;
  for(const item of items){
   const product=productById.get(item.productId)!;
   const url=await verifiedAsset(item.publicId,c);
   if(product.images.length>=8&&!product.images.some(img=>img.url===url))
    return reply({error:"Image gallery is full for "+item.productId},409);
   resolved.push({...item,url,name:product.name,alreadyLinked:product.images.some(img=>img.url===url)});
  }
  if(data.apply!==true)return reply({dryRun:true,ready:resolved.length,items:resolved});
  const result=await db.$transaction(async tx=>{
   const output=[] as Array<{productId:string;linked:boolean}>;
   for(const item of resolved){
    // Recheck draft state and gallery capacity inside the transaction.
    const product=await tx.product.findUnique({where:{id:item.productId},
      select:{status:true,verified:true,images:{select:{url:true}}}});
    if(!product||product.status!=="DRAFT"||product.verified)
     throw new Error("Product status changed: "+item.productId);
    if(product.images.some(img=>img.url===item.url)){
     output.push({productId:item.productId,linked:false});continue;
    }
    if(product.images.length>=8)throw new Error("Gallery became full: "+item.productId);
    await tx.productImage.create({data:{
     productId:item.productId,url:item.url,alt:await captionForAddedImage(tx,item.url,item.name),sortOrder:product.images.length
    }});
    output.push({productId:item.productId,linked:true});
   }
   return output;
  });
  revalidatePath("/admin/products");
  for(const item of result)revalidatePath("/admin/products/"+encodeURIComponent(item.productId));
  return reply({dryRun:false,linked:result.filter(x=>x.linked).length,items:result});
 }catch(e){return reply({error:e instanceof Error?e.message:"Batch link failed"},502);}
}
