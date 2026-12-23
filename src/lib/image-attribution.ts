/** Source recognition for reusable Open Food Facts contributor photographs.
 * Publication requires independent barcode and visible-packaging review.
 */
export function openFoodFactsProductPage(url:string):string|null{
 try{
  const u=new URL(url);
  if(u.protocol!=="https:"||u.hostname!=="images.openfoodfacts.org")return null;
  // Selected fronts are front_en.25.full.jpg; other contributor uploads of the same barcode are 11.jpg or 11.400.jpg.
  // Barcodes of 8 digits or fewer (EAN-8, short UPC) are stored unsplit: /images/products/42212010/front_en.25.full.jpg
  const m=u.pathname.match(/^\/images\/products\/(?:(\d{3})\/(\d{3})\/(\d{3})\/(\d+)|(\d{1,8}))\/(?:front_[a-z]{2}\.\d+\.(?:400|full)|\d+(?:\.400)?)\.(?:jpg|jpeg|png|webp)$/i);
  if(!m)return null;
  return "https://world.openfoodfacts.org/product/"+(m[5]||m.slice(1,5).join(""));
 }catch{return null;}
}
/** Source record of a picture: from its own address, or, for our adapted copies on Cloudinary, from the original address kept in its caption. */
export function imageSourcePage(url:string,alt:string|null|undefined):string|null{
 return openFoodFactsProductPage(url)||openFoodFactsProductPage((alt||"").match(/https:\/\/images\.openfoodfacts\.org\/images\/products\/[^\s)]+/)?.[0]||"");
}
/** Spoken alternative text. The stored caption also carries source, licence and changes; those are shown as visible credit, not read out as the picture's description. */
export function imageAltText(alt:string|null|undefined,name:string):string{
 if(isIllustrativeImage(alt))return "Illustrative image of "+name;
 return (alt||"").split(/(?:\.\s+|\s*)Product (?:pack )?photograph:/i)[0].trim()||name;
}
export const OPEN_FOOD_FACTS_IMAGE_LICENSE="https://creativecommons.org/licenses/by-sa/3.0/";
/** Marker written into ProductImage.alt when World Treasures has adapted an Open Food Facts
 * photograph (background removal, centring, resizing). CC BY-SA requires changes to be indicated,
 * so adapted images must not be described as unedited.
 */
export const ADAPTED_IMAGE_MARKER="Adapted by World Treasures";
export function isAdaptedImage(alt:string|null|undefined):boolean{
 return typeof alt==="string"&&alt.includes(ADAPTED_IMAGE_MARKER);
}
/** The changes actually made to this image, as recorded in its alt text by the catalogue pipeline:
 * "Adapted by World Treasures (centred and resized; label unaltered)" or
 * "Adapted by World Treasures (background removed, centred and resized; label unaltered)".
 * Only 67 of the 617 approved images had their background removed, so the wording must not be fixed text.
 */
export function adaptationSummary(alt:string|null|undefined):string{
 if(!isAdaptedImage(alt))return "";
 const text=alt as string;
 const m=text.match(/Adapted by World Treasures\s*\(([^)]*)\)/)||text.match(/Adapted by World Treasures:\s*([^.]*)/);
 const changes=(m?.[1]||"").replace(/;?\s*(the\s+)?label(\s+and\s+packaging)?\s+(is\s+|are\s+)?unaltered/i,"").trim().replace(/[;,\s]+$/,"");
 return changes||"centred and resized";
}
/** Marker written into ProductImage.alt for AI-generated or code-drawn pictures of unbranded packaging.
 * Shoppers must see that these are not photographs of the real pack. Genuine photographs never carry it.
 */
export const ILLUSTRATIVE_IMAGE_MARKER="Illustrative image";
export const ILLUSTRATIVE_IMAGE_NOTE="Illustrative image. This is not a photograph of the product; the actual packaging differs.";
export function isIllustrativeImage(alt:string|null|undefined):boolean{
 return typeof alt==="string"&&alt.includes(ILLUSTRATIVE_IMAGE_MARKER+" by World Treasures");
}
export function openFoodFactsCreditNote(alt:string|null|undefined):string{
 return isAdaptedImage(alt)
  ?`Adapted by World Treasures: ${adaptationSummary(alt)}; the label and packaging are unaltered. The adapted image is shared under the same licence. Retail packaging can differ by market.`
  :"The photograph is displayed without edits; retail packaging can differ by market.";
}
