import {test} from "node:test";
import assert from "node:assert/strict";
import {validateInventoryChange} from "../src/lib/inventory-audit";
test("stock corrections record positive and negative deltas",()=>{
 assert.deepEqual(validateInventoryChange(8,5,2,"Physical count correction"),{delta:-3,reason:"Physical count correction"});
 assert.equal(validateInventoryChange(5,10,0,"Stock replenishment").delta,5);
});
test("reject unaudited reasons, negative stock and stock below reservation",()=>{
 assert.throws(()=>validateInventoryChange(10,1,2,"Physical stock count"),/reserved/);
 assert.throws(()=>validateInventoryChange(2,-1,0,"Physical stock count"),/negative/);
 assert.throws(()=>validateInventoryChange(2,4,0,"x"),/reason/);
 assert.throws(()=>validateInventoryChange(2,4,0," ".repeat(5)),/reason/);
});
