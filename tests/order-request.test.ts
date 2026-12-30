import {test} from "node:test";
import assert from "node:assert/strict";
import {CheckoutRejected,normalizeSouthAfricanPhone,orderIdentity,parseOrderRequest} from "../src/lib/order-request";
import {orderCreationEnabled} from "../src/lib/order-creation";
import {payFastSettings} from "../src/lib/payfast";
const good={key:"0b6c2a52-6f0e-4b39-9d7e-3f1f2f0a1b2c",service:"DOOR_TO_DOOR",cityId:"city-1",name:" Test  Shopper ",email:"Shopper@Example.com",phone:"082 123 4567",line1:"1 Example Road",line2:"",postalCode:"6070",lines:[{variantId:"v1",quantity:2}],expectedTotalCents:12500};
test("details are cleaned and normalised",()=>{
 const r=parseOrderRequest(good);
 assert.equal(r.name,"Test Shopper");assert.equal(r.email,"shopper@example.com");assert.equal(r.phone,"+27821234567");
});
test("bad details are refused",()=>{
 for(const change of [{key:"short"},{service:"LOCAL"},{cityId:""},{name:"A"},{email:"nope"},{phone:"12345"},{line1:""},{postalCode:"607"},{postalCode:"abcd"},{lines:[]},{lines:[{variantId:"v1",quantity:-1}]},{expectedTotalCents:1.5},{service:"LOCKER_TO_LOCKER"}])
  assert.throws(()=>parseOrderRequest({...good,...change}),CheckoutRejected,JSON.stringify(change));
 for(const input of [null,[],"x"])assert.throws(()=>parseOrderRequest(input),CheckoutRejected);
});
test("phone formats",()=>{
 for(const p of ["0821234567","+27 82 123 4567","27821234567","(082) 123-4567"])assert.equal(normalizeSouthAfricanPhone(p),"+27821234567");
 assert.throws(()=>normalizeSouthAfricanPhone("+44 20 7946 0958"));
});
test("the same request always has the same identity; another basket or key does not",()=>{
 const id=(change={})=>orderIdentity(parseOrderRequest({...good,...change})).id;
 assert.equal(id(),id());assert.equal(id(),id({expectedTotalCents:1}));
 assert.notEqual(id(),id({lines:[{variantId:"v1",quantity:3}]}));
 assert.notEqual(id(),id({key:"11111111-6f0e-4b39-9d7e-3f1f2f0a1b2c"}));
 assert.match(orderIdentity(parseOrderRequest(good)).orderNumber,/^WT-\d{6}-[A-Z2-9]{8}$/);
});
test("ordering is off by default and never opens payment",()=>{
 assert.equal(orderCreationEnabled({} as NodeJS.ProcessEnv),false);
 assert.equal(orderCreationEnabled({CHECKOUT_ORDERS_ENABLED:"true"} as unknown as NodeJS.ProcessEnv),true);
 assert.equal(payFastSettings().checkoutEnabled,false);
});
