import test from "node:test";
import assert from "node:assert/strict";
import {attachWeeklyDemand,previousWeeks,demandFilter,demandPriority,demandTotal,demandCompare,type DemandProduct,type DemandTransaction} from "./sohDemand";
const stock=(article:string,stock:number|null,name=article):DemandProduct=>({article,brand:"Samsung",name,source:"Stock",category:"PHONE",stock,price:null,normal:null,stockEvidence:"report"});
const missing=(p:{article:string;name:string;brand:string}):DemandProduct=>({...p,source:"Sales History",category:"Devices",stock:null,price:null,normal:null});
const sale=(sapArticle:string,isoDate:string,qty:number,groupCategory="DEVICES"):DemandTransaction=>({sapArticle,isoDate,qty,groupCategory,productName:sapArticle,brand:"Samsung",amount:1000000});
test("weeks are complete Sunday-Saturday across month/year",()=>{
 assert.deepEqual(previousWeeks("2026-12-21"),[{label:"W-1",start:"2026-12-13",end:"2026-12-19"},{label:"W-2",start:"2026-12-06",end:"2026-12-12"},{label:"W-3",start:"2026-11-29",end:"2026-12-05"}]);
 assert.equal(previousWeeks("2027-01-01")[0].start,"2026-12-20");
});
test("positive stock and no demand excluded; confirmed zero and missing included",()=>{
 const rows=attachWeeklyDemand([stock("A",0),stock("B",2),stock("C",0),stock("D",0)],[],[sale("A","2026-12-13",2),sale("A","2026-12-06",1),sale("A","2026-11-29",3),sale("B","2026-12-19",2),sale("E","2026-12-12",4),sale("C","2026-12-20",1),sale("D","2026-11-28",1),sale("F","2026-12-15",1,"ACCESSORIES")],"2026-12-21",missing);
 const active=rows.filter(p=>demandFilter(p,"out"));
 assert.deepEqual(active.map(p=>p.article),["A","E"]);
 assert.deepEqual(active[0].demandWeeks,[2,1,3]);assert.equal(demandTotal(active[0]),6);
 assert.equal(demandPriority(active[0]),"High");assert.equal(demandPriority(active[1]),"Medium");assert.equal(active[1].stock,null);
 assert.equal(demandFilter(rows.find(p=>p.article==="C")!,"catalog-out"),true);
 assert.equal(rows.reduce((n,p)=>n+Math.max(0,p.stock??0),0),2);
});
test("normalized alias with positive SOH never falsely becomes OOS",()=>{
 const rows=attachWeeklyDemand([stock("SAP-1",5)],[],[sale("SAP1","2026-12-15",2)],"2026-12-21",missing);
 assert.equal(rows.length,1);assert.equal(demandTotal(rows[0]),2);assert.equal(demandFilter(rows[0],"out"),false);
});
test("third week priority, rank ordering, excluded nonpositive quantities",()=>{
 const rows=attachWeeklyDemand([stock("A",0)],[],[sale("A","2026-12-03",3),sale("B","2026-12-17",4),sale("C","2026-12-10",3),sale("Z","2026-12-15",-1)],"2026-12-21",missing).sort(demandCompare);
 assert.deepEqual(rows.map(p=>p.article),["B","C","A"]);assert.equal(demandPriority(rows[2]),"Normal");
});
test("existing catalog candidate enriched only once and remains unverified",()=>{
 const catalog={...stock("E",null),stockEvidence:"not-listed" as const};
 const rows=attachWeeklyDemand([stock("A",1),catalog],[catalog],[sale("E","2026-12-12",4)],"2026-12-21",missing);
 assert.equal(rows.length,2);assert.equal(rows[1].stock,null);assert.deepEqual(rows[1].demandWeeks,[0,4,0]);
});
