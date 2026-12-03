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
