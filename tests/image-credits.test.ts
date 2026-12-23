import {test} from "node:test";
import assert from "node:assert/strict";
import {imageSourcePage,imageAltText,openFoodFactsCreditNote} from "../src/lib/image-attribution";
const URL_="https://res.cloudinary.com/x/image/upload/v1/world-treasures/product-images/src-row-0001-abc.png";
const caption="7UP Cherry. Product photograph: Open Food Facts contributors, CC BY-SA 3.0. Adapted by World Treasures (background replaced, centred and resized, shadow added; label unaltered). Original: https://images.openfoodfacts.org/images/products/316/893/015/9834/front_fr.30.full.jpg";
test("our Cloudinary copy still leads to its original source",()=>{
 assert.equal(imageSourcePage(URL_,caption),"https://world.openfoodfacts.org/product/3168930159834");
 assert.equal(imageSourcePage(URL_,"7UP Cherry"),null);
 assert.equal(imageSourcePage(URL_,null),null);
});
test("the credit names every change made to the new images",()=>{
 assert.match(openFoodFactsCreditNote(caption),/^Adapted by World Treasures: background replaced, centred and resized, shadow added; the label and packaging are unaltered\. The adapted image is shared under the same licence\./);
});
test("screen readers hear the product, not the licence text",()=>{
 assert.equal(imageAltText(caption,"7UP Cherry"),"7UP Cherry");
 assert.equal(imageAltText("Product pack photograph: Capri-Sun Monster Alarm. Barcode 4000177171912.","Capri-Sun"),"Capri-Sun");
 assert.equal(imageAltText("Lychee soda. Illustrative image by World Treasures; not the manufacturer's packaging.","Lychee soda"),"Illustrative image of Lychee soda");
 assert.equal(imageAltText("Blue bag, front","Crisps"),"Blue bag, front");
 assert.equal(imageAltText(null,"Crisps"),"Crisps");
});
test("rendered pages show the right credit for photographs, illustrations and plain images",async()=>{
 const React=await import("react");(globalThis as {React?:unknown}).React=React;
 const {renderToStaticMarkup}=await import("react-dom/server");
 const {ImageCredits,CardImageCredit}=await import("../src/components/ImageCredits");
 const html=(alt:string|null)=>renderToStaticMarkup(React.createElement(ImageCredits,{images:[{id:"1",url:URL_,alt}]}));
 const card=(alt:string|null)=>renderToStaticMarkup(React.createElement(CardImageCredit,{image:{url:URL_,alt}}));
 assert.match(html(caption),/href="https:\/\/world\.openfoodfacts\.org\/product\/3168930159834"/);
 assert.match(html(caption),/href="https:\/\/creativecommons\.org\/licenses\/by-sa\/3\.0\/"/);
 assert.match(html(caption),/shadow added/);
 assert.match(card(caption),/Open Food Facts contributors · CC BY-SA 3\.0 · adapted/);
 const ai="Lychee soda. Illustrative image by World Treasures; not the manufacturer's packaging.";
 assert.match(html(ai),/not a photograph of the product/);assert.doesNotMatch(html(ai),/Open Food Facts/);
 assert.match(card(ai),/^<small class="wt-image-credit">Illustrative image<\/small>$/);
 assert.equal(html("Soda"),"");assert.equal(card(null),"");
});
