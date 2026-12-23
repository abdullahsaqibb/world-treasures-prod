import {imageSourcePage,openFoodFactsCreditNote,isIllustrativeImage,isAdaptedImage,ILLUSTRATIVE_IMAGE_MARKER,ILLUSTRATIVE_IMAGE_NOTE,OPEN_FOOD_FACTS_IMAGE_LICENSE} from "@/lib/image-attribution";
type CreditedImage={id:string;url:string;alt:string|null};
/** Full credit under the pictures on a product page: author, source record, licence and what was changed (CC BY-SA), or the illustrative note. */
export function ImageCredits({images}:{images:CreditedImage[]}){
 return <>{images.some(img=>isIllustrativeImage(img.alt))&&<p className="wt-image-credit">{ILLUSTRATIVE_IMAGE_NOTE}</p>}{images.map(img=>{const source=imageSourcePage(img.url,img.alt);return source?<p className="wt-image-credit" key={"off-license-"+img.id}>Product photograph by <a href={source} target="_blank" rel="noopener noreferrer">Open Food Facts contributors (source barcode record)</a>, used under <a href={OPEN_FOOD_FACTS_IMAGE_LICENSE} target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>. {openFoodFactsCreditNote(img.alt)}</p>:null;})}</>;
}
/** One short line on a catalogue card. The card links to the product page, which carries the full credit. */
export function CardImageCredit({image}:{image:{url:string;alt:string|null}|undefined}){
 if(!image?.url)return null;
 if(isIllustrativeImage(image.alt))return <small className="wt-image-credit">{ILLUSTRATIVE_IMAGE_MARKER}</small>;
 return imageSourcePage(image.url,image.alt)?<small className="wt-image-credit">Photo: Open Food Facts contributors · CC BY-SA 3.0{isAdaptedImage(image.alt)?" · adapted":""}</small>:null;
}
