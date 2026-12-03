/** Source recognition for reusable Open Food Facts contributor photographs.
 * Publication requires independent barcode and visible-packaging review.
 */
export function openFoodFactsProductPage(url:string):string|null{
 try{
  const u=new URL(url);
  if(u.protocol!=="https:"||u.hostname!=="images.openfoodfacts.org")return null;
  const m=u.pathname.match(/^\/images\/products\/(\d{3})\/(\d{3})\/(\d{3})\/(\d+)\/front_[a-z]{2}\.\d+\.(?:400|full)\.(?:jpg|jpeg|png|webp)$/i);
  if(!m)return null;
  return "https://world.openfoodfacts.org/product/"+m.slice(1).join("");
 }catch{return null;}
}
export const OPEN_FOOD_FACTS_IMAGE_LICENSE="https://creativecommons.org/licenses/by-sa/3.0/";
