import {test} from "node:test";
import assert from "node:assert/strict";
import {openFoodFactsProductPage,OPEN_FOOD_FACTS_IMAGE_LICENSE} from "../src/lib/image-attribution";
test("reconstructs source barcode record for a matching Open Food Facts photo",()=>{
 assert.equal(openFoodFactsProductPage("https://images.openfoodfacts.org/images/products/063/314/810/0013/front_en.63.400.jpg"),
  "https://world.openfoodfacts.org/product/0633148100013");
 assert.equal(openFoodFactsProductPage("https://images.openfoodfacts.org/images/products/400/017/715/5417/front_en.55.400.jpg"),
  "https://world.openfoodfacts.org/product/4000177155417");
});
test("does not attribute unrelated/untrusted image hosts",()=>{
 assert.equal(openFoodFactsProductPage("https://evil.test/images/products/063/314/810/0013/front_en.63.400.jpg"),null);
 assert.equal(openFoodFactsProductPage("javascript:alert(1)"),null);
 assert.equal(openFoodFactsProductPage("https://images.openfoodfacts.org/other/unknown"),null);
 assert.ok(OPEN_FOOD_FACTS_IMAGE_LICENSE.startsWith("https://creativecommons.org/"));
});
test("adapted Open Food Facts images are never described as unedited",async()=>{
 const {openFoodFactsCreditNote,isAdaptedImage,ADAPTED_IMAGE_MARKER}=await import("../src/lib/image-attribution");
 const original="Product pack photograph: Capri-Sun Monster Alarm. Barcode 4000177171912. Source: Open Food Facts contributors, CC BY-SA 3.0. Original: https://images.openfoodfacts.org/images/products/400/017/717/1912/front_cs.31.full.jpg";
 assert.equal(isAdaptedImage(original),false);
 assert.match(openFoodFactsCreditNote(original),/without edits/);
 const adapted=original+". "+ADAPTED_IMAGE_MARKER+": background removed, centred and resized.";
 assert.equal(isAdaptedImage(adapted),true);
 assert.doesNotMatch(openFoodFactsCreditNote(adapted),/without edits/);
 assert.match(openFoodFactsCreditNote(adapted),/Adapted by World Treasures/);
 assert.equal(isAdaptedImage(null),false);
});
test("credit names only the changes actually made to each adapted image",async()=>{
 const {openFoodFactsCreditNote,adaptationSummary}=await import("../src/lib/image-attribution");
 const crop="Chamoy. Product photograph: Open Food Facts contributors, CC BY-SA 3.0 (https://images.openfoodfacts.org/images/products/400/017/717/1912/front_cs.31.full.jpg). Adapted by World Treasures (centred and resized; label unaltered).";
 const cutout="Chamoy. Product photograph: Open Food Facts contributors, CC BY-SA 3.0 (https://images.openfoodfacts.org/images/products/400/017/717/1912/front_cs.31.full.jpg). Adapted by World Treasures (background removed, centred and resized; label unaltered).";
 assert.equal(adaptationSummary(crop),"centred and resized");
 assert.doesNotMatch(openFoodFactsCreditNote(crop),/background removed/);
 assert.match(openFoodFactsCreditNote(crop),/^Adapted by World Treasures: centred and resized; the label and packaging are unaltered\./);
 assert.equal(adaptationSummary(cutout),"background removed, centred and resized");
 assert.match(openFoodFactsCreditNote(cutout),/background removed, centred and resized; the label and packaging are unaltered/);
 assert.equal(adaptationSummary("Adapted by World Treasures"),"centred and resized");
 assert.equal(adaptationSummary(null),"");
});
test("short (8-digit) barcodes stored unsplit are recognised",async()=>{
 const {openFoodFactsProductPage}=await import("../src/lib/image-attribution");
 assert.equal(openFoodFactsProductPage("https://images.openfoodfacts.org/images/products/42212010/front_en.25.full.jpg"),"https://world.openfoodfacts.org/product/42212010");
 assert.equal(openFoodFactsProductPage("https://images.openfoodfacts.org/images/products/400/017/717/1912/front_cs.31.full.jpg"),"https://world.openfoodfacts.org/product/4000177171912");
 assert.equal(openFoodFactsProductPage("https://images.openfoodfacts.org/images/products/123456789/front_en.1.full.jpg"),null);
});
test("current pipeline caption format yields a visible, accurate credit",async()=>{
 const {openFoodFactsProductPage,openFoodFactsCreditNote}=await import("../src/lib/image-attribution");
 const alt="Airheads Assorted Gravity Feed. Product photograph: Open Food Facts contributors, CC BY-SA 3.0. Adapted by World Treasures (centred and resized; label unaltered). Original: https://images.openfoodfacts.org/images/products/007/339/000/2039/front_fr.37.full.jpg";
 const original=alt.match(/https:\/\/images\.openfoodfacts\.org\/images\/products\/[^\s]+/)?.[0]||"";
 assert.equal(openFoodFactsProductPage(original),"https://world.openfoodfacts.org/product/0073390002039");
 assert.match(openFoodFactsCreditNote(alt),/^Adapted by World Treasures: centred and resized; the label and packaging are unaltered\./);
});

test("only generated pictures are labelled illustrative",async()=>{
 const {isIllustrativeImage,ILLUSTRATIVE_IMAGE_NOTE}=await import("../src/lib/image-attribution");
 assert.equal(isIllustrativeImage("Lychee soda. Illustrative image by World Treasures; not the manufacturer's packaging."),true);
 assert.equal(isIllustrativeImage("Chamoy. Product photograph: Open Food Facts contributors, CC BY-SA 3.0. Adapted by World Treasures (background removed, centred and resized; label unaltered)."),false);
 assert.equal(isIllustrativeImage(null),false);
 assert.match(ILLUSTRATIVE_IMAGE_NOTE,/not a photograph/);
});

test("storefront cards carry the illustrative flag only for generated pictures",async()=>{
 const {toStorefrontItems}=await import("../src/lib/storefront-products");
 const make=(alt:string)=>({name:"Soda",slug:"soda",category:{name:"Drinks"},images:[{url:"https://res.cloudinary.com/x.png",alt}],variants:[{id:"v",label:"Standard",priceCents:100,inventory:null}]});
 assert.equal(toStorefrontItems([make("Soda. Illustrative image by World Treasures; not the manufacturer's packaging.")])[0].illustrative,true);
 assert.equal("illustrative" in toStorefrontItems([make("Soda")])[0],false);
});

test("other contributor uploads of a barcode keep their visible credit",async()=>{
 const {openFoodFactsProductPage}=await import("../src/lib/image-attribution");
 assert.equal(openFoodFactsProductPage("https://images.openfoodfacts.org/images/products/002/200/001/5921/11.jpg"),"https://world.openfoodfacts.org/product/0022000015921");
 assert.equal(openFoodFactsProductPage("https://images.openfoodfacts.org/images/products/002/200/001/5921/ingredients_en.4.full.jpg"),null);
});
