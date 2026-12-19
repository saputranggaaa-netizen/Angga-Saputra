import { randomUUID } from "node:crypto";
import { resolveOperationsDb } from "../functions/_lib/operations-db";
import { joinSpecCardPdfChunks, splitSpecCardPdfBase64 } from "../src/lib/specCardTemplateChunks";

const send=(res:any,status:number,body:any)=>res.status(status).json(body);
const MAX_PDF_BYTES=25*1024*1024;
const MAX_ACTIVE_BYTES=125*1024*1024;
const MAX_TEMPLATE_COUNT=20;
const MAX_PAGE_COUNT=64;
const MAX_ACTIVE_PAGES=160;
const MAX_BATCH_ROWS=40;
const cleanName=(value:unknown)=>String(value??"").replace(/[\\/]/g,"_").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,160);
const validId=(value:string)=>/^[a-f0-9-]{36}$/i.test(value);

async function storeChunks(db:any,id:string,chunks:string[]){
 for(let offset=0;offset<chunks.length;offset+=MAX_BATCH_ROWS){
  const batch=chunks.slice(offset,offset+MAX_BATCH_ROWS).map((value,index)=>
   db.prepare("INSERT INTO spec_card_template_chunks(template_id,chunk_index,chunk_base64) VALUES(?,?,?)")
    .bind(id,offset+index,value)
  );
  await db.batch(batch);
 }
}
const view=(row:any)=>({id:row.id,name:row.name,pageCount:row.page_count,sizeBytes:row.size_bytes,updatedAt:row.updated_at});
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","private, no-store");
 const identity=req.identity||null,env=req.env||{};
 if(!identity)return send(res,401,{error:"Sesi Store Leader/Admin diperlukan."});
 if(identity.role!=="Admin")return send(res,403,{error:"Hanya Store Leader/Admin yang dapat mengelola template ticket."});
 const db=resolveOperationsDb(env);
 if(!db||typeof db.prepare!=="function")return send(res,503,{error:"Penyimpanan template Production tidak tersedia."});
 try{
  await Promise.all([
   db.prepare("SELECT id,name,pdf_base64,page_count,size_bytes,active,created_at,updated_at,updated_by FROM spec_card_templates LIMIT 0").all(),
   db.prepare("SELECT id,name,page_count,size_bytes,active,created_at,updated_at,updated_by FROM spec_card_template_files LIMIT 0").all(),
   db.prepare("SELECT template_id,chunk_index,chunk_base64 FROM spec_card_template_chunks LIMIT 0").all()
  ]);
  if(req.method==="GET"){
   const id=String(req.query?.id||"");
   if(id){
    if(!validId(id))return send(res,400,{error:"ID template tidak valid."});
    const file=await db.prepare("SELECT id,name,page_count,size_bytes,updated_at FROM spec_card_template_files WHERE id=? AND active=1").bind(id).first();
    if(file){
     const result=await db.prepare("SELECT chunk_index,chunk_base64 FROM spec_card_template_chunks WHERE template_id=? ORDER BY chunk_index").bind(id).all();
     const chunks=(result.results||[]).map((part:any)=>({index:Number(part.chunk_index),base64:String(part.chunk_base64||"")}));
     let pdfBase64:string;
     try{pdfBase64=joinSpecCardPdfChunks(chunks,4*Math.ceil(Number(file.size_bytes)/3))}
     catch{return send(res,503,{error:"Potongan PDF template tidak lengkap. Import ulang template."})}
     return send(res,200,{template:view(file),pdfBase64});
    }
    const legacy=await db.prepare("SELECT id,name,pdf_base64,page_count,size_bytes,updated_at FROM spec_card_templates WHERE id=? AND active=1").bind(id).first();
    return legacy?send(res,200,{template:view(legacy),pdfBase64:legacy.pdf_base64}):send(res,404,{error:"Template tidak ditemukan."});
   }
   const [legacy,files]=await Promise.all([
    db.prepare("SELECT id,name,page_count,size_bytes,updated_at FROM spec_card_templates WHERE active=1 ORDER BY updated_at DESC LIMIT 50").all(),
    db.prepare("SELECT id,name,page_count,size_bytes,updated_at FROM spec_card_template_files WHERE active=1 ORDER BY updated_at DESC LIMIT 50").all()
   ]);
   const templates=[...(legacy.results||[]),...(files.results||[])].map(view).sort((a:any,b:any)=>String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0,50);
   return send(res,200,{templates});
  }
  if(req.method==="POST"){
   const body=req.body||{};
   if(body.action==="begin"){
    const uploadName=cleanName(body.name),sizeBytes=Number(body.sizeBytes),pageCount=Number(body.pageCount);
    if(!uploadName||!uploadName.toLowerCase().endsWith(".pdf")||!Number.isSafeInteger(sizeBytes)||sizeBytes<8||sizeBytes>MAX_PDF_BYTES||!Number.isInteger(pageCount)||pageCount<1||pageCount>MAX_PAGE_COUNT)
     return send(res,400,{error:"PDF tidak valid. Batas per file 25 MB dan 64 halaman."});
    const [legacyUsage,fileUsage]=await Promise.all([
     db.prepare("SELECT SUM(CASE WHEN active=1 THEN 1 ELSE 0 END) AS count,COALESCE(SUM(CASE WHEN active=1 THEN page_count ELSE 0 END),0) AS pages,COALESCE(SUM(CASE WHEN active=1 THEN size_bytes ELSE 0 END),0) AS bytes FROM spec_card_templates").first(),
     db.prepare("SELECT SUM(CASE WHEN active=1 THEN 1 ELSE 0 END) AS count,COALESCE(SUM(CASE WHEN active=1 THEN page_count ELSE 0 END),0) AS pages,COALESCE(SUM(CASE WHEN active=1 THEN size_bytes ELSE 0 END),0) AS bytes FROM spec_card_template_files").first()
    ]);
    const expectedBase64Length=4*Math.ceil(sizeBytes/3),expectedChunks=Math.ceil(expectedBase64Length/49152);
    if(Number(legacyUsage?.count||0)+Number(fileUsage?.count||0)>=MAX_TEMPLATE_COUNT||
       Number(legacyUsage?.pages||0)+Number(fileUsage?.pages||0)+pageCount>MAX_ACTIVE_PAGES)
     return send(res,413,{error:"Batas 20 template aktif atau 160 halaman aktif tercapai."});
    if(Number(legacyUsage?.bytes||0)+Number(fileUsage?.bytes||0)+sizeBytes>MAX_ACTIVE_BYTES)
     return send(res,413,{error:"Kapasitas template tersimpan tercapai. Arsipkan template lama sebelum mengimpor lagi."});
    const id=randomUUID(),now=new Date().toISOString(),updatedBy=String(identity.id||"").slice(0,20);
    await db.prepare("INSERT INTO spec_card_template_files(id,name,page_count,size_bytes,active,created_at,updated_at,updated_by) VALUES(?,?,?,?,0,?,?,?)")
     .bind(id,uploadName,pageCount,sizeBytes,now,now,updatedBy).run();
    return send(res,201,{uploadId:id,chunkCount:expectedChunks,template:{id,name:uploadName,pageCount,sizeBytes,updatedAt:now}});
   }
   if(body.action==="chunk-batch"){
    const id=String(body.uploadId||""),startIndex=Number(body.startIndex),parts=body.chunks;
    if(!validId(id)||!Number.isSafeInteger(startIndex)||startIndex<0||!Array.isArray(parts)||parts.length<1||parts.length>8||
       parts.some((part:any)=>typeof part!=="string"||part.length<4||part.length>49152||part.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(part)))
     return send(res,400,{error:"Potongan PDF tidak valid."});
    const file=await db.prepare("SELECT size_bytes FROM spec_card_template_files WHERE id=? AND active=0").bind(id).first();
    if(!file)return send(res,404,{error:"Sesi upload template tidak ditemukan."});
    const expectedBase64Length=4*Math.ceil(Number(file.size_bytes)/3),expectedChunks=Math.ceil(expectedBase64Length/49152);
    if(startIndex+parts.length>expectedChunks||parts.some((part:string,index:number)=>startIndex+index<expectedChunks-1&&part.length!==49152)||
       (startIndex+parts.length===expectedChunks&&parts[parts.length-1].length!==expectedBase64Length-(expectedChunks-1)*49152))
     return send(res,400,{error:"Ukuran atau urutan potongan PDF tidak sesuai."});
    const existing=await db.prepare("SELECT COUNT(*) AS count FROM spec_card_template_chunks WHERE template_id=? AND chunk_index>=? AND chunk_index<?").bind(id,startIndex,startIndex+parts.length).first();
    if(Number(existing?.count||0)>0)return send(res,409,{error:"Potongan PDF ini sudah tersimpan."});
    await db.batch(parts.map((part:string,index:number)=>db.prepare("INSERT INTO spec_card_template_chunks(template_id,chunk_index,chunk_base64) VALUES(?,?,?)").bind(id,startIndex+index,part)));
    return send(res,200,{ok:true,stored:parts.length});
   }
   if(body.action==="commit"){
    const id=String(body.uploadId||"");
    if(!validId(id))return send(res,400,{error:"ID upload template tidak valid."});
    const file=await db.prepare("SELECT id,name,page_count,size_bytes,updated_at FROM spec_card_template_files WHERE id=? AND active=0").bind(id).first();
    if(!file)return send(res,404,{error:"Sesi upload template tidak ditemukan."});
    const result=await db.prepare("SELECT chunk_index,chunk_base64 FROM spec_card_template_chunks WHERE template_id=? ORDER BY chunk_index").bind(id).all();
    const chunks=(result.results||[]).map((part:any)=>({index:Number(part.chunk_index),base64:String(part.chunk_base64||"")}));
    const expectedLength=4*Math.ceil(Number(file.size_bytes)/3),expectedCount=Math.ceil(expectedLength/49152);
    if(chunks.length!==expectedCount)return send(res,409,{error:"Upload belum lengkap; potongan PDF belum seluruhnya tersimpan."});
    let binary:string;
    try{
     const joined=joinSpecCardPdfChunks(chunks,expectedLength);
     binary=atob(joined);
    }catch{return send(res,400,{error:"Potongan PDF tidak dapat disusun kembali."})}
    if(binary.length!==Number(file.size_bytes)||binary.slice(0,5)!=="%PDF-")return send(res,400,{error:"File hasil susun bukan PDF yang valid."});
    const activated=await db.prepare("UPDATE spec_card_template_files SET active=1 WHERE id=? AND active=0").bind(id).run();
    if(Number(activated.meta?.changes)!==1)return send(res,409,{error:"Template tidak dapat diaktifkan."});
    return send(res,201,{template:view({...file,active:1})});
   }
   if(body.action==="abort"){
    const id=String(body.uploadId||"");
    if(!validId(id))return send(res,400,{error:"ID upload template tidak valid."});
    const file=await db.prepare("SELECT id FROM spec_card_template_files WHERE id=? AND active=0").bind(id).first();
    if(!file)return send(res,200,{ok:true});
    await db.batch([
     db.prepare("DELETE FROM spec_card_template_chunks WHERE template_id=?").bind(id),
     db.prepare("DELETE FROM spec_card_template_files WHERE id=? AND active=0").bind(id)
    ]);
    return send(res,200,{ok:true});
   }
   const name=cleanName(body.name),pdf=typeof body.pdfBase64==="string"?body.pdfBase64:"",pageCount=Number(body.pageCount);
   const maxBase64Length=4*Math.ceil(MAX_PDF_BYTES/3);
   if(!name||!name.toLowerCase().endsWith(".pdf")||!/^[A-Za-z0-9+/]+={0,2}$/.test(pdf)||pdf.length>maxBase64Length||!Number.isInteger(pageCount)||pageCount<1||pageCount>MAX_PAGE_COUNT)
    return send(res,400,{error:"PDF tidak valid. Batas per file 25 MB dan 64 halaman."});
   let binary:string;try{binary=atob(pdf)}catch{return send(res,400,{error:"Encoding PDF tidak valid."})}
   if(binary.length<8||binary.length>MAX_PDF_BYTES||binary.slice(0,5)!=="%PDF-")
    return send(res,400,{error:"File bukan PDF yang valid atau melebihi 25 MB."});
   const [legacyUsage,fileUsage]=await Promise.all([
    db.prepare("SELECT SUM(CASE WHEN active=1 THEN 1 ELSE 0 END) AS count,COALESCE(SUM(CASE WHEN active=1 THEN page_count ELSE 0 END),0) AS pages,COALESCE(SUM(size_bytes),0) AS bytes FROM spec_card_templates").first(),
    db.prepare("SELECT SUM(CASE WHEN active=1 THEN 1 ELSE 0 END) AS count,COALESCE(SUM(CASE WHEN active=1 THEN page_count ELSE 0 END),0) AS pages,COALESCE(SUM(size_bytes),0) AS bytes FROM spec_card_template_files")
     .first()
   ]);
   const activeFiles=Number(fileUsage?.count||0);
   if(Number(legacyUsage?.count||0)+activeFiles>=MAX_TEMPLATE_COUNT||
      Number(legacyUsage?.pages||0)+Number(fileUsage?.pages||0)+pageCount>MAX_ACTIVE_PAGES)
    return send(res,413,{error:"Batas 20 template aktif atau 160 halaman aktif tercapai."});
   if(Number(legacyUsage?.bytes||0)+Number(fileUsage?.bytes||0)+binary.length>MAX_ACTIVE_BYTES)
    return send(res,413,{error:"Kapasitas template tersimpan tercapai. Arsipkan template lama sebelum mengimpor lagi."});
   let chunks:string[];try{chunks=splitSpecCardPdfBase64(pdf)}catch{return send(res,400,{error:"PDF tidak dapat dibagi menjadi bagian penyimpanan yang valid."})}
   const id=randomUUID(),now=new Date().toISOString(),updatedBy=String(identity.id||"").slice(0,20);
   await db.prepare("INSERT INTO spec_card_template_files(id,name,page_count,size_bytes,active,created_at,updated_at,updated_by) VALUES(?,?,?,?,0,?,?,?)")
    .bind(id,name,pageCount,binary.length,now,now,updatedBy).run();
   try{
    await storeChunks(db,id,chunks);
    const activated=await db.prepare("UPDATE spec_card_template_files SET active=1 WHERE id=? AND active=0").bind(id).run();
    if(Number(activated.meta?.changes)!==1)throw new Error("Template activation failed");
   }catch(error){
    try{await db.batch([
     db.prepare("DELETE FROM spec_card_template_chunks WHERE template_id=?").bind(id),
     db.prepare("DELETE FROM spec_card_template_files WHERE id=? AND active=0").bind(id)
    ])}catch{}
    throw error;
   }
   return send(res,201,{template:{id,name,pageCount,sizeBytes:binary.length,updatedAt:now,chunkCount:chunks.length}});
  }
  if(req.method==="DELETE"){
   const id=String(req.query?.id||"");
   if(!validId(id))return send(res,400,{error:"ID template tidak valid."});
   const now=new Date().toISOString(),by=String(identity.id||"").slice(0,20);
   const file=await db.prepare("UPDATE spec_card_template_files SET active=0,updated_at=?,updated_by=? WHERE id=? AND active=1").bind(now,by,id).run();
   if(Number(file.meta?.changes)===1)return send(res,200,{ok:true,id});
   const legacy=await db.prepare("UPDATE spec_card_templates SET active=0,updated_at=?,updated_by=? WHERE id=? AND active=1").bind(now,by,id).run();
   return Number(legacy.meta?.changes)===1?send(res,200,{ok:true,id}):send(res,404,{error:"Template tidak ditemukan."});
  }
  return send(res,405,{error:"Metode tidak diizinkan."});
 }catch(error){
  const message=error instanceof Error?error.message:"Unknown storage error";
  console.error("Spec card template storage error",{message});
  return send(res,503,{error:"Storage template belum siap. Pastikan metadata dan potongan PDF tersedia di D1."});
 }
}
