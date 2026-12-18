import { randomUUID } from "node:crypto";
import { resolveOperationsDb } from "../functions/_lib/operations-db";
const send=(res:any,status:number,body:any)=>res.status(status).json(body);
const MAX_PDF_BYTES=2*1024*1024;
const MAX_ACTIVE_BYTES=40*1024*1024;
const cleanName=(value:unknown)=>String(value??"").replace(/[\\/]/g,"_").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,160);
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","private, no-store");
 const identity=req.identity||null,env=req.env||{};
 if(!identity)return send(res,401,{error:"Sesi Store Leader/Admin diperlukan."});
 if(identity.role!=="Admin")return send(res,403,{error:"Hanya Store Leader/Admin yang dapat mengelola template ticket."});
 const db=resolveOperationsDb(env);
 if(!db||typeof db.prepare!=="function")return send(res,503,{error:"Penyimpanan template Production tidak tersedia."});
 try{
  // This is a one-time additive schema migration; runtime requests never create or alter DDL.
  await db.prepare("SELECT id,name,pdf_base64,page_count,size_bytes,active,created_at,updated_at,updated_by FROM spec_card_templates LIMIT 0").all();
  if(req.method==="GET"){
   const id=String(req.query?.id||"");
   if(id){
    if(!/^[a-f0-9-]{36}$/i.test(id))return send(res,400,{error:"ID template tidak valid."});
    const row=await db.prepare("SELECT id,name,pdf_base64,page_count,size_bytes,updated_at FROM spec_card_templates WHERE id=? AND active=1").bind(id).first();
    return row?send(res,200,{template:{id:row.id,name:row.name,pageCount:row.page_count,sizeBytes:row.size_bytes,updatedAt:row.updated_at},pdfBase64:row.pdf_base64}):send(res,404,{error:"Template tidak ditemukan."});
   }
   const rows=await db.prepare("SELECT id,name,page_count,size_bytes,updated_at FROM spec_card_templates WHERE active=1 ORDER BY updated_at DESC LIMIT 50").all();
   return send(res,200,{templates:(rows.results||[]).map((row:any)=>({id:row.id,name:row.name,pageCount:row.page_count,sizeBytes:row.size_bytes,updatedAt:row.updated_at}))});
  }
  if(req.method==="POST"){
   const body=req.body||{},name=cleanName(body.name),pdf=typeof body.pdfBase64==="string"?body.pdfBase64:"",pageCount=Number(body.pageCount);
   if(!name||name.length>160||!name.toLowerCase().endsWith(".pdf")||!/^[A-Za-z0-9+/]+={0,2}$/.test(pdf)||pdf.length>Math.ceil(MAX_PDF_BYTES*4/3)||!Number.isInteger(pageCount)||pageCount<1||pageCount>64)return send(res,400,{error:"PDF template tidak valid atau melebihi 2 MB / 64 halaman."});
   let binary:string;try{binary=atob(pdf)}catch{return send(res,400,{error:"Encoding PDF tidak valid."})}
   if(binary.length<8||binary.length>MAX_PDF_BYTES||binary.slice(0,5)!=="%PDF-")return send(res,400,{error:"File bukan PDF yang valid atau melebihi 2 MB."});
   const usage=await db.prepare("SELECT COUNT(*) AS count,COALESCE(SUM(page_count),0) AS pages,COALESCE(SUM(size_bytes),0) AS total FROM spec_card_templates WHERE active=1").first();
   if(Number(usage?.count||0)>=20||Number(usage?.pages||0)+pageCount>160)return send(res,413,{error:"Batas 20 template atau 160 halaman aktif tercapai."});
   if(Number(usage?.total||0)+binary.length>MAX_ACTIVE_BYTES)return send(res,413,{error:"Kapasitas template aktif maksimal 40 MB."});
   const id=randomUUID(),now=new Date().toISOString(),updatedBy=String(identity.id||"").slice(0,20);
   await db.prepare("INSERT INTO spec_card_templates(id,name,pdf_base64,page_count,size_bytes,active,created_at,updated_at,updated_by) VALUES(?,?,?,?,?,1,?,?,?)")
    .bind(id,name,pdf,pageCount,binary.length,now,now,updatedBy).run();
   return send(res,201,{template:{id,name,pageCount,sizeBytes:binary.length,updatedAt:now}});
  }
  if(req.method==="DELETE"){
   const id=String(req.query?.id||"");
   if(!/^[a-f0-9-]{36}$/i.test(id))return send(res,400,{error:"ID template tidak valid."});
   const result=await db.prepare("UPDATE spec_card_templates SET active=0,updated_at=?,updated_by=? WHERE id=? AND active=1").bind(new Date().toISOString(),String(identity.id||"").slice(0,20),id).run();
   return Number(result.meta?.changes)===1?send(res,200,{ok:true,id}):send(res,404,{error:"Template tidak ditemukan."});
  }
  return send(res,405,{error:"Metode tidak diizinkan."});
 }catch(error){
  const message=error instanceof Error?error.message:"Unknown storage error";
  console.error("Spec card template storage error",{message});
  return send(res,503,{error:"Storage template belum siap. Pastikan migrasi tabel spec_card_templates telah diterapkan."});
 }
}
