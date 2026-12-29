import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {getPreviewShowcase,homepageShowcaseIds,toShowcaseItems} from "../src/lib/homepage-showcase";
import {ApprovedRegions} from "../src/components/ApprovedRegions";

(globalThis as {React?:typeof React}).React=React;
const row=(id:string,over:object={})=>({id,slug:id,name:"Name of "+id,status:"ACTIVE",createdAt:new Date(0),category:{name:"Sweets",slug:"sweets"},
 images:[{url:"https://res.cloudinary.com/demo/"+id+".png",alt:"photo"}],variants:[{priceCents:1000}],...over});
const prototypes=/Berry Odd|GLOBAL SNACKS|SWEET DISCOVERIES|WORLDWIDE TREATS|CHOCOLATE FINDS|BOLD FLAVOURS|Hicey|Takis/i;

test("homepage list holds imported products only, without repeats or the wrong-pack photo",()=>{
 assert.equal(new Set(homepageShowcaseIds).size,16);
 assert.ok(homepageShowcaseIds.every(id=>/^wt26-\d{4}$/.test(id)));
 assert.ok(!(homepageShowcaseIds as readonly string[]).includes("wt26-0773"));
});
test("each showcase item keeps its own name and photo, in display order, and is never orderable",()=>{
 const items=toShowcaseItems([...homepageShowcaseIds].reverse().map(id=>row(id)));
 assert.deepEqual(items.map(i=>i.id),[...homepageShowcaseIds]);
 for(const i of items){
  assert.equal(i.name,"Name of "+i.id);assert.ok(i.image.endsWith("/"+i.id+".png"));
  assert.equal(i.slug,i.id);assert.equal(i.browseOnly,true);assert.equal(i.stock,0);
 }
});
test("unpublished, unlisted, photo-less and price-less products are left out",()=>{
 const [a,b,c,d]=homepageShowcaseIds;
 assert.deepEqual(toShowcaseItems([row(a,{status:"DRAFT"}),row(b,{images:[]}),row(c,{variants:[]}),row(d,{variants:[{priceCents:0}]}),row("wt26-9999")]),[]);
});
test("server-rendered homepage pictures the first product and carries no prototype content",()=>{
 const [first]=toShowcaseItems([row(homepageShowcaseIds[0])]);
 const html=renderToStaticMarkup(ApprovedRegions({featured:[first]}) as React.ReactElement);
 assert.equal(html.split(`src="${first.image}" alt="${first.name}"`).length-1,2);
 assert.match(html,/BROWSE ONLY/);
 assert.doesNotMatch(html,prototypes);
});
test("with no products the banner and closer look are left out instead of shown empty",()=>{
 const html=renderToStaticMarkup(ApprovedRegions({}) as React.ReactElement);
 assert.doesNotMatch(html,/id="(heroArt|flavourLab)"/);
 assert.doesNotMatch(html,prototypes);
});
test("a banner cut-out is used only with the photo it was made from, and its file exists",()=>{
 const url=(name:string)=>({images:[{url:"https://res.cloudinary.com/demo/"+name+".png"}]});
 const [match]=toShowcaseItems([row("wt26-1356",url("src-row-1311-f975e106503d"))]);
 assert.equal(match.cutout,"/products/hero/wt26-1356.webp");
 assert.ok(readFileSync("public"+match.cutout).length>1000);
 assert.equal(toShowcaseItems([row("wt26-1356",url("another-photo"))])[0].cutout,undefined);
});
test("the saved product copy is used in previews only, and gives the banner seven cut-outs",()=>{
 assert.deepEqual(getPreviewShowcase("production"),[]);
 assert.deepEqual(getPreviewShowcase("development"),[]);
 const items=getPreviewShowcase("preview");
 assert.deepEqual(items.map(i=>i.id),[...homepageShowcaseIds]);
 assert.equal(items.filter(i=>i.cutout).length,7);
});
test("the banner has no fallback to photos with a background",()=>{
 const page=readFileSync("src/app/page.tsx","utf8");
 assert.match(page,/const featured=showcase\.filter\(p=>p\.cutout\)\.slice\(0,7\);/);
});
test("the prototype product script is not loaded",()=>{
 assert.doesNotMatch(readFileSync("src/data/legacy-scripts.json","utf8"),/behavior-03|gsap/);
});
