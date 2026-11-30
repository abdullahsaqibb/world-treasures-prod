import {test} from "node:test";
import assert from "node:assert/strict";
import {verifiedSubtotal} from "../src/lib/checkout-preflight";
const line=(qty:number,price:number,total:number)=>({
 variantId:"test",sku:"TEST",productName:"Test snack",quantity:qty,
 unitPriceCents:price,lineTotalCents:total
});
test("server-calculated line amounts are aggregated in cents",()=>{
 assert.equal(verifiedSubtotal([line(2,2500,5000),line(1,799,799)]),5799);
});
test("tampered totals and malformed quantities fail closed",()=>{
 assert.throws(()=>verifiedSubtotal([line(2,2500,100)]),/Invalid/);
 assert.throws(()=>verifiedSubtotal([line(-1,2500,-2500)]),/Invalid/);
 assert.throws(()=>verifiedSubtotal([line(1,-1,-1)]),/Invalid/);
 assert.throws(()=>verifiedSubtotal([]),/Invalid/);
 assert.throws(()=>verifiedSubtotal([line(1,100000001,100000001)]),/exceeds/);
});
