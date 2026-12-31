import {productTint} from "@/lib/product-tint";
import Link from "next/link";
import {imageAltText} from "@/lib/image-attribution";
import {CardImageCredit} from "@/components/ImageCredits";
import {db} from "@/lib/db";
import {getPublishedProducts,zar} from "@/lib/published-catalog";
import {getRecoveredShowcase} from "@/lib/recovered-showcase";
import "./catalog.css";
export const dynamic="force-dynamic";
export const metadata={title:"Imported Snacks & Drinks Collection",description:"Browse verified products and a clearly marked upcoming selection at World Treasures, Walmer, Gqeberha, South Africa.",alternates:{canonical:"/catalog"},openGraph:{title:"Imported Snacks & Drinks | World Treasures",url:"https://www.worldtreasures.co.za/catalog"}};
type Filters={q?:string;category?:string;page?:string};
const categoryMark:Record<string,string>={drinks:"🥤",chocolate:"🍫",sweets:"🍬",chips:"🥔",biscuits:"🍪",pantry:"✨"};
function href(filters:Filters,change:Filters={}){
 const p=new URLSearchParams();
 const f={...filters,...change};
 if(f.q)p.set("q",f.q);
 if(f.category)p.set("category",f.category);
 if(f.page&&f.page!=="1")p.set("page",f.page);
 const query=p.toString();
 return "/catalog"+(query?"?"+query:"")+"#categories";
}
export default async function CatalogPage({searchParams}:{searchParams:Promise<Filters>}){
 const supplied=await searchParams;
 const q=(supplied.q||"").trim().slice(0,80);
 const categories=await db.category.findMany({orderBy:{name:"asc"},select:{id:true,name:true,slug:true}});
 const category=categories.some(c=>c.slug===supplied.category)?supplied.category||"":"";
 const rawPage=Number(supplied.page),page=Number.isSafeInteger(rawPage)&&rawPage>0?Math.min(rawPage,10000):1;
 const perPage=24;
 // Drafts remain hidden from product-detail routes, checkout, and inventory.
 // Here, names and PDF-listed prices are presented as non-orderable previews only.
 const previewWhere={
  id:{startsWith:"wt26-"},status:"ACTIVE" as const,verified:false,
  ...(q?{name:{contains:q,mode:"insensitive" as const}}:{}),
  ...(category?{category:{slug:category}}:{})
 };
 const [published,recoveredPreview,previewCount,previewProducts,allPreviewCount]=await Promise.all([
  getPublishedProducts(),getRecoveredShowcase(),
  db.product.count({where:previewWhere}),
  db.product.findMany({where:previewWhere,include:{category:true,images:{take:1},variants:{orderBy:{id:"asc"},take:1}},
   orderBy:[{name:"asc"}],take:perPage,skip:(page-1)*perPage}),
  db.product.count({where:{id:{startsWith:"wt26-"},status:"ACTIVE",verified:false}})
 ]);
 const verified=published.filter(product=>
  (!category||product.category.slug===category)&&(!q||product.name.toLowerCase().includes(q.toLowerCase())));
 const selected={q,category,page:String(page)};
 const hasNext=page*perPage<previewCount;
 return <main className="wt-live-catalog">
  <div className="wt-catalog-top"><div>
   <div className="wt-catalog-kicker">WORLD TREASURES / BROWSE OUR RANGE</div>
   <h1>THE GOOD STUFF.</h1>
   <p className="wt-catalog-lead">Explore {published.length} verified listings and {allPreviewCount} newly published imported listings that are still being verified. All listings are browse-only until stock and checkout are approved.</p>
  </div><Link className="wt-catalog-back" href="/">← Back to home</Link></div>
  <div className="wt-catalog-wrap">
   <section id="categories" className="wt-catalog-categories" aria-label="Browse product categories">
    <div className="wt-catalog-kicker">FIND YOUR FAVOURITES</div>
    <h2>Shop by category</h2>
    <nav className="wt-catalog-category-links" aria-label="Product categories">
     <Link aria-current={!category?"page":undefined} className={!category?"selected":""} href={href(selected,{category:"",page:"1"})}>All categories</Link>
     {categories.filter(c=>c.slug!=="import-review").map(c=><Link aria-current={category===c.slug?"page":undefined} className={category===c.slug?"selected":""} key={c.id} href={href(selected,{category:c.slug,page:"1"})}>{c.name}</Link>)}
    </nav>
    <form method="get" action="/catalog" role="search" className="wt-catalog-search">
     <label htmlFor="wt-catalog-q">Search the World Treasures collection</label>
     <div><input id="wt-catalog-q" name="q" type="search" maxLength={80} defaultValue={q} placeholder="Search products, flavours, brands..."/>
     {category&&<input type="hidden" name="category" value={category}/>}
     <button type="submit">Search products</button>
     </div>
    </form>
   </section>
   <section aria-labelledby="verified-products-heading">
    <div className="wt-catalog-section-heading"><div><div className="wt-catalog-kicker">PUBLISHED & VERIFIED</div><h2 id="verified-products-heading">Available to browse <span>({verified.length})</span></h2></div></div>
    {verified.length?<div className="wt-catalog-grid">{verified.map(product=>{
      const prices=product.variants.map(v=>v.priceCents).filter(n=>n>0);
      const minimum=prices.length?Math.min(...prices):null;
      const image=product.images[0]?.url;
      const stock=product.variants.reduce((n,v)=>n+Math.max(0,(v.inventory?.onHand??0)-(v.inventory?.reserved??0)),0);
      return <Link href={"/catalog/"+encodeURIComponent(product.slug)} className="wt-catalog-card" key={product.id}>
       <div className="wt-catalog-media" style={{background:productTint(image)}}>{image?<img src={image} alt={imageAltText(product.images[0]?.alt,product.name)} loading="lazy"/>:<span>Image unavailable</span>}</div>
       {image&&<CardImageCredit image={product.images[0]}/>}
       <small>{product.category.name}</small><strong>{product.name}</strong>
      {product.variants[0]?.label&&product.variants[0].label!=="Standard"&&<small className="wt-pack-format">Pack details: {product.variants[0].label}</small>}
       <b>{minimum!==null?(prices.length>1?"From "+zar(minimum):zar(minimum)):"Price unavailable"}</b>
       <small>{stock>0?"In stock":"Currently unavailable"}</small>
      </Link>;
     })}</div>:<p className="wt-catalog-empty">No verified products match this search yet. Browse another category or check the upcoming selection below.</p>}
   </section>
   <section aria-labelledby="imported-products-heading" className="wt-coming-soon-section">
    <div className="wt-catalog-section-heading"><div><div className="wt-catalog-kicker">PUBLISHED IMPORTS / VERIFICATION PENDING</div>
     <h2 id="imported-products-heading">Explore newly published imports <span>({previewCount})</span></h2>
     <p>These product pages are now public, with prices from the supplied list. Packaging, imagery, expiry and stock are still being verified, so ordering is disabled.</p></div></div>
    {previewProducts.length?<div className="wt-catalog-grid">{previewProducts.map(product=>{
     const image=product.images[0]?.url,price=product.variants[0]?.priceCents;
     return <Link href={"/catalog/"+encodeURIComponent(product.slug)} key={product.id} className="wt-catalog-card wt-catalog-card-preview">
      <div className="wt-catalog-media" style={{background:productTint(image)}}>{image?<img src={image} loading="lazy" alt={product.name}/>:<div className={"wt-pending-art wt-pending-"+product.category.slug}><span aria-hidden="true">{categoryMark[product.category.slug]||"✨"}</span><strong>{product.category.name}</strong><small>Exact pack image in review</small></div>}</div>
      {product.id==="wt26-0150"&&image&&<small className="wt-image-credit">Photo: TCY · CC BY-SA 4.0 (Wikimedia Commons)</small>}
      {image&&<CardImageCredit image={product.images[0]}/>}
      <small>{product.category.name}</small><strong>{product.name}</strong>
      {product.variants[0]?.label&&product.variants[0].label!=="Standard"&&<small className="wt-pack-format">Pack details: {product.variants[0].label}</small>}
      <b>{Number.isSafeInteger(price)&&price!>0?zar(price!):"Price to be confirmed"}</b>
      <small className="wt-price-caveat">Listed price · pending confirmation</small>
      <span className="wt-catalog-preview-status">Published listing · unavailable to order</span>
     </Link>;
    })}</div>:<p className="wt-catalog-empty">No imported products match the selected filters.</p>}
    {(page>1||hasNext)&&<nav className="wt-catalog-pagination" aria-label="Imported product pages">
     {page>1?<Link href={href(selected,{page:String(page-1)})}>← Previous</Link>:<span/>}
     <span>Page {page} of {Math.max(1,Math.ceil(previewCount/perPage))}</span>
     {hasNext?<Link href={href(selected,{page:String(page+1)})}>Next →</Link>:<span/>}
    </nav>}
   </section>
   {recoveredPreview.length>0&&!q&&!category&&<section className="wt-recovered-showcase" aria-label="Original World Treasures range awaiting verification">
    <div className="wt-catalog-kicker">ORIGINAL WORLD TREASURES RANGE · UNDER REVIEW</div>
    <h2>Discover our original range</h2>
    <p>These original listings are previews until their pricing, stock and packaging information have been verified.</p>
    <div className="wt-catalog-grid">{recoveredPreview.map(p=><article key={p.id} className="wt-catalog-card"><div className="wt-catalog-media">
     {p.image?<img src={p.image} alt={p.name} loading="lazy"/>:<span>Image coming soon</span>}
     </div><small>{p.category} · Catalogue preview</small><strong>{p.name}</strong><b>Price to be confirmed</b><small>Not yet available to purchase</small></article>)}</div>
   </section>}
   <p className="wt-catalog-note">Online orders and payments are disabled until payment and delivery testing is complete. Imported listings are unverified; publication does not confirm stock, package details or availability.</p>
  </div>
 </main>;
}
