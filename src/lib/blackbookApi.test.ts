import test from "node:test";
import assert from "node:assert/strict";
import handler from "../../api/blackbook";

type Row=Record<string,any>;
class MemoryStatement{
 sql:string;values:any[]=[];
 constructor(private db:MemoryDb,sql:string){this.sql=sql}
 bind(...v:any[]){this.values=v;return this}
 async all(){
  if(this.sql.includes("WHERE id=?"))return {results:this.db.entries.filter(x=>x.id===this.values[0])};
  if(this.sql.includes("FROM preview_blackbook b"))return {results:this.db.entries};
  if(this.sql.includes("FROM preview_blackbook_audit"))return {results:this.db.audit};
  return {results:[]};
 }
}
class MemoryDb{
 entries:Row[]=[];audit:Row[]=[];
 prepare(sql:string){return new MemoryStatement(this,sql)}
 async batch(stmts:MemoryStatement[]){
  const out:any[]=[];let changed=0;
  for(const s of stmts){const p=s.values;let n=0;
   if(s.sql.startsWith("INSERT INTO preview_blackbook (")){
    this.entries.push({id:p[0],salesId:p[1],salesName:p[2],category:p[3],incidentDate:p[4],description:p[5],evidence:p[6],clarification:p[7],coaching:p[8],resolutionStatus:p[9],verified:p[10],penaltyPoints:p[11],createdAt:p[12],createdBy:p[13],updatedAt:p[14],updatedBy:p[15]});n=1;
   }else if(s.sql.startsWith("UPDATE preview_blackbook SET")){
    const x=this.entries.find(e=>e.id===p[13]&&e.updatedAt===p[14]);
    if(x){Object.assign(x,{salesId:p[0],salesName:p[1],category:p[2],incidentDate:p[3],description:p[4],verified:p[5],penaltyPoints:p[6],evidence:p[7],clarification:p[8],coaching:p[9],resolutionStatus:p[10],updatedAt:p[11],updatedBy:p[12]});n=1}
   }else if(s.sql.startsWith("DELETE FROM preview_blackbook")){
    const i=this.entries.findIndex(e=>e.id===p[0]&&e.updatedAt===p[1]);if(i>=0){this.entries.splice(i,1);n=1}
   }else if(s.sql.startsWith("INSERT INTO preview_blackbook_audit")){
    const [id,blackbookId,action,details,actorId,actorName,createdAt]=p;
    if(!s.sql.includes("WHERE changes()=1")||changed===1){this.audit.push({id,blackbookId,action,details,actorId,actorName,createdAt});n=1}
   }
   changed=n;out.push({meta:{changes:n}});
  }
  return out;
 }
}
function response(){return {code:200,data:null as any,setHeader(){},status(n:number){this.code=n;return this},json(v:any){this.data=v;return this}}}
const env=(db:MemoryDb)=>({BLACKBOOK:"true",DIGIPLUS_PRODUCTION_ENABLED:"false",DIGIPLUS_PREVIEW_DB:db});
const admin={id:"22008089",name:"Test Admin",role:"Admin"};
test("Blackbook blocks staff and supports isolated admin create, read, update, verify and delete with audit",async()=>{
 const db=new MemoryDb(),denied=response();
 await handler({method:"POST",url:"/api/blackbook",env:env(db),identity:{id:"22000001",name:"Staff",role:"Staff"},body:{action:"create"}},denied);
 assert.equal(denied.code,403);assert.equal(db.entries.length,0);
 const created=response();
 await handler({method:"POST",url:"/api/blackbook",env:env(db),identity:admin,body:{action:"create",salesId:"22000001",salesName:"Synthetic Staff",category:"Moderate",incidentDate:"2026-12-18",description:"Synthetic isolated coaching note"}},created);
 assert.equal(created.code,201);assert.equal(db.entries.length,1);
 const id=created.data.id,read=response();
 await handler({method:"GET",url:"/api/blackbook",env:env(db),identity:admin},read);
 assert.equal(read.code,200);assert.equal(read.data.entries.length,1);
 const first=db.entries[0],updated=response();
 await handler({method:"POST",url:"/api/blackbook",env:env(db),identity:admin,body:{action:"update",id,updatedAt:first.updatedAt,category:"Major",description:"Updated synthetic coaching note"}},updated);
 assert.equal(updated.code,200);assert.equal(db.entries[0].category,"Major");
 const current=db.entries[0],verified=response();
 await handler({method:"POST",url:"/api/blackbook",env:env(db),identity:admin,body:{action:"verify",id,updatedAt:current.updatedAt}},verified);
 assert.equal(verified.code,200);assert.equal(db.entries[0].penaltyPoints,10);
 const last=db.entries[0],deleted=response();
 await handler({method:"POST",url:"/api/blackbook",env:env(db),identity:admin,body:{action:"delete",id,updatedAt:last.updatedAt}},deleted);
 assert.equal(deleted.code,200);assert.equal(db.entries.length,0);
 assert.ok(db.audit.some(x=>x.action==="deleted"));
});
