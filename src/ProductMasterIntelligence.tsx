
import React,{useEffect,useState,useRef} from "react";
import {Database,RefreshCw,CheckCircle,AlertTriangle} from "lucide-react";
const endpoint="/api/admin-session?rawSales=1&productMaster=1";
type Item={article:string;desc:string;row:number;brand:string;type:string;detail:string;manual:string;status:string;revision:string;needsSync:boolean;detected:boolean};
async function call(body?:any){const r=await fetch(endpoint,{cache:"no-store",credentials:"same-origin",method:body?"POST":"GET",...(body?{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});const d=await r.json().catch(()=>null);if(!r.ok||!d)throw Object.assign(new Error(d?.error||"Product Master tidak tersedia"),{status:r.status});return d}
export default function ProductMasterIntelligence({version,onChanged}:{version:number;onChanged?:()=>void}){
 const [data,setData]=useState<any>(null),[items,setItems]=useState<Item[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[filter,setFilter]=useState("PENDING"),[query,setQuery]=useState("");
 const lock=useRef(false);
 const [refreshRequired,setRefreshRequired]=useState(false),[cooldown,setCooldown]=useState(0);
 useEffect(()=>{if(!cooldown)return;const t=window.setTimeout(()=>setCooldown(v=>Math.max(0,v-1)),1000);return()=>window.clearTimeout(t)},[cooldown]);
 const apply=(d:any)=>{setData(d);setItems(d.items||[]);setRefreshRequired(false)};
 const load=async()=>{const d=await call();apply(d)};
 useEffect(()=>{let live=true;call().then(d=>{if(live)apply(d)}).catch(e=>{if(live){setError(e.message);if(e.status===429)setCooldown(60)}});return()=>{live=false}},[version]);
 const edit=(id:string,field:keyof Item,value:string)=>setItems(xs=>xs.map(x=>x.article===id?{...x,[field]:value}:x));
 const run=async(body?:any)=>{
  if(lock.current||cooldown||(body&&refreshRequired))return;
  lock.current=true;setBusy(true);setError("");setNotice("");
  try{
   if(!body){await load();return}
   const d=await call(body);
   if(d.added||d.updated)onChanged?.();
   if(d.refreshRequired){
    setRefreshRequired(true);setCooldown(60);
    setNotice(d.message||"Perubahan tersimpan. Refresh status sebelum melakukan approval lain.");
    return;
   }
   apply(d);
   setNotice("Master: "+(d.added||0)+" artikel ditambahkan, "+(d.updated||0)+" diperbarui; "+(d.pending||0)+" pending.");
  }catch(e:any){
   setError(e.message);
   if(e.status===429)setCooldown(60);
   if(body)setRefreshRequired(true);
  }finally{lock.current=false;setBusy(false)}
 };
 const approve=(list:Item[])=>void run({action:"approve",revision:data?.revision,items:list.map(x=>({article:x.article,brand:x.brand,type:x.type,manual:x.manual,revision:x.revision}))});
 const validType=(x:Item)=>Boolean(data?.types?.some((v:string)=>v.toUpperCase()===x.type.toUpperCase()));
 const eligible=items.filter(x=>x.status==="PENDING"&&x.row&&x.brand.trim()&&validType(x));
 const visible=items.filter(x=>(filter==="ALL"||x.status===filter)&&(!query||[x.article,x.desc,x.brand,x.type].join(" ").toLowerCase().includes(query.toLowerCase())));
 return <section className="space-y-3 rounded-2xl border border-slate-400/30 p-3 sm:p-4">
 <div className="flex items-center gap-2"><Database className="text-blue-500" size={22}/><div><h3 className="font-bold">Smart Product Master Intelligence</h3><p className="text-xs opacity-70">Deteksi Produk Blank · Master · Store Leader Admin</p></div></div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[["Detected",data?.detected],["Pending",items.filter(x=>x.status==="PENDING").length],["Approved",items.filter(x=>x.status==="APPROVED").length],["Duplicates",data?.duplicates]].map(([l,v])=><div key={String(l)} className="rounded-xl border border-slate-400/20 p-2"><p className="text-xs opacity-70">{l}</p><p className="font-bold text-lg">{data?v:"—"}</p></div>)}</div>
 <div className="flex flex-wrap gap-2"><button disabled={busy||cooldown>0} onClick={()=>void run()} className="rounded-lg border border-slate-400/30 px-3 py-2 text-xs font-semibold"><RefreshCw size={14} className="inline mr-1"/> {cooldown>0?"Refresh ("+cooldown+"s)":"Refresh / Deteksi"}</button><button disabled={busy||cooldown>0||refreshRequired||!data} onClick={()=>{if(window.confirm("Tambahkan artikel blank ke Master Google Sheets aktif? Tidak mengubah nominal RAW."))void run({action:"sync",confirm:"SYNC MASTER"})}} className="rounded-lg bg-blue-600 px-3 py-2 text-xs text-white font-semibold disabled:opacity-40">Sync Master</button><button disabled={busy||cooldown>0||refreshRequired||!eligible.length} onClick={()=>{if(window.confirm("Setujui "+Math.min(eligible.length,200)+" klasifikasi yang lengkap ke Master aktif?"))approve(eligible.slice(0,200))}} className="rounded-lg border border-blue-500 px-3 py-2 text-xs font-semibold disabled:opacity-40">Approve All ({Math.min(eligible.length,200)})</button><button disabled={busy} onClick={()=>window.location.reload()} className="rounded-lg border border-slate-400/30 px-3 py-2 text-xs">Refresh Dashboard</button></div>
 {refreshRequired&&<p role="status" className="text-xs text-amber-500">Status terakhir belum terverifikasi. Gunakan Refresh / Deteksi sebelum melakukan perubahan berikutnya.</p>}
 {error&&<p role="alert" className="text-sm text-rose-500"><AlertTriangle size={15} className="inline mr-1"/>{error}</p>}{notice&&<p role="status" className="text-sm text-emerald-500"><CheckCircle size={15} className="inline mr-1"/>{notice}</p>}
 <div className="flex flex-wrap gap-2"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari SAP / description" className="min-w-0 flex-1 rounded-lg border border-slate-400/30 bg-transparent p-2 text-sm"/><select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-lg border border-slate-400/30 bg-transparent p-2 text-sm dark:bg-slate-900">{["PENDING","APPROVED","DUPLICATE","ALL"].map(x=><option key={x}>{x}</option>)}</select></div>
 <datalist id="master-brands">{(data?.brands||[]).map((x:string)=><option key={x} value={x}/>)}</datalist>
 {data&&!visible.length&&<p className="text-sm opacity-70">Tidak ada artikel pada filter ini.</p>}
 <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-400/25"><table className="w-full text-xs text-left"><thead className="bg-slate-500/10"><tr>{["SAP Article / Description","Brand (A)","Product Type (D)","Detail Product Type (E)","Status / Action"].map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{visible.slice(0,200).map(x=><tr key={x.article} className="border-t border-slate-400/20 align-top"><td className="p-2 min-w-36"><div className="font-mono break-all opacity-70">{x.article} · {x.row||"—"}</div><div className="font-semibold break-words">{x.desc}</div></td><td className="p-2"><input aria-label={"Brand "+x.article} list="master-brands" disabled={busy||cooldown>0||refreshRequired||x.status==="DUPLICATE"} value={x.brand} onChange={e=>edit(x.article,"brand",e.target.value)} className="w-full min-w-20 p-1.5 rounded border border-slate-400/30 bg-transparent"/></td><td className="p-2"><select aria-label={"Product Type "+x.article} disabled={busy||cooldown>0||refreshRequired||x.status==="DUPLICATE"} value={x.type} onChange={e=>edit(x.article,"type",e.target.value)} className="w-full min-w-24 p-1.5 rounded border border-slate-400/30 bg-transparent dark:bg-slate-900"><option value="">Pilih</option>{[...new Set([...(data?.types||[]),...(x.type?[x.type]:[])])].map((v:any)=><option key={v}>{v}</option>)}</select></td><td className="p-2"><input aria-label={"Detail "+x.article} disabled={busy||cooldown>0||refreshRequired||x.status==="DUPLICATE"} value={x.manual} onChange={e=>edit(x.article,"manual",e.target.value)} placeholder={x.detail||"Auto"} className="w-full min-w-24 p-1.5 rounded border border-slate-400/30 bg-transparent"/></td><td className="p-2"><p className="mb-1">{x.status}</p><button disabled={busy||cooldown>0||refreshRequired||!x.row||x.status==="DUPLICATE"||!x.brand.trim()||!validType(x)} onClick={()=>approve([x])} className="rounded bg-blue-600 px-2 py-1.5 text-white disabled:opacity-40">{x.status==="APPROVED"?"Save":"Approve"}</button></td></tr>)}</tbody></table></div>
 <div className="space-y-2 sm:hidden">{visible.slice(0,200).map(x=><article key={x.article} className="rounded-xl border border-slate-400/25 p-3 space-y-2"><div className="flex justify-between gap-2"><div className="min-w-0"><p className="text-xs font-mono break-all opacity-70">{x.article} · {x.row?"Row "+x.row:"Belum di Master"}</p><p className="font-semibold text-sm break-words">{x.desc}</p></div><span className="text-xs shrink-0">{x.status}</span></div>
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-2"><label className="text-xs">Brand (A)<input disabled={busy||cooldown>0||refreshRequired||x.status==="DUPLICATE"} list="master-brands" value={x.brand} onChange={e=>edit(x.article,"brand",e.target.value)} className="block w-full mt-1 p-2 rounded-lg border border-slate-400/30 bg-transparent"/></label><label className="text-xs">Product Type (D)<select disabled={busy||cooldown>0||refreshRequired||x.status==="DUPLICATE"} value={x.type} onChange={e=>edit(x.article,"type",e.target.value)} className="block w-full mt-1 p-2 rounded-lg border border-slate-400/30 bg-transparent dark:bg-slate-900"><option value="">Pilih tipe</option>{[...new Set([...(data?.types||[]),...(x.type?[x.type]:[])])].map((v:any)=><option key={v}>{v}</option>)}</select></label><label className="text-xs">Detail Product Type (E)<input disabled={busy||cooldown>0||refreshRequired||x.status==="DUPLICATE"} value={x.manual} onChange={e=>edit(x.article,"manual",e.target.value)} placeholder={x.detail||"Auto dari description"} className="block w-full mt-1 p-2 rounded-lg border border-slate-400/30 bg-transparent"/><span className="opacity-70">Kosong = formula / fallback</span></label></div>
 <button disabled={busy||cooldown>0||refreshRequired||!x.row||x.status==="DUPLICATE"||!x.brand.trim()||!validType(x)} onClick={()=>approve([x])} className="rounded-lg bg-blue-600 px-3 py-2 text-xs text-white font-semibold disabled:opacity-40">{x.status==="APPROVED"?"Save correction":"Approve classification"}</button></article>)}</div>
 {visible.length>200&&<p className="text-xs opacity-70">Menampilkan 200 artikel pertama; gunakan pencarian untuk artikel lain.</p>}
 <p className="text-xs opacity-70">Preview terhubung ke Google Sheets aktif. Sync dan approval adalah perubahan nyata; data RAW nominal tidak ditulis oleh fitur ini.</p>
 </section>
}
