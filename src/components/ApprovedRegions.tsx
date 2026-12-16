import React, { createElement, Fragment } from "react";
import source from "@/data/approved-markup.json";
import {copyFields,StoreCopyKey} from "@/lib/storefront-copy";

type SourceNode = string | { tag: string; attrs: Record<string, string>; children: SourceNode[] };
/** Public launch copy must not imply reviews, delivery or business details have been verified. */
const publicCopy:Record<string,string>={
 "Can I collect my order in store?":"Can I order or collect products now?",
 "Yes. Choose free store pickup and a collection slot at checkout. This prototype uses demo slots; a live order needs a confirmed ready-for-collection message.":"Online ordering and collection bookings are not enabled yet. You can browse the verified catalogue while we finish fulfillment setup.",
 "Where do you deliver, and what does it cost?":"Which areas will you deliver to?",
 "Demo only: Central costs R35, North R45, and South R50, with a R100 minimum basket. Estimated delivery is 1–2 hours during opening hours. Actual suburbs, fees and service times need store confirmation.":"Delivery coverage, fees and timelines have not been confirmed. We will publish real delivery options before accepting online orders.",
 "What if my order arrives damaged?":"What is your returns policy?",
 "Contact the shop with your order number and photos. This is a placeholder returns process; the final policy must explain remedies, food-related exclusions and applicable consumer rights.":"A complete returns and refunds policy will be published before online ordering is enabled. Applicable consumer rights will continue to apply.",
 "How do I check ingredients and allergens?":"Where can I verify ingredients and allergens?",
 "Check the product’s ingredients tab and physical label before eating. All ingredients in this prototype are fictional. Ask the store for verified information, especially if you have an allergy.":"Always read the packaging, ingredient list and allergen warnings on the actual product. Imported packaging can vary by batch; do not rely on illustrative product photographs for allergy decisions.",
 "Why do imported labels sometimes look different?":"Why might imported packaging differ?",
 "Packaging can vary by market. The live shop should provide verified local label information, origin, storage and expiry details for each batch.":"International packaging can differ between markets and batches. Verify the actual label, ingredients, storage instructions and expiry date before consuming.",
 "Free click & collect":"Collection coming soon",
 "Demo delivery: Central R35 · North R45 · South R50":"Delivery fees will be confirmed before checkout opens",
 "Delivery minimum R100 · Free store pickup":"Online ordering and delivery are not enabled yet",
 "Newsletter is a demo; no data is submitted.":"Newsletter signup is not active yet.",
 "Store address, delivery zones and policies await confirmation.":"Find us at 60-A Heugh Road, Walmer, Port Elizabeth (Gqeberha), Eastern Cape. Delivery coverage and policies are still being confirmed.",
 "World Treasures · [Street address]":"World Treasures · 60-A Heugh Road",
 "[Suburb], [City], South Africa":"Opposite McDonald’s, Walmer, Port Elizabeth (Gqeberha), Eastern Cape, South Africa",
 "Prices and stock are demo values. Takis Fuego and Ben & Jerry’s are online examples, not confirmed store inventory.":"Products and pricing are maintained in the World Treasures catalogue. Photographs may show packaging from different markets or batches.",
 "All added products are catalogue examples, not confirmed store inventory. Rear reference is a Vietnamese-market edition; verify your own batch before launch.":"Packaging and label details may differ from illustrative photographs. Always check the actual product.",
 "UI PROTOTYPE · NO REAL ORDERS OR PAYMENTS":"BROWSE-ONLY CATALOGUE · ONLINE ORDERS COMING SOON",
 "DEMO PRICING AND STOCK. THIS PROTOTYPE DOES NOT PLACE REAL ORDERS.":"Bundle previews only. No real orders or payments are accepted."
};

const nodes = source as SourceNode[];

/** The HTML design is intentionally lossless: do not replace the approved DOM with a new layout. */
function cssStyle(value: string): Record<string, string> {
  const result: Record<string,string> = {};
  for (const declaration of value.split(";")) {
    const split = declaration.indexOf(":");
    if (split < 0) continue;
    const name = declaration.slice(0, split).trim();
    const val = declaration.slice(split + 1).trim();
    if (name && val) result[name.startsWith("--") ? name : name.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())] = val;
  }
  return result;
}
const aliases: Record<string,string> = {
  "class":"className", "for":"htmlFor", "tabindex":"tabIndex", "readonly":"readOnly",
  "maxlength":"maxLength", "viewbox":"viewBox", "preserveaspectratio":"preserveAspectRatio",
  "stroke-width":"strokeWidth", "stroke-linecap":"strokeLinecap", "stroke-linejoin":"strokeLinejoin",
  "fill-rule":"fillRule", "clip-rule":"clipRule", "stop-color":"stopColor",
  "stroke-dasharray":"strokeDasharray", "stroke-dashoffset":"strokeDashoffset",
  "crossorigin":"crossOrigin", "referrerpolicy":"referrerPolicy", "srcset":"srcSet",
  "autocomplete":"autoComplete", "autofocus":"autoFocus", "contenteditable":"contentEditable"
};
const flags = new Set(["disabled", "checked", "selected", "multiple", "hidden", "required", "open", "controls", "loop", "muted", "autoplay"]);
const voidTags = new Set(["img", "input", "br", "hr", "meta", "link", "source", "area", "col", "embed", "wbr"]);
function render(node: SourceNode, key: number | string, overrides: Partial<Record<StoreCopyKey,string>>, section="", heroFallback?:{name:string;image:string}): React.ReactNode {
  if (typeof node === "string") {
    if(publicCopy[node.trim()]!==undefined)return publicCopy[node.trim()];
    // Keep original prototype composition, without claiming fictional discounts.
    if(section==="mixBox"||section==="bundles"){
      return node.replaceAll("SAVE R25.","COMING SOON").replaceAll("SAVE R30.00","COMING SOON")
        .replaceAll("DEMO SAVING / R25.00","BUNDLE PRICING PENDING")
        .replaceAll("R139.70","PRICE PENDING").replaceAll("R109.70","PRICE PENDING")
        .replaceAll("R144.70","PRICE PENDING").replaceAll("R119.70","PRICE PENDING")
        .replaceAll("3 OF 3 SELECTED","BUILD YOUR BOX SOON")
        .replaceAll("Add three-pack to bag","Bundle builder coming soon");
    }
    return node;
  }
  // Keep the prototype layout, but never show fictional reviews, placeholder
  // premises/hours or unconfirmed social profiles as real business information.
  if(node.tag==="section"&&(
    node.attrs?.class?.split(" ").includes("reviews")||
    (node.attrs?.class==="section"&&JSON.stringify(node.children).includes("THE GROUP CHAT WAS RIGHT"))
  ))return null;
  // The owner supplied the exact premises address. Reuse the approved visit layout,
  // but never display demo opening hours or an inaccurate map placeholder.
  if(section==="visit"&&(
    node.attrs?.class==="hours"||
    node.attrs?.class==="demo-note"||
    node.attrs?.class==="map"
  ))return null;
  if(section==="visit"&&node.tag==="button"&&node.children.some(c=>typeof c==="string"&&c.includes("Get directions"))){
    return createElement("a",{
      key,
      href:"https://www.google.com/maps/search/?api=1&query=60-A%20Heugh%20Road%2C%20Walmer%2C%20Port%20Elizabeth%2C%20South%20Africa",
      target:"_blank",rel:"noopener noreferrer",className:"button"
    },"Get directions →");
  }
  // Render a genuine featured product photograph on the server so the hero is
  // never an empty carousel while React or third-party scripts initialize.
  if(node.tag==="div"&&node.attrs?.id==="stageDeck"&&heroFallback?.image){
   return createElement("div",{key,className:"stage-deck",id:"stageDeck"},
    createElement("div",{className:"stage-slot is-active wt-stage-fallback"},
     createElement("div",{className:"stage-float"},
      createElement("div",{className:"stage-pack wt-live-stage-pack"},
       createElement("div",{className:"hero-front"},
        createElement("img",{src:heroFallback.image,alt:heroFallback.name,loading:"eager",fetchPriority:"high"})
       )
      )
     )
    )
   );
  }
  // Keep the familiar header composition, but make the real product catalog
  // and its category filters discoverable on desktop and mobile.
  if(node.tag==="div"&&node.attrs?.class==="nav-links"){
   return createElement("div",{key,className:"nav-links"},
    createElement("a",{href:"/catalog"},"All products"),
    createElement("a",{href:"/catalog#categories"},"Categories"),
    createElement("a",{href:"#visit"},"Find us")
   );
  }
  if(node.tag==="form"&&node.attrs?.id==="searchForm"){
   const input=createElement("input",{key:"search-input",type:"search",id:"search",name:"q",
    "aria-label":"Search World Treasures products",placeholder:"Search snacks & drinks",maxLength:80,required:true});
   return createElement("form",{key,id:"searchForm",className:"search",role:"search",method:"get",action:"/catalog"},
    createElement("span",{"aria-hidden":true},"⌕"),input
   );
  }
  if(node.tag==="a"&&node.attrs?.class==="wordmark")
   return createElement("a",{key,className:"wordmark",href:"/","aria-label":"World Treasures home"},
    ...node.children.map((child,index)=>render(child,index,overrides,section,heroFallback)));
  // Upgrade the existing approved header button to a real, accessible account link.
  // Keep its original class, placement and styling; no layout redesign.
  if(node.tag==="button"&&node.attrs?.class==="account-nav"){
    return createElement("a",{key,className:"account-nav",href:"/account",
      "aria-label":"Open your World Treasures customer account"},"My account");
  }
  if(node.tag==="a"&&node.attrs?.href?.startsWith("mailto:")){
    return createElement("a",{key,className:"contact-link",href:"mailto:info@worldtreasures.co.za"},"info@worldtreasures.co.za");
  }
  if(node.tag==="a"&&(
    node.attrs?.href?.startsWith("https://wa.me/")||
    node.attrs?.href?.startsWith("tel:")||
    node.attrs?.href==="#visit"
  ))return null;
    const nextSection=node.attrs?.id&&["mixBox","bundles","flavourLab","visit"].includes(node.attrs.id)?node.attrs.id:section;
  const props: Record<string, unknown> = { key };
  for (const [name, value] of Object.entries(node.attrs)) {
    if (name.startsWith("on")) continue;
    if (name === "style") { props.style = cssStyle(value); continue; }
    if (flags.has(name)) { props[aliases[name] || name] = true; continue; }
    props[aliases[name] || name] = value;
  }
  // The original prototype's box/bundle controls remain design previews, not sales.
  if((nextSection==="mixBox"||nextSection==="bundles")&&node.tag==="button"){
    props.disabled=true;
    props.title="Bundle purchases are not available yet";
  }
  if(node.tag==="div"&&node.attrs?.class==="footer-bottom"){
   const children=node.children.map((child,index)=>render(child,index,overrides,nextSection,heroFallback));
   return createElement("div",props,...children,
    createElement("nav",{className:"wt-legal-footer-links","aria-label":"Legal policies",style:{display:"flex",flexWrap:"wrap",gap:"16px",marginTop:"14px"}},
     createElement("a",{href:"/terms-and-conditions"},"Terms & Conditions"),
     createElement("a",{href:"/privacy-policy"},"Privacy Policy"),
     createElement("a",{href:"/refund-policy"},"Refunds & Returns")
    )
   );
  }
  if(node.tag==="header"){
   const children=node.children.map((child,index)=>render(child,index,overrides,nextSection,heroFallback));
   return createElement("header",props,...children,
    createElement("nav",{className:"wt-mobile-catalog-nav","aria-label":"Quick shopping navigation"},
     createElement("a",{href:"/catalog"},"All products"),
     createElement("a",{href:"/catalog#categories"},"Categories"),
     createElement("a",{href:"/account"},"My account")
    )
   );
  }
  if (voidTags.has(node.tag)) return createElement(node.tag, props);
  const directText=node.children.filter((c):c is string=>typeof c==="string").join(" ").replace(/\s+/g," ").trim();
  const editable=copyFields.find(field=>field.original===directText);
  if(editable && overrides[editable.key]!==undefined) return createElement(node.tag,props,overrides[editable.key]);
  const children=node.children.map((child,index)=>render(child,index,overrides,nextSection,heroFallback));
  return createElement(node.tag, props, ...children);
}
export function ApprovedRegions({overrides={},heroFallback}:{overrides?:Partial<Record<StoreCopyKey,string>>;heroFallback?:{name:string;image:string}}) {
  return createElement(Fragment, null, ...nodes.map((node,index)=>render(node,index,overrides,"",heroFallback)));
}
