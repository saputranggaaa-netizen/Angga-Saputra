import test from "node:test";
import assert from "node:assert/strict";
import { buildStaffScorecard, isoSheetDate } from "./staffScorecardSource";
test("QF01 date parser supports ISO, day-first, and Sheets serial dates",()=>{assert.equal(isoSheetDate("18-12-2026"),"2026-12-18");assert.equal(isoSheetDate("2026/12/18"),"2026-12-18");assert.equal(isoSheetDate(46374),"2026-12-18")});
test("scorecard maps actual DATABASE rows, deduplicates invoices, and excludes non-device units",()=>{
 const result=buildStaffScorecard({sales:[["Date","Sales ID","Sales Name","Invoice","SAP Article","SAP Description","Detail Product Type","Qty","Amount","Product Type","Brand Name","Group Category"],["2026-12-01","12345678","Staff One","INV-1","","iPhone","","1","10000000","Devices","Apple","Devices"],["2026-12-01","12345678","Staff One","INV-1","","Case","","1","100000","Accessories","Apple","Accessories"],["2026-12-02","12345678","Staff One","INV-2","","Samsung Phone","","2","20000000","Devices","Samsung","Devices"]],targets:[["","","","","","","","Staff Name","Monthly Target"],["","","","","","","","Staff One",50000000]],engagement:[["ID","Activity Date","Sales ID","Sales Name","Category","Qty","","","Status"],["e1","2026-12-03","12345678","Staff One","CX",1,"","","Active"]],nirwana:[["Date","Sales ID","Sales Name","","","","","","Demo Status"],["2026-12-04","12345678","Staff One","","","","","","FULL"]]},"2026-12");
 assert.equal(result.staff[0].uniqueInvoices,2);assert.equal(result.staff[0].appleUnits,1);assert.equal(result.staff[0].androidUnits,2);assert.equal(result.staff[0].attachmentRate,.5);assert.equal(result.staff[0].targetAmount,50000000);assert.equal(result.sources.appleWatchTryOn,false);
});
test("ambiguous target names are omitted and historical target is unavailable",()=>{
 const sales=[["Date","Sales ID","Sales Name","Invoice","SAP Article","SAP Description","Detail Product Type","Qty","Amount","Product Type","Brand Name","Group Category"],["2026-12-01","12345678","Same Name","I1","","","","1","1","Devices","Apple","Devices"],["2026-12-01","87654321","Same Name","I2","","","","1","1","Devices","Apple","Devices"]];
 const inputs={sales,targets:[["Staff Name","Monthly Target"],["Same Name",500]],engagement:[["x"]],nirwana:[["x"]]};
 assert.equal(buildStaffScorecard(inputs,"2026-12").staff.every(x=>x.targetAmount===null),true);
 assert.equal(buildStaffScorecard(inputs,"2026-11").staff.every(x=>x.targetAmount===null),true);
});
