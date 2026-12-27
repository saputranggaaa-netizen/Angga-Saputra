import React,{useCallback,useEffect,useMemo,useState} from "react";
import { buildA4ImagePdf,buildTicketImagePdf,downloadPdf,type SpecCardPdfImage } from "../lib/specCardPdf";
import { batchSpecCardPdfChunks, splitSpecCardPdfBase64 } from "../lib/specCardTemplateChunks";
import { chooseSpecCardMatch,rankSpecCardMatches,specCardBrandFromText,type SpecCatalogProduct } from "../lib/specCardMatching";
// @ts-ignore Vite asset URL for local PDF.js worker
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

type SizeKey="10x10"|"15x12";
type PriceBox={x:number;y:number;w:number;h:number};
type Card={id:string;templateId:string;templateName:string;page:number;text:string;image:string;brand:string;sourceWidth:number;sourceHeight:number;priceBox:PriceBox;size:SizeKey;bitmap:HTMLImageElement};
type StoredTemplate={id:string;name:string;pageCount:number;sizeBytes:number;updatedAt:string};
type Product=SpecCatalogProduct;
const sizeMm=(key:SizeKey)=>key==="10x10"?{width:100,height:100}:{width:150,height:120};
const money=(value:number)=>"Rp "+new Intl.NumberFormat("id-ID",{maximumFractionDigits:0}).format(value);
const base64=(bytes:Uint8Array)=>{let raw="";for(let i=0;i<bytes.length;i+=0x8000)raw+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(raw)};
function guessPriceBox(items:any[],width:number,height:number,pdfWidth:number):PriceBox{
 const points=items.flatMap(item=>{
  const text=String(item?.str||"");
  if(!/\d{1,3}(?:[.,]\d{3})+/.test(text))return [];
  const m=item.transform||[],x=Number(m[4]),y=Number(m[5]),w=Number(item.width),h=Number(item.height);
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(w)||!Number.isFinite(h))return [];
  const scale=width/Math.max(pdfWidth,1);
  return [{x:x*scale,y:height-y*scale-h*scale,w:w*scale,h:h*scale}];
 });
 if(!points.length)return {x:.17,y:.53,w:.66,h:.17};
 let left=Math.min(...points.map(p=>p.x)),right=Math.max(...points.map(p=>p.x+p.w)),top=Math.min(...points.map(p=>p.y)),bottom=Math.max(...points.map(p=>p.y+p.h));
 const padX=width*.035,padY=height*.018;
 left=Math.max(0,left-padX);right=Math.min(width,right+padX);top=Math.max(0,top-padY);bottom=Math.min(height,bottom+padY);
 if((right-left)/width>.88||(bottom-top)/height>.28)return {x:.17,y:.53,w:.66,h:.17};
 return {x:left/width,y:top/height,w:(right-left)/width,h:(bottom-top)/height};
}
async function readPdfFile(file:File):Promise<Uint8Array>{
 if(typeof file.arrayBuffer==="function")return new Uint8Array(await file.arrayBuffer());
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{if(reader.result instanceof ArrayBuffer)resolve(new Uint8Array(reader.result));else reject(Error("File PDF tidak dapat dibaca"));};reader.onerror=()=>reject(reader.error||Error("File PDF tidak dapat dibaca"));reader.onabort=()=>reject(Error("Pembacaan PDF dibatalkan"));reader.readAsArrayBuffer(file)});
}
function loadTicketImage(src:string):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error("Gambar hasil render PDF tidak dapat dibaca"));image.src=src;});
}
async function parsePdf(bytes:Uint8Array,templateId:string,templateName:string,onPage?:(page:number,total:number)=>void):Promise<Card[]>{
 let stage="Memeriksa file PDF";
 let task:ReturnType<typeof import("pdfjs-dist").getDocument>|undefined;
 let timer:ReturnType<typeof setTimeout>|undefined;
 let timedOut=false;
 const resetTimeout=()=>{clearTimeout(timer);timer=setTimeout(()=>{timedOut=true;void task?.destroy().catch(()=>undefined)},90000)};
 try{
  if(bytes.length<8||String.fromCharCode(...bytes.subarray(0,5))!=="%PDF-")throw Error("File bukan PDF yang valid");
  stage="Memuat PDF.js (mode kompatibilitas Safari)";
  // @ts-ignore PDF.js ships its legacy runtime without a separate declaration file.
  const pdfjs=await import("pdfjs-dist/legacy/build/pdf.mjs") as typeof import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc=workerUrl;
  stage="Membuka dokumen PDF";
  // The PDF worker can transfer/detach its input. Preserve the original upload bytes.
  task=pdfjs.getDocument({data:bytes.slice(),isEvalSupported:false,stopAtErrors:true,maxImageSize:24_000_000,isOffscreenCanvasSupported:false,isImageDecoderSupported:false} as any);
  resetTimeout();
  const doc=await task.promise;if(doc.numPages<1||doc.numPages>64)throw Error("PDF harus memiliki 1–64 halaman");
  const result:Card[]=[];
  for(let i=1;i<=doc.numPages;i++){
   resetTimeout();
   stage="Membaca halaman "+i+"/"+doc.numPages;
   const page=await doc.getPage(i),v=page.getViewport({scale:1});
   const w=Math.round(v.width*25.4/72),h=Math.round(v.height*25.4/72);
   if(!((w===100&&h===100)||(w===150&&h===120)))throw Error("Ukuran halaman "+w+"×"+h+" mm; gunakan 10×10 cm atau 15×12 cm");
   stage="Membaca teks halaman "+i+"/"+doc.numPages;
   const content=await page.getTextContent(),text=content.items.map((item:any)=>String(item.str||"")).join(" ").slice(0,5000);
   stage="Merender halaman "+i+"/"+doc.numPages;
   const renderWidth=800,viewport=page.getViewport({scale:renderWidth/v.width});
   const canvas=document.createElement("canvas");canvas.width=renderWidth;canvas.height=Math.ceil(viewport.height);
   const context=canvas.getContext("2d");if(!context)throw Error("Canvas tidak tersedia");
   await page.render({canvas,canvasContext:context,viewport}).promise;
   const size:SizeKey=w>=145||h>=145?"15x12":"10x10";
   stage="Menyiapkan gambar halaman "+i+"/"+doc.numPages;
   const image=canvas.toDataURL("image/jpeg",.94),bitmap=await loadTicketImage(image);
   result.push({id:templateId+":"+i,templateId,templateName,page:i,text,image,bitmap,brand:specCardBrandFromText(text),sourceWidth:canvas.width,sourceHeight:canvas.height,priceBox:guessPriceBox(content.items,canvas.width,canvas.height,v.width),size});
   page.cleanup();canvas.width=0;canvas.height=0;onPage?.(i,doc.numPages);
  }
  return result;
 }catch(error){const detail=timedOut?"Waktu pemrosesan melebihi 90 detik. Coba PDF yang lebih kecil atau koneksi stabil.":error instanceof Error?error.message:String(error);throw Error(stage+": "+detail)}
 finally{clearTimeout(timer);if(task)try{await task.destroy()}catch{/* Do not mask the original error. */}}
}
async function parseStored(template:StoredTemplate):Promise<Card[]>{
 const r=await fetch("/api/spec-card-templates?id="+encodeURIComponent(template.id),{cache:"no-store",credentials:"same-origin"});
 const d=await r.json();if(!r.ok||typeof d.pdfBase64!=="string")throw Error(d.error||"Template could not be loaded");
 const raw=atob(d.pdfBase64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return parsePdf(bytes,template.id,template.name);
}
async function uploadTemplate(payload:{name:string;pdfBase64:string;pageCount:number;sizeBytes:number},onProgress:(percent:number)=>void):Promise<any>{
 const post=async(body:Record<string,unknown>)=>{
  const response=await fetch("/api/spec-card-templates",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||"Upload template gagal (HTTP "+response.status+")");
  return result;
 };
 let uploadId="";
 try{
  const begun=await post({action:"begin",name:payload.name,pageCount:payload.pageCount,sizeBytes:payload.sizeBytes});
  uploadId=String(begun.uploadId||"");
  if(!uploadId)throw new Error("Sesi upload template tidak valid");
  const chunks=splitSpecCardPdfBase64(payload.pdfBase64),batches=batchSpecCardPdfChunks(chunks);
  if(chunks.length!==Number(begun.chunkCount))throw new Error("Jumlah potongan PDF tidak sesuai ukuran file");
  onProgress(0);
  for(const batch of batches){
   await post({action:"chunk-batch",uploadId,startIndex:batch.startIndex,chunks:batch.chunks});
   onProgress(Math.min(99,Math.round((batch.startIndex+batch.chunks.length)/chunks.length*100)));
  }
  const saved=await post({action:"commit",uploadId});
  uploadId="";
  onProgress(100);
  return saved;
 }catch(error){
  if(uploadId)await post({action:"abort",uploadId}).catch(()=>undefined);
  throw error;
 }
}
function makeTicket(card:Card,product:Product,size:SizeKey):SpecCardPdfImage{
 const mm=sizeMm(size),pixelScale=8,targetW=mm.width*pixelScale,targetH=mm.height*pixelScale;
 const canvas=document.createElement("canvas");canvas.width=targetW;canvas.height=targetH;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable");
 ctx.fillStyle="#fff";ctx.fillRect(0,0,targetW,targetH);
 const scale=Math.min(targetW/card.sourceWidth,targetH/card.sourceHeight),drawW=card.sourceWidth*scale,drawH=card.sourceHeight*scale,left=(targetW-drawW)/2,top=(targetH-drawH)/2;
 ctx.drawImage(card.bitmap,left,top,drawW,drawH);
 const boxX=left+card.priceBox.x*drawW,boxY=top+card.priceBox.y*drawH,boxW=card.priceBox.w*drawW,boxH=card.priceBox.h*drawH;
 ctx.fillStyle="rgba(255,255,255,.98)";ctx.fillRect(boxX,boxY,boxW,boxH);
 const promo=typeof product.normal==="number"&&typeof product.price==="number"&&product.price>0&&product.price<product.normal;
 const current=product.price&&product.price>0?product.price:product.normal;
 if(!current)throw Error("Harga tidak tersedia");
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#111827";
 const mainSize=Math.max(16,Math.min(boxH*(promo?.50:.68),boxW*.15));
 ctx.font="900 "+mainSize+"px Arial";
 const main=money(current);ctx.fillText(main,boxX+boxW/2,boxY+boxH*(promo?.41:.53),boxW*.96);
 if(promo&&product.normal){
  ctx.font="600 "+Math.max(10,Math.min(boxH*.22,boxW*.065))+"px Arial";ctx.fillStyle="#475569";
  const normal=money(product.normal),lineY=boxY+boxH*.82;ctx.fillText(normal,boxX+boxW/2,lineY,boxW*.68);
  const metrics=ctx.measureText(normal),lineW=Math.min(metrics.width,boxW*.68);
  ctx.strokeStyle="#dc2626";ctx.lineWidth=Math.max(1,mainSize*.045);ctx.beginPath();ctx.moveTo(boxX+boxW/2-lineW/2,lineY);ctx.lineTo(boxX+boxW/2+lineW/2,lineY);ctx.stroke();
 }
 return {dataUrl:canvas.toDataURL("image/jpeg",.94),pixelWidth:canvas.width,pixelHeight:canvas.height,widthMm:mm.width,heightMm:mm.height,leftMm:0,topMm:0};
}
export default function SpecCardStudio({role,isDark}:{role:string;isDark:boolean}){
 const [cards,setCards]=useState<Card[]>([]),[templates,setTemplates]=useState<StoredTemplate[]>([]),[chosen,select]=useState<string[]>([]);
 const [brand,filter]=useState(""),[q,search]=useState(""),[status,msg]=useState("Memuat template tersimpan…");
 const [busy,wait]=useState(false),[catalog,setCatalog]=useState<Product[]>([]),[catalogStatus,setCatalogStatus]=useState("Sinkronkan Price List & SOH QF01");
 const [importProgress,setImportProgress]=useState<number|null>(null),[importDetail,setImportDetail]=useState("");
 const [matches,setMatches]=useState<Record<string,string>>({}),[details,setDetails]=useState<Record<string,boolean>>({});
 const cardBg=isDark?"bg-slate-900 text-white border-slate-700":"bg-white text-slate-900 border-slate-200",soft=isDark?"bg-slate-800 border-slate-700":"bg-slate-50 border-slate-200";
 const refreshCatalog=useCallback(async()=>{
  setCatalogStatus("Membaca Price List dan SOH QF01…");
  try{const r=await fetch("/api/price-catalog-sheet",{cache:"no-store",credentials:"same-origin"}),d=await r.json();if(!r.ok||!Array.isArray(d.products))throw Error(d.error||"Katalog tidak tersedia");const values=d.products.filter((p:any)=>p&&typeof p.article==="string"&&typeof p.name==="string"&&typeof p.brand==="string").map((p:any)=>({...p,normal:typeof p.normal==="number"?p.normal:null,price:typeof p.price==="number"?p.price:null,stock:typeof p.stock==="number"?p.stock:null,eans:Array.isArray(p.eans)?p.eans:[]}));setCatalog(values);setCatalogStatus(values.length+" varian aktual · Price List & Stock Position Report QF01");}
  catch{setCatalogStatus("Price List atau SOH QF01 tidak tersedia · harga tetap Need Review")}
 },[]);
 useEffect(()=>{void refreshCatalog()},[refreshCatalog]);
 useEffect(()=>{
  let alive=true;
  (async()=>{try{
   const r=await fetch("/api/spec-card-templates",{cache:"no-store",credentials:"same-origin"}),d=await r.json();
   if(!r.ok||!Array.isArray(d.templates))throw Error(d.error||"Storage belum tersedia");
   const list=d.templates as StoredTemplate[];if(!alive)return;setTemplates(list);
   const loaded:Card[]=[];
   for(const item of list){if(!alive)break;try{loaded.push(...await parseStored(item))}catch{}}
   if(alive){setCards(loaded);msg(loaded.length+" ticket dari "+list.length+" template tersimpan · artwork, QR dan spesifikasi asli dipertahankan")}
  }catch(e){if(alive)msg("Template tersimpan tidak dapat dimuat: "+String((e as Error).message||"Storage unavailable"))}})();
  return()=>{alive=false}
 },[]);
 const ranked=useMemo(()=>Object.fromEntries(cards.map(card=>[card.id,rankSpecCardMatches(card.text,catalog,card.brand)])),[cards,catalog]);
 useEffect(()=>{if(!catalog.length||!cards.length)return;setMatches(previous=>{const next={...previous};for(const card of cards){if(next[card.id])continue;const guess=chooseSpecCardMatch(ranked[card.id]||[]);if(guess)next[card.id]=guess}return next})},[catalog,cards,ranked]);
 const selectedProduct=(card:Card)=>catalog.find(p=>p.article===matches[card.id])||null;
 const updatedCount=cards.filter(c=>{const p=selectedProduct(c);return !!p&&(p.price||p.normal)&&((p.stock===null)||p.stock>=0)}).length;
 const unmatchedCount=cards.length-updatedCount;
 const brandNames=Array.from(new Set(cards.map(c=>c.brand))).sort((a,b)=>a==="Need Review"?1:b==="Need Review"?-1:a.localeCompare(b));
 const visible=cards.filter(c=>(!brand||c.brand===brand)&&(!q||c.text.toLowerCase().includes(q.toLowerCase())||c.templateName.toLowerCase().includes(q.toLowerCase())));
 const selectedCards=chosen.map(id=>cards.find(c=>c.id===id)).filter((x):x is Card=>!!x);
 const [sizes,setSizes]=useState<Record<string,SizeKey>>({});
 const makePages=(values:Card[])=>{
  const result:{ids:string[];size:SizeKey;images:SpecCardPdfImage[]}[]=[];
  for(const size of ["10x10","15x12"] as SizeKey[]){
   const group=values.filter(c=>!!selectedProduct(c)&&(sizes[c.id]||c.size)===size);
   const capacity=size==="10x10"?4:2;
   for(let start=0;start<group.length;start+=capacity){
    const chunk=group.slice(start,start+capacity),ids=chunk.map(c=>c.id),images:SpecCardPdfImage[]=[];
    if(size==="10x10"){
     const gap=5,left=2.5,top=(297-(2*100+gap))/2;
     chunk.forEach((card,i)=>{const p=selectedProduct(card);if(!p)return;images.push({...makeTicket(card,p,size),leftMm:left+(i%2)*105,topMm:top+Math.floor(i/2)*105})});
    }else{
     const gap=4,left=30,top=(297-(2*120+gap))/2;
     chunk.forEach((card,i)=>{const p=selectedProduct(card);if(!p)return;images.push({...makeTicket(card,p,size),leftMm:left,topMm:top+i*124})});
    }
    if(images.length)result.push({ids,size,images});
   }
  }
  return result;
 };
 const a4Pages=useMemo(()=>{try{return makePages(selectedCards)}catch{return []}},[selectedCards,matches,catalog,sizes]);
 async function importFiles(files:File[]){
  const queue=Array.from(files);
  if(!queue.length||busy)return;
  if(templates.length+queue.length>20){msg("Antrean melebihi batas 20 template aktif.");return}
  wait(true);setImportProgress(0);setImportDetail("Menyiapkan antrean "+queue.length+" PDF…");msg("Antrean import dimulai · "+queue.length+" file");
  let totalAdded=0;
  try{
   for(let index=0;index<queue.length;index++){
    const file=queue[index],prefix="File "+(index+1)+"/"+queue.length+" · "+file.name;
    if(file.size<8||file.size>25*1024*1024)throw Error(prefix+" melebihi batas 25 MB");
    setImportDetail(prefix+" · Membaca PDF");
    const bytes=await readPdfFile(file);
    setImportProgress(Math.max(1,Math.round(index/queue.length*100)));
    const validation=await parsePdf(bytes,"pending",file.name,(page,total)=>{
     const localPercent=Math.round(55*page/total);
     setImportProgress(Math.min(95,Math.round((index+localPercent/100)/queue.length*100)));
     setImportDetail(prefix+" · Membaca halaman "+page+"/"+total);
    });
    if(cards.length+totalAdded+validation.length>160)throw Error(prefix+" membuat batas 160 ticket terlampaui");
    if(bytes.byteLength!==file.size)throw Error(prefix+" · Buffer PDF tidak utuh. Tidak ada template disimpan.");
    const pdfBase64=base64(bytes);
    setImportDetail(prefix+" · Upload PDF "+(file.size/1024/1024).toFixed(1)+" MB");
    setImportProgress(Math.round((index+55/100)/queue.length*100));
    const saved=await uploadTemplate({name:file.name,pdfBase64,pageCount:validation.length,sizeBytes:file.size},percent=>{
     const localPercent=55+40*percent/100;
     setImportProgress(Math.min(95,Math.round((index+localPercent/100)/queue.length*100)));
     setImportDetail(prefix+" · Mengirim "+percent+"%");
    });
    if(!saved.template?.id)throw Error(saved.error||"Respons penyimpanan template tidak valid");
    const additions=validation.map(card=>({...card,id:saved.template.id+":"+card.page,templateId:saved.template.id,templateName:saved.template.name||file.name}));
    setTemplates(previous=>[saved.template,...previous]);
    setCards(previous=>[...previous,...additions]);
    setMatches(previous=>{const next={...previous};for(const card of additions){const guess=chooseSpecCardMatch(rankSpecCardMatches(card.text,catalog,card.brand));if(guess)next[card.id]=guess}return next});
    totalAdded+=additions.length;
    setImportProgress(Math.round((index+1)/queue.length*100));
    setImportDetail(prefix+" · Tersimpan di D1");
   }
   setImportProgress(100);setImportDetail(queue.length+" file selesai · "+totalAdded+" ticket siap di galeri");
   msg(queue.length+" PDF tersimpan lintas perangkat · "+totalAdded+" ticket tampil di galeri");
  }catch(error){
   const message=String((error as Error).message||"PDF tidak dapat diproses");
   setImportDetail(message);
   msg("Import antrean berhenti: "+message);
  }finally{wait(false)}
 }
 async function removeTemplate(template:StoredTemplate){
  if(busy)return;wait(true);
  try{const r=await fetch("/api/spec-card-templates?id="+encodeURIComponent(template.id),{method:"DELETE",credentials:"same-origin",cache:"no-store"}),d=await r.json();if(!r.ok)throw Error(d.error||"Gagal menonaktifkan template");setTemplates(prev=>prev.filter(t=>t.id!==template.id));setCards(prev=>prev.filter(c=>c.templateId!==template.id));select(prev=>prev.filter(id=>!id.startsWith(template.id+":")));msg("Template "+template.name+" diarsipkan")}
  catch(e){msg("Template tidak dapat diarsipkan: "+String((e as Error).message||""))}
  finally{wait(false)}
 }
 function downloadOne(card:Card){
  const product=selectedProduct(card);if(!product){msg("Pilih atau verifikasi SAP/EAN produk sebelum ekspor");return}
  try{const image=makeTicket(card,product,sizes[card.id]||card.size);downloadPdf(buildTicketImagePdf({...image,leftMm:0,topMm:0}),"QF01-"+card.brand+"-"+card.templateName.replace(/\.pdf$/i,"")+"-"+card.page+"-"+(sizes[card.id]||card.size)+".pdf");msg("PDF individual "+(sizes[card.id]||card.size)+" · skala 100%")}catch(e){msg("PDF individual gagal: "+String((e as Error).message||""))}
 }
 function downloadA4(values:Card[],filename:string){
  try{const pages=makePages(values);if(!pages.length){msg("Pilih ticket dengan harga terverifikasi");return}downloadPdf(buildA4ImagePdf(pages.map(p=>p.images)),filename);msg(values.length+" ticket · "+pages.length+" halaman A4 · garis potong · skala 100%")}
  catch(e){msg("PDF A4 gagal: "+String((e as Error).message||"Periksa ukuran ticket"))}
 }
 const brandCards=visible.filter(c=>!!selectedProduct(c));
 if(role!=="Admin")return <p className="rounded-xl border p-4">Akses Store Leader/Admin diperlukan untuk mengelola Smart Spec Card.</p>;
 return <section className={"space-y-5 rounded-3xl border p-4 sm:p-6 "+cardBg}>
  <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
   <div><p className="text-xs font-bold uppercase tracking-[.2em] text-blue-600">QF01 · Store Leader/Admin</p><h2 className="text-2xl font-black">Price Ticket Studio</h2><p className="mt-1 text-sm opacity-70">Template PDF persisten · artwork, logo, spesifikasi dan QR asli tetap utuh.</p></div>
   <label className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white hover:bg-blue-600">{busy?"Import PDF · "+(importProgress??0)+"%":"Import PDF Template"}<input className="sr-only" type="file" multiple accept="application/pdf,.pdf" disabled={busy} onChange={e=>{void importFiles(Array.from(e.target.files||[]));e.currentTarget.value=""}}/></label>
  </header>
  <div className={"rounded-2xl border p-3 sm:p-4 "+soft}>
   <p role="status" className="text-sm font-semibold">{status}</p>
   {importProgress!==null&&<div className="mt-2 space-y-1" aria-live="polite"><div className="flex justify-between gap-3 text-xs"><span>{importDetail}</span><span className="font-bold tabular-nums">{importProgress}%</span></div><progress aria-label="Progress import PDF" className="h-2 w-full accent-blue-600" max={100} value={importProgress}/></div>}<p className="mt-1 text-xs opacity-70">{templates.length} template tersimpan di Production D1 · tersedia lintas perangkat · PDF hingga 25 MB per file · antrean beberapa file · maksimal 64 halaman per PDF.</p>
   <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-emerald-500/15 px-3 py-1 font-bold text-emerald-700 dark:text-emerald-300">{updatedCount} ticket harga berhasil diperbarui</span><span className="rounded-full bg-amber-500/15 px-3 py-1 font-bold text-amber-700 dark:text-amber-300">{unmatchedCount} belum tercocokkan</span><span className="rounded-full bg-sky-500/15 px-3 py-1">{catalogStatus}</span></div>
   <div className="mt-3 flex flex-wrap gap-2">{templates.map(t=><span key={t.id} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs">{t.name} · {t.pageCount} ticket<button type="button" disabled={busy} className="font-bold text-rose-600" aria-label={"Arsipkan "+t.name} onClick={()=>void removeTemplate(t)}>×</button></span>)}</div>
  </div>
  <div className={"flex flex-col gap-3 rounded-2xl border p-3 sm:flex-row sm:items-center "+soft}>
   <input className={"min-w-0 flex-1 rounded-lg border p-2 "+(isDark?"bg-slate-950":"bg-white")} placeholder="Cari model, varian, SAP Article atau EAN" value={q} onChange={e=>search(e.target.value)}/>
   <select aria-label="Filter brand" className={"rounded-lg border p-2 "+(isDark?"bg-slate-950":"bg-white")} value={brand} onChange={e=>filter(e.target.value)}><option value="">Semua brand</option>{brandNames.map(x=><option key={x} value={x}>{x}</option>)}</select>
   <button type="button" onClick={()=>void refreshCatalog()} disabled={busy} className="rounded-lg border px-3 py-2 text-sm font-bold">Perbarui Price List & SOH</button>
  </div>
  <div className="flex flex-wrap items-center gap-2">
   <button type="button" onClick={()=>select(prev=>Array.from(new Set([...prev,...visible.map(c=>c.id)])))} className="rounded-lg border px-3 py-2 text-sm font-bold">Pilih semua {brand||"hasil filter"}</button>
   <button type="button" onClick={()=>select([])} className="rounded-lg border px-3 py-2 text-sm">Kosongkan pilihan</button>
   <button type="button" disabled={!selectedCards.length||busy} onClick={()=>downloadA4(selectedCards,"QF01-Smart-Spec-Card-A4.pdf")} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-40 dark:bg-white dark:text-slate-900">Download A4 ({selectedCards.length})</button>
   <button type="button" disabled={!brandCards.length||busy} onClick={()=>downloadA4(brandCards,"QF01-"+(brand||"All-Brands")+"-Price-Tickets-A4.pdf")} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Download semua {brand||"brand terpilih"} · A4</button>
   <span className="text-xs opacity-70">10×10 cm: 4 ticket/lembar · 15×12 cm: 2 ticket/lembar · garis potong · Actual size 100%.</span>
  </div>
  {!visible.length&&<div className={"rounded-2xl border border-dashed p-8 text-center "+soft}><p className="font-bold">Belum ada ticket untuk galeri.</p><p className="mt-1 text-sm opacity-70">Import PDF ticket 10×10 cm atau 15×12 cm untuk menyimpan template dan membuat galeri.</p></div>}
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
   {visible.map(card=>{
    const matchesForCard=ranked[card.id]||[],chosenArticle=matches[card.id]||"",product=selectedProduct(card),variants=matchesForCard.filter(m=>m.score>=.45).slice(0,8).map(m=>m.product);
    const updated=!!product&&(product.price||product.normal);
    const selectedIndex=chosen.indexOf(card.id),promo=!!product&&!!product.normal&&!!product.price&&product.price<product.normal;
    const size=sizes[card.id]||card.size;
    return <article key={card.id} className={"overflow-hidden rounded-2xl border "+soft}>
     <div className="relative bg-white p-3">
      <img className="mx-auto block max-h-[390px] w-full object-contain" src={card.image} alt={"Template ticket "+card.templateName+" halaman "+card.page}/>
      <button type="button" aria-label={"Pilih "+card.brand+" untuk A4, urutan "+(selectedIndex+1||"tidak dipilih")} aria-pressed={selectedIndex>=0} onClick={()=>select(prev=>selectedIndex>=0?prev.filter(id=>id!==card.id):[...prev,card.id])} className={"absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border-2 font-black shadow "+(selectedIndex>=0?"border-blue-700 bg-blue-700 text-white":"border-slate-300 bg-white text-slate-600")}>{selectedIndex>=0?selectedIndex+1:"A4"}</button>
      {product&&<div className="absolute rounded bg-white/95 px-2 py-1 text-center text-slate-950 shadow-sm" style={{left:(card.priceBox.x*100)+"%",top:(card.priceBox.y*100)+"%",width:(card.priceBox.w*100)+"%"}}><div className={"font-black "+(promo?"text-xl sm:text-2xl":"text-lg")}>{money((product.price&&product.price>0?product.price:product.normal)||0)}</div>{promo&&<div className="text-xs text-slate-500 line-through">{money(product.normal||0)}</div>}</div>}
     </div>
     <div className="space-y-3 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wide text-blue-600">{card.brand} · {card.templateName} · halaman {card.page}</p><h3 className="mt-1 break-words font-black">{product?.name||card.text.slice(0,80)||"Ticket belum teridentifikasi"}</h3></div><span className={"shrink-0 rounded-full px-2 py-1 text-[10px] font-bold "+(updated?"bg-emerald-500/15 text-emerald-700 dark:text-emerald-300":"bg-amber-500/15 text-amber-700 dark:text-amber-300")}>{updated?"Diperbarui":"Need Review"}</span></div>
      <div className="grid grid-cols-2 gap-2 text-xs"><label className="rounded-lg border p-2">Ukuran cetak<select className={"mt-1 w-full rounded border p-1 "+(isDark?"bg-slate-950":"bg-white")} value={size} onChange={e=>setSizes(prev=>({...prev,[card.id]:e.target.value as SizeKey}))}><option value="10x10">10×10 cm</option><option value="15x12">15×12 cm</option></select></label><div className="rounded-lg border p-2">Harga promo<div className="mt-1 font-black text-lg">{product?.price?money(product.price):"Need Review"}</div>{product?.normal&&product.price&&product.price<product.normal&&<s className="text-slate-500">{money(product.normal)}</s>}</div></div>
      <label className="block text-xs font-semibold">Smart match · SAP / EAN / nama / varian<select className={"mt-1 block w-full rounded-lg border p-2 text-xs "+(isDark?"bg-slate-950":"bg-white")} value={chosenArticle} onChange={e=>setMatches(prev=>({...prev,[card.id]:e.target.value}))}><option value="">Need Review — pilih produk</option>{matchesForCard.slice(0,16).map((m,i)=><option key={m.product.article+"-"+i} value={m.product.article}>{m.product.name} · SAP {m.product.article}{m.product.ean?" · EAN "+m.product.ean:""} · {(m.score*100).toFixed(0)}%</option>)}</select></label>
      {product&&<p className="text-xs opacity-75">SAP {product.article}{product.ean?" · EAN "+product.ean:""} · SOH {product.stock===null?"N/A":product.stock} · Normal {product.normal?money(product.normal):"N/A"}{promo?" · Promo "+money(product.price||0):""}</p>}
      <button type="button" className="flex w-full items-center justify-between rounded-lg border p-2 text-xs font-bold" aria-expanded={!!details[card.id]} onClick={()=>setDetails(prev=>({...prev,[card.id]:!prev[card.id]}))}><span>Detail harga per varian · {variants.length} varian</span><span>{details[card.id]?"−":"+"}</span></button>
      {details[card.id]&&<div className="max-h-48 overflow-auto rounded-lg border"><table className="w-full text-left text-[11px]"><thead className="sticky top-0 bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-white"><tr><th className="p-2">Varian / SAP / EAN</th><th className="p-2 text-right">Harga</th><th className="p-2 text-right">SOH</th></tr></thead><tbody>{variants.map(v=><tr key={v.article} className="border-t"><td className="p-2">{v.name}<br/>SAP {v.article}{v.ean?" · EAN "+v.ean:""}</td><td className="p-2 text-right">{v.price&&v.price<v.normal!?<><b>{money(v.price)}</b><br/><s className="opacity-60">{money(v.normal||0)}</s></>:money(v.price||v.normal||0)}</td><td className="p-2 text-right">{v.stock===null?"N/A":v.stock}</td></tr>)}</tbody></table></div>}
      <button type="button" disabled={!product||busy} onClick={()=>downloadOne(card)} className="w-full rounded-lg bg-blue-700 px-3 py-2.5 text-sm font-bold text-white disabled:opacity-40">Download ticket {size==="10x10"?"10×10 cm":"15×12 cm"} · PDF</button>
     </div>
    </article>
   })}
  </div>
  {a4Pages.length>0&&<section className="space-y-3"><h3 className="font-bold">Preview gabungan A4 · ukuran fisik sesuai pilihan</h3><div className="flex gap-4 overflow-x-auto pb-2">{a4Pages.map((page,index)=>{const cardsForPage=page.ids.map(id=>cards.find(c=>c.id===id)!).filter(Boolean);return <figure key={index} className="shrink-0"><div className="relative grid h-[297px] w-[210px] place-items-center overflow-hidden border border-slate-300 bg-white shadow-sm">{page.size==="10x10"?<div className="grid grid-cols-2 gap-[5px]">{cardsForPage.map(c=><div key={c.id} className="relative h-[100px] w-[100px] border border-dashed border-slate-400"><img src={c.image} className="h-full w-full object-contain"/><span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-blue-700 text-[10px] font-bold text-white">{chosen.indexOf(c.id)+1}</span></div>)}</div>:<div className="flex flex-col gap-1">{cardsForPage.map(c=><div key={c.id} className="relative h-[120px] w-[150px] border border-dashed border-slate-400"><img src={c.image} className="h-full w-full object-contain"/><span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-blue-700 text-[10px] font-bold text-white">{chosen.indexOf(c.id)+1}</span></div>)}</div>}</div><figcaption className="mt-1 text-center text-xs">A4 · {index+1} · potong di garis</figcaption></figure>})}</div></section>}
 </section>
}
