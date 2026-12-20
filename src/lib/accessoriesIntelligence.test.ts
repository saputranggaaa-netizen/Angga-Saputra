import test from "node:test";
import assert from "node:assert/strict";
import {buildAccessories} from "./accessoriesIntelligence";
const row=(salesId:string,invoice:string,groupCategory:string,amount:number,qty=1)=>({salesId,salesName:salesId,invoice,groupCategory,amount,qty});
test("accessory ratio, standalone contribution, unique attached invoices and VAS exclusion",()=>{
 const [a,b]=buildAccessories([row("1","I1","DEVICES",1000),row("1","I1","DEVICES",1000),row("1","I1","ACCESSORIES",100),row("1","I1","ACCESSORIES",50),row("1","I2","DEVICES",1000),row("1","I3","ACCESSORIES",50),row("1","I2","VAS",999),row("2","I2","ACCESSORIES",200)]);
 assert.equal(a.deviceSales,3000);assert.equal(a.accessorySales,200);assert.equal(a.deviceInvoices,2);assert.equal(a.attachedInvoices,1);assert.equal(a.attachmentRate,.5);assert.equal(a.salesRatio,200/3000);assert.equal(a.contribution,.5);assert.equal(a.gap,0);assert.equal(b.salesRatio,null);assert.equal(b.attachmentRate,null);
});
test("missing invoice, returns and unrelated group excluded; gap and achievement",()=>{
 const [a]=buildAccessories([row("1","A","Apple Devices",1000),row("1","A","Accessories",25),row("1","","Accessories",999),row("1","A","Accessories",-10),row("1","A","OTHER",999)]);
 assert.equal(a.salesRatio,.025);assert.equal(a.gap,25);assert.equal(a.achievement,.5);assert.equal(a.attachmentRate,1);
});
