import type {StorefrontItem} from "./storefront-products";
const money=new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"});
/** Shared by the server-rendered banner and its client updates, so both say the same. */
export const heroPriceLabel=(item:StorefrontItem)=>money.format(item.priceCents/100);
export const heroOriginLabel=(item:StorefrontItem)=>item.browseOnly?"BROWSE ONLY / NOT YET AVAILABLE TO ORDER":"WORLD TREASURES / FEATURED PRODUCTS";
