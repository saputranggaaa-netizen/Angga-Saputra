import test from "node:test";
import assert from "node:assert/strict";
import {buildAccessories} from "./accessoriesIntelligence";
import {coreMetrics,accessoryDetail,performanceNotes,actionPlan,reportGroups} from "./accessoriesReport";
import {buildA4ReportPdf} from "./specCardPdf";
const rows=buildAccessories([
 {salesId:"1",salesName:"Test Staff",invoice:"A",amount:10000000,qty:1,groupCategory:"Apple Devices"},
 {salesId:"1",salesName:"Test Staff",invoice:"A",amount:600000,qty:2,groupCategory:"Accessories"}
]);
test("report uses existing attachment calculations and preserves all metrics",()=>{
 const x=rows[0];const snapshot=JSON.stringify(x);
 assert.deepEqual(coreMetrics(x),[["Invoice attached","1/1"],["Unit Ratio","200.0%"],["Contribution","100.0%"]]);
 assert.equal(accessoryDetail(x,undefined,false).length,5);
 const comparison=accessoryDetail(x,x,true);
 assert.equal(comparison.length,9);
 assert.deepEqual(comparison.slice(-2),[["AR lalu","100.0%"],["Δ AR","+0.0 pp"]]);
 assert.match(performanceNotes(x),/Target ratio tercapai/);
 assert.match(actionPlan(x),/Pertahankan/);
 assert.equal(JSON.stringify(x),snapshot);
});
test("report includes explicit N/A and chunks all staff, without losing any row",()=>{
 const x=buildAccessories([{salesId:"1",salesName:"Test",invoice:"A",amount:50000,qty:1,groupCategory:"Accessories"}])[0];
 assert.equal(x.attachmentRate,null);
 assert.equal(coreMetrics(x)[1][1],"N/A");
 assert.match(performanceNotes(x),/belum tersedia/);
 const list=Array.from({length:10},(_,i)=>i);
 assert.deepEqual(reportGroups(list,3).map(g=>g.length),[3,3,3,1]);
 assert.deepEqual(reportGroups(list,3).flat(),list);
 assert.throws(()=>reportGroups(list,0));
});
test("A4 report generates multiple pages without ticket crop marks",()=>{
 const image={dataUrl:"data:image/jpeg;base64,/9j/2Q==",pixelWidth:1,pixelHeight:1,widthMm:200,heightMm:280,leftMm:5,topMm:8};
 const pdf=new TextDecoder().decode(buildA4ReportPdf([[image],[image]]));
 assert.ok(pdf.includes("/Count 2"));
 assert.ok(pdf.includes("MediaBox [0 0 595.276 841.890]"));
 assert.ok(!pdf.includes("0.25 w 0.68 G"));
});
