import test from "node:test";
import assert from "node:assert/strict";
import { buildStaffScorecard, isoSheetDate, sheetMonthPeriod } from "./staffScorecardSource";

test("QF01 date parser supports ISO, day-first, and Sheets serial dates",()=>{
 assert.equal(isoSheetDate("18-12-2026"),"2026-12-18");
 assert.equal(isoSheetDate("2026/12/18"),"2026-12-18");
 assert.equal(isoSheetDate(46374),"2026-12-18");
});
test("target month parser supports Indonesian and historical month periods",()=>{
 assert.equal(sheetMonthPeriod("Desember 2026"),"2026-12");
 assert.equal(sheetMonthPeriod("November 2026"),"2026-11");
 assert.equal(sheetMonthPeriod("2026-12"),"2026-12");
 assert.equal(sheetMonthPeriod("12/2026"),"2026-12");
});
test("scorecard maps QF01 sales and December Pembagian target by NIK",()=>{
 const result=buildStaffScorecard({
  sales:[["Date","Sales ID","Sales Name","Invoice","SAP Article","SAP Description","Detail Product Type","Qty","Amount","Product Type","Brand Name","Group Category"],["2026-12-01","12345678","Staff One","INV-1","","iPhone","","1","10000000","Devices","Apple","Devices"]],
  targets:[["Bulan","NIK","Nama Staff","","Bobot target","Total Target MTD"],["Desember 2026","12345678","Staff One","","19,5%","1.889.238.000"],["Desember 2026","87654321","Staff Two","","0,0%","0"]],
  engagement:[["ID","Activity Date","Sales ID","Sales Name","Category","Qty","","","Status"],["e1","2026-12-03","12345678","Staff One","CX",1,"","","Active"]],
  nirwana:[["Date","Sales ID","Sales Name","","","","","","Demo Status"],["2026-12-04","12345678","Staff One","","","","","","FULL"]]
 },"2026-12");
 const one=result.staff.find(x=>x.salesId==="12345678"),zero=result.staff.find(x=>x.salesId==="87654321");
 assert.equal(one.targetAmount,1889238000);
 assert.equal(one.targetWeight,.195);
 assert.equal(one.attachmentRate,1);
 assert.equal(zero.targetAmount,0);
 assert.equal(zero.targetWeight,0);
 assert.equal(zero.amount,0);
 assert.equal(result.sources.targets,true);
 assert.equal(result.targetPeriod,"2026-12");
});
test("historical targets map by NIK for the selected month",()=>{
 const result=buildStaffScorecard({
  sales:[["Date","Sales ID","Sales Name","Invoice","SAP Article","SAP Description","Detail Product Type","Qty","Amount","Product Type","Brand Name","Group Category"],["2026-11-01","12345678","Current Name","I1","","","","1","1","Devices","Apple","Devices"]],
  targets:[["Bulan","NIK","Nama Staff","","Bobot target","Total Target MTD"],["November 2026","12345678","Old Sheet Name","","10,0%","500.000"]],
  engagement:[["x"]],nirwana:[["x"]]
 },"2026-11");
 assert.equal(result.staff.find(x=>x.salesId==="12345678")?.targetAmount,500000);
});
test("December 2026 QF01 target acceptance amounts and total are preserved",()=>{
 const people=[
  ["24004971","Liesbeth Febrina","10,0%","968.840.000"],
  ["24016878","Yunita Anggraini","12,0%","1.162.608.000"],
  ["25015216","Andrian Afi Syarfuan","19,5%","1.889.238.000"],
  ["26026303","Surya Adi Permana","19,5%","1.889.238.000"],
  ["26028497","Siti Amelia","19,5%","1.889.238.000"],
  ["26036825","Marchia Audrey S Sinaga","0,0%","0"],
  ["25023726","Elisa Zahra","19,5%","1.889.238.000"],
 ];
 const targets=[["Bulan","NIK","Nama Staff","","Bobot target","Total Target MTD"],...people.map(([id,name,weight,total])=>["Desember 2026",id,name,"",weight,total])];
 const result=buildStaffScorecard({sales:[["Date","Sales ID","Sales Name","Invoice"]],targets,engagement:[["x"]],nirwana:[["x"]]},"2026-12");
 const actual=Object.fromEntries(result.staff.map(x=>[x.salesId,x.targetAmount]));
 for(const [id,, ,total] of people) assert.equal(actual[id],Number(total.replace(/\./g,"")));
 assert.equal(result.staff.reduce((sum,x)=>sum+(x.targetAmount||0),0),9688400000);
});
