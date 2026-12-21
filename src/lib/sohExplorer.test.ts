import test from "node:test";
import assert from "node:assert/strict";
import {buildSohCollection,stockMatchesFilter,isSohCandidate,stockEvidenceLabel,type SohProduct} from "./sohExplorer";
const stock=(article:string,n:number|null,name=article):SohProduct=>({article,brand:"Samsung",name,source:"Stock",category:"PHONE",stock:n,price:null,normal:null});
const catalog=(article:string,status="ACTIVE",category="PHONE",name=article):SohProduct=>({article,brand:"Samsung",name,source:"Android",category,deviceCategory:category,catalogStatus:status,stock:null,price:1000000,normal:1000000});
test("positive-only SOH shows missing active devices as candidates, not zero",()=>{
 const rows=buildSohCollection([stock("SAP1",2),stock("SAP2",0),stock("SAP3",-1)],[catalog("SAP1"),catalog("SAP2"),catalog("SAP4"),catalog("SAP5","EOL"),catalog("SAP6","ACTIVE","CASE")]);
 assert.deepEqual(rows.filter(p=>stockMatchesFilter(p,"out")).map(p=>p.article),["SAP2","SAP4"]);
 assert.equal(rows.find(p=>p.article==="SAP4")?.stock,null);
 assert.equal(rows.filter(isSohCandidate).length,1);
 assert.ok(rows.filter(p=>stockMatchesFilter(p,"unknown")).some(p=>p.article==="SAP3"));
 assert.equal(rows.filter(p=>p.stock===0).length,1);
 assert.equal(rows.reduce((n,p)=>n+Math.max(0,p.stock??0),0),2);
});
test("normalized alias is not counted as a duplicate or out of stock",()=>{
 const rows=buildSohCollection([stock("SAP-1",5)],[catalog("SAP1")]);
 assert.equal(rows.length,1);
 assert.equal(rows[0].stock,5);
});
test("Apple price-list devices included without claiming active status or verified zero",()=>{
 const apple={...catalog("APPLE1"),brand:"Apple",source:"Apple",deviceCategory:"Apple Device - iPhone",catalogStatus:"PRICE_LISTED",name:"iPhone model 256GB Black"};
 const rows=buildSohCollection([stock("SAP1",1)],[apple]);
 assert.equal(rows[1].stock,null);
 assert.match(stockEvidenceLabel(rows[1]),/belum terverifikasi/);
 assert.equal(buildSohCollection([], [apple]).length,0);
});
test("duplicate conflicting catalog descriptions remain unverified, not OOS",()=>{
 const rows=buildSohCollection([stock("SAP1",1)],[catalog("SAP2","ACTIVE","PHONE","Model A"),catalog("SAP2","ACTIVE","PHONE","Model B")]);
 assert.equal(rows[1].stockEvidence,"ambiguous");
 assert.equal(stockMatchesFilter(rows[1],"out"),false);
 assert.equal(stockMatchesFilter(rows[1],"unknown"),true);
});
