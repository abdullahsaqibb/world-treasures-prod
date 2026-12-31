import tints from "@/data/product-tints.json";

/** 10% opacity, written as the last two digits of #rrggbbaa (0x1a = 26 of 255). */
const TEN_PERCENT="1a";

/** Grid cards show the pack's own main colour (scripts/product-images/tints.mjs) at 10% opacity (owner rule, 2026-12-31).
 * It belongs to one exact cut-out, found by its uploaded file name; the picture itself stays transparent.
 * Used on grid cards only: the hero carousel shows the isolated product without a card.
 */
export function productTint(url:string|null|undefined):string|undefined{
 const key=(url||"").match(/\/world-treasures\/product-images\/(wt26-\d{4}-[0-9a-f]{12})\.png$/)?.[1];
 const main=key?(tints as Record<string,string>)[key]:undefined;
 return main?main+TEN_PERCENT:undefined;
}
