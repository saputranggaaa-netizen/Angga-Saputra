import test from "node:test";
import assert from "node:assert/strict";
import { classifyDeviceCategory, countValidAppleWatchTryOns, finalScore, scoreAchievement, scoreAttachment, scoreUnits, scoreWorkDiscipline, weightsTotal100 } from "./scorecardMath";

const weights = { salesAchievement:40, appleDevices:15, androidDevices:15, cx:5, googleReview:5, mapclub:5, appleWatchTryOn:5, workDiscipline:10 };

test("default scorecard weights sum to exactly 100",()=>{assert.equal(weightsTotal100(weights),true);assert.equal(weightsTotal100({...weights,workDiscipline:11}),false)});
test("achievement and unit scores cap at their weights",()=>{assert.equal(scoreAchievement(200,100,40),40);assert.equal(scoreUnits(60,30,15),15);assert.equal(scoreAchievement(25,100,40),10)});
test("source LOB is authoritative for Apple and Android device unit matching",()=>{assert.equal(classifyDeviceCategory({lob:"Apple Devices",brand:"APPLE"}),"apple");assert.equal(classifyDeviceCategory({lob:"Android Devices",brand:"SAMSUNG"}),"android");assert.equal(classifyDeviceCategory({lob:"Accessories",subLob:"AirPods",product:"AirPods Uji 5"}),"other")});
test("attachment uses total activity divided by unique invoices and caps component score",()=>{assert.deepEqual(scoreAttachment(2,1,.20,5),{rate:2,score:5});assert.deepEqual(scoreAttachment(1,10,.20,5),{rate:.1,score:2.5})});
test("zero invoices and missing targets return N/A",()=>{assert.deepEqual(scoreAttachment(3,0,.1,5),{rate:null,score:null});assert.equal(scoreAchievement(10,0,40),null);assert.equal(finalScore({sales:10,tryOn:null}),null)});
test("Try On requires explicit activity evidence but no linked invoice",()=>{
 const row={salesId:"01",date:"2026-12-01",status:"FULL",features:[true]};
 assert.equal(countValidAppleWatchTryOns([row],"01","2026-12"),null);
 const valid={...row,tryOn:true};
 assert.equal(countValidAppleWatchTryOns([valid,valid,{...valid,tryOn:false},{...valid,salesId:"1"},{...valid,date:"2026-11-01"},{...valid,status:"DRAFT"}],"01","2026-12"),2);
 for(const n of [0,50,100,150])assert.equal(scoreAchievement(n,100,40),Math.min(n,100)*.4);
});
test("verified discipline deduction is capped at 10 and unavailable source returns N/A",()=>{assert.equal(scoreWorkDiscipline(4,10,true),6);assert.equal(scoreWorkDiscipline(22,10,true),0);assert.equal(scoreWorkDiscipline(0,10,false),null)});
test("complete score is capped at 100",()=>{assert.equal(finalScore({a:60,b:60}),100);assert.equal(finalScore({a:40,b:60}),100)});
