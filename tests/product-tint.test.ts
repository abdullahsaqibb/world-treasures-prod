import test from "node:test";
import assert from "node:assert/strict";
import tints from "../src/data/product-tints.json";
import {productTint} from "../src/lib/product-tint";
import {toStorefrontItems} from "../src/lib/storefront-products";

const base="https://res.cloudinary.com/tc6mbejf/image/upload/c_limit,w_800,h_800/f_auto,q_auto/v1/world-treasures/product-images/";
test("a cut-out gets its own main colour at 10%; any other picture gets none",()=>{
 const [key,shade]=Object.entries(tints)[0];
 assert.equal(productTint(base+key+".png"),shade+"1a");
 assert.equal(productTint(base+key.slice(0,10)+"000000000000.png"),undefined);
 assert.equal(productTint("/products/takis.webp"),undefined);
 assert.equal(productTint(null),undefined);
});
test("every main colour is a full colour and never near white",()=>{
 for(const [key,c] of Object.entries(tints)){
  assert.match(c,/^#[0-9a-f]{6}$/,key);
  assert.ok(Math.min(...[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)))<235,key+" "+c);
 }
});
test("storefront items carry the shade of their picture",()=>{
 const [key,shade]=Object.entries(tints)[0];
 const product=(url:string)=>({name:"A",slug:"a",category:{name:"Sweets"},images:[{url}],variants:[{id:"v",label:"Standard",priceCents:100,inventory:null}]});
 assert.equal(toStorefrontItems([product(base+key+".png")])[0].tint,shade+"1a");
 assert.equal("tint" in toStorefrontItems([product("/products/pop.webp")])[0],false);
});
