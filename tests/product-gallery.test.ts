import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {captionAfterSave,captionForAddedImage,removedCreditKey,saveGallery} from "../src/lib/product-gallery";
import {imageSourcePage,isIllustrativeImage,imageAltText} from "../src/lib/image-attribution";
const A="https://res.cloudinary.com/x/image/upload/v1/a.png",B="https://res.cloudinary.com/x/image/upload/v1/b.png",C="https://res.cloudinary.com/x/image/upload/v1/c.png";
const credit=". Product photograph: Open Food Facts contributors, CC BY-SA 3.0. Adapted by World Treasures (background replaced, centred and resized, shadow added; label unaltered). Original: https://images.openfoodfacts.org/images/products/316/893/015/9834/front_fr.30.full.jpg";
type Row={id:string;url:string;alt:string|null;sortOrder:number};
/** Runs the real gallery saves against in-memory tables, so several saves can follow each other. */
function store(rows:Row[]){
 const table=rows.map(r=>({...r})),content=new Map<string,{key:string;draftValue:string;publishedValue?:string|null}>();let n=0;
 const tx={
  productImage:{
   update:async({where,data}:{where:{id:string};data:Partial<Row>})=>{Object.assign(table.find(r=>r.id===where.id)!,data);},
   create:async({data}:{data:{url:string;alt:string;sortOrder:number}})=>{table.push({id:"new"+n++,url:data.url,alt:data.alt,sortOrder:data.sortOrder});},
   deleteMany:async({where}:{where:{id:{in:string[]}}})=>{for(const id of where.id.in)table.splice(table.findIndex(r=>r.id===id),1);}
  },
  storeContent:{
   findUnique:async({where}:{where:{key:string}})=>content.get(where.key)??null,
   upsert:async({where,create,update}:{where:{key:string};create:{key:string;draftValue:string};update:{draftValue:string}})=>{const old=content.get(where.key);content.set(where.key,old?{...old,...update}:create);}
  }
 } as unknown as Parameters<typeof saveGallery>[0];
 const sorted=()=>table.map(r=>({...r})).sort((x,y)=>x.sortOrder-y.sortOrder);
 return {tx,content,save:async(gallery:string[],oldName:string,newName=oldName)=>{await saveGallery(tx,{productId:"p",oldName,newName,existing:sorted(),gallery});return sorted();}};
}
const save=(rows:Row[],gallery:string[],oldName:string,newName:string)=>store(rows).save(gallery,oldName,newName);
test("saving a product without changes keeps the photo credit",async()=>{
 const [row]=await save([{id:"1",url:A,alt:"7UP Cherry"+credit,sortOrder:0}],[A],"7UP Cherry","7UP Cherry");
 assert.equal(row.alt,"7UP Cherry"+credit);
 assert.equal(imageSourcePage(row.url,row.alt),"https://world.openfoodfacts.org/product/3168930159834");
});
test("renaming a product updates the spoken name and keeps the credit",async()=>{
 const [row]=await save([{id:"1",url:A,alt:"7UP Cherry"+credit,sortOrder:0}],[A],"7UP Cherry","7UP Cherry Can");
 assert.equal(row.alt,"7UP Cherry Can"+credit);
 assert.equal(imageAltText(row.alt,"7UP Cherry Can"),"7UP Cherry Can");
 assert.ok(imageSourcePage(row.url,row.alt));
});
test("reordering, adding and removing pictures leaves the other credits alone",async()=>{
 const out=await save([{id:"1",url:A,alt:"Soda"+credit,sortOrder:0},{id:"2",url:B,alt:"Soda",sortOrder:1}],[C,A],"Soda","Soda");
 assert.deepEqual(out.map(r=>[r.url,r.alt]),[[C,"Soda"],[A,"Soda"+credit]]);
});
test("the illustrative label survives a save and a rename",async()=>{
 const alt="Lychee soda. Illustrative image by World Treasures; not the manufacturer's packaging.";
 assert.equal(isIllustrativeImage(captionAfterSave(alt,"Lychee soda","Lychee soda")),true);
 const renamed=captionAfterSave(alt,"Lychee soda","Lychee drink");
 assert.equal(isIllustrativeImage(renamed),true);assert.ok(renamed.startsWith("Lychee drink. "));
});
test("older caption formats and hand-written descriptions are kept",()=>{
 const pack="Product pack photograph: Capri-Sun. Barcode 4000177171912. Source: Open Food Facts contributors, CC BY-SA 3.0. Original: https://images.openfoodfacts.org/images/products/400/017/717/1912/front_cs.31.full.jpg";
 assert.equal(captionAfterSave(pack,"Capri-Sun","Capri-Sun Alarm"),pack);
 assert.equal(captionAfterSave("Cola product pack photo. Supplier catalog barcode 1. Reference: https://example.com/a","Cola","Cola Can"),"Cola Can product pack photo. Supplier catalog barcode 1. Reference: https://example.com/a");
 assert.equal(captionAfterSave("Blue bag, front","Crisps","Crisps XL"),"Blue bag, front");
});
test("plain captions still follow the product name",()=>{
 for(const alt of [null,undefined,""," ","Crisps"])assert.equal(captionAfterSave(alt,"Crisps","Crisps XL"),"Crisps XL");
});
test("the product editor saves pictures only through saveGallery",()=>{
 const source=fs.readFileSync("src/app/admin/actions.ts","utf8"),update=source.slice(source.indexOf("export async function updateCatalogProduct"),source.indexOf("export async function createCategory"));
 assert.match(update,/await saveGallery\(tx,/);assert.doesNotMatch(update,/productImage\./);
});
test("a removed picture gets its credit back when it is added again in a later save",async()=>{
 const s=store([{id:"1",url:A,alt:"Soda"+credit,sortOrder:0},{id:"2",url:B,alt:"Soda",sortOrder:1}]);
 assert.deepEqual((await s.save([B],"Soda")).map(r=>r.url),[B]);
 const out=await s.save([B,A],"Soda");
 assert.deepEqual(out.map(r=>[r.url,r.alt]),[[B,"Soda"],[A,"Soda"+credit]]);
 assert.ok(imageSourcePage(out[1].url,out[1].alt));
});
test("the credit also returns after a rename in between, and after removing the picture twice",async()=>{
 const s=store([{id:"1",url:A,alt:"Soda"+credit,sortOrder:0}]);
 await s.save([],"Soda");await s.save([],"Soda","Soda Can");
 assert.equal((await s.save([A],"Soda Can"))[0].alt,"Soda Can"+credit);
 await s.save([],"Soda Can","Soda Tin");
 assert.equal((await s.save([A],"Soda Tin"))[0].alt,"Soda Tin"+credit);
});
test("the illustrative label returns with a re-added picture",async()=>{
 const s=store([{id:"1",url:A,alt:"Soda. Illustrative image by World Treasures; not the manufacturer's packaging.",sortOrder:0}]);
 await s.save([],"Soda");assert.equal(isIllustrativeImage((await s.save([A],"Soda"))[0].alt),true);
});
test("kept credits stay unpublished, and pictures without a credit are not recorded",async()=>{
 const s=store([{id:"1",url:A,alt:"Soda"+credit,sortOrder:0},{id:"2",url:B,alt:"Soda",sortOrder:1},{id:"3",url:C,alt:null,sortOrder:2}]);
 await s.save([],"Soda");
 assert.deepEqual([...s.content.keys()],[removedCreditKey(A)]);
 assert.equal(s.content.get(removedCreditKey(A))!.publishedValue??null,null);
 assert.equal(await captionForAddedImage(s.tx,B,"Soda"),"Soda");
});
test("every way of adding a picture in the admin looks for a kept credit",()=>{
 for(const file of ["src/app/admin/actions.ts","src/app/api/admin/media/batch-link/route.ts"]){
  const creates=fs.readFileSync(file,"utf8").match(/productImage\.create\([\s\S]*?\}\}\)/g)||[];
  assert.equal(creates.length,1,file);for(const create of creates)assert.match(create,/alt:await captionForAddedImage\(tx,/,file);
 }
});
