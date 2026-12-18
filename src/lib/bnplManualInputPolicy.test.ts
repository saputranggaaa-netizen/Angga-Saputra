import test from "node:test";
import assert from "node:assert/strict";
import {validateBnplManualInput,hasDuplicateBnplTender,existingBnplTenderTotal} from "./bnplManualInputPolicy";
test("BNPL validates synthetic invoice, rupiah amount and supported tender",()=>{
 assert.deepEqual(validateBnplManualInput("QF01TEST2026121401",1250000,"Indodana"),{ok:true,value:{invoice:"QF01TEST2026121401",amount:1250000,tender:"Indodana"}});
});
test("BNPL rejects invalid invoice, fractional or zero amount, and unsupported tender",()=>{
 assert.equal(validateBnplManualInput("x",1000,"Indodana").ok,false);
 assert.equal(validateBnplManualInput("INV-1234",1000.25,"Indodana").ok,false);
 assert.equal(validateBnplManualInput("INV-1234",0,"Indodana").ok,false);
 assert.equal(validateBnplManualInput("INV-1234",1000,"Unknown").ok,false);
});
test("BNPL prevents duplicate invoice/tender and totals synthetic split tenders",()=>{
 const rows=[[null,"INV-1234","1.000.000","Kredivo"],[null,"INV-1234",500000,"Indodana"]];
 assert.equal(hasDuplicateBnplTender(rows,"INV-1234","Kredivo"),true);
 assert.equal(existingBnplTenderTotal(rows,"INV-1234"),1500000);
 assert.equal(existingBnplTenderTotal([[null,"INV-1234","?","Kredivo"]],"INV-1234"),null);
});
