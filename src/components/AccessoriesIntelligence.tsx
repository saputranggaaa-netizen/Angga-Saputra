import React,{useEffect,useRef,useState} from "react";
import { Share2, Image, FileText, ChevronDown } from "lucide-react";
import { ACCESSORIES_RATIO_TARGET,ACCESSORIES_ATTACHMENT_TARGET,type AccessoriesMetric } from "../lib/accessoriesIntelligence";
import { pct,rp,delta,coreMetrics,accessoryDetail,performanceNotes,actionPlan,makeAttachmentReport,shareAttachmentReport } from "../lib/accessoriesReport";
const tone=(v:number|null|undefined,t:number)=>v==null?"text-slate-500":v>=t?"text-emerald-600 dark:text-emerald-400":"text-amber-600 dark:text-amber-400";
export default function AccessoriesIntelligence({rows,previous,period,isDark}:{rows:AccessoriesMetric[];previous?:AccessoriesMetric[];period:string;isDark:boolean}){
 const [sort,setSort]=useState<"salesRatio"|"attachmentRate"|"accessorySales"|"contribution">("attachmentRate");
 const [selected,setSelected]=useState("");
 const [shareOpen,setShareOpen]=useState(false);
 const [scope,setScope]=useState<"all"|"selected">("all");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const logo=useRef<HTMLImageElement|null>(null);
 useEffect(()=>{const img=new window.Image();img.src="/apple-touch-icon.png";logo.current=img;return()=>{logo.current=null}},[]);
 const panel=isDark?"bg-slate-900 border-slate-700 text-slate-100":"bg-white border-slate-200 text-slate-900";
 const prior=new Map((previous||[]).map(x=>[x.salesId,x]));
 const ordered=[...rows].sort((a,b)=>(b[sort]??-1)-(a[sort]??-1));
 const active=ordered.find(x=>x.salesId===selected)||ordered[0];
 async function exportReport(format:"png"|"pdf"){
  if(busy)return;setBusy(true);setMessage("");
  try{
   const reportRows=ordered.map((metric,i)=>({metric,rank:i+1,previous:prior.get(metric.salesId)})).filter(r=>scope==="all"||r.metric.salesId===active?.salesId);
   const file=makeAttachmentReport(reportRows,period,!!previous,format,logo.current);
   setMessage(await shareAttachmentReport(file));
  }catch(e){setMessage(e instanceof Error?e.message:"Gagal membuat laporan. Coba lagi.");}
  finally{setBusy(false)}
 }
 return <section className={"min-w-0 w-full rounded-2xl border p-3 sm:p-5 space-y-4 "+panel}>
 <div className="flex items-start justify-between gap-2">
 <div className="min-w-0"><h3 className="font-black text-lg leading-tight">KPI & Target · Attachment Rate</h3><p className="mt-1 text-xs opacity-70 break-words">Accessories Sales Intelligence · {period}</p></div>
 <button type="button" aria-label="Share KPI & Target" aria-expanded={shareOpen} disabled={!ordered.length} onClick={()=>{setShareOpen(v=>!v);setMessage("")}} className="shrink-0 inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl border border-sky-500/30 text-sky-600 dark:text-sky-300 bg-sky-500/10 disabled:opacity-40"><Share2 size={20} aria-hidden="true"/></button>
 </div>
 <div className="grid grid-cols-3 gap-1.5 text-center">
 {[["Attachment",pct(ACCESSORIES_ATTACHMENT_TARGET)],["Sales Ratio",pct(ACCESSORIES_RATIO_TARGET)],["Unit Ratio","50%"]].map(([label,value])=><div key={label} className="min-w-0 rounded-xl bg-sky-500/10 px-1 py-2"><p className="text-[11px] opacity-75 break-words">{label}</p><p className="text-base font-bold text-sky-700 dark:text-sky-300">{value}</p></div>)}
 </div>
 {shareOpen&&<div className="rounded-xl border border-sky-500/30 p-3 space-y-3 min-w-0" role="region" aria-label="Share Performance Report">
 <div className="flex items-center justify-between gap-2"><h4 className="font-bold text-sm">Share Performance Report</h4><button type="button" onClick={()=>setShareOpen(false)} className="text-xs underline">Tutup</button></div>
 <label className="block text-xs font-semibold">Cakupan laporan<select value={scope} onChange={e=>setScope(e.target.value as typeof scope)} className="mt-1 w-full rounded-lg border px-2 py-2 bg-transparent text-sm"><option value="all">Semua staff yang ditampilkan ({ordered.length})</option><option value="selected">{active?.salesName||"Staff terpilih"}</option></select></label>
 <div className="grid grid-cols-2 gap-2">
 <button type="button" disabled={busy||!ordered.length} onClick={()=>void exportReport("png")} className="min-w-0 flex flex-col items-center gap-1 rounded-xl bg-sky-500/10 border border-sky-500/20 p-2.5 text-sm font-semibold disabled:opacity-50"><Image size={19} aria-hidden="true"/><span>Share Foto</span><span className="text-[10px] opacity-70">PNG HD</span></button>
 <button type="button" disabled={busy||!ordered.length} onClick={()=>void exportReport("pdf")} className="min-w-0 flex flex-col items-center gap-1 rounded-xl bg-sky-500/10 border border-sky-500/20 p-2.5 text-sm font-semibold disabled:opacity-50"><FileText size={19} aria-hidden="true"/><span>Share PDF</span><span className="text-[10px] opacity-70">A4</span></button>
 </div>
 <p role="status" className="text-xs break-words">{busy?"Menyiapkan laporan…":message}</p>
 </div>}
 <label className="flex items-center justify-between flex-wrap gap-2 text-xs font-semibold">Urutkan KPI<select aria-label="Urutkan KPI accessories" value={sort} onChange={e=>setSort(e.target.value as typeof sort)} className="min-w-0 max-w-full rounded-lg border px-2 py-2 bg-transparent text-sm"><option value="attachmentRate">Attachment Rate</option><option value="salesRatio">Sales Ratio</option><option value="accessorySales">Sales Value</option><option value="contribution">Contribution</option></select></label>
  <details className="rounded-xl bg-sky-500/10 p-3 text-sm"><summary className="cursor-pointer font-semibold">Penjelasan KPI & target</summary><p className="mt-2">Sales Ratio = Sales Accessories / Sales Devices. Target 5% berarti setiap Rp100 juta devices diharapkan menghasilkan Rp5 juta accessories. Termasuk penjualan accessories standalone.</p><p>Attachment Rate = invoice unik devices yang juga berisi accessories pada NIK yang sama / invoice unik devices. Unit Ratio = qty accessories / qty devices. Contribution = sales accessories staff / total accessories pada data periode yang tersedia. Achievement = actual accessories / target 5% dari sales devices. GAP = kekurangan terhadap target. N/A jika denominator nol. VAS tidak dihitung; hanya baris penjualan positif dengan invoice valid.</p></details>
 <div className="grid grid-cols-1 lg:grid-cols-2 2xl:hidden gap-3 min-w-0">
 {ordered.map((x,i)=>{const p=prior.get(x.salesId),isActive=active?.salesId===x.salesId;return <article key={x.salesId} className={"min-w-0 rounded-xl border p-3 space-y-3 "+(isActive?"border-sky-500/50 bg-sky-500/5":"border-slate-400/25")}>
 <button type="button" aria-pressed={isActive} onClick={()=>setSelected(x.salesId)} className="w-full flex items-start justify-between gap-2 text-left min-w-0">
 <span className="min-w-0 break-words"><span className="block font-bold text-sm">{i+1}. {x.salesName}</span><span className="text-[11px] opacity-70">{x.attachmentRate==null?"N/A":x.attachmentRate>=ACCESSORIES_ATTACHMENT_TARGET?"Target tercapai":"Belum mencapai target"}</span></span>
 <span className={"shrink-0 text-xl font-black tabular-nums "+tone(x.attachmentRate,ACCESSORIES_ATTACHMENT_TARGET)}>{pct(x.attachmentRate)}</span>
 </button>
 <div className="h-1.5 w-full rounded-full bg-slate-400/20 overflow-hidden" role="img" aria-label={"Attachment Rate "+pct(x.attachmentRate)}><div className={"h-full rounded-full "+(x.attachmentRate!=null&&x.attachmentRate>=ACCESSORIES_ATTACHMENT_TARGET?"bg-emerald-500":"bg-amber-500")} style={{width:Math.min(100,Math.max(0,(x.attachmentRate??0)*100))+"%"}}/></div>
 <div className="grid grid-cols-3 gap-1.5 min-w-0">{coreMetrics(x).map(([label,value])=><div key={label} className="min-w-0"><p className="text-[11px] opacity-70 leading-tight break-words">{label}</p><p className="font-bold text-sm tabular-nums break-words">{value}</p></div>)}</div>
 <details className="border-t border-slate-400/20 pt-2"><summary className="cursor-pointer list-none flex items-center justify-between text-xs font-semibold text-sky-600 dark:text-sky-300">Detail KPI <ChevronDown size={14} aria-hidden="true"/></summary><dl className="grid grid-cols-2 gap-2 mt-3">{accessoryDetail(x,p,!!previous).map(([label,value])=><div key={label} className="min-w-0"><dt className="text-[11px] opacity-70">{label}</dt><dd className="text-xs font-semibold break-words">{value}</dd></div>)}</dl></details>
 </article>})}
 </div>
  <div className="hidden 2xl:block min-w-0"><table className="w-full table-fixed text-[11px] break-words"><thead><tr className="text-left border-b border-slate-400/30">{["Staff","Devices","Accessories","Sales Ratio",...(previous?["Ratio lalu","Δ Ratio"]:[]),"Attachment",...(previous?["AR lalu","Δ AR"]:[]),"Invoice attached","Unit Ratio","Contribution","Achievement","GAP"].map(h=><th key={h} className="p-1.5">{h}</th>)}</tr></thead><tbody>{ordered.map((x,i)=>{const p=prior.get(x.salesId);return <tr key={x.salesId} className="border-b border-slate-400/20"><td className="p-1.5"><button type="button" onClick={()=>setSelected(x.salesId)} className="text-left font-semibold text-sky-600 dark:text-sky-300">{i+1}. {x.salesName}</button></td><td className="p-1.5">{rp(x.deviceSales)}</td><td className="p-1.5">{rp(x.accessorySales)}</td><td className={"p-1.5 font-bold "+tone(x.salesRatio,ACCESSORIES_RATIO_TARGET)}>{pct(x.salesRatio)}</td>{previous&&<><td className="p-1.5">{pct(p?.salesRatio)}</td><td className="p-1.5">{delta(x.salesRatio,p?.salesRatio)}</td></>}<td className={"p-1.5 font-bold "+tone(x.attachmentRate,ACCESSORIES_ATTACHMENT_TARGET)}>{pct(x.attachmentRate)}</td>{previous&&<><td className="p-1.5">{pct(p?.attachmentRate)}</td><td className="p-1.5">{delta(x.attachmentRate,p?.attachmentRate)}</td></>}<td className="p-1.5">{x.attachedInvoices}/{x.deviceInvoices}</td><td className="p-1.5">{pct(x.unitRatio)}</td><td className="p-1.5">{pct(x.contribution)}</td><td className="p-1.5">{pct(x.achievement)}</td><td className="p-1.5">{rp(x.gap)}</td></tr>})}</tbody></table></div>
 {!ordered.length&&<p className="p-3 text-sm opacity-70">Belum ada penjualan devices atau accessories pada periode ini.</p>}
 {active&&<div className="min-w-0 rounded-xl bg-sky-500/10 p-3 text-sm space-y-2 break-words"><b>{active.salesName} · Performance Notes</b><p>{performanceNotes(active)}</p><b>Smart Action Plan</b><p>{actionPlan(active)}</p></div>}
 </section>
}
