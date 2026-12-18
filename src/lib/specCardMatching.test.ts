import test from "node:test";
import assert from "node:assert/strict";
import { chooseSpecCardMatch,rankSpecCardMatches,specCardBrandFromText } from "./specCardMatching";
const products=[
 {article:"XM-17-256",ean:"6941812790012",name:"XIAOMI 17 256GB BLACK",brand:"Xiaomi",normal:9990000,price:8990000,stock:3},
 {article:"XM-17-512",ean:"6941812790013",name:"XIAOMI 17 512GB BLACK",brand:"Xiaomi",normal:10990000,price:10990000,stock:1},
 {article:"SM-S26",ean:"8806099999999",name:"SAMSUNG GALAXY S26 256GB",brand:"Samsung",normal:16999000,price:15999000,stock:2},
];
test("smart matching prioritizes exact SAP Article and EAN",()=>{
 assert.equal(rankSpecCardMatches("SAP ARTICLE XM-17-256",products,"Xiaomi")[0].reason,"sap");
 assert.equal(chooseSpecCardMatch(rankSpecCardMatches("EAN 6941812790013",products,"Xiaomi")),"XM-17-512");
});
test("name matching distinguishes variants and never crosses a brand filter",()=>{
 const rows=rankSpecCardMatches("Xiaomi 17 512GB",products,"Xiaomi");
 assert.equal(rows[0].product.article,"XM-17-512");
 assert.equal(rankSpecCardMatches("Xiaomi 17 512GB",products,"OPPO").length,0);
});
test("brand recognition groups Redmi into Xiaomi",()=>assert.equal(specCardBrandFromText("Redmi Note 17 Pro"),"Xiaomi"));
test("a ticket without a detected brand still gets product-name candidates",()=>{
 const rows=rankSpecCardMatches("17 512GB",products,"Need Review");
 assert.ok(rows.some(row=>row.product.article==="XM-17-512"));
});
