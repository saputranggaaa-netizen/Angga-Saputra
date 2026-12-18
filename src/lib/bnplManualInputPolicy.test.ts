import test from "node:test";
import assert from "node:assert/strict";
import {validateBnplManualInput,hasDuplicateBnplTender,existingBnplTenderTotal,isAvailableBnplInputRow,isBnplDateFormulaForRow,buildBnplDateFormula,isBlankBnplAmountFormulaForRow} from "./bnplManualInputPolicy";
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

test("BNPL recognizes empty input columns with the verified amount formula",()=>{
 const date='=IF(G88=""; ""; IFERROR(INDEX(FILTER(DATABASE!$A:$A; DATABASE!$D:$D=G88); 1); ""))';
 const amount='=IF(G60=""; ""; IFERROR(SUMIF(DATABASE!$D:$D; G60; DATABASE!$I:$I); ""))';
 assert.equal(isBnplDateFormulaForRow(date,88),true);
 assert.equal(isBnplDateFormulaForRow(date,89),false);
 assert.equal(buildBnplDateFormula(date,88,89),'=IF(G89=""; ""; IFERROR(INDEX(FILTER(DATABASE!$A:$A; DATABASE!$D:$D=G89); 1); ""))');
 assert.equal(isBlankBnplAmountFormulaForRow(amount,60),true);
 assert.equal(isAvailableBnplInputRow(["",amount,""],60),true);
 assert.equal(isAvailableBnplInputRow(["INV-1",amount,""],60),false);
 assert.equal(isAvailableBnplInputRow(["","=SUM(A1:A2)",""],60),false);
});
test("BNPL accepts Laku6 alias and stores canonical tender label",()=>{
 assert.deepEqual(validateBnplManualInput("100013292",2900000,"Laku6"),{ok:true,value:{invoice:"100013292",amount:2900000,tender:"Laku 6"}});
 assert.equal(hasDuplicateBnplTender([[null,"100013292",2900000,"Laku 6"]],"100013292","Laku6"),true);
});
