import test from "node:test";
import assert from "node:assert/strict";
import {createDemandReport,demandReportSheet,demandReportSummary,paginateDemandRows,makeDemandPdf} from "./sohDemandReport";
import {previousWeeks,type DemandProduct} from "./sohDemand";
const p=(article:string,stock:number|null,weeks:[number,number,number]):DemandProduct=>({article,name:"Device "+article,brand:"Samsung",source:"Stock",category:"PHONE",stock,price:null,normal:null,stockEvidence:stock===null?"not-listed":"report",demandWeeks:weeks,demandLastSale:"2026-12-17"});
const weeks=previousWeeks("2026-12-21");
test("report exports only supplied active demand rows, prioritizes W-1, preserves unknown stock",()=>{
 const input=[p("B",null,[0,2,0]),p("C",4,[8,0,0]),p("A",0,[1,2,3]),p("D",0,[0,0,0])];
 const r=createDemandReport(input,weeks,"Samsung","21/12/2026");
 assert.deepEqual(r.rows.map(x=>x.article),["A","B"]);
 assert.equal(r.confirmed,1);assert.equal(r.verify,1);assert.equal(r.units,8);
 const table=demandReportSheet(r);
 assert.equal(table[1].SOH,"N/A");assert.equal(table[0]["Total 3W"],6);
 assert.equal(table[0].Priority,"High");assert.equal(table[1].Priority,"Medium");
 assert.equal(input[0].article,"B");assert.ok(demandReportSummary(r).some(row=>row[0]==="W-1"&&row[1]==="2026-12-13"));
});
test("pagination does not drop rows or split a row",()=>{
 const rows=[{height:50,id:1},{height:60,id:2},{height:40,id:3},{height:80,id:4}];
 const pages=paginateDemandRows(rows,100);assert.deepEqual(pages.map(p=>p.map(r=>r.id)),[[1],[2,3],[4]]);
 assert.throws(()=>paginateDemandRows([{height:101}],100));
});
test("PDF is a multi-page A4 landscape document with repeated page images",()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,"document");
 const ctx={font:"",fillStyle:"",textAlign:"left",measureText:(s:string)=>({width:s.length*12}),fillText:()=>{},fillRect:()=>{}};
 Object.defineProperty(globalThis,"document",{configurable:true,value:{createElement:()=>({width:0,height:0,getContext:()=>ctx,toDataURL:()=>"data:image/jpeg;base64,/9j/2Q=="})}});
 try{
 const r=createDemandReport(Array.from({length:45},(_,i)=>p("SKU"+i,0,[1,0,0])),weeks,"All devices","21/12/2026");
 const pdf=new TextDecoder().decode(makeDemandPdf(r));
 assert.match(pdf,/MediaBox \[0 0 841\.890 595\.276\]/);
 const pageCount=Number(pdf.match(/\/Count (\d+)/)?.[1]);assert.ok(pageCount>=3);
 assert.equal((pdf.match(/\/Subtype \/Image/g)||[]).length,pageCount);
 assert.doesNotMatch(pdf,/0\.25 w 0\.68 G/);
 }finally{if(original)Object.defineProperty(globalThis,"document",original);else Reflect.deleteProperty(globalThis,"document")}
});
