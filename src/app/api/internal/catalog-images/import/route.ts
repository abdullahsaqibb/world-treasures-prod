import {NextRequest,NextResponse} from "next/server";
import {createHash,randomUUID,timingSafeEqual} from "node:crypto";
import {db} from "@/lib/db";
import {imageSignatureMatches,MEDIA_MAX_BYTES} from "@/lib/media-policy";
import {revalidatePath} from "next/cache";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;

type Job={id:string;productId:string;barcode:string;sourceUrl:string;license:string;attempts:number};
type CloudResult={public_id?:string;secure_url?:string;resource_type?:string;bytes?:number;format?:string};
const TYPE_BY_EXTENSION:Record<string,string>={jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",avif:"image/avif"};
function response(value:unknown,status=200){return NextResponse.json(value,{status,headers:{"Cache-Control":"no-store"}});}
function cronAllowed(req:NextRequest){
 const secret=process.env.CRON_SECRET||"";
 const actual=req.headers.get("authorization")||"";
 const expected="Bearer "+secret;
 return secret.length>=32&&Buffer.byteLength(actual)===Buffer.byteLength(expected)&&
  timingSafeEqual(Buffer.from(actual),Buffer.from(expected));
}
function validJobId(value:unknown):value is string{return typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);}
const REFERENCE_HOSTS=new Set([
 "exoticers.com","www.worldofsweets.de","www.unicat-candy.de",
 "assets.sainsburys-groceries.co.uk","prithvienterprises.co.in","www.shayonauk.com",
 "i5.walmartimages.com","www.cremashop.eu","static-01.daraz.com.bd","britshop.ca",
 "cdn11.bigcommerce.com","www.artificialfloralsupplies.co.uk","www.irishpartysupplies.ie",
 "mcprod.discountpartysupplies.com.au","imgs.michaels.com",
 "www.candypop.es","cdn.ecommercedns.uk","craftmarket.co.uk",
 "www.struts.co.uk","alpen.com.au","partyplanet.net.au",
 "inflateballoons.com","partimpim.pt","www.javoli.com",
 "www.warsawballoonmakers.com","www.ballongruesse.de","bargainballoons.ca"
]);
const FIXED_BROKEN_SOURCE="https://www.candypop.es/productos/imagenes/img_18693_74a9603ec67d5e3fa5497108b72b10d4_1.jpg";
function inspectSource(job:Job){
 if(!/^[0-9]{8,14}$/.test(job.barcode))throw Error("Product barcode missing");
 const url=new URL(job.sourceUrl);
 if(url.protocol!=="https:"||url.port||url.username||url.password||url.hash||url.toString().length>1300)
  throw Error("Invalid image-source URL");
 if(job.license==="OFF_CC_BY_SA_3_0"){
  if(url.hostname!=="images.openfoodfacts.org"||url.search)throw Error("Not Open Food Facts");
  const m=url.pathname.match(/^\/images\/products\/(\d{3})\/(\d{3})\/(\d{3})\/(\d+)\/front_[a-z]{2}\.\d+\.(?:400|full)\.(jpg|jpeg|png|webp)$/i);
  if(!m||m.slice(1,5).join("")!==job.barcode.padStart(13,"0"))throw Error("Source-image barcode mismatch");
  return {url:url.toString(),mime:TYPE_BY_EXTENSION[m[5].toLowerCase()]};
 }
 if(job.license==="RETAILER_REFERENCE"){
  if(!REFERENCE_HOSTS.has(url.hostname))throw Error("Source host not on approved list");
  const ext=url.pathname.match(/\.(jpe?g|png|webp)$/i)?.[1].toLowerCase();
  if(!ext)throw Error("Image URL must have a supported extension");
  return {url:url.toString(),mime:TYPE_BY_EXTENSION[ext]};
 }
 throw Error("Unknown source policy");
}
async function claim(id?:string):Promise<Job|null>{
 // Atomic claim prevents scheduled and on-demand workers from using the same job twice.
 const rows=await db.$queryRaw<Job[]>`
 WITH candidate AS (
  SELECT id FROM "CatalogImageImportJob"
  WHERE status='PENDING' AND (${id??null}::uuid IS NULL OR id=${id??null}::uuid)
  ORDER BY "createdAt" ASC LIMIT 1 FOR UPDATE SKIP LOCKED
 )
 UPDATE "CatalogImageImportJob" j
 SET status='PROCESSING', attempts=j.attempts+1, "updatedAt"=now()
 FROM candidate WHERE j.id=candidate.id
 RETURNING j.id,j."productId",j.barcode,j."sourceUrl",j.license,j.attempts
 `;
 return rows[0]??null;
}
async function importOne(job:Job){
 let uploaded="";
 try{
  if(!/^wt26-0(?:0\d\d|1[01]\d|120)$/.test(job.productId))throw Error("Outside approved 120-product scope");
  const source=inspectSource(job);
  const product=await db.product.findUnique({
   where:{id:job.productId},
   select:{id:true,slug:true,name:true,verified:true,status:true,images:{select:{id:true,url:true}}}
  });
  if(!product||product.verified||!["DRAFT","ACTIVE"].includes(product.status))throw Error("Product not eligible for import");
  if(product.images.length>0&&!product.images.some(i=>i.url===job.sourceUrl)&&!(job.productId==="wt26-0034"&&product.images.length===1&&product.images[0].url===FIXED_BROKEN_SOURCE))
   throw Error("Different product photo already exists; manual review required");

  const original=await fetch(source.url,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(16000)});
  if(!original.ok)throw Error("Photo source HTTP "+original.status);
  if((original.headers.get("content-type")||"").split(";")[0].trim().toLowerCase()!==source.mime)
   throw Error("Source MIME mismatch");
  if(Number(original.headers.get("content-length")||0)>MEDIA_MAX_BYTES)throw Error("Source image exceeds media limit");
  const bytes=new Uint8Array(await original.arrayBuffer());
  if(bytes.length===0||bytes.length>MEDIA_MAX_BYTES||!imageSignatureMatches(source.mime,bytes))
   throw Error("Source image signature/size invalid");

  const cloud=process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const key=process.env.CLOUDINARY_API_KEY?.trim();
  const secret=process.env.CLOUDINARY_API_SECRET?.trim();
  if(!cloud||!key||!secret||!/^[a-zA-Z0-9_-]+$/.test(cloud)||!/^[0-9]+$/.test(key))throw Error("Cloudinary config unavailable");
  const params={folder:"world-treasures/product-images",overwrite:"false",public_id:randomUUID(),timestamp:String(Math.floor(Date.now()/1000))};
  const plain=Object.entries(params).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+"="+v).join("&");
  const signature=createHash("sha1").update(plain+secret).digest("hex");
  const form=new FormData();
  form.set("file",new Blob([bytes],{type:source.mime}),job.productId+"."+source.url.split(".").pop());
  form.set("api_key",key);
  form.set("signature",signature);
  for(const [k,v] of Object.entries(params))form.set(k,v);
  const upload=await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`,{
   method:"POST",body:form,signal:AbortSignal.timeout(25000),cache:"no-store"
  });
  if(!upload.ok)throw Error("Cloudinary upload HTTP "+upload.status);
  const asset=await upload.json() as CloudResult;
  const publicId=params.folder+"/"+params.public_id;
  if(asset.public_id!==publicId||asset.resource_type!=="image"||!asset.secure_url||asset.bytes!==bytes.length)throw Error("Cloudinary response failed validation");
  const u=new URL(asset.secure_url);
  if(u.protocol!=="https:"||u.hostname!=="res.cloudinary.com"||!u.pathname.startsWith("/"+cloud+"/image/upload/"))throw Error("Unexpected Cloudinary URL");
  uploaded=u.toString().replace("/image/upload/","/image/upload/c_pad,b_rgb:f7f5f1,w_800,h_800/");
  const alt=job.license==="OFF_CC_BY_SA_3_0"?`Product pack photograph: ${product.name}. Barcode ${job.barcode}. Source: Open Food Facts contributors, CC BY-SA 3.0. Original: ${job.sourceUrl}`:`${product.name} product pack photo. Supplier catalog barcode ${job.barcode}. Reference: ${job.sourceUrl}`;
  await db.$transaction(async tx=>{
   const current=await tx.product.findUnique({where:{id:job.productId},select:{verified:true,images:{select:{id:true,url:true}}}});
   if(!current||current.verified)throw Error("Product verification status changed");
   const existing=current.images.find(x=>x.url===job.sourceUrl)||(job.productId==="wt26-0034"?current.images.find(x=>x.url===FIXED_BROKEN_SOURCE):undefined);
   if(existing)await tx.productImage.update({where:{id:existing.id},data:{url:uploaded,alt}});
   else if(current.images.length===0)
    await tx.productImage.create({data:{productId:job.productId,url:uploaded,alt,sortOrder:0}});
   else throw Error("Gallery changed; review before linking");
   await tx.$executeRaw`UPDATE "CatalogImageImportJob" SET status='DONE', "cloudinaryUrl"=${uploaded},error=NULL,"updatedAt"=now() WHERE id=${job.id}::uuid AND status='PROCESSING'`;
  });
  revalidatePath("/catalog");
  revalidatePath("/catalog/"+encodeURIComponent(product.slug));
  revalidatePath("/admin/products/"+encodeURIComponent(product.id));
  return {productId:job.productId,status:"DONE"};
 }catch(e){
  const error=e instanceof Error?e.message.slice(0,250):"Unexpected import error";
  await db.$executeRaw`UPDATE "CatalogImageImportJob" SET status='FAILED',error=${error},"updatedAt"=now(), "cloudinaryUrl"=${uploaded||null} WHERE id=${job.id}::uuid AND status='PROCESSING'`;
  return {productId:job.productId,status:"FAILED",error};
 }
}
export async function POST(req:NextRequest){
 // On-demand ChatGPT execution: the one-time, unguessable UUID must already have
 // been created by the trusted DB integration. No endpoint creates or edits jobs.
 if(Number(req.headers.get("content-length")||0)>1024)return response({error:"Request too large"},413);
 let body:unknown;
 try{body=await req.json();}catch{return response({error:"Invalid JSON"},400);}
 if(!body||typeof body!=="object"||!validJobId((body as {jobId?:unknown}).jobId))return response({error:"Invalid job"},400);
 const job=await claim((body as {jobId:string}).jobId);
 if(!job)return response({error:"No pending job"},404);
 return response(await importOne(job));
}
export async function GET(req:NextRequest){
 if(!cronAllowed(req))return response({error:"Unauthorized"},401);
 const result=[];
 for(let i=0;i<5;i++){
  const job=await claim();
  if(!job)break;
  result.push(await importOne(job));
 }
 return response({processed:result.length,results:result});
}
