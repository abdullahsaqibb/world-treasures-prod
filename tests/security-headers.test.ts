import {test} from "node:test";
import assert from "node:assert/strict";
import config from "../next.config";

test("customer account and one-time verification routes never expose referrer or cache",async()=>{
 const routes=await config.headers?.();
 assert.ok(routes);
 for(const source of ["/account/:path*","/account"]){
  const route=routes.find(x=>x.source===source);
  assert.ok(route,"Missing account security headers for "+source);
  const headers=Object.fromEntries(route.headers.map(h=>[h.key.toLowerCase(),h.value]));
  assert.equal(headers["referrer-policy"],"no-referrer");
  assert.match(headers["cache-control"],/no-store/);
  assert.match(headers["x-robots-tag"],/noindex/);
 }
});
test("global storefront routes retain anti-framing and MIME-type protections",async()=>{
 const routes=await config.headers?.();
 const root=routes?.find(x=>x.source==="/:path*");
 assert.ok(root);
 const headers=Object.fromEntries(root.headers.map(h=>[h.key.toLowerCase(),h.value]));
 assert.equal(headers["x-frame-options"],"DENY");
 assert.equal(headers["x-content-type-options"],"nosniff");
});
