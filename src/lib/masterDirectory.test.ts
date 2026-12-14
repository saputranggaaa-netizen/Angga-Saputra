import test from "node:test";
import assert from "node:assert/strict";
import {parseMaster} from "./masterDirectory";
const header=["NIK","Staff Name","Position"];
const row=[" 00123456 "," Uji  Satu ","Manager"];
test("Directory reads beyond row 32 and reserves privileged roles",()=>{
 const d=parseMaster([header,...Array(12).fill([]),row,[12345678,"Uji","Cashier"],["99000003","Admin","Admin"],["Total"],["12341234","Outside","Sales"]],"99000003",["12345678"]);
 assert.deepEqual(d,{"00123456":{name:"Uji Satu",role:"Staff"},"12345678":{name:"Uji",role:"PIC"}});
});
test("Ambiguous and inactive accounts denied",()=>{
 assert.throws(()=>parseMaster([header,row,row,["12345678","Uji","Non Aktif"]],"",[]));
 assert.throws(()=>parseMaster([["No"],row],"",[]));
});
