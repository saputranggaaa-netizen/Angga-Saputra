import React,{useCallback,useEffect,useState} from "react";
type Entry={id:string;salesId:string;salesName:string;category:string;incidentDate:string;description:string;evidence:string;clarification:string;coaching:string;resolutionStatus:string;verified:number;penaltyPoints:number;updatedAt:string};
type Draft=Pick<Entry,"salesId"|"salesName"|"category"|"incidentDate"|"description"|"evidence"|"clarification"|"coaching"|"resolutionStatus">;
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const blank:Draft={salesId:"",salesName:"",category:"Minor",incidentDate:today(),description:"",evidence:"",clarification:"",coaching:"",resolutionStatus:"Pending Verification"};
export default function BlackbookManagement(){
 const [entries,setEntries]=useState<Entry[]>([]),[audit,setAudit]=useState<any[]>([]),[form,setForm]=useState<Draft>(blank),[editing,setEditing]=useState<Entry|null>(null),[draft,setDraft]=useState<Draft>(blank),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{setError("");try{const r=await fetch("/api/blackbook",{cache:"no-store",credentials:"same-origin"}),j=await r.json();if(!r.ok)throw Error(j.error||"Blackbook tidak dapat dimuat");setEntries(Array.isArray(j.entries)?j.entries:[]);setAudit(Array.isArray(j.audit)?j.audit:[])}catch(e:any){setError(e.message||"Gagal memuat Blackbook")}},[]);
 useEffect(()=>{void load()},[load]);
 const request=async(body:Record<string,unknown>)=>{const r=await fetch("/api/blackbook",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),j=await r.json();if(!r.ok)throw Error(j.error||"Perubahan tidak tersimpan");return j};
 const create=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError("");try{await request({action:"create",...form});setForm({...blank,incidentDate:today()});await load()}catch(e:any){setError(e.message||"Gagal menyimpan")}finally{setBusy(false)}};
 const action=async(entry:Entry,kind:"verify"|"update"|"delete",values:Partial<Draft>={})=>{if(kind==="delete"&&!window.confirm("Hapus catatan ini? Audit trail tetap disimpan."))return;setBusy(true);setError("");try{await request({action:kind,id:entry.id,updatedAt:entry.updatedAt,...values});if(kind==="update")setEditing(null);await load()}catch(e:any){setError(e.message||"Gagal memperbarui")}finally{setBusy(false)}};
 const input="rounded-lg border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-800";
 return <section className="space-y-5">
  <header><h2 className="text-xl font-bold">Blackbook Management</h2><p className="text-sm text-slate-500">Catatan coaching dan tindak lanjut staf. Perubahan dicatat dalam audit trail.</p></header>
  {error&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
  <form onSubmit={create} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 md:grid-cols-2">
   <input required value={form.salesId} onChange={e=>setForm({...form,salesId:e.target.value})} placeholder="Sales ID" className={input}/>
   <input required value={form.salesName} onChange={e=>setForm({...form,salesName:e.target.value})} placeholder="Nama staff" className={input}/>
   <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className={input}><option>Minor</option><option>Moderate</option><option>Major</option></select>
   <input required type="date" value={form.incidentDate} onChange={e=>setForm({...form,incidentDate:e.target.value})} className={input}/>
   <textarea required minLength={5} maxLength={1200} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Catatan coaching" className={input+" md:col-span-2"}/>
   <button disabled={busy} className="rounded-lg bg-sky-600 px-4 py-2 font-semibold text-white disabled:opacity-50 md:col-span-2">{busy?"Menyimpan…":"Tambah catatan"}</button>
  </form>
  {editing&&<form onSubmit={e=>{e.preventDefault();void action(editing,"update",draft)}} className="grid gap-3 rounded-2xl border border-sky-400 bg-white p-4 dark:bg-slate-900 md:grid-cols-2">
   <h3 className="font-bold md:col-span-2">Edit catatan · {editing.salesName}</h3>
   <input required value={draft.salesId} onChange={e=>setDraft({...draft,salesId:e.target.value})} aria-label="Sales ID" className={input}/>
   <input required value={draft.salesName} onChange={e=>setDraft({...draft,salesName:e.target.value})} aria-label="Nama staff" className={input}/>
   <select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})} aria-label="Kategori" className={input}><option>Minor</option><option>Moderate</option><option>Major</option></select>
   <input required type="date" value={draft.incidentDate} onChange={e=>setDraft({...draft,incidentDate:e.target.value})} aria-label="Tanggal insiden" className={input}/>
   <textarea required minLength={5} maxLength={1200} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})} aria-label="Catatan" className={input+" md:col-span-2"}/>
   <textarea maxLength={1000} value={draft.evidence} onChange={e=>setDraft({...draft,evidence:e.target.value})} aria-label="Bukti" placeholder="Bukti" className={input}/>
   <textarea maxLength={1000} value={draft.clarification} onChange={e=>setDraft({...draft,clarification:e.target.value})} aria-label="Klarifikasi" placeholder="Klarifikasi" className={input}/>
   <textarea maxLength={1000} value={draft.coaching} onChange={e=>setDraft({...draft,coaching:e.target.value})} aria-label="Coaching" placeholder="Tindak lanjut coaching" className={input}/>
   <select value={draft.resolutionStatus} onChange={e=>setDraft({...draft,resolutionStatus:e.target.value})} aria-label="Status" className={input}>
    {(editing.verified?["Verified","Resolved","Cancelled"]:["Draft","Pending Verification","Cancelled"]).map(x=><option key={x}>{x}</option>)}
   </select>
   <div className="flex gap-2 md:col-span-2"><button disabled={busy} className="rounded-lg bg-sky-600 px-4 py-2 text-white">Simpan perubahan</button><button type="button" disabled={busy} onClick={()=>setEditing(null)} className="rounded-lg border px-4 py-2">Batal</button></div>
  </form>}
  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700"><table className="w-full min-w-[900px] text-left text-sm"><thead><tr className="bg-slate-50 dark:bg-slate-800">{["Tanggal","Staff","Kategori","Catatan","Status","Poin","Aksi"].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>
   {entries.length?entries.map(x=><tr key={x.id} className="border-t border-slate-200 dark:border-slate-700"><td className="p-3">{x.incidentDate}</td><td className="p-3">{x.salesName}<div className="text-xs text-slate-500">{x.salesId}</div></td><td className="p-3">{x.category}</td><td className="max-w-sm p-3">{x.description}</td><td className="p-3">{x.resolutionStatus}</td><td className="p-3">{x.penaltyPoints}</td><td className="p-3"><div className="flex gap-2">{!x.verified&&x.resolutionStatus!=="Draft"&&x.resolutionStatus!=="Cancelled"&&<button disabled={busy} onClick={()=>void action(x,"verify")} className="rounded bg-emerald-600 px-2 py-1 text-white">Verifikasi</button>}{x.verified&&x.resolutionStatus!=="Resolved"&&x.resolutionStatus!=="Cancelled"&&<button disabled={busy} onClick={()=>void action(x,"update",{resolutionStatus:"Resolved"})} className="rounded bg-slate-600 px-2 py-1 text-white">Selesaikan</button>}<button disabled={busy} onClick={()=>{setEditing(x);setDraft({salesId:x.salesId,salesName:x.salesName,category:x.category,incidentDate:x.incidentDate,description:x.description,evidence:x.evidence||"",clarification:x.clarification||"",coaching:x.coaching||"",resolutionStatus:x.resolutionStatus})}} className="rounded border px-2 py-1">Edit</button><button disabled={busy} onClick={()=>void action(x,"delete")} className="rounded border border-rose-400 px-2 py-1 text-rose-600">Hapus</button></div></td></tr>):<tr><td colSpan={7} className="p-8 text-center text-slate-500">Belum ada catatan Blackbook.</td></tr>}
  </tbody></table></div>
  <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><summary className="cursor-pointer font-semibold">Audit trail ({audit.length})</summary><ul className="mt-2 space-y-1 text-xs">{audit.map(x=><li key={x.id}>{x.createdAt} · {x.actorName} · {x.action}</li>)}</ul></details>
 </section>;
}
