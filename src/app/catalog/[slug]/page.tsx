import Link from "next/link";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {getPublishedProduct,zar} from "@/lib/published-catalog";
import "../catalog.css";
import ProductGallery from "./ProductGallery";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;
 const product=await getPublishedProduct(slug);
 if(!product)return {title:"Product not found",robots:{index:false,follow:false}};
 const description=(product.description?.trim()||("Browse "+product.name+" at World Treasures in Walmer, Gqeberha, South Africa.")).slice(0,155);
 const relative="/catalog/"+encodeURIComponent(product.slug);
 const image=product.images.find(i=>/^https:\/\//.test(i.url))?.url;
 return {
  title:product.name,description,
  alternates:{canonical:relative},
  openGraph:{type:"website",title:product.name+" | World Treasures",description,url:"https://www.worldtreasures.co.za"+relative,...(image?{images:[{url:image,alt:product.name}]}:{})}
 };
}

export default async function CatalogDetail({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const product=await getPublishedProduct(slug);
 if(!product)notFound();
 const structuredData={
  "@context":"https://schema.org","@type":"Product",
  name:product.name,description:product.description||undefined,
  category:product.category.name,
  image:product.images.filter(img=>img.url.startsWith("https://")).map(img=>img.url),
  url:"https://www.worldtreasures.co.za/catalog/"+encodeURIComponent(product.slug)
 };
 return <main className="wt-live-catalog"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replace(/</g,"\\u003c")}}/><div className="wt-catalog-top"><div className="wt-catalog-kicker">{product.category.name.toUpperCase()} / VERIFIED COLLECTION</div><Link href="/catalog" className="wt-catalog-back">← All verified products</Link></div><div className="wt-catalog-wrap wt-catalog-detail">
 <section><ProductGallery productName={product.name} images={product.images.map(img=>({id:img.id,url:img.url,alt:img.alt||product.name}))}/></section>
 <section><div className="wt-catalog-kicker">WORLD TREASURES / PUBLISHED PRODUCT</div><h1>{product.name}</h1><p className="wt-catalog-lead">{product.description}</p><div className="wt-catalog-variants">{product.variants.map(variant=>{const available=Math.max(0,(variant.inventory?.onHand??0)-(variant.inventory?.reserved??0));return <div className="wt-catalog-variant" key={variant.id}><div><strong>{variant.label}</strong><div className="wt-catalog-badge">{available>0?"In stock":"Out of stock"}</div></div><b>{zar(variant.priceCents)}</b></div>})}</div><p className="wt-catalog-note">Online purchasing is not available yet. Product availability and pricing are presented for catalogue review until payment processing is activated.</p></section></div></main>;
}