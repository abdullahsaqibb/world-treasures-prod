import Link from "next/link";
import {openFoodFactsProductPage,OPEN_FOOD_FACTS_IMAGE_LICENSE} from "@/lib/image-attribution";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {getPublishedProduct,getPublicImportedProduct,zar} from "@/lib/published-catalog";
import "../catalog.css";
import ProductGallery from "./ProductGallery";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;
 const product=await getPublishedProduct(slug)||await getPublicImportedProduct(slug);
 if(!product)return {title:"Product not found",robots:{index:false,follow:false}};
 const pending=!product.verified;
 const description=(product.description?.trim()||("Discover "+product.name+" in the World Treasures catalog. Availability, packaging and listing details are being verified.")).slice(0,155);
 const relative="/catalog/"+encodeURIComponent(product.slug);
 const image=product.images.find(i=>/^https:\/\//.test(i.url))?.url;
 return {
  title:product.name,description,robots:pending?{index:false,follow:false}:undefined,
  alternates:{canonical:relative},
  openGraph:{type:"website",title:product.name+" | World Treasures",description,url:"https://www.worldtreasures.co.za"+relative,...(image?{images:[{url:image,alt:product.name}]}:{})}
 };
}

export default async function CatalogDetail({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const product=await getPublishedProduct(slug)||await getPublicImportedProduct(slug);
 if(!product)notFound();
 const pending=!product.verified;
 const structuredData={
  "@context":"https://schema.org","@type":"Product",
  name:product.name,description:product.description||undefined,
  category:product.category.name,
  image:product.images.filter(img=>img.url.startsWith("https://")).map(img=>img.url),
  url:"https://www.worldtreasures.co.za/catalog/"+encodeURIComponent(product.slug)
 };
 return <main className="wt-live-catalog">{!pending&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replace(/</g,"\\u003c")}}/>}<div className="wt-catalog-top"><div className="wt-catalog-kicker">{product.category.name.toUpperCase()} / {pending?"PUBLISHED IMPORT · UNDER REVIEW":"VERIFIED COLLECTION"}</div><Link href="/catalog" className="wt-catalog-back">← All products</Link></div><div className="wt-catalog-wrap wt-catalog-detail">
 <section><ProductGallery productName={product.name} category={product.category.slug} images={product.images.map(img=>({id:img.id,url:img.url,alt:img.alt||product.name}))}/>{product.id==="wt26-0150"&&<p className="wt-image-credit">Photo by <a href="https://commons.wikimedia.org/wiki/File:Bundaberg,_ginger_beer.jpg" target="_blank" rel="noopener noreferrer">TCY / Wikimedia Commons</a>, licensed under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Original photograph unmodified. Bottle packaging may differ by market.</p>}{product.images.map(img=>{const original=(img.alt||"").match(/https:\/\/images\.openfoodfacts\.org\/images\/products\/[^\s]+/)?.[0]||"";const source=openFoodFactsProductPage(img.url)||openFoodFactsProductPage(original);return source?<p className="wt-image-credit" key={"off-license-"+img.id}>Product photograph by <a href={source} target="_blank" rel="noopener noreferrer">Open Food Facts contributors (source barcode record)</a>, used under <a href={OPEN_FOOD_FACTS_IMAGE_LICENSE} target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>. The photograph is displayed without edits; retail packaging can differ by market.</p>:null;})}</section>
 <section><div className="wt-catalog-kicker">WORLD TREASURES / {pending?"UNVERIFIED CATALOG LISTING":"PUBLISHED PRODUCT"}</div><h1>{product.name}</h1><p className="wt-catalog-lead">{product.description||"Product details and exact packaging are being reviewed. Please confirm the actual label before purchasing."}</p><div className="wt-catalog-variants">{product.variants.map(variant=>{const available=Math.max(0,(variant.inventory?.onHand??0)-(variant.inventory?.reserved??0));return <div className="wt-catalog-variant" key={variant.id}><div><strong>{variant.label}</strong><div className="wt-catalog-badge">{pending?"Availability unconfirmed":available>0?"In stock":"Out of stock"}</div></div><b>{zar(variant.priceCents)}{pending&&<small style={{display:"block",fontSize:10,color:"#85634c"}}>Listed price · pending confirmation</small>}</b></div>})}</div><p className="wt-catalog-note">{pending?"This item is published for browsing only. Its product photo, packaging, expiry and stock availability have not yet been verified. No orders can be placed.":"Online purchasing is not available yet. Product availability and pricing are presented for catalogue review until payment processing is activated."}</p></section></div></main>;
}