import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { parseRawSalesWorkbook } from "./rawSalesUploadParser";

function workbook(days=18,brokenSubtotal=false){
 const rows:unknown[][]=[];let total=0;
 for(let day=1;day<=days;day++){
  const date=String(day).padStart(2,"0")+"-12-2026",amount=1000000;total+=amount;
  rows.push([date,null,null],["99999999 / SYNTHETIC QA",null,null],["SYNTHETIC QA PRODUCT","SYNTHETIC-ARTICLE",null],[amount,"99990000"+String(day).padStart(2,"0"),amount]);
  rows.push(["Total For 99999999 / SYNTHETIC QA",amount+(brokenSubtotal&&day===1?1:0),null]);
 }
 rows.push(["Page: 1 of 1",null,null],["Grand Total:",total,null]);
 const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),"RAW SalesPerson");
 return XLSX.write(book,{type:"base64",bookType:"xlsx"});
}
test("RAW Salespersonwise parser validates synthetic cumulative daily blocks without writing Sheets",async()=>{
 const result=await parseRawSalesWorkbook("synthetic-salespersonwise.xlsx",workbook());
 assert.equal(result.dates.length,18);assert.equal(result.staff,1);assert.equal(result.transactions,18);
 assert.equal(result.invoices,18);assert.equal(result.grand,18000000);assert.equal(result.date,"2026-12-01");assert.equal(result.endDate,"2026-12-18");
});
test("RAW parser rejects a mismatched synthetic staff subtotal",async()=>{
 await assert.rejects(parseRawSalesWorkbook("synthetic-salespersonwise.xlsx",workbook(18,true)),/Subtotal staff tidak cocok/);
});
test("RAW parser rejects extension and ZIP-signature mismatch",async()=>{
 await assert.rejects(parseRawSalesWorkbook("synthetic.xls",workbook()),/Isi file bukan Excel asli/);
});
