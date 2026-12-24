"use client";

import React, { useState, useEffect, useMemo } from "react";
import { LayoutDashboard, ChartNoAxesColumnIncreasing, ShieldCheck, ChartLine, Wallet, Handshake, Footprints, Watch, Tags, ClipboardList, Users, Target, Layers, CalendarDays, MessageSquare, CreditCard, Search, ListChecks, History, ChevronDown, Share2, RefreshCw, Presentation, LogOut, Sun, Moon, Menu, Clock3, Package, TrendingUp, Receipt , ScanBarcode, TicketPercent, MessageCircle } from "lucide-react";


import { Trophy, LockKeyhole, Radio, Hourglass, TriangleAlert, CircleCheck, Plug, Megaphone, UserRound, Printer, Upload, Circle, Hand, ArrowUpRight } from "lucide-react";
import PriceListDocuments from "./PriceListDocuments";
import ProductCatalog from "./ProductCatalog";
import LivePriceCatalog from "./LivePriceCatalog";
import StockIntelligence from "./StockIntelligence";
import CheatsheetPromo from "./CheatsheetPromo";
import AccessoriesScanner from "./AccessoriesScanner";
import RawSalesUpload from "./RawSalesUpload";
import AccessLogV3 from "./components/AccessLogV3";
import BlackbookManagement from "./components/BlackbookManagement";
import StaffScorecard360 from "./components/StaffScorecard360";
import AccessoriesIntelligence from "./components/AccessoriesIntelligence";
import GrowthVisuals from "./components/GrowthVisuals";
import {priorYearPrefix,type GrowthCategory,type GrowthReport} from "./lib/growthIntelligence";
import { buildAccessories } from "./lib/accessoriesIntelligence";
import TeamFeedbackTimeline from "./TeamFeedbackTimeline";
import BnplManualInput from "./components/BnplManualInput";
import SmartIssueInbox from "./components/SmartIssueInbox";
import { installSmartIssueErrorListeners } from "./lib/smartIssueReporter";
const SpecCardStudio = React.lazy(() => import("./components/SpecCardStudio"));
function accessV3DeviceId(): string {
  try { const key="digiplus_access_device_v3"; const saved=localStorage.getItem(key)||""; if (/^[a-f0-9-]{36}$/i.test(saved)) return saved; const value=crypto.randomUUID(); localStorage.setItem(key,value); return value; } catch { return ""; }
}
function sendAccessV3Event(event:string,data:Record<string,unknown>={}) {
  try { const deviceId=accessV3DeviceId(); if(!deviceId)return; void fetch("/api/access-log-v3",{method:"POST",cache:"no-store",keepalive:true,headers:{"Content-Type":"application/json"},body:JSON.stringify({...data,event,deviceId}),signal:AbortSignal.timeout(2500)}).catch(()=>{}); } catch { /* Logging is best-effort and must not block login or navigation. */ }
}


const ADMIN_ID = import.meta.env.VITE_PREVIEW_ADMIN_SALES_ID || "22008089";
type DashboardIdentity = { id: string; name: string; role: "Admin" | "Staff" | "PIC" };

function isCloudflarePagesHost(hostname: string): boolean {
  return hostname === "digiplusgrandindonesia.pages.dev" ||
    hostname.endsWith(".digiplusgrandindonesia.pages.dev");
}

async function readApiJson(response: Response, operation: string): Promise<any> {
  const body = await response.text();
  const contentType = response.headers.get("content-type") || "(missing)";
  try {
    return body ? JSON.parse(body) : {};
  } catch {
    const path = (() => { try { return new URL(response.url).pathname; } catch { return "(unknown endpoint)"; } })();
    const excerpt = body.replace(/\s+/g, " ").trim().slice(0, 100);
    throw new Error(operation + " API returned non-JSON: HTTP " + response.status + "; Content-Type " + contentType + "; redirected " + response.redirected + "; endpoint " + path + "; body " + JSON.stringify(excerpt));
  }
}

async function loadDashboardTab(tab: "sales" | "financing" | "targets" | "previousYear", signal: AbortSignal) {
  const response = await fetch("/api/dashboard-sales?tab=" + tab, { cache: "no-store", signal });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Data dashboard belum tersedia.");
  if (!Array.isArray(result.rows)) throw new Error("Format data dashboard tidak valid.");
  return (result.rows as unknown[][]).map(row => ({ c: row.map(v => ({ v })) }));
}

async function loadDashboardIdentity(signal?: AbortSignal): Promise<DashboardIdentity> {
  const response = await fetch("/api/dashboard-session", { cache: "no-store", signal });
  const result = await readApiJson(response, "Dashboard session");
  if (!response.ok) throw new Error(result.error || ("Dashboard session HTTP " + response.status));
  return result.identity;
}

const RETAIL_BRAND_ICONS: Record<string,string> = {APPLE:"apple",SAMSUNG:"samsung",XIAOMI:"xiaomi",OPPO:"oppo",HUAWEI:"huawei",INFINIX:"infinix",MOTOROLA:"motorola",ANDROID:"android",QOALA:"shield",TELKOMSEL:"telkomsel",XL:"xl",INDOSAT:"indosat"};
function RetailBrandLogo({brand,size=22,light=false}:{brand:string,size?:number,light?:boolean}){
 if(androidIdentity(brand))return <AndroidBrandMark brand={brand} size={size} light={light}/>;
 const normalized=brand.toUpperCase().trim();
 const matched=Object.keys(RETAIL_BRAND_ICONS).find(k=>normalized.includes(k));
 const label=matched||brand;
 const iconSlugs:Record<string,string>={APPLE:"apple",XIAOMI:"xiaomi",HUAWEI:"huawei",MOTOROLA:"motorola",ANDROID:"android"};
 const slug=iconSlugs[label];
 if(slug)return <img src={`https://cdn.jsdelivr.net/npm/simple-icons@v15/icons/${slug}.svg`} alt={label} loading="lazy" width={size} height={size} className={light?"inline-block shrink-0 brightness-0 invert":"inline-block shrink-0 dark:brightness-0 dark:invert"} style={{width:size,height:size,objectFit:"contain"}}/>;
 if(label==="ACCESSORIES")return <Tags size={size} aria-label="Accessories"/>;
 if(label==="VAS"||label==="QOALA")return <ShieldCheck size={size} aria-label={label}/>;
 const wordmark=label==="SAMSUNG"?"SAMSUNG":label==="OPPO"?"oppo":label==="INFINIX"?"Infinix":label==="TELKOMSEL"?"Telkomsel":label==="INDOSAT"?"Indosat":label==="XL"?"XL":brand;
 return <span aria-label={label} className={`inline-block max-w-full overflow-hidden whitespace-nowrap text-center leading-none ${light?"text-white/80":"text-slate-700 dark:text-white/80"}`} style={{fontFamily:"Arial, sans-serif",fontWeight:label==="OPPO"?600:800,fontSize:Math.max(9,Math.min(size*.56,label.length>7?11:15)),letterSpacing:label==="SAMSUNG"?"-.055em":"-.025em"}}>{wordmark}</span>;
}


const ANDROID_BRAND_COLORS: Record<string,string>={SAMSUNG:"#1428a0",XIAOMI:"#ff6900",MOTOROLA:"#174786",INFINIX:"#171717",HUAWEI:"#cf142b",OPPO:"#008849"};
function androidIdentity(value:string):string|undefined{
 const upper=String(value||"").toUpperCase().trim();
 if(/\bREDMI\b|\bPOCO\b/.test(upper))return "XIAOMI";
 return Object.keys(ANDROID_BRAND_COLORS).find(k=>new RegExp("\\b"+k+"\\b").test(upper));
}
function AndroidBrandMark({brand,size=32,light=false}:{brand:string,size?:number,light?:boolean}){
 const key=androidIdentity(brand);
 if(!key)return null;
 const fill=ANDROID_BRAND_COLORS[key];
 const cls="inline-block shrink-0 "+(light?"text-white":"dark:text-white");
 return <svg aria-hidden="true" focusable="false" viewBox="0 0 48 40" width={size} height={size} className={cls} style={{color:light?"white":fill}}>
 <g fill="currentColor" className="dark:fill-white">
 {key==="MOTOROLA"?<><circle cx="24" cy="20" r="17"/><path fill="#fff" className="dark:fill-slate-900" d="M10 29 17 11 24 24 31 11 38 29Q31 22 24 31Q17 22 10 29Z"/></>:key==="XIAOMI"?<><rect x="7" y="3" width="34" height="34" rx="11"/><path fill="#fff" className="dark:fill-slate-900" d="M13 27V13H25Q30 13 30 18V27H26V18Q26 17 24 17H17V27ZM20 20H23V27H20ZM33 13H36V27H33Z"/></>:key==="HUAWEI"?<>{[-66,-44,-22,0,22,44,66].map((a,i)=><path key={i} d="M24 29Q13 13 24 4Q35 13 24 29Z" transform={"rotate("+a+" 24 29)"}/>)}<rect x="12" y="31" width="24" height="2" rx="1"/></>:<text x="24" y="23" fontSize={key==="SAMSUNG"?8.2:key==="INFINIX"?10:13} fontFamily="Arial,sans-serif" fontWeight="700" letterSpacing={key==="SAMSUNG"?"-.5":"-.3"} textAnchor="middle">{key==="OPPO"?"oppo":key==="INFINIX"?"Infinix":"SAMSUNG"}</text>}
 </g></svg>;
}
function AndroidBrandLabel({brand,size=32}:{brand:string,size?:number}){
 const identity=androidIdentity(brand);
 return <span className="inline-flex min-w-0 items-center gap-2">{identity&&<span className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-600 dark:bg-slate-800" style={{width:size+8,height:size+8}}><AndroidBrandMark brand={brand} size={size}/></span>}<span className="min-w-0 break-words">{brand}</span></span>;
}
function AndroidBrandPerformance({groups,total,onOpen}:{groups:{name:string,qty:number,amount:number,items:RawTransaction[]}[],total:number,onOpen:(name:string,items:RawTransaction[])=>void}){
 const [sort,setSort]=useState<"value"|"qty">("value");
 const [showAll,setShowAll]=useState(false);
 const [expanded,setExpanded]=useState<string|null>(null);
 const [mode,setMode]=useState<"product"|"staff">("product");
 const ordered=[...groups].sort((a,b)=>sort==="qty"?b.qty-a.qty||b.amount-a.amount:b.amount-a.amount||b.qty-a.qty);
 const contribution=(value:number)=>total>0?value/total*100:null;
 const leading=[...groups].sort((a,b)=>b.amount-a.amount)[0];
 return <section className="space-y-3">
 <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-xs text-slate-600 dark:text-slate-300">{leading?"Leading Brand · "+leading.name+" · "+(contribution(leading.amount)?.toFixed(1)??"—")+"%":"Belum ada penjualan"}</div><select aria-label="Urutkan brand Android" value={sort} onChange={e=>{setSort(e.target.value as "value"|"qty");setExpanded(null)}} className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2 text-xs"><option value="value">Sales Value ↓</option><option value="qty">Qty ↓</option></select></div>
 <div className="hidden md:grid grid-cols-[minmax(0,1.3fr)_0.45fr_minmax(0,1fr)_minmax(0,1fr)_24px] gap-3 px-2 text-xs font-semibold text-slate-500 dark:text-slate-300"><span>Brand</span><span className="text-right">Qty</span><span className="text-right">Sales Value</span><span>Contribution</span><span/></div>
 {ordered.slice(0,showAll?undefined:5).map(g=>{const pct=contribution(g.amount);const open=expanded===g.name;return <div key={g.name} className="border-b border-slate-200 dark:border-slate-700 pb-2"><button type="button" aria-expanded={open} onClick={()=>{setExpanded(open?null:g.name);setMode("product")}} className="w-full grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1.3fr)_0.45fr_minmax(0,1fr)_minmax(0,1fr)_24px] items-center gap-x-2 gap-y-2 md:gap-3 px-1 py-2 text-left rounded-lg hover:bg-slate-500/5">
 <span className="min-w-0 flex items-center gap-2"><AndroidBrandLabel brand={g.name} size={32}/></span>
 <span className="hidden md:block text-right text-sm tabular-nums">{g.qty}</span>
 <span className="text-right text-sm font-bold tabular-nums text-sky-700 dark:text-sky-300 whitespace-nowrap">{formatIDR(g.amount)}</span>
 <span className="col-span-2 md:col-span-1 flex items-center gap-2"><span className="md:hidden shrink-0 text-xs text-slate-600 dark:text-slate-300">{g.qty} Qty</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><span className="block h-full rounded-full bg-blue-600 dark:bg-sky-400" style={{width:Math.max(0,Math.min(100,pct||0))+"%"}}/></span><span className="shrink-0 text-xs tabular-nums text-slate-600 dark:text-slate-300">{pct===null?"—":pct.toFixed(1)+"%"}</span><ChevronDown size={16} className={"md:hidden shrink-0 "+(open?"":"-rotate-90")}/></span>
 <ChevronDown size={17} className={"hidden md:block "+(open?"":"-rotate-90")}/>
 </button>{open&&<div className="rounded-xl bg-slate-500/5 p-3 space-y-2"><div className="flex gap-2">{(["product","staff"] as const).map(m=><button key={m} type="button" aria-pressed={mode===m} onClick={()=>setMode(m)} className={"flex-1 rounded-lg py-2 text-xs font-bold "+(mode===m?"bg-blue-600 text-white":"bg-slate-500/10")}>{m==="product"?"Per Produk":"Per Staff"}</button>)}</div>{(()=>{const m=new Map<string,{qty:number,amount:number}>();g.items.forEach(t=>{const k=mode==="product"?t.productName||"Tanpa Nama":t.salesName||t.salesId||"Lainnya";const v=m.get(k)||{qty:0,amount:0};v.qty+=Number(t.qty)||0;v.amount+=Number(t.amount)||0;m.set(k,v)});return [...m.entries()].sort((a,b)=>b[1].amount-a[1].amount).map(([name,v])=><div key={name} className="flex justify-between gap-2 py-1 text-xs border-b border-slate-500/10"><span className="min-w-0 break-words">{name}</span><span className="shrink-0 tabular-nums">{v.qty} Qty · {formatIDR(v.amount)}</span></div>)})()}<button type="button" onClick={()=>onOpen(g.name,g.items)} className="w-full rounded-lg border border-blue-300 dark:border-sky-700 text-blue-700 dark:text-sky-300 py-2 text-xs font-bold">Lihat Transaksi & Invoice →</button></div>}</div>})}
 {ordered.length>5&&<button type="button" onClick={()=>setShowAll(!showAll)} className="w-full py-2 text-sm font-bold text-blue-700 dark:text-sky-300">{showAll?"Show Less":"Show More"}</button>}
 </section>;
}

function PriceCenter({isAdmin,isDark,mode,onNavigate,transactions,historyReady}:{isAdmin:boolean,isDark:boolean,mode:"price"|"soh",onNavigate:(mode:"price"|"soh")=>void,transactions:RawTransaction[],historyReady:boolean}) {
 return <LivePriceCatalog isDark={isDark} isAdmin={isAdmin} mode={mode} onNavigate={onNavigate} transactions={transactions} historyReady={historyReady}/>;
}

function StoreForecastOverview({transactions,selectedMonth,isDark}:{transactions:RawTransaction[],selectedMonth:string,isDark:boolean}){
 const [trafficRows,setTrafficRows]=React.useState<{date:string,traffic:number}[]>([]);
 const [trafficError,setTrafficError]=React.useState(false);
 React.useEffect(()=>{let active=true;fetch("/api/store-traffic").then(async r=>{if(!r.ok)throw Error("Traffic unavailable");return r.json()}).then(d=>{if(active)setTrafficRows(d.rows||[])}).catch(()=>{if(active)setTrafficError(true)});return ()=>{active=false}},[]);
 const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
 const match=names.findIndex(n=>selectedMonth.startsWith(n));
 const year=Number(selectedMonth.slice(-4)),month=match+1;
 const valid=month>0&&Number.isInteger(year)&&year>=2020;
 const prefix=valid?year+"-"+String(month).padStart(2,"0"):"";
 const isCurrent=prefix===today.slice(0,7);
 const monthTx=transactions.filter(t=>t.isoDate?.startsWith(prefix)&&prefix&&(!isCurrent||t.isoDate<=today));
 const periodTraffic=trafficRows.filter(r=>r.date.startsWith(prefix)&&(!isCurrent||r.date<=today));
 const totalTraffic=periodTraffic.reduce((sum,r)=>sum+(Number(r.traffic)||0),0);
 const coveredDates=new Set(periodTraffic.map(r=>r.date));
 const invoiceCount=new Set(monthTx.filter(t=>coveredDates.has(t.isoDate)).map(t=>String(t.invoice||"").trim()).filter(Boolean)).size;
 const conversion=totalTraffic>0?invoiceCount/totalTraffic*100:null;
 return <div className="mt-3">
  <div className={"rounded-2xl border p-3 "+(isDark?"border-slate-700 bg-slate-800 text-white":"border-slate-200 bg-white text-slate-900 shadow-sm")}>
   <div className={"mb-1 text-sm "+(isDark?"text-sky-300":"text-sky-700")}>Invoice Conversion · Traffic Terinput</div>
   <div className="text-2xl font-bold">{conversion===null?"N/A":conversion.toFixed(1)+"%"}</div>
   <div className={"mt-2 text-xs "+(isDark?"text-slate-300":"text-slate-600")}>Traffic: {trafficError?"Tidak tersedia":totalTraffic.toLocaleString("id-ID")} · Unique Invoice: {invoiceCount.toLocaleString("id-ID")}</div>
   <div className={"mt-1 text-xs "+(isDark?"text-slate-400":"text-slate-500")}>Hanya invoice pada tanggal yang traffic-nya sudah diinput. Conversion berbasis invoice, bukan customer unik.</div>
  </div>
 </div>;
}
function NirwanaTracking({staff,salesId,salesName,isDark}:{staff:{salesId:string,name:string}[],salesId:string,salesName:string,isDark:boolean}){
 const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const labels=["Find My","Camera Remote","Communication from Watch","Health Demo (Heart Rate, dll.)","Fitness App - CYR"];
 const [date,setDate]=React.useState(today);
 const [month,setMonth]=React.useState(()=>today().slice(0,7));
 const [chosen,setChosen]=React.useState(salesId);
 const [features,setFeatures]=React.useState<boolean[]>([false,false,false,false,false]);
 const [notes,setNotes]=React.useState("");
 const [rows,setRows]=React.useState<any[]>([]);
 const [busy,setBusy]=React.useState(false),[loading,setLoading]=React.useState(true),[message,setMessage]=React.useState(""),[success,setSuccess]=React.useState(false);
 const [error,setError]=React.useState("");
 const load=async()=>{setLoading(true);try{const r=await fetch("/api/nirwana",{cache:"no-store"}),d=await r.json();if(!r.ok)throw Error(d.error||"Gagal memuat data");setRows(d.rows||[]);setError("");}catch(e:any){setError(e.message||"Gagal memuat data")}finally{setLoading(false)}};
 React.useEffect(()=>{load()},[]);
 const roster=React.useMemo(()=>{const m=new Map<string,string>();if(salesId)m.set(salesId,salesName);for(const x of staff)if(x.salesId&&x.name)m.set(x.salesId,x.name);return [...m].sort((a,b)=>a[1].localeCompare(b[1]));},[staff,salesId,salesName]);
 const monthRows=rows.filter(r=>r.date.startsWith(month));
 const todayRows=monthRows.filter(r=>r.date===today());
 const full=monthRows.filter(r=>r.status==="FULL").length;
 const ranking=[...new Map(roster.map(([id,name])=>[id,{id,name,count:0,full:0}])).values()];
 for(const r of monthRows){let x=ranking.find(x=>x.id===r.salesId);if(!x){x={id:r.salesId,name:r.salesName,count:0,full:0};ranking.push(x)}x.count++;if(r.status==="FULL")x.full++;}
 ranking.sort((a,b)=>b.count-a.count||b.full-a.full);
 const panel=isDark?"border-slate-700 bg-slate-800 text-white":"border-slate-200 bg-white text-slate-900";
 const input=isDark?"border-slate-600 bg-slate-900 text-white":"border-slate-300 bg-white text-slate-900";
 const muted=isDark?"text-slate-300":"text-slate-600";
 const share=["*NIRWANA · APPLE WATCH DEMO*","QF01 · "+month,"Total Demo: "+monthRows.length,"Full Demo: "+full,"Partial Demo: "+(monthRows.length-full),"Completion Rate: "+(monthRows.length?(full/monthRows.length*100).toFixed(1)+"%":"N/A"),"*Top Sales*",...ranking.filter(x=>x.count>0).map((x,i)=>(i+1)+". "+x.name+": "+x.count+" demo ("+x.full+" full)")].join("\n");
 return <section className={"space-y-4 dg-scroll-reveal rounded-3xl border p-4 md:p-5 "+(isDark?"border-slate-700 bg-slate-900 text-white":"border-slate-200 bg-slate-50 text-slate-900")}>
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-bold"><Watch aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Nirwana · Apple Watch Demo</h2><p className={"text-sm "+muted}>QF01 · Setiap formulir mewakili satu pelanggan yang menerima demo</p></div><button type="button" onClick={()=>window.open("https://wa.me/?text="+encodeURIComponent(share),"_blank")} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white"><ArrowUpRight size={16} aria-hidden="true" className="inline-block mr-1"/> Share WhatsApp</button></div>
 <label className={"block text-sm "+muted}>Periode <input type="month" value={month} onChange={e=>setMonth(e.target.value)} className={"ml-2 rounded-lg border px-2 py-2 "+input}/></label>
 <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{[["Demo MTD",monthRows.length],["Demo Today",todayRows.length],["Full Demo",full],["Completion",monthRows.length?(full/monthRows.length*100).toFixed(1)+"%":"N/A"]].map(([k,v])=><div key={String(k)} className={"rounded-xl border p-3 "+panel}><p className={"text-xs "+muted}>{k}</p><p className="mt-1 text-xl font-bold">{v}</p></div>)}</div>
 <form className={"space-y-3 rounded-xl border p-4 "+panel} onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage("");setSuccess(false);try{const selected=roster.find(x=>x[0]===chosen);if(!selected)throw Error("Pilih sales terlebih dahulu");const r=await fetch("/api/nirwana",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({date,salesId:chosen,salesName:selected[1],features,notes,createdBy:salesId})}),d=await r.json();if(!r.ok)throw Error(d.error||"Gagal menyimpan");setFeatures([false,false,false,false,false]);setNotes("");setSuccess(true);setMessage("Demo Apple Watch berhasil disimpan ke Google Sheets.");await load();}catch(e:any){setMessage(e.message||"Gagal menyimpan")}finally{setBusy(false)}}}>
 <h3 className="font-bold">Input Demo Pelanggan</h3>
 <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Tanggal<input type="date" required max={today()} value={date} onChange={e=>setDate(e.target.value)} className={"mt-1 block w-full rounded-lg border p-2 "+input}/></label><label className="text-sm">Nama Sales<select required value={chosen} onChange={e=>setChosen(e.target.value)} className={"mt-1 block w-full rounded-lg border p-2 "+input}><option value="">Pilih sales</option>{roster.map(([id,name])=><option key={id} value={id}>{name} · {id}</option>)}</select></label></div>
 <p className={"text-xs "+muted}>Centang fitur yang benar-benar didemokan kepada pelanggan. Minimal satu fitur.</p>
 <div className="grid gap-2 sm:grid-cols-2">{labels.map((label,i)=><label key={label} className={"flex cursor-pointer items-center gap-3 rounded-lg border p-3 "+panel}><input type="checkbox" checked={features[i]} onChange={e=>setFeatures(v=>v.map((x,j)=>i===j?e.target.checked:x))} className="h-4 w-4 accent-sky-600"/><span className="text-sm">{label}</span></label>)}</div>
 <p className={"text-xs "+muted}>Status: {features.every(Boolean)?"Full Demo · 5/5 fitur":features.some(Boolean)?"Partial Demo · "+features.filter(Boolean).length+"/5 fitur":"Belum ada fitur dipilih"}</p>
 <label className="block text-sm">Catatan (opsional)<textarea maxLength={500} rows={2} value={notes} onChange={e=>setNotes(e.target.value)} className={"mt-1 block w-full rounded-lg border p-2 "+input}/></label>
 <button type="submit" disabled={busy||!chosen||!features.some(Boolean)} className="rounded-xl bg-sky-600 px-4 py-2 font-semibold text-white disabled:opacity-40">{busy?"Menyimpan...":"Simpan Demo Nirwana"}</button>
 {message&&<div role="status" className={"rounded-lg border p-3 text-sm "+(success?"border-emerald-400 bg-emerald-50 text-emerald-800":"border-rose-400 bg-rose-50 text-rose-800")}>{success?<CircleCheck aria-hidden="true" size={16} className="inline-block mr-1"/>:<TriangleAlert aria-hidden="true" size={16} className="inline-block mr-1"/>}{message}</div>}
 </form>
 <div className="grid gap-3 lg:grid-cols-2"><div className={"rounded-xl border p-4 "+panel}><h3 className="mb-3 font-bold">Ranking Sales · MTD</h3>{ranking.filter(x=>x.count>0).length===0?<p className={"text-sm "+muted}>Belum ada demo tercatat.</p>:ranking.filter(x=>x.count>0).map((x,i)=><div key={x.id} className="flex justify-between border-b border-slate-400/20 py-2 text-sm"><span>{i+1}. {x.name}</span><strong>{x.count} demo · {x.full} full</strong></div>)}</div><div className={"rounded-xl border p-4 "+panel}><h3 className="mb-3 font-bold">Frekuensi Fitur · MTD</h3>{labels.map((x,i)=><div key={x} className="flex justify-between border-b border-slate-400/20 py-2 text-sm"><span>{x}</span><strong>{monthRows.filter(r=>r.features?.[i]).length}</strong></div>)}</div></div>
 <div className={"rounded-xl border p-4 "+panel}><h3 className="mb-3 font-bold">Riwayat Demo</h3>{error&&<p className="text-sm text-rose-500">{error}</p>}{loading?<p className={"text-sm "+muted}>Memuat...</p>:monthRows.length===0?<p className={"text-sm "+muted}>Belum ada data untuk periode ini.</p>:<div className="max-h-80 overflow-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead><tr>{["Tanggal","Sales","Fitur","Status","Catatan"].map(x=><th key={x} className="border-b p-2">{x}</th>)}</tr></thead><tbody>{[...monthRows].reverse().map(r=><tr key={r.id} className="border-b border-slate-400/20"><td className="p-2">{r.date}</td><td className="p-2">{r.salesName}</td><td className="p-2">{r.features.filter(Boolean).length}/5</td><td className="p-2">{r.status}</td><td className="p-2">{r.notes||"—"}</td></tr>)}</tbody></table></div>}</div>
 </section>;
}
function StoreTraffic({transactions,isAdmin,salesId,salesName,isDark}:{transactions:RawTransaction[],isAdmin:boolean,salesId:string,salesName:string,isDark:boolean}) {
 const [month,setMonth]=React.useState(()=>new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"}).slice(0,7));
 const [rows,setRows]=React.useState<Record<string,number>>({});
 const [loading,setLoading]=React.useState(true);
 const [error,setError]=React.useState("");
 const [date,setDate]=React.useState(()=>new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"}));
 const [count,setCount]=React.useState("");
 const [notes,setNotes]=React.useState("");
 const [adminPassword,setAdminPassword]=React.useState("");
 const [saving,setSaving]=React.useState(false);
 const [message,setMessage]=React.useState("");
 const [saveSuccess,setSaveSuccess]=React.useState(false);
 const [reload,setReload]=React.useState(0);
 React.useEffect(()=>{
  let active=true;setLoading(true);
  fetch("/api/store-traffic").then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||"Gagal memuat traffic");return d}).then(d=>{const next:Record<string,number>={};for(const row of d.rows||[])if(/^\d{4}-\d{2}-\d{2}$/.test(row.date))next[row.date]=Number(row.traffic);if(active){setRows(next);setError("");}}).catch(e=>{if(active)setError(e.message||"Tidak dapat memuat traffic")}).finally(()=>{if(active)setLoading(false)});
  return ()=>{active=false};
 },[reload]);
 const invoices=React.useMemo(()=>{const byDate:Record<string,Set<string>>={};for(const t of transactions){if(!t.isoDate||!t.invoice?.trim())continue;(byDate[t.isoDate]??=new Set()).add(t.invoice.trim());}return byDate},[transactions]);
 const dates=React.useMemo(()=>{const [y,m]=month.split("-").map(Number);return Array.from({length:new Date(y,m,0).getDate()},(_,i)=>month+"-"+String(i+1).padStart(2,"0"))},[month]);
 const totalTraffic=dates.reduce((a,d)=>a+(rows[d]||0),0);
 const coveredDates=new Set(dates.filter(d=>Object.hasOwn(rows,d)));
 const unique=new Set(transactions.filter(t=>coveredDates.has(t.isoDate)).map(t=>String(t.invoice||"").trim()).filter(Boolean)).size;
 const todayJakarta=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const expectedDays=dates.filter(d=>d<=todayJakarta).length;
 const completedDays=dates.filter(d=>d<=todayJakarta&&coveredDates.has(d)).length;
 const sectionTheme=isDark?"border-slate-700 bg-slate-900 text-slate-100":"border-slate-200 bg-white text-slate-900";
 const panelTheme=isDark?"border-slate-700 bg-slate-800":"border-slate-200 bg-slate-50";
 const inputTheme=isDark?"border-slate-600 bg-slate-900 text-white":"border-slate-300 bg-white text-slate-900";
 const mutedTheme=isDark?"text-slate-400":"text-slate-600";
 return <section className={"space-y-5 dg-scroll-reveal rounded-3xl border p-5 "+sectionTheme}>
  <div><h2 className="text-2xl font-semibold">Store Traffic & Conversion</h2><p className={"text-sm "+mutedTheme}>QF01 · Input harian toko · Invoice unik dari DATABASE</p></div>
  <div className="flex flex-wrap items-center gap-3"><label htmlFor="traffic-month">Periode</label><input id="traffic-month" type="month" value={month} onChange={e=>setMonth(e.target.value)} className={"rounded-lg border p-2 "+inputTheme}/></div>
  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[["Traffic",totalTraffic],["Unique Invoice",unique],["Invoice Conversion",totalTraffic?(unique/totalTraffic*100).toFixed(1)+"%":"N/A"],["Input Completeness",completedDays+" / "+expectedDays+" hari"]].map(([k,v])=><div key={String(k)} className={"rounded-xl border p-4 "+panelTheme}><div className={"text-xs "+mutedTheme}>{k}</div><div className="text-xl font-semibold">{v}</div></div>)}</div>
  <form className={"grid gap-3 rounded-xl border p-4 "+panelTheme} onSubmit={async e=>{e.preventDefault();setSaving(true);setMessage("");setSaveSuccess(false);try{const r=await fetch("/api/store-traffic",{method:"POST",headers:{"Content-Type":"application/json",...(isAdmin&&adminPassword?{"x-admin-access-password":adminPassword}:{})},body:JSON.stringify({date,traffic:Number(count),notes,salesId,salesName})});const d=await r.json();if(!r.ok)throw Error(d.error||"Gagal menyimpan");setMessage(d.updated?"Koreksi traffic berhasil disimpan ke Google Sheets.":"Traffic berhasil disimpan ke Google Sheets.");setSaveSuccess(true);setCount("");setNotes("");setAdminPassword("");setRows(previous=>({...previous,[date]:Number(count)}));setReload(v=>v+1);}catch(err:any){setSaveSuccess(false);setMessage(err.message||"Gagal menyimpan")}finally{setSaving(false)}}}>
    <h3 className="font-semibold">Input Traffic Harian</h3>
    <label className="text-sm">Tanggal<input required type="date" value={date} onChange={e=>{setDate(e.target.value);setSaveSuccess(false);setMessage("");}} className={"mt-1 block w-full rounded-lg border p-2 "+inputTheme}/></label>
    <label className="text-sm">Total Traffic Toko<input required type="number" min="0" max="100000" step="1" value={count} onChange={e=>{setCount(e.target.value);setSaveSuccess(false);setMessage("");}} className={"mt-1 block w-full rounded-lg border p-2 "+inputTheme}/></label>
    <label className="text-sm">Catatan<input maxLength={500} value={notes} onChange={e=>{setNotes(e.target.value);setSaveSuccess(false);setMessage("");}} className={"mt-1 block w-full rounded-lg border p-2 "+inputTheme}/></label>
    {isAdmin&&Object.hasOwn(rows,date)&&<label className="text-sm">Password khusus admin untuk koreksi<input type="password" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} className={"mt-1 block w-full rounded-lg border p-2 "+inputTheme}/></label>}
    {Object.hasOwn(rows,date)&&!isAdmin?<p className="text-amber-300 text-sm">Tanggal sudah diinput. Hanya admin dapat mengedit.</p>:null}
    <button disabled={saving||!count||(Object.hasOwn(rows,date)&&!isAdmin)} className="rounded-xl bg-sky-600 px-4 py-2 font-semibold text-white disabled:opacity-40">{saving?"Menyimpan...":Object.hasOwn(rows,date)?"Simpan Koreksi (Admin)":"Simpan ke Preview D1"}</button>
    {message&&<div role="status" aria-live="polite" className={"flex items-center gap-3 rounded-xl border px-4 py-3 text-sm "+(saveSuccess?(isDark?"border-emerald-600/50 bg-emerald-950/60 text-emerald-200":"border-emerald-300 bg-emerald-50 text-emerald-800"):(isDark?"border-rose-600/50 bg-rose-950/50 text-rose-200":"border-rose-300 bg-rose-50 text-rose-800"))}>{saveSuccess?<span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-lg font-bold text-white">✓</span>:<span aria-hidden="true" className="text-lg">!</span>}<span>{message}</span></div>}
  </form>
  {error&&<p className="text-sm text-rose-300">{error}</p>}
  <div className="grid grid-cols-7 gap-1">{["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(d=><div key={d} className={"py-2 text-center text-xs "+mutedTheme}>{d}</div>)}{Array.from({length:(new Date(dates[0]+"T12:00:00").getDay()+6)%7},(_,i)=><div key={"pad"+i}/>)}{dates.map(d=><div key={d} title={d} className={"rounded-lg border p-2 text-center text-xs "+(Object.hasOwn(rows,d)?(isDark?"border-emerald-700 bg-emerald-950 text-emerald-100":"border-emerald-300 bg-emerald-50 text-emerald-900"):(isDark?"border-slate-700 bg-slate-800":"border-slate-200 bg-slate-50"))}><div>{Number(d.slice(-2))}</div><div className="mt-1 text-[10px]">{Object.hasOwn(rows,d)?rows[d]:"—"}</div></div>)}</div>
  <p className="text-xs text-slate-400">{loading?"Memuat traffic...":"Hijau: sudah diinput · Abu-abu: belum diinput"} · {isAdmin?"Admin dapat koreksi dengan password khusus":"Staff dapat input tanggal yang belum terisi"}</p>
 </section>
}
export const UploadRawSalesModal = RawSalesUpload;

type MenuTab = 
  | "store-overview"
  | "weekly-sales"
  | "staff-performance"
  | "daily-target"
  | "brand-focus"
  | "schedule"
  | "feedback"
  | "bnpl"
  | "sales-detail"
  | "admin-audit"
  | "access-log"
  | "access-log-v3"
  | "blackbook"
  | "staff-scorecard"
  | "spec-studio"
  | "smart-issues"
  | "product-search"
  | "qoala-ar"
  | "mom-comparison"
  | "est-incentive"
  | "customer-engagement"
  | "whiteboard"
  | "price-center"
  | "stock-on-hand"
  | "stock-intelligence"
  | "cheatsheet-promo"
  | "accessories-scanner"
  | "store-traffic"
  | "nirwana";

type ThemeMode = "dark" | "light";
type PeriodType = "daily" | "weekly" | "monthly";

interface RawTransaction {
  date: string;
  isoDate: string;
  monthKey: string;
  month?: string;
  salesId: string;
  salesName: string;
  invoice: string;
  sapArticle: string;
  productName: string;
  qty: number;
  amount: number;
  productType: string;
  brand: string;
  brandName?: string;
  groupCategory: string;
  accessorySourceGroup?: string;
  weekLabel: string;
  supplier?: string;
  incentives: [number, number, number, number, number];
}


const classifyAppleDeviceForReports = (t: RawTransaction): "iPhone" | "iPad" | "MacBook" | "Apple Watch" | "AirPods" | null => {
  const n=(t.productName||"").toUpperCase().replace(/[_-]+/g," ").trim();
  const b=(t.brand||"").toUpperCase().trim();
  const bn=(t.brandName||"").toUpperCase().trim();
  const type=(t.productType||"").toUpperCase().trim();
  const group=(t.groupCategory||"").toUpperCase().trim();
  if(group==="VAS"||group==="ACCESSORIES"||/\b(CASE|CASING|GLASE|GLASS|TEMPERED|PROTECTOR|COVER|CABLE|ADAPTER|CHARGER|STRAP|BAND|SLEEVE|CLYDE)\b/.test(n))return null;
  const appleBrand=b==="APPLE"||bn==="APPLE";
  if(/\bAIR\s*PODS?\b/.test(n)||/\bAIRPODS?\b/.test(type)){
    return appleBrand||/^(APPLE\s+)?AIR\s*PODS?\b/.test(n)?"AirPods":null;
  }
  if(!appleBrand&&!/\b(APPLE|IPHONE|IPAD|MACBOOK)\b/.test(n))return null;
  if(type==="IPHONE"||/\bIPHONE\b/.test(n))return "iPhone";
  if(type==="IPAD"||/\bIPAD\b/.test(n))return "iPad";
  if((/^(MAC|MACBOOK|MAC BOOK)$/.test(type)||/\b(MACBOOK|MAC BOOK|MBA|MBP|MBN)\b/.test(n))&&appleBrand&&group==="DEVICES")return "MacBook";
  if(n.includes("WATCH")||type.includes("WATCH"))return "Apple Watch";
  return null;
};

interface BnplRecord {
  date: string;
  invoice: string;
  amount: number;
  tender: string;
  product: string;
  qty: number;
  month: string;
}

interface StaffScheduleItem {
  id: string;
  name: string;
  role: string;
  mon: string;
  tue: string;
  wed: string;
  thu: string;
  fri: string;
  sat: string;
  sun: string;
  [key: string]: string;
}

interface FeedbackItem {
  id: string;
  salesName: string;
  salesRole: string;
  initials: string;
  sentiment: "Luar Biasa" | "Cukup Baik" | "Kecewa";
  timestamp: string;
  text: string;
  reactions: {
    thumbsUp: number;
    heart: number;
    fire: number;
    thumbsDown: number;
    sad: number;
  };
  userReactions: string[];
}

interface StaffDailyTargetDetail {
  total: number;
  apple: number;
  android: number;
  accessories: number;
  vas: number;
}

const formatIDR = (n: number): string => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(isNaN(n) ? 0 : n);
};

const formatCompactIDR = (n: number): string => {
  if (n >= 1000000000) return `Rp ${(n / 1000000000).toFixed(1)}M`;
  if (n >= 1000000) return `Rp ${(n / 1000000).toFixed(1)}jt`;
  if (n >= 1000) return `Rp ${(n / 1000).toFixed(0)}rb`;
  return formatIDR(n);
};

const calcAchv = (actual: number, target: number): number => {
  if (target <= 0) return 0;
  return Number(((actual / target) * 100).toFixed(1));
};

const calcUpt = (qty: number, invoices: number): number => {
  if (invoices <= 0) return 0;
  return Number((qty / invoices).toFixed(2));
};

const INITIAL_SCHEDULE: StaffScheduleItem[] = [
  { id: "1", name: "Angga", role: "Store Supervisor", mon: "OFF", tue: "D103", wed: "D047", thu: "D047", fri: "D103", sat: "D103", sun: "D047" },
  { id: "2", name: "Liesbeth", role: "Cashier Leader", mon: "D103", tue: "D047", wed: "OFF", thu: "D103", fri: "D103", sat: "D047", sun: "D047" },
  { id: "3", name: "Yunita", role: "Cashier", mon: "D047", tue: "OFF", wed: "D103", thu: "D047", fri: "D047", sat: "D103", sun: "D103" },
  { id: "4", name: "Surya", role: "Sales Assistant", mon: "D047", tue: "OFF", wed: "D103", thu: "D047", fri: "D047", sat: "D103", sun: "D103" },
  { id: "5", name: "Amel", role: "Sales Assistant", mon: "D103", tue: "D047", wed: "OFF", thu: "D103", fri: "D103", sat: "D047", sun: "D047" },
  { id: "6", name: "Adli", role: "Sales Assistant", mon: "OFF", tue: "D103", wed: "D103", thu: "D047", fri: "D047", sat: "D103", sun: "D047" },
  { id: "7", name: "Andrian Afi", role: "Sales Assistant", mon: "D047", tue: "D047", wed: "OFF", thu: "D103", fri: "D103", sat: "D047", sun: "D103" },
  { id: "8", name: "Bagas", role: "MT LEAPS", mon: "D103", tue: "TR", wed: "D047", thu: "D103", fri: "D047", sat: "OFF", sun: "D103" },
  { id: "9", name: "Bimo", role: "Daily Worker", mon: "D103", tue: "D047", wed: "OFF", thu: "D103", fri: "D103", sat: "OFF", sun: "D103" },
  { id: "10", name: "Dimas", role: "Daily Worker", mon: "D047", tue: "OFF", wed: "D103", thu: "D047", fri: "OFF", sat: "D103", sun: "D103" },
  { id: "11", name: "Amzahri", role: "Daily Worker", mon: "OFF", tue: "D103", wed: "D047", thu: "OFF", fri: "D103", sat: "D047", sun: "D047" },
];

const DEFAULT_FEEDBACKS: FeedbackItem[] = [
  {
    id: "fb-1",
    salesName: "Liesbeth Febrina",
    salesRole: "Cashier Leader",
    initials: "LF",
    sentiment: "Luar Biasa",
    timestamp: "Hari ini, 15:30 WIB",
    text: "Pelayanan sangat memuaskan pada transaksi iPhone 17 Pro Max. Penjelasan proteksi Qoala Diamond lengkap dan transparan sehingga customer langsung tertarik ambil proteksi 2 tahun.",
    reactions: { thumbsUp: 8, heart: 5, fire: 6, thumbsDown: 0, sad: 0 },
    userReactions: [],
  },
  {
    id: "fb-2",
    salesName: "Yunita Anggraini",
    salesRole: "Cashier",
    initials: "YA",
    sentiment: "Luar Biasa",
    timestamp: "Hari ini, 14:15 WIB",
    text: "Customer Galaxy S26 Ultra dipandu proses trade-in handphone lama dengan lancar. Paket bundling casing magnetik dan charger adapter sukses di-closing.",
    reactions: { thumbsUp: 6, heart: 3, fire: 4, thumbsDown: 0, sad: 0 },
    userReactions: [],
  }
];

export default function DigiplusOperationalEngine() {
  useEffect(()=>installSmartIssueErrorListeners(),[]);
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [uploadModalOpen, setUploadModalOpen] = useState<boolean>(false);

  // Theme & Navigation
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [activeTab, setActiveTab] = useState<MenuTab>("store-overview");
  const [incentiveChartMode, setIncentiveChartMode] = useState<"stacked" | "grouped">("stacked");
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [weeklyAndroidBrand,setWeeklyAndroidBrand]=useState("");
  const [weeklyAppleCategory,setWeeklyAppleCategory]=useState("");
  const [weeklyBreakdownTabs,setWeeklyBreakdownTabs]=React.useState<Record<string,string>>({});
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [mobileMenuSearch,setMobileMenuSearch] = useState("");
  const [mobileOpenGroup,setMobileOpenGroup] = useState<string>("Dashboard");
  const [collapsedNavGroups, setCollapsedNavGroups] = useState<string[]>([]);
  const toggleNavGroup = (group: string) => setCollapsedNavGroups(prev => prev.includes(group) ? prev.filter(x => x !== group) : [...prev, group]);
  // Edge swipe opens navigation; left swipe closes it. Ignore gestures over horizontal scrollers.
  useEffect(() => {
    let startX = 0, startY = 0, eligible = false;
    const begin = (e: TouchEvent) => {
      if (window.innerWidth >= 1024 || e.touches.length !== 1) return;
      const target = e.target as HTMLElement;
      if (target.closest('input,textarea,select,[role="dialog"],[data-no-nav-swipe]')) return;
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
      eligible = startX < 28 || Boolean(target.closest('[aria-label="Navigasi mobile Digiplus GI"]'));
    };
    const end = (e: TouchEvent) => {
      if (!eligible || !e.changedTouches.length) return;
      eligible = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < 75 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (dx > 0 && startX < 28) setMobileDrawerOpen(true);
      if (dx < 0) setMobileDrawerOpen(false);
    };
    document.addEventListener('touchstart', begin, { passive: true });
    document.addEventListener('touchend', end, { passive: true });
    return () => { document.removeEventListener('touchstart', begin); document.removeEventListener('touchend', end); };
  }, []);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).classList.add('dg-revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px 80px 0px' });
    const scan = () => document.querySelectorAll('main .dg-scroll-reveal:not(.dg-revealed)').forEach(el => observer.observe(el));
    scan();
    const mutation = new MutationObserver(scan);
    mutation.observe(document.body, { childList: true, subtree: true });
    return () => { mutation.disconnect(); observer.disconnect(); };
  }, []);

  // Floating mobile shortcut: solid at top, faded while scrolling content.
  const [isMobileScrolled, setIsMobileScrolled] = useState(false);
  useEffect(() => {
    const updateScroll = () => setIsMobileScrolled(window.scrollY > 80);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);


  // Real-time Clock (WIB)
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const timeStr = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta",
      }).format(now);
      setCurrentTime(`${timeStr.replace(/\./g, ":")} WIB`);
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const todayFormatted = useMemo(() => {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  }, []);

  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const salesRequest = React.useRef<AbortController | null>(null);
  const loginPending = React.useRef(false);
  const [salesIdInput, setSalesIdInput] = useState<string>("");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  useEffect(() => {
    if (!showWelcome) return;
    const timer = window.setTimeout(() => setShowWelcome(false), 2200);
    return () => window.clearTimeout(timer);
  }, [showWelcome]);
  const [loginErr, setLoginErr] = useState<string>("");
  const [currentSalesId, setCurrentSalesId] = useState<string>("");
  const [currentSalesName, setCurrentSalesName] = useState<string>("");
  const [currentSalesRole, setCurrentSalesRole] = useState<DashboardIdentity["role"]>("Staff");
  const [accessRows, setAccessRows] = useState<string[][]>([]);
  const [activityRows, setActivityRows] = useState<string[][]>([]);
  const [accessPassword, setAccessPassword] = useState("");
  const [accessError, setAccessError] = useState("");
  const [accessSearch, setAccessSearch] = useState("");
  const [accessLoading, setAccessLoading] = useState(false);
  const loadAccessLog = async () => {
    setAccessLoading(true); setAccessError("");
    try {
      const response = await fetch("/api/access-log", { headers: { "x-admin-access-password": accessPassword } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Tidak dapat memuat Access Log");
      setAccessRows((data.rows || []).slice(1).reverse());
      setActivityRows((data.activityRows || []).slice(1));
    } catch (error) {
      setAccessRows([]);
      setAccessError(error instanceof Error ? error.message : "Gagal memuat data");
    } finally { setAccessLoading(false); }
  };
  // Session duration is estimated from 60-second heartbeats while the tab is visible
  // and the user has interacted within the last five minutes.
  useEffect(() => {
    if (!isLoggedIn || !currentSalesId) return;
    const sessionId = crypto.randomUUID();
    let lastInteraction = Date.now();
    let lastTick = Date.now();
    const onInteraction = () => { lastInteraction = Date.now(); };
    const post = (event: string, activeSeconds = 0) => {
      const payload = JSON.stringify({
        event, sessionId, salesId: currentSalesId, salesName: currentSalesName,
        activeSeconds, tabStatus: document.visibilityState
      });
      if (event === "end" && navigator.sendBeacon) {
        navigator.sendBeacon("/api/access-log", new Blob([payload], { type: "application/json" }));
      } else {
        void fetch("/api/access-log", { method: "POST", headers: { "content-type": "application/json" }, body: payload, keepalive: event === "end" }).catch(() => {});
      }
    };
    const tick = () => {
      const now = Date.now();
      const elapsed = Math.min(60, Math.max(0, Math.round((now - lastTick) / 1000)));
      const active = document.visibilityState === "visible" && now - lastInteraction < 5 * 60 * 1000;
      // Hidden tabs contribute no active duration and should not invoke the server.
      if (document.visibilityState === "visible") post("heartbeat", active ? elapsed : 0);
      lastTick = now;
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    events.forEach(name => window.addEventListener(name, onInteraction, { passive: true }));
    const onVisibility = () => { if (document.visibilityState === "visible") { lastInteraction = Date.now(); lastTick = Date.now(); } };
    document.addEventListener("visibilitychange", onVisibility);
    post("start");
    const timer = window.setInterval(tick, 60000);
    const onPageHide = () => post("end");
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(timer);
      events.forEach(name => window.removeEventListener(name, onInteraction));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      post("end");
    };
  }, [isLoggedIn, currentSalesId, currentSalesName]);

  const staffActivity = useMemo(() => {
    const sessions = new Map<string, { id: string; name: string; duration: number; last: number; ended: boolean }>();
    for (const row of activityRows) {
      const [timestamp, session, id, name, event, seconds] = row;
      if (!session || !id) continue;
      const time = Date.parse(timestamp);
      if (!Number.isFinite(time)) continue;
      const prev = sessions.get(session) || { id, name, duration: 0, last: 0, ended: false };
      if (event === "heartbeat") prev.duration += Math.min(60, Math.max(0, Number(seconds) || 0));
      if (time >= prev.last) { prev.last = time; prev.ended = event === "end"; }
      sessions.set(session, prev);
    }
    const staff = new Map<string, { id: string; name: string; duration: number; last: number; online: boolean }>();
    for (const session of sessions.values()) {
      const prev = staff.get(session.id) || { id: session.id, name: session.name, duration: 0, last: 0, online: false };
      prev.duration += session.duration;
      if (session.last >= prev.last) { prev.last = session.last; prev.name = session.name; }
      if (!session.ended && Date.now() - session.last < 150000) prev.online = true;
      staff.set(session.id, prev);
    }
    return [...staff.values()].sort((a, b) => b.last - a.last);
  }, [activityRows]);

  const accessRanking = useMemo(() => {
    const day = (iso:string) => {const d=new Date(iso);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(d):""};
    const today=day(new Date().toISOString());
    const map=new Map<string,{id:string;name:string;duration:number;loginsToday:number;lastLogin:number;online:boolean}>();
    staffActivity.forEach(x=>map.set(x.id,{id:x.id,name:x.name,duration:x.duration,loginsToday:0,lastLogin:0,online:x.online}));
    accessRows.forEach(row=>{const [timestamp,,,id,name]=row;const time=Date.parse(timestamp);if(!id||!Number.isFinite(time))return;const x=map.get(id)||{id,name:name||"Sales "+id,duration:0,loginsToday:0,lastLogin:0,online:false};if(day(timestamp)===today)x.loginsToday++;if(time>x.lastLogin){x.lastLogin=time;x.name=name||x.name}map.set(id,x)});
    return [...map.values()].sort((a,b)=>b.duration-a.duration||b.loginsToday-a.loginsToday||b.lastLogin-a.lastLogin);
  },[staffActivity,accessRows]);
  const recordAccess = async (salesId: string, salesName: string) => {
    try {
      const response = await fetch("/api/access-log", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ salesId, salesName })
      });
      if (!response.ok) console.warn("Access Log tidak tersimpan (HTTP " + response.status + ")");
    } catch {
      console.warn("Access Log tidak dapat dihubungi");
    }
  };

  // Live Spreadsheet Data & Targets
  const [transactions, setTransactions] = useState<RawTransaction[]>([]);
  const [bnplRecords, setBnplRecords] = useState<BnplRecord[]>([]);
  const [engRows,setEngRows]=useState<any[]>([]);
  const [engStaff,setEngStaff]=useState("");
  const [engCategory,setEngCategory]=useState("CX");
  const [engQty,setEngQty]=useState("1");
  const [engDate,setEngDate]=useState(()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()));
  const [engPeriod,setEngPeriod]=useState("month");
  const [engError,setEngError]=useState("");
  const [engBusy,setEngBusy]=useState(false);
  const [engPassword,setEngPassword]=useState("");
  const loadEng=async()=>{try{const r=await fetch("/api/customer-engagement",{cache:"no-store"});const d=await r.json();if(!r.ok)throw Error(d.error);setEngRows(d.rows||[]);setEngError("");}catch(e){setEngError(String(e))}};
  useEffect(()=>{if(activeTab==="customer-engagement")void loadEng()},[activeTab]);

  const [expandedSupplierDetails, setExpandedSupplierDetails] = useState<Record<string,boolean>>({});
  const [openSupplierCards, setOpenSupplierCards] = useState<Record<string,boolean>>({});
  const [expandedBnplTenders, setExpandedBnplTenders] = useState<Record<string,boolean>>({});
  const [storeTotalTarget, setStoreTotalTarget] = useState<number>(0);
  const [targetSheetMonth, setTargetSheetMonth] = useState<string>("");
  const [staffTargets, setStaffTargets] = useState<Record<string, number>>({});
  const [categoryTargets, setCategoryTargets] = useState<Record<string, number>>({});
  const [scheduleData, setScheduleData] = useState<StaffScheduleItem[]>(INITIAL_SCHEDULE);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [staffDailyTargets, setStaffDailyTargets] = useState<Record<string, StaffDailyTargetDetail>>({});
  const [staffCategoryTargets, setStaffCategoryTargets] = useState<Record<string, Record<string, number>>>({});
  const [selectedDailyStaff, setSelectedDailyStaff] = useState<string>("");

  // Period Filters
  const [periodType, setPeriodType] = useState<PeriodType>("monthly");
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const today = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const names = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    return names[Number(today.slice(5,7))-1] + today.slice(0,4);
  });
  // Preserve a user-selected month across page visibility changes and refreshes.
  useEffect(() => {
    const saved=window.sessionStorage.getItem("digi_ops_selected_month");
    if(saved && (/^(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)20\d{2}$/.test(saved) || saved==="ALL")) {
      setSelectedMonth(saved);
    }
  },[]);
  useEffect(() => {window.sessionStorage.setItem("digi_ops_selected_month",selectedMonth);},[selectedMonth]);
  const salesMonthNames = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const shiftSalesMonth = (monthKey:string, offset:number) => {
    const year=Number(monthKey.slice(-4));
    const monthIndex=salesMonthNames.findIndex(name=>monthKey.startsWith(name));
    if(monthIndex<0||!Number.isInteger(year))return monthKey;
    const shifted=new Date(Date.UTC(year,monthIndex+offset,1));
    return salesMonthNames[shifted.getUTCMonth()]+shifted.getUTCFullYear();
  };
  const currentSalesMonthKey = () => {
    const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit"}).format(new Date());
    return salesMonthNames[Number(today.slice(5,7))-1]+today.slice(0,4);
  };
  const [momBaseMonth, setMomBaseMonth] = useState<string>(selectedMonth);
  const [momCompareMonth, setMomCompareMonth] = useState<string>(() => shiftSalesMonth(selectedMonth,-1));
  const [momMode, setMomMode] = useState<"mtd" | "full">("mtd");
  const [growthView,setGrowthView]=useState<"mom"|"yoy">("mom");
  const [growthCategory,setGrowthCategory]=useState("All Categories");
  const [growthRank,setGrowthRank]=useState<"growth"|"decline"|"contribution">("growth");
  const [growthExpanded,setGrowthExpanded]=useState<string|null>(null);
  const [growthShowAll,setGrowthShowAll]=useState(false);
  const [growthCauseCategory,setGrowthCauseCategory]=useState<string|null>(null);
  const [growthCauseDimension,setGrowthCauseDimension]=useState<"brand"|"product"|"staff">("brand");
  const [growthCauseMore,setGrowthCauseMore]=useState(false);
  const [lastYearRows,setLastYearRows]=useState<{date:string;brand:string;division:string;group:string;category:string;description:string;qty:number;amount:number}[]>([]);
  const [lastYearState,setLastYearState]=useState<"loading"|"ready"|"error">("loading");
  useEffect(()=>{
    if (!isLoggedIn || currentSalesId !== ADMIN_ID) return;
    const controller = new AbortController();
    const parseNum=(v:unknown)=>{if(typeof v==="number")return v;const x=String(v??"").replace(/[^\d,.-]/g,"").replace(/\./g,"").replace(",",".");return Number(x)||0;};
    const parseDate=(v:unknown)=>{
      const x=String(v??"");
      const match=x.match(/Date\((\d{4}),(\d{1,2}),(\d{1,2})/);
      if(match)return match[1]+"-"+String(Number(match[2])+1).padStart(2,"0")+"-"+match[3].padStart(2,"0");
      const d=x.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
      if(d)return d[3]+"-"+d[2].padStart(2,"0")+"-"+d[1].padStart(2,"0");
      return /^\d{4}-\d{2}-\d{2}$/.test(x)?x:"";
    };
    loadDashboardTab("previousYear", controller.signal)
      .then(rows=>{if(controller.signal.aborted)return;const mapped=rows.map((r:any)=>{const c=r.c||[];const get=(i:number)=>c[i]?.f??c[i]?.v??"";return {date:parseDate(get(10)),brand:String(get(6)).toUpperCase(),division:String(get(7)).toUpperCase(),group:String(get(8)).toUpperCase(),category:String(get(9)).toUpperCase(),description:String(get(11)),qty:parseNum(get(12)),amount:parseNum(get(14))};}).filter((r:any)=>r.date.startsWith("2025-"));setLastYearRows(mapped);setLastYearState("ready");})
      .catch(()=>{if(!controller.signal.aborted)setLastYearState("error")});
    return()=>controller.abort();
  },[isLoggedIn, currentSalesId]);

  const [showAllQoalaDevices, setShowAllQoalaDevices] = useState(false);
  const [expandedIncentiveStaff, setExpandedIncentiveStaff] = useState<string | null>(null);
  const [overviewStaffPopupId, setOverviewStaffPopupId] = useState<string | null>(null);
  const [mobileOverviewTab,setMobileOverviewTab] = useState<"overview"|"categories"|"staff"|"insights">("overview");
  const [mobileOverviewCategory,setMobileOverviewCategory] = useState<number | null>(null);
  const [mobileOverviewDetailTab,setMobileOverviewDetailTab] = useState<"brand"|"product"|"staff">("brand");
  const [mobileOverviewShowAll,setMobileOverviewShowAll] = useState(false);
  const [mobileOverviewRankBy,setMobileOverviewRankBy] = useState<"achvPct"|"totalAmount"|"upt">("achvPct");

  const [momToday, setMomToday] = useState(() => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()));
  const [selectedWeek, setSelectedWeek] = useState<string>("ALL");
  const [calendarWeekIndex, setCalendarWeekIndex] = useState(0);
  const [wowFrom,setWowFrom]=useState("");
  const [wowTo,setWowTo]=useState("");
  const [wowRange,setWowRange]=useState<{from:string;to:string}|null>(null);
  const [w1Filter, setW1Filter] = useState<string>("");
  const [w2Filter, setW2Filter] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(() => new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()));
  const [dateManuallySelected, setDateManuallySelected] = useState(false);
  useEffect(() => { if (!dateManuallySelected) setSelectedDate(momToday); }, [momToday, dateManuallySelected]);

  const [selectedStaffId, setSelectedStaffId] = useState<string>("");
  const [staffLeaderboardSort,setStaffLeaderboardSort] = useState<"achievement"|"sales">("achievement");
  const [staffLeaderboardShowAll,setStaffLeaderboardShowAll] = useState(false);
  const [staffExpandedDetail, setStaffExpandedDetail] = useState<string | null>(null);
  const [matrixLob,setMatrixLob]=useState<string>("");
  const [displayDensity,setDisplayDensity]=useState(()=>{try{return localStorage.getItem("dg-density")||"Comfortable"}catch{return "Comfortable"}});
  const [desktopCollapsed,setDesktopCollapsed]=useState(()=>{try{return localStorage.getItem("dg-sidebar-collapsed")==="true"}catch{return false}});
  useEffect(()=>{try{localStorage.setItem("dg-density",displayDensity);localStorage.setItem("dg-sidebar-collapsed",String(desktopCollapsed))}catch{}},[displayDensity,desktopCollapsed]);
  const [staffActiveCategory, setStaffActiveCategory] = useState<string>("Apple Devices");
  const [bottomSheetOpen, setBottomSheetOpen] = useState<boolean>(false);
  const [sheetTitle, setSheetTitle] = useState<string>("");
  const [sheetContent, setSheetContent] = useState<React.ReactNode>(null);
  const [dataLoadError, setDataLoadError] = useState("");
  const [isExportingPptx, setIsExportingPptx] = useState<boolean>(false);
  const [pptxConfigOpen, setPptxConfigOpen] = useState(false);
  const [pptxCutoff, setPptxCutoff] = useState("2026-11-16");
  const [pptxWeeklyMode, setPptxWeeklyMode] = useState<"current"|"previous"|"selected">("current");
  const [pptxSelectedWeek, setPptxSelectedWeek] = useState(0);
  const [pptxComparison, setPptxComparison] = useState<"previous"|"none">("previous");
  const [pptxIncludeAnalysis, setPptxIncludeAnalysis] = useState(true);


  const parseNormalizedDate = (rawDateStr: string, rawMonthStr: string) => {
    const raw=String(rawDateStr||"").trim();
    let isoDate="";
    const gviz=raw.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})(?:,.*)?\)$/i);
    if(gviz){
      isoDate=gviz[1]+"-"+String(Number(gviz[2])+1).padStart(2,"0")+"-"+gviz[3].padStart(2,"0");
    }else{
      const parts=raw.replace(/\//g,"-").split("-");
      if(parts.length===3){
        const [a,b,c]=parts.map(Number);
        const y=parts[0].length===4?a:c;
        const m=b,d=parts[0].length===4?c:a;
        if(y>=2000 && m>=1 && m<=12 && d>=1 && d<=31)isoDate=y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0");
      }
    }
    if(isoDate){
      const [y,m,d]=isoDate.split("-").map(Number);
      const date=new Date(Date.UTC(y,m-1,d));
      if(date.getUTCFullYear()!==y||date.getUTCMonth()!==m-1||date.getUTCDate()!==d)isoDate="";
    }
    const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    const rawMonth=String(rawMonthStr||"").trim();
    const match=rawMonth.match(/^([a-zA-Z]+)\s*(20\d{2})$/);
    const idx=match?names.findIndex(n=>n.toLowerCase()===match[1].toLowerCase()):-1;
    const monthKey=isoDate?names[Number(isoDate.slice(5,7))-1]+isoDate.slice(0,4):idx>=0?names[idx]+match![2]:rawMonth;
    return {isoDate,monthKey};
  };

  const fetchLiveGoogleSheets = async () => {
    if (!isLoggedIn) return;
    salesRequest.current?.abort();
    const controller = new AbortController();
    salesRequest.current = controller;
    setIsLoading(true);
    setDataLoadError("");
    try {
      const [salesRows, financingRows, rows] = await Promise.all([
        loadDashboardTab("sales", controller.signal),
        loadDashboardTab("financing", controller.signal),
        loadDashboardTab("targets", controller.signal),
      ]);
      if (controller.signal.aborted) return;
      const parsedTrx: RawTransaction[] = [];
      // DATABASE R:V are recorded incentive amounts, not rates.
      const parseIncentive = (cell: any): number => {
        const raw = cell?.v ?? cell?.f ?? 0;
        if (typeof raw === "number") return Number.isFinite(raw) && raw > 0 ? raw : 0;
        const normalized = String(raw).trim().replace(/Rp\\s*/gi, "").replace(/\\s/g, "");
        if (!normalized) return 0;
        const cleaned = normalized.replace(/\\./g, "").replace(/,/g, ".");
        const value = Number(cleaned);
        return Number.isFinite(value) && value > 0 ? value : 0;
      };
      salesRows.forEach((r: any) => {
        const c = r.c;
        if (!c) return;

        const rawDate = c[0]?.v || c[0]?.f || "";
        const rawMonth = c[12]?.f || c[12]?.v || "";
        const { isoDate, monthKey } = parseNormalizedDate(String(rawDate), String(rawMonth));

        const salesId = String(c[1]?.v || "").trim();
        const salesName = String(c[2]?.v || "").trim();
        const invoice = String(c[3]?.v || "").trim();
        const sapArticle = String(c[4]?.v || "").trim();
        const productName = String(c[5]?.v || "").trim();
        const qty = Number(c[7]?.v) || 1;
        const rawAmount = c[8]?.v;
        const amount = typeof rawAmount === "number" ? rawAmount : Number(String(rawAmount || 0).replace(/[^0-9]/g, ""));
        const productType = String(c[9]?.v || "").trim();
        const brand = String(c[10]?.v || "").trim().toUpperCase();
        let groupCategory = String(c[11]?.v || "").trim().toUpperCase();
        const accessorySourceGroup=groupCategory;
        const weekLabel = String(c[14]?.v || "").trim();
        const supplier = String(c[15]?.v || c[15]?.f || "").trim().toUpperCase();

        const pUpper = productName.toUpperCase();

        if (groupCategory === "DEVICES") {
          // DEVICES
        } else if (groupCategory === "VAS" || brand === "QOALA" || brand === "TELKOMSEL" || brand === "XL" || brand === "INDOSAT" || pUpper.includes("PROTEKSI") || pUpper.includes("MYPRIO")) {
          groupCategory = "VAS";
        } else if (groupCategory === "ACCESSORIES") {
          groupCategory = "ACCESSORIES";
        } else if (brand === "APPLE" && (pUpper.includes("IPHONE") || pUpper.includes("IPAD") || pUpper.includes("MAC") || pUpper.includes("WATCH") || pUpper.includes("AIRPOD"))) {
          groupCategory = "DEVICES";
        } else if (["SAMSUNG", "XIAOMI", "OPPO", "MOTOROLA", "HUAWEI", "INFINIX"].includes(brand) && (pUpper.includes("PHONE") || pUpper.includes("GALAXY") || pUpper.includes("REDMI"))) {
          groupCategory = "DEVICES";
        } else {
          groupCategory = "OTHER";
        }

        if (invoice && amount > 0 && salesName) {
          parsedTrx.push({
            date: String(rawDate),
            isoDate,
            monthKey,
            month: monthKey,
            salesId,
            salesName,
            invoice,
            sapArticle,
            productName,
            qty,
            amount,
            productType,
            brand,
            groupCategory,
            accessorySourceGroup,
            weekLabel,
            supplier,
            incentives: [17, 18, 19, 20, 21].map(i => parseIncentive(c[i])) as [number, number, number, number, number],
          });
        }
      });

      const parsedBnpl: BnplRecord[] = [];
      financingRows.forEach((r: any) => {
        const c = r.c;
        if (!c) return;

        const date = c[0]?.f || c[0]?.v || "";
        const invoice = String(c[1]?.v || "").trim();
        const rawAmount = c[2]?.v;
        const amount = typeof rawAmount === "number" ? rawAmount : Number(String(rawAmount || 0).replace(/[^0-9]/g, ""));
        const tender = String(c[3]?.v || "Other").trim();
        const product = String(c[4]?.v || "").trim();
        const qty = Number(c[5]?.v) || 1;
        const month = String(c[6]?.v || "").trim();

        if (invoice && amount > 0) {
          parsedBnpl.push({ date: String(date), invoice, amount, tender, product, qty, month });
        }
      });

      // Single source of truth: Pembagian target, header-driven columns B:W.
      const norm = (name:string) => name.toLowerCase().normalize("NFKC").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
      const parseMoney = (cell:any):number => {
        const raw=cell?.v ?? cell?.f ?? 0;
        return typeof raw==="number" ? raw : Number(String(raw).replace(/[^0-9-]/g,"")) || 0;
      };
      const cellText=(c:any[],i:number)=>String(c[i]?.f ?? c[i]?.v ?? "").trim();
      const categories:Record<string,string>={
        "total target mtd":"total","iphone":"iphone","ipad":"ipad","macbook":"macbook",
        "apple watch":"applewatch","total target apple devices":"apple",
        "samsung":"samsung","oppo":"oppo","xiaomi":"xiaomi","huawei":"huawei",
        "motorola":"motorola","infinix":"infinix","total target android devices":"android",
        "accessories":"accessories","qoala":"qoala","telkomsel":"telkomsel",
        "indosat":"indosat","xl":"xl","total target vas":"vas"
      };
      const header=rows.find((r:any)=> {
        const c=r.c || [];
        return c.some((_:any,i:number)=>norm(cellText(c,i))==="nama staff")
          && c.some((_:any,i:number)=>norm(cellText(c,i))==="total target mtd");
      });
      // Google Visualization may omit textual headers due to mixed column types.
      // Use the fixed Pembagian target B:W column layout as a safe fallback.
      const columns:Record<string,number>={month:1,staff:2,total:4,iphone:5,ipad:6,macbook:7,applewatch:8,apple:9,samsung:10,oppo:11,xiaomi:12,huawei:13,motorola:14,infinix:15,android:16,accessories:17,qoala:18,telkomsel:19,indosat:20,xl:21,vas:22};
      (header?.c || []).forEach((_:any,i:number)=>{
        const label=norm(cellText(header.c,i));
        if(categories[label])columns[categories[label]]=i;
        if(label==="nama staff")columns.staff=i;
        if(label==="bulan")columns.month=i;
      });
      const targetMap:Record<string,number>={};
      const categoryByStaff:Record<string,Record<string,number>>={};
      const categoryTotals:Record<string,number>={};
      const monthNames=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
      const normalizeMonth=(v:string)=>{
        const m=v.trim().match(/^([a-zA-Z]+)\s*(20\d{2})$/);
        const idx=m?monthNames.findIndex(n=>n.toLowerCase()===m[1].toLowerCase()):-1;
        return idx>=0?monthNames[idx]+m![2]:"";
      };
      const currentMonth=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit"}).format(new Date());
      const currentMonthKey=monthNames[Number(currentMonth.slice(5,7))-1]+currentMonth.slice(0,4);
      const targetMonth=rows.map((r:any)=>normalizeMonth(cellText(r.c||[],columns.month))).find((m:string)=>m===(selectedMonth==="ALL"?currentMonthKey:selectedMonth)) || "";
      const validMonth=Boolean(targetMonth);
      let parsedGrandTotal=0;
      rows.forEach((r:any)=>{
        const c=r.c || [];
        const rawName=cellText(c,columns.staff);
        const key=norm(rawName);
        const rowMonth=normalizeMonth(cellText(c,columns.month));
        // The Grand Total label is in column B (Bulan), not column C (Nama Staff).
        if(norm(cellText(c,columns.month))==="grand total" || key==="grand total"){
          // Totals are derived only from staff rows in the selected month.
          return;
        }
        if(!key)return;
        if(!rowMonth || rowMonth!==targetMonth || key==="nama staff")return;
        const perCategory:Record<string,number>={};
        Object.entries(columns).forEach(([category,i])=>{
          if(!["staff","month"].includes(category))perCategory[category]=parseMoney(c[i]);
        });
        categoryByStaff[key]=perCategory;
        targetMap[key]=perCategory.total || 0;
      });
      if(!parsedGrandTotal)parsedGrandTotal=Object.values(targetMap).reduce((a,b)=>a+b,0);
      for(const cat of Object.keys(columns)){
        if(cat==="month"||cat==="staff")continue;
        if(!categoryTotals[cat])categoryTotals[cat]=Object.values(categoryByStaff).reduce((sum,targets)=>sum+(targets[cat]||0),0);
      }
      if(!categoryTotals.total)categoryTotals.total=parsedGrandTotal;
      setTargetSheetMonth(targetMonth);
      setStoreTotalTarget(validMonth?parsedGrandTotal:0);
      setStaffTargets(validMonth?targetMap:{});
      setStaffCategoryTargets(validMonth?categoryByStaff:{});
      setCategoryTargets(validMonth?categoryTotals:{});
      const targetMonthIndex=monthNames.findIndex(n=>targetMonth.startsWith(n));
      const daysInTargetMonth=targetMonthIndex>=0
        ? new Date(Number(targetMonth.slice(-4)),targetMonthIndex+1,0).getDate():30;
      const dailyTargets:Record<string,StaffDailyTargetDetail>={};
      if(validMonth)Object.entries(categoryByStaff).forEach(([name,c])=>{
        dailyTargets[name]={
          total:Math.round((c.total||0)/daysInTargetMonth),
          apple:Math.round((c.apple||0)/daysInTargetMonth),
          android:Math.round((c.android||0)/daysInTargetMonth),
          accessories:Math.round((c.accessories||0)/daysInTargetMonth),
          vas:Math.round((c.vas||0)/daysInTargetMonth)
        };
      });
      setStaffDailyTargets(dailyTargets);
      if(currentSalesRole === "Admin" && parsedTrx.length===0)throw new Error("DATABASE tidak menghasilkan transaksi valid. Periksa format tanggal, invoice, nominal dan kolom staff.");
      setTransactions(parsedTrx);
      setBnplRecords(parsedBnpl);

    } catch (err) {
      if (!controller.signal.aborted) {
        setDataLoadError(err instanceof Error ? err.message : "Gagal membaca data dashboard.");
      }
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  };

  const applyIdentity = (identity: DashboardIdentity) => {
    setCurrentSalesId(identity.id);
    setCurrentSalesName(identity.name);
    setCurrentSalesRole(identity.role);
    setIsLoggedIn(true);
  };

  useEffect(() => {
    setIsMounted(true);
    applyTheme(localStorage.getItem("digi_ops_theme") === "light" ? "light" : "dark");
    if (isCloudflarePagesHost(window.location.hostname)) return;
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const inputUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      let apiRequest = false;
      try {
        const url = new URL(inputUrl, window.location.href);
        apiRequest = url.origin === window.location.origin && url.pathname.startsWith("/api/");
      } catch {}
      if (!apiRequest) return nativeFetch(input, init);
      const headers = new Headers(input instanceof Request ? input.headers : undefined);
      new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
      const salesId = localStorage.getItem("digi_ops_user") || "";
      if (salesId) headers.set("x-sales-id", salesId);
      return nativeFetch(input, { ...init, headers });
    };
    return () => { window.fetch = nativeFetch; };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    void fetchLiveGoogleSheets();
    return () => salesRequest.current?.abort();
  }, [selectedMonth, isLoggedIn, currentSalesId]);

  useEffect(() => { if (!isLoggedIn || !currentSalesId) return; sendAccessV3Event("page-open", { salesId: currentSalesId, page: activeTab }); }, [isLoggedIn, currentSalesId, activeTab]);
  useEffect(() => { if (!isLoggedIn || !currentSalesId) return; const interval=window.setInterval(()=>{ if(document.visibilityState==="visible") sendAccessV3Event("heartbeat", { salesId: currentSalesId }); },60000); return ()=>window.clearInterval(interval); }, [isLoggedIn,currentSalesId]);

  const applyTheme = (mode: ThemeMode) => {
    setTheme(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("digi_ops_theme", mode);
      if (mode === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
  };

  const handleRefresh = () => {
    fetchLiveGoogleSheets();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginPending.current) return;
    const cleanId = salesIdInput.trim();
    if (!cleanId) { setLoginErr("Harap masukkan Sales ID Anda!"); return; }
    if (cleanId !== ADMIN_ID && passwordInput !== "Welcome@123") { setLoginErr("Kata sandi tidak sesuai."); return; }
    loginPending.current = true;
    setLoginErr("");
    try {
      const admin = cleanId === ADMIN_ID;
      if (admin) {
        const response = await fetch("/api/admin-session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: passwordInput }) });
        const contentType = response.headers.get("content-type") || "";
        const result = contentType.includes("application/json") ? await response.json() : null;
        if (!response.ok || !result?.admin) throw new Error(result?.error || ("Autentikasi Admin gagal (HTTP " + response.status + ")."));
      } else {
        const response = await fetch("/api/admin-session", { method: "DELETE" });
        if (!response.ok) throw new Error("Sesi Admin sebelumnya belum bisa dibersihkan. Silakan coba masuk kembali.");
        if (isCloudflarePagesHost(window.location.hostname)) {
          const staffResponse = await fetch("/api/dashboard-session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ salesId: cleanId, password: passwordInput }) });
          const contentType = staffResponse.headers.get("content-type") || "";
          const sessionResult = contentType.includes("application/json") ? await staffResponse.json() : null;
          if (!staffResponse.ok || sessionResult?.identity?.id !== cleanId) throw new Error(sessionResult?.error || ("Autentikasi Staff gagal (HTTP " + staffResponse.status + ")."));
        }
      }
      const match = transactions.find(t => String(t.salesId).trim() === cleanId && t.salesName?.trim());
      const detectedName = admin ? (match?.salesName?.trim() || "Store Leader") : (match?.salesName?.trim() || "Staff");
      localStorage.setItem("digi_ops_user", cleanId);
      localStorage.setItem("digi_ops_name", detectedName);
      const identity = await loadDashboardIdentity();
      if (identity.id !== cleanId) throw new Error("Sales ID tidak dikenali pada data Preview.");
      applyIdentity(identity);
      sendAccessV3Event("login-success", { salesId: identity.id });
      setShowWelcome(true);
      setPasswordInput("");
      if (identity.role === "Admin") void recordAccess(identity.id, identity.name);
    } catch (error) {
      if (isCloudflarePagesHost(window.location.hostname)) void fetch("/api/dashboard-session", { method: "DELETE" }).catch(() => {});
      localStorage.removeItem("digi_ops_user");
      localStorage.removeItem("digi_ops_name");
      setLoginErr(error instanceof Error ? error.message : "Autentikasi belum tersedia.");
    } finally { loginPending.current = false; }
  };

  const handleLogout = () => {
    void fetch("/api/admin-session", { method: "DELETE" }).catch(() => {});
    if (isCloudflarePagesHost(window.location.hostname)) void fetch("/api/dashboard-session", { method: "DELETE" }).catch(() => {});
    void fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) }).catch(() => {});
    localStorage.removeItem("digi_ops_user");
    localStorage.removeItem("digi_ops_name");
    salesRequest.current?.abort();
    setIsLoggedIn(false);
    setCurrentSalesId("");
    setCurrentSalesName("");
    setCurrentSalesRole("Staff");
    setShowWelcome(false);
    setLoginErr("");
  };

  const availableMonths = useMemo(() => {
    const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    const months=new Set<string>();
    transactions.forEach(t=>{
      const iso=String(t.isoDate||"");
      if(/^20\d{2}-\d{2}-\d{2}$/.test(iso)){
        const idx=Number(iso.slice(5,7))-1;
        if(idx>=0&&idx<12)months.add(names[idx]+iso.slice(0,4));
      }
    });
    if(targetSheetMonth)months.add(targetSheetMonth);
    if(selectedMonth!=="ALL")months.add(selectedMonth);
    return [...months].sort((a,b)=>{
      const parse=(x:string)=>Number(x.slice(-4))*12+names.findIndex(n=>x.startsWith(n));
      return parse(b)-parse(a);
    });
  },[transactions,targetSheetMonth,selectedMonth]);
  const growthBaseDefault=selectedMonth==="ALL"?(availableMonths[0]||currentSalesMonthKey()):selectedMonth;
  const growthMonthOptions=useMemo(()=>{
    const values=new Set([...availableMonths,momBaseMonth,momCompareMonth].filter(value=>value!=="ALL"));
    const parse=(value:string)=>{const monthIndex=salesMonthNames.findIndex(name=>value.startsWith(name));return monthIndex<0?0:Number(value.slice(-4))*12+monthIndex;};
    return [...values].sort((a,b)=>parse(b)-parse(a));
  },[availableMonths,momBaseMonth,momCompareMonth]);
  useEffect(()=>{
    if(growthBaseDefault==="ALL")return;
    setMomBaseMonth(growthBaseDefault);
    setMomCompareMonth(shiftSalesMonth(growthBaseDefault,-1));
  },[growthBaseDefault]);

  // Column O is the authoritative week label; never derive a new week number.
  const getTransactionWeek = (t: RawTransaction): string => {
    const date=String(t.isoDate||"").trim();
    const raw=String(t.weekLabel||"").trim();
    const match=raw.match(/^Week\s*(\d+)$/i);
    if(!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!match)return "";
    return date.slice(0,7)+" · Week "+Number(match[1]);
  };
  const AUTO_WEEKS = useMemo(() => {
    const map=new Map<string,{label:string;minDate:string;maxDate:string;weekNumber:number}>();
    const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    const idx=names.findIndex(n=>selectedMonth.startsWith(n));
    const prefix=idx>=0?selectedMonth.slice(-4)+"-"+String(idx+1).padStart(2,"0"):"";
    transactions.forEach(t=>{
      if(prefix&&!String(t.isoDate||"").startsWith(prefix))return;
      const label=getTransactionWeek(t);
      if(!label)return;
      const weekNumber=Number(label.match(/Week (\d+)$/)?.[1]||0);
      if(!map.has(label))map.set(label,{label,minDate:t.isoDate,maxDate:t.isoDate,weekNumber});
      const item=map.get(label)!;
      if(t.isoDate<item.minDate)item.minDate=t.isoDate;
      if(t.isoDate>item.maxDate)item.maxDate=t.isoDate;
    });
    return [...map.values()].sort((a,b)=>a.minDate.localeCompare(b.minDate)||a.weekNumber-b.weekNumber).map((w,i)=>({
      key:String(i),label:w.label,range:w.minDate+" s.d. "+w.maxDate,days:7
    }));
  },[transactions,selectedMonth]);

  useEffect(() => {
    if (AUTO_WEEKS.length > 0) {
      if (!w1Filter || !AUTO_WEEKS.some((w) => w.label === w1Filter)) {
        const defaultW1 = AUTO_WEEKS.length >= 2 ? AUTO_WEEKS[AUTO_WEEKS.length - 2].label : AUTO_WEEKS[0].label;
        setW1Filter(defaultW1);
      }
      if (!w2Filter || !AUTO_WEEKS.some((w) => w.label === w2Filter)) {
        const defaultW2 = AUTO_WEEKS[AUTO_WEEKS.length - 1].label;
        setW2Filter(defaultW2);
      }
    }
  }, [AUTO_WEEKS, w1Filter, w2Filter]);

  const activeTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (selectedMonth !== "ALL" && selectedMonth !== "Semua Bulan" && !availableMonths.includes(selectedMonth)) return false;
      if (selectedMonth !== "ALL" && selectedMonth !== "Semua Bulan" && (()=>{const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];const idx=names.findIndex(n=>selectedMonth.startsWith(n));const prefix=idx>=0?selectedMonth.slice(-4)+"-"+String(idx+1).padStart(2,"0"):"";return !prefix || !t.isoDate.startsWith(prefix);})()) {
        return false;
      }
      if (periodType === "daily") {
        return t.isoDate === selectedDate;
      }
      if (periodType === "weekly" && selectedWeek !== "ALL") {
        const selected = selectedWeek.trim();
        if (selected.includes(" · ")) return getTransactionWeek(t) === selected;
        return getTransactionWeek(t).toLowerCase().endsWith(" · "+selected.toLowerCase());
      }
      return true;
    });
  }, [transactions, selectedMonth, periodType, selectedDate, selectedWeek, availableMonths]);

  const overviewStats = useMemo(() => {
    const activeTx = activeTransactions || [];
    const actual = activeTx.reduce((acc: number, t: any) => acc + (Number(t.amount) || 0), 0);
    
    const baseTarget = selectedMonth===targetSheetMonth ? storeTotalTarget : 0;
    const target = periodType === "daily"
      ? Math.round(baseTarget / new Date(Number(selectedDate.slice(0,4)),Number(selectedDate.slice(5,7)),0).getDate())
      : periodType === "weekly"
      ? selectedWeek==="ALL" ? baseTarget : Math.round((baseTarget / new Date(Number(momToday.slice(0,4)),Number(momToday.slice(5,7)),0).getDate()) * ( Math.max(1,Math.min(7,new Set(activeTx.map(t=>t.isoDate).filter(Boolean)).size))))
      : baseTarget;

    const achv = calcAchv(actual, target);
    const variance = actual - target;
    const estimate = Math.round(actual * 1.25);

    const qtyTotal = activeTx.reduce((acc: number, t: any) => acc + (Number(t.qty) || 1), 0);
    const invoiceCount = new Set(activeTx.map((t: any) => t.invoice)).size;
    const storeUPT = calcUpt(qtyTotal, invoiceCount);

    const appleItems = activeTx.filter((t: any) => {
      const pUpper = (t.productName || "").toUpperCase();
      const isHardware = pUpper.includes("IPHONE") || pUpper.includes("IPAD") || pUpper.includes("AIRPOD") || pUpper.includes("MACBOOK") || pUpper.includes("WATCH");
      const isCaseOrAcc = pUpper.includes("CASE") || pUpper.includes("GLASS") || pUpper.includes("ADAPTER") || pUpper.includes("CABLE") || pUpper.includes("POWER");
      return (t.brand === "APPLE" && (t.groupCategory === "DEVICES" || isHardware)) && !isCaseOrAcc;
    });
    const appleActual = appleItems.reduce((acc: number, t: any) => acc + (Number(t.amount) || 0), 0);
    const appleTarget = Math.round((selectedMonth===targetSheetMonth ? (categoryTargets.apple ?? 0) : 0) * (periodType==="monthly" ? 1 : target > 0 && baseTarget > 0 ? target/baseTarget : 0));

    const androidItems = activeTx.filter((t: any) => {
      const pUpper = (t.productName || "").toUpperCase();
      const isCaseOrAcc = pUpper.includes("CASE") || pUpper.includes("GLASS") || pUpper.includes("ADAPTER") || pUpper.includes("CABLE");
      return t.groupCategory === "DEVICES" && t.brand !== "APPLE" && !isCaseOrAcc;
    });
    const androidActual = androidItems.reduce((acc: number, t: any) => acc + (Number(t.amount) || 0), 0);
    const androidTarget = Math.round((selectedMonth===targetSheetMonth ? (categoryTargets.android ?? 0) : 0) * (periodType==="monthly" ? 1 : target > 0 && baseTarget > 0 ? target/baseTarget : 0));

    const accItems = activeTx.filter((t: any) => t.groupCategory === "ACCESSORIES");
    const accActual = accItems.reduce((acc: number, t: any) => acc + (Number(t.amount) || 0), 0);
    const accTarget = Math.round((selectedMonth===targetSheetMonth ? (categoryTargets.accessories ?? 0) : 0) * (periodType==="monthly" ? 1 : target > 0 && baseTarget > 0 ? target/baseTarget : 0));

    const vasItems = activeTx.filter((t: any) => t.groupCategory === "VAS");
    const vasActual = vasItems.reduce((acc: number, t: any) => acc + (Number(t.amount) || 0), 0);
    const vasTarget = Math.round((selectedMonth===targetSheetMonth ? (categoryTargets.vas ?? 0) : 0) * (periodType==="monthly" ? 1 : target > 0 && baseTarget > 0 ? target/baseTarget : 0));

    const todayItems = transactions.filter((t: any) => t.isoDate === selectedDate);
    const todayActual = todayItems.reduce((acc: number, t: any) => acc + (Number(t.amount) || 0), 0);

    return {
      actual,
      target,
      achv,
      variance,
      estimate,
      qtyTotal,
      invoiceCount,
      storeUPT,
      todayActual,
      lobs: [
        { name: "Apple Devices (Hardware)", icon: "", actual: appleActual, target: appleTarget, achv: calcAchv(appleActual, appleTarget), variance: appleActual - appleTarget, estimate: Math.round(appleActual * 1.25), color: "text-sky-600 dark:text-sky-400" },
        { name: "Android Devices (Samsung, Xiaomi, dll)", icon: "", actual: androidActual, target: androidTarget, achv: calcAchv(androidActual, androidTarget), variance: androidActual - androidTarget, estimate: Math.round(androidActual * 1.25), color: "text-indigo-600 dark:text-indigo-400" },
        { name: "Accessories (Cases & Acc)", icon: "", actual: accActual, target: accTarget, achv: calcAchv(accActual, accTarget), variance: accActual - accTarget, estimate: Math.round(accActual * 1.25), color: "text-amber-600 dark:text-amber-400" },
        { name: "VAS (Qoala, Telkomsel, XL, Indosat)", icon: "", actual: vasActual, target: vasTarget, achv: calcAchv(vasActual, vasTarget), variance: vasActual - vasTarget, estimate: Math.round(vasActual * 1.25), color: "text-purple-600 dark:text-purple-400" }
      ],
      appleItems,
      androidItems,
      accItems,
      vasItems
    };
  }, [activeTransactions, periodType, storeTotalTarget, categoryTargets, selectedDate, transactions]);

  const targetStoreLOB = overviewStats.target;
  const targetAppleLOB = overviewStats.lobs.find((l) => l.name.includes("Apple"))?.target || Math.round(targetStoreLOB * 0.794);
  const targetAndroidLOB = overviewStats.lobs.find((l) => l.name.includes("Android"))?.target || Math.round(targetStoreLOB * 0.108);
  const targetAccessoriesLOB = overviewStats.lobs.find((l) => l.name.includes("Accessories"))?.target || Math.round(targetStoreLOB * 0.05);
  const targetVasLOB = overviewStats.lobs.find((l) => l.name.includes("VAS"))?.target || Math.round(targetStoreLOB * 0.045);

  const calcEst = (val: number) => Math.round(val * 1.25);

  const qoalaAnalytics = useMemo(() => {
    const activeTx = activeTransactions || [];
    const deviceItems = activeTx.filter((t) => t.groupCategory === "DEVICES");
    const qoalaItems = activeTx.filter((t) => {
      const pUpper = (t.productName || "").toUpperCase();
      return t.brand === "QOALA" || pUpper.includes("QOALA") || pUpper.includes("PROTEKSI");
    });

    const totalDeviceQty = deviceItems.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
    const totalQoalaQty = qoalaItems.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
    const totalQoalaAmount = qoalaItems.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const storeAR = totalDeviceQty > 0 ? Number(((totalQoalaQty / totalDeviceQty) * 100).toFixed(1)) : 0;

    return { totalDeviceQty, totalQoalaQty, totalQoalaAmount, storeAR };
  }, [activeTransactions]);

  const qoalaDetails = useMemo(() => {
    const tx = activeTransactions || [];
    const isQoala = (t: RawTransaction) => t.brand === "QOALA" || /QOALA|PROTEKSI/i.test(t.productName || "");
    const devices = tx.filter(t => t.groupCategory === "DEVICES");
    const policies = tx.filter(isQoala);
    const staff = new Map<string, { id: string; name: string; devices: number; qoala: number; amount: number }>();
    for (const t of [...devices, ...policies]) {
      const id = t.salesId || "UNKNOWN";
      const item = staff.get(id) || { id, name: t.salesName || id, devices: 0, qoala: 0, amount: 0 };
      if (t.salesName) item.name = t.salesName;
      if (t.groupCategory === "DEVICES") item.devices += Math.max(0, Number(t.qty) || 0);
      if (isQoala(t)) {
        item.qoala += Math.max(0, Number(t.qty) || 0);
        item.amount += Number(t.amount) || 0;
      }
      staff.set(id, item);
    }
    const ranking = [...staff.values()].filter(item => item.devices > 0 || item.qoala > 0)
      .map(item => ({ ...item, ar: item.devices ? item.qoala / item.devices * 100 : 0 }))
      .sort((a, b) => b.ar - a.ar || b.qoala - a.qoala || a.name.localeCompare(b.name));
    const productMap = new Map<string, { name: string; qty: number; amount: number }>();
    const deviceMap = new Map<string, { name: string; qty: number; attached: number }>();
    const invoiceDevices = new Map<string, RawTransaction[]>();
    for (const t of devices) {
      const key = (t.invoice || "").trim().toUpperCase();
      if (key) invoiceDevices.set(key, [...(invoiceDevices.get(key) || []), t]);
      const name = t.productName || "Device tidak diketahui";
      const current = deviceMap.get(name) || { name, qty: 0, attached: 0 };
      current.qty += Math.max(0, Number(t.qty) || 0);
      deviceMap.set(name, current);
    }
    const matched = new Set<string>();
    let unmatchedQty = 0;
    for (const t of policies) {
      const name = t.productName || "Qoala tidak diketahui";
      const item = productMap.get(name) || { name, qty: 0, amount: 0 };
      item.qty += Math.max(0, Number(t.qty) || 0);
      item.amount += Number(t.amount) || 0;
      productMap.set(name, item);
      const invoice = (t.invoice || "").trim().toUpperCase();
      const matches = invoice ? invoiceDevices.get(invoice) || [] : [];
      if (!matches.length) { unmatchedQty += Math.max(0, Number(t.qty) || 0); continue; }
      // Assign a policy to one device unit on the same invoice, without double counting.
      let remaining = Math.max(0, Number(t.qty) || 0);
      for (const device of matches) {
        const key = [invoice, device.sapArticle, device.productName].join("|");
        const used = [...matched].filter(k => k.startsWith(key + "|")).length;
        const capacity = Math.max(0, (Number(device.qty) || 0) - used);
        const attach = Math.min(remaining, capacity);
        const detail = deviceMap.get(device.productName || "Device tidak diketahui");
        if (detail) detail.attached += attach;
        for (let i = 0; i < attach; i++) matched.add(key + "|" + (used + i));
        remaining -= attach;
        if (!remaining) break;
      }
      unmatchedQty += remaining;
    }
    return { ranking, products: [...productMap.values()].sort((a,b) => b.qty - a.qty),
      devices: [...deviceMap.values()].sort((a,b) => b.attached - a.attached || b.qty - a.qty),
      unmatchedQty };
  }, [activeTransactions]);

  // Staff Performance weekly filter is independent of DATABASE column O.
  // Every selected week is Sunday 00:00 through Saturday 23:59, even across months.
  const staffCalendarWeeks = useMemo(() => {
    const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    const m=names.findIndex(n=>selectedMonth.toLowerCase().startsWith(n.toLowerCase()));
    const y=Number(selectedMonth.slice(-4));
    if(m<0||!Number.isFinite(y))return [] as {label:string;start:string;end:string;monthDays:number}[];
    const pad=(d:Date)=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
    const first=new Date(y,m,1),last=new Date(y,m+1,0),start=new Date(first);
    start.setDate(start.getDate()-start.getDay());
    const weeks:{label:string;start:string;end:string;monthDays:number}[]=[];
    for(let d=new Date(start);d<=last;d.setDate(d.getDate()+7)){
      const end=new Date(d);end.setDate(d.getDate()+6);
      let monthDays=0;
      for(let n=0;n<7;n++){const x=new Date(d);x.setDate(d.getDate()+n);if(x.getMonth()===m&&x.getFullYear()===y)monthDays++;}
      weeks.push({label:"W"+(weeks.length+1),start:pad(d),end:pad(end),monthDays});
    }
    return weeks;
  },[selectedMonth]);
  const staffSelectedWeek=staffCalendarWeeks[Math.min(calendarWeekIndex,staffCalendarWeeks.length-1)];
  const staffPeriodTransactions=useMemo(()=>{
    if(periodType!=="weekly"||!staffSelectedWeek)return activeTransactions;
    return transactions.filter(t=>t.isoDate>=staffSelectedWeek.start&&t.isoDate<=staffSelectedWeek.end);
  },[activeTransactions,transactions,periodType,staffSelectedWeek?.start,staffSelectedWeek?.end]);

  const whiteboard = useMemo(() => {
    const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const monthNames=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    const selectedIndex=monthNames.findIndex(n=>selectedMonth.startsWith(n));
    const month=selectedIndex>=0?selectedMonth.slice(-4)+"-"+String(selectedIndex+1).padStart(2,"0"):today.slice(0,7);
    const monthLabel=monthNames[Number(month.slice(5,7))-1]+month.slice(0,4);
    const days=new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate();
    const day=month<today.slice(0,7)?days:month===today.slice(0,7)?Number(today.slice(8,10)):0;
    const valid=targetSheetMonth===monthLabel && (storeTotalTarget>0 || Object.values(categoryTargets).some(v=>v>0));
    const rows=transactions.filter(t=>t.isoDate.startsWith(month)&&t.isoDate<=today);
    const category=(t:RawTransaction)=>{
      const p=(t.productName||"").toUpperCase(),brand=(t.brand||"").toUpperCase(),group=(t.groupCategory||"").toUpperCase();
      const type=(t.productType||"").toUpperCase();
      if(brand==="QOALA"||p.includes("QOALA")||(group==="VAS"&&type==="PROTEKSI"&&p.includes("PROTEKSI")))return "qoala";
      if(brand==="TELKOMSEL"||p.includes("TELKOMSEL")||p.includes("TSEL")||(type==="PROVIDER"&&p.includes("HALO")))return "telkomsel";
      if(brand==="INDOSAT"||p.includes("INDOSAT")||p.includes("IM3"))return "indosat";
      if(brand==="XXL"||brand==="XL"||(type==="PROVIDER"&&(p.includes("MYPRIO")||p.includes("AXIATA")||p.startsWith("XL "))))return "xl";
      // QF01 categorizes genuine Apple AirPods as ACCESSORIES. Whiteboard has its own AirPods row.
      const isAppleAirPods=(brand.trim()==="APPLE"||(t.brandName||"").toUpperCase().trim()==="APPLE")&&type.trim()==="AIRPODS"&&group.trim()==="ACCESSORIES";
      const appleDevice=classifyAppleDeviceForReports(isAppleAirPods?{...t,groupCategory:"DEVICES"}:t);
      if(appleDevice)return ({iPhone:"iphone",iPad:"ipad",MacBook:"macbook","Apple Watch":"applewatch",AirPods:"airpods"} as const)[appleDevice];
      if(group.includes("VAS")||group.includes("SERVICE"))return "vas";
      if(group.includes("ACCESSOR")||["CASE","GLASS","CABLE","ADAPTER","CHARGER"].some(k=>p.includes(k)))return "accessories";
      if(brand==="APPLE"){
        if(p.includes("IPHONE"))return "iphone";
        if(p.includes("IPAD"))return "ipad";
        if((t.productType||"").toUpperCase()==="MAC"||/\b(MACBOOK|MAC MINI|MAC STUDIO|MAC PRO|MBA|MBP|MBN)\b/.test(p))return "macbook";
        if(p.includes("WATCH")||type==="APPLE WATCH"||type==="SMARTWATCH"&&brand==="APPLE")return "applewatch";
        // Other Apple-branded accessories remain outside the five device families.
        return "apple";
      }
      if(["SAMSUNG","OPPO","XIAOMI","HUAWEI","MOTOROLA","INFINIX"].includes(brand))return brand.toLowerCase();
      return group==="DEVICES"?"android":"other";
    };
    const totals:Record<string,{qty:number;amount:number}>={};
    rows.forEach(t=>{const k=category(t);if(!totals[k])totals[k]={qty:0,amount:0};totals[k].qty+=t.qty;totals[k].amount+=t.amount});
    const sum=(keys:string[])=>keys.reduce((v,k)=>v+(totals[k]?.amount||0),0);
    const apple=sum(["iphone","ipad","macbook","applewatch","airpods","apple"]);
    const android=sum(["samsung","oppo","xiaomi","huawei","motorola","infinix","android"]);
    const accessories=sum(["accessories"]);
    const vas=sum(["qoala","telkomsel","indosat","xl","vas"]);
    const actual=rows.reduce((v,t)=>v+t.amount,0);
    const byStaff=new Map<string,{id:string;name:string;amount:number}>();
    rows.forEach(t=>{const id=t.salesId||t.salesName;if(!id)return;const x=byStaff.get(id)||{id,name:t.salesName||"Sales "+id,amount:0};x.amount+=t.amount;byStaff.set(id,x)});
    const staff=[...byStaff.values()].sort((a,b)=>b.amount-a.amount);
    const categoryRows=[["iPhone","iphone"],["iPad","ipad"],["Mac","macbook"],["Apple Watch","applewatch"],["AirPods","airpods"],["Samsung","samsung"],["Oppo","oppo"],["Xiaomi","xiaomi"],["Huawei","huawei"],["Motorola","motorola"],["Infinix","infinix"],["Qoala","qoala"],["Telkomsel","telkomsel"],["Indosat","indosat"],["XL","xl"]];
    return {today,monthLabel,day,days,valid,actual,apple,android,accessories,vas,staff,totals,categoryRows,targets:valid?{...categoryTargets,total:categoryTargets.total||storeTotalTarget}:{},staffTargets:valid?staffTargets:{}};
  },[transactions,targetSheetMonth,categoryTargets,staffTargets,storeTotalTarget,selectedMonth]);
  const staffList = useMemo(() => {
    const map: Record<string, {
      salesId: string;
      name: string;
      total: number;
      qty: number;
      invoices: Set<string>;
      appleAmount: number;
      androidAmount: number;
      accAmount: number;
      vasAmount: number;
    }> = {};

    staffPeriodTransactions.forEach((t) => {
      const id = t.salesId || "OTHER";
      if (!map[id]) {
        map[id] = {
          salesId: id,
          name: t.salesName || `Sales ${id}`,
          total: 0,
          qty: 0,
          invoices: new Set(),
          appleAmount: 0,
          androidAmount: 0,
          accAmount: 0,
          vasAmount: 0,
        };
      }

      map[id].total += t.amount;
      map[id].qty += t.qty;
      if (t.invoice) map[id].invoices.add(t.invoice);

      const pUpper = (t.productName || "").toUpperCase();
      const isCaseAcc = pUpper.includes("CASE") || pUpper.includes("GLASS") || pUpper.includes("ADAPTER") || pUpper.includes("CABLE");

      if (t.brand === "APPLE" && !isCaseAcc && (t.groupCategory === "DEVICES" || pUpper.includes("IPHONE") || pUpper.includes("IPAD") || pUpper.includes("MAC") || pUpper.includes("WATCH") || pUpper.includes("AIRPOD"))) {
        map[id].appleAmount += t.amount;
      } else if (t.groupCategory === "DEVICES" && t.brand !== "APPLE" && !isCaseAcc) {
        map[id].androidAmount += t.amount;
      } else if (t.groupCategory === "ACCESSORIES") {
        map[id].accAmount += t.amount;
      } else if (t.groupCategory === "VAS" || t.brand === "QOALA" || pUpper.includes("QOALA") || pUpper.includes("PROTEKSI") || pUpper.includes("TELKOMSEL") || pUpper.includes("MYPRIO")) {
        map[id].vasAmount += t.amount;
      }
    });

    const sorted = Object.values(map).sort((a, b) => b.total - a.total);

    return sorted.map((s, idx) => {
      const invCount = s.invoices.size;
      const rawUpt = calcUpt(s.qty, invCount);
      const upt = typeof rawUpt === "number" && !isNaN(rawUpt) ? rawUpt.toFixed(1) : "0.0";
      const atv = invCount > 0 ? Math.round(s.total / invCount) : 0;

      const nameKey = s.name.toLowerCase().normalize("NFKC").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
      const matchedTarget = staffTargets[nameKey];

      const targetQuota = selectedMonth===targetSheetMonth ? (matchedTarget ?? 0) : 0;
      const achv = calcAchv(s.total, targetQuota);
      const words = s.name.split(" ");
      const initials = words.length > 1 ? (words[0][0] + words[1][0]).toUpperCase() : words[0].slice(0, 2).toUpperCase();

      return {
        rank: idx + 1,
        salesId: s.salesId,
        name: s.name,
        role: "Sales Specialist",
        initials,
        totalAmount: s.total,
        targetAmount: targetQuota,
        achvPct: achv,
        trxCount: invCount,
        atv,
        qty: s.qty,
        upt,
        points: Number((achv * 0.15).toFixed(1)),
        appleAmount: s.appleAmount,
        androidAmount: s.androidAmount,
        accAmount: s.accAmount,
        vasAmount: s.vasAmount,
      };
    });
  }, [staffPeriodTransactions, staffTargets, storeTotalTarget, selectedMonth, targetSheetMonth]);

  useEffect(() => {
    if (!selectedStaffId && staffList && staffList.length > 0) {
      setSelectedStaffId(staffList[0].salesId);
    }
  }, [staffList, selectedStaffId]);

  const getSubCategory = (t: RawTransaction) => {
    const p = (t.productName || "").toUpperCase();
    const b = (t.brand || "").toUpperCase();
    const g = (t.groupCategory || "").toUpperCase();

    if (/\bAIRPODS?\b/.test(p)) return "AirPods";
    if (b === "APPLE") {
      if (p.includes("IPHONE")) return "iPhone";
      if (p.includes("IPAD")) return "iPad";
      if (classifyAppleDeviceForReports(t)==="MacBook") return "MacBook";
      if (p.includes("WATCH")) return "Apple Watch";
      if (p.includes("AIRPOD")) return "AirPods";
      return "Apple Other";
    }

    if (g === "DEVICES") {
      if (p.includes("PHONE") || p.includes("GALAXY S") || p.includes("GALAXY Z") || p.includes("GALAXY A") || p.includes("REDMI") || p.includes("NOTE") || p.includes("RENO") || p.includes("PURA") || p.includes("MATE")) {
        return `${t.brand} Phone`;
      }
      if (p.includes("TAB") || p.includes("PAD") || p.includes("MATEPAD")) {
        return `${t.brand} Tablet`;
      }
      if (p.includes("WATCH") || p.includes("BAND") || p.includes("FIT")) {
        return `${t.brand} Watch`;
      }
      return `${t.brand} Other`;
    }

    if (g === "ACCESSORIES") {
      if (p.includes("CASE") || p.includes("COVER")) return "Casing & Protection";
      if (p.includes("GLASS") || p.includes("TEMPERED")) return "Screen Protector";
      if (p.includes("ADAPTER") || p.includes("CHARGER") || p.includes("POWER")) return "Power & Adapter";
      if (p.includes("CABLE")) return "Cable & Connector";
      return "Audio & Other Acc";
    }

    if (g === "VAS" || b === "QOALA") {
      if (p.includes("QOALA") || p.includes("PROTEKSI")) return "Qoala Proteksi Gadget";
      if (b.includes("TELKOMSEL") || p.includes("TELKOMSEL")) return "Telkomsel Halo/Data";
      if (b.includes("XL") || p.includes("MYPRIO")) return "XL Prioritas";
      return "VAS / Other Service";
    }

    return "Lain-lain";
  };

  const calcGrowth = (curr: number, prev: number) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return Number((((curr - prev) / prev) * 100).toFixed(1));
  };

  const buildAppleSubCategoryData = (trxP1: RawTransaction[], trxP2: RawTransaction[]) => {
    const appleItemsP1 = (trxP1 || []).filter((t) => (t.brand === "APPLE" && t.groupCategory === "DEVICES" || /\bAIRPODS?\b/i.test(t.productName || "")));
    const appleItemsP2 = (trxP2 || []).filter((t) => t.brand === "APPLE" && t.groupCategory === "DEVICES");
    const appleCategories = ["iPhone", "iPad", "MacBook", "Apple Watch", "AirPods"];

    return appleCategories.map((subCat) => {
      const matchP1 = appleItemsP1.filter((t) => getSubCategory(t) === subCat);
      const matchP2 = appleItemsP2.filter((t) => getSubCategory(t) === subCat);

      const totalQtyP1 = matchP1.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
      const totalAmtP1 = matchP1.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      const totalQtyP2 = matchP2.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
      const totalAmtP2 = matchP2.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

      const staffSet = new Set([...matchP1.map((t) => t.salesName), ...matchP2.map((t) => t.salesName)]);
      const staffSubList = Array.from(staffSet).filter(Boolean).map((sName) => {
        const sTrx1 = matchP1.filter((t) => t.salesName === sName);
        const sTrx2 = matchP2.filter((t) => t.salesName === sName);

        const q1 = sTrx1.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
        const a1 = sTrx1.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
        const q2 = sTrx2.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
        const a2 = sTrx2.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

        return {
          name: sName,
          p1Qty: q1,
          p1Amt: a1,
          p2Qty: q2,
          p2Amt: a2,
          growthAmt: calcGrowth(a2, a1),
        };
      }).sort((a, b) => b.p2Amt - a.p2Amt);

      return {
        subCat,
        totalQtyP1,
        totalAmtP1,
        totalQtyP2,
        totalAmtP2,
        growthAmt: calcGrowth(totalAmtP2, totalAmtP1),
        staffList: staffSubList,
      };
    });
  };

  const buildAndroidBrandHierarchy = (trxP1: RawTransaction[], trxP2: RawTransaction[], brandName: string) => {
    const filterFn = (t: RawTransaction) => {
      const bUpper = (t.brand || "").toUpperCase();
      if (brandName === "ANDROID LAINNYA") {
        return !["APPLE", "SAMSUNG", "HUAWEI", "OPPO"].includes(bUpper) && t.groupCategory === "DEVICES";
      }
      return bUpper.includes(brandName.toUpperCase()) && t.groupCategory === "DEVICES";
    };

    const brandP1 = (trxP1 || []).filter(filterFn);
    const brandP2 = (trxP2 || []).filter(filterFn);

    const totalQtyP1 = brandP1.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
    const totalAmtP1 = brandP1.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const totalQtyP2 = brandP2.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
    const totalAmtP2 = brandP2.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const staffNames = Array.from(new Set([...brandP1.map((t) => t.salesName), ...brandP2.map((t) => t.salesName)])).filter(Boolean);

    const staffBreakdown = staffNames.map((sName) => {
      const stP1 = brandP1.filter((t) => t.salesName === sName);
      const stP2 = brandP2.filter((t) => t.salesName === sName);

      const stQty1 = stP1.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
      const stAmt1 = stP1.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      const stQty2 = stP2.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
      const stAmt2 = stP2.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

      const categories = ["Phone", "Tablet", "Watch", "Other"];
      const subItems = categories.map((cat) => {
        const catMatchP1 = stP1.filter((t) => {
          const sub = getSubCategory(t).toLowerCase();
          return cat === "Other" ? (!sub.includes("phone") && !sub.includes("tablet") && !sub.includes("watch")) : sub.includes(cat.toLowerCase());
        });
        const catMatchP2 = stP2.filter((t) => {
          const sub = getSubCategory(t).toLowerCase();
          return cat === "Other" ? (!sub.includes("phone") && !sub.includes("tablet") && !sub.includes("watch")) : sub.includes(cat.toLowerCase());
        });

        const q1 = catMatchP1.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
        const a1 = catMatchP1.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
        const q2 = catMatchP2.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
        const a2 = catMatchP2.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

        return {
          catLabel: `${brandName} ${cat}`,
          q1,
          a1,
          q2,
          a2,
          growthAmt: calcGrowth(a2, a1),
        };
      }).filter((c) => c.q1 > 0 || c.q2 > 0);

      return {
        name: sName,
        totalQty1: stQty1,
        totalAmt1: stAmt1,
        totalQty2: stQty2,
        totalAmt2: stAmt2,
        growthAmt: calcGrowth(stAmt2, stAmt1),
        subItems,
      };
    }).sort((a, b) => b.totalAmt2 - a.totalAmt2);

    return {
      brand: brandName,
      totalQtyP1,
      totalAmtP1,
      totalQtyP2,
      totalAmtP2,
      growthAmt: calcGrowth(totalAmtP2, totalAmtP1),
      staffBreakdown,
    };
  };

  const buildDroppedProductsAnalysis = (trxP1: RawTransaction[], trxP2: RawTransaction[]) => {
    const deficitMap: Record<string, { name: string; brand: string; p1Amt: number; p2Amt: number; p1Qty: number; p2Qty: number }> = {};

    [...(trxP1 || []), ...(trxP2 || [])].forEach((t) => {
      const pName = (t.productName || "Unknown").trim();
      const brand = t.brand || "OTHER";

      if (!deficitMap[pName]) {
        deficitMap[pName] = { name: pName, brand, p1Amt: 0, p2Amt: 0, p1Qty: 0, p2Qty: 0 };
      }
    });

    (trxP1 || []).forEach((t) => {
      const pName = (t.productName || "Unknown").trim();
      if (deficitMap[pName]) {
        deficitMap[pName].p1Amt += (Number(t.amount) || 0);
        deficitMap[pName].p1Qty += (Number(t.qty) || 1);
      }
    });

    (trxP2 || []).forEach((t) => {
      const pName = (t.productName || "Unknown").trim();
      if (deficitMap[pName]) {
        deficitMap[pName].p2Amt += (Number(t.amount) || 0);
        deficitMap[pName].p2Qty += (Number(t.qty) || 1);
      }
    });

    return Object.values(deficitMap)
      .map((p) => {
        const diff = p.p2Amt - p.p1Amt;
        const growth = calcGrowth(p.p2Amt, p.p1Amt);
        return { ...p, diff, growth };
      })
      .filter((p) => p.diff < 0)
      .sort((a, b) => a.diff - b.diff);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMomToday(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()));
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const momAnalytics = useMemo(() => {
    const todayDay = Number(momToday.slice(-2)) || 1;
    const monthDayLimit = (month: string) => {
      const match = month.match(/(20\d{2})$/);
      const year = match ? Number(match[1]) : new Date().getFullYear();
      const monthName = month.replace(/20\d{2}$/, "").trim().toLowerCase();
      const names = ["januari","februari","maret","april","mei","juni","juli","agustus","september","oktober","november","desember"];
      const monthIndex = names.indexOf(monthName);
      return monthIndex >= 0 ? Math.min(todayDay, new Date(year, monthIndex + 1, 0).getDate()) : todayDay;
    };
    const withinPeriod = (t: RawTransaction, month: string) => {
      if ((t.monthKey || t.month || "").trim() !== month) return false;
      if (momMode === "full") return true;
      const day = Number((t.isoDate || "").slice(8, 10));
      return day >= 1 && day <= monthDayLimit(month);
    };
    const trxM1 = transactions.filter(t => withinPeriod(t, momCompareMonth));
    const trxM2 = transactions.filter(t => withinPeriod(t, momBaseMonth));

    const totalM1 = trxM1.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const totalM2 = trxM2.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const storeGrowth = calcGrowth(totalM2, totalM1);

    const staffNames = Array.from(new Set([...trxM1.map((t) => t.salesName), ...trxM2.map((t) => t.salesName)])).filter(Boolean);
    const staffSales = staffNames.map((name) => {
      const sM1 = trxM1.filter((t) => t.salesName === name).reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      const sM2 = trxM2.filter((t) => t.salesName === name).reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      return {
        name,
        m1: sM1,
        m2: sM2,
        growth: calcGrowth(sM2, sM1),
      };
    }).sort((a, b) => b.m2 - a.m2);

    return {
      p1Label: momCompareMonth,
      p2Label: momBaseMonth,
      totalM1,
      totalM2,
      storeGrowth,
      staffSales,
      appleData: buildAppleSubCategoryData(trxM1, trxM2),
      samsungData: buildAndroidBrandHierarchy(trxM1, trxM2, "SAMSUNG"),
      huaweiData: buildAndroidBrandHierarchy(trxM1, trxM2, "HUAWEI"),
      oppoData: buildAndroidBrandHierarchy(trxM1, trxM2, "OPPO"),
      androidOtherData: buildAndroidBrandHierarchy(trxM1, trxM2, "ANDROID LAINNYA"),
      droppedProducts: buildDroppedProductsAnalysis(trxM1, trxM2),
    };
  }, [transactions, momBaseMonth, momCompareMonth, momMode, momToday]);

  const calendarWeekly = useMemo(() => {
    const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    const monthIndex=names.findIndex(n=>selectedMonth.toLowerCase().startsWith(n.toLowerCase()));
    const year=Number(selectedMonth.slice(-4));
    type CalendarWeek={label:string;start:string;end:string;days:number;rows:RawTransaction[];amount:number;target:number;observedDays:number};
    if(monthIndex<0||!Number.isFinite(year))return {weeks:[] as CalendarWeek[],current:null as CalendarWeek|null,previous:null as CalendarWeek|null,monthRows:[] as RawTransaction[],dailyTarget:0};
    const pad=(d:Date)=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
    const firstOfMonth=new Date(year,monthIndex,1);
    const lastOfMonth=new Date(year,monthIndex+1,0);
    const prefix=year+"-"+String(monthIndex+1).padStart(2,"0")+"-";
    const monthRows=transactions.filter(t=>t.isoDate.startsWith(prefix));
    const dailyTarget=selectedMonth===targetSheetMonth?storeTotalTarget/lastOfMonth.getDate():0;
    const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const makeWeek=(label:string,first:Date,length=7):CalendarWeek=>{
      const final=new Date(first);final.setDate(first.getDate()+length-1);
      const start=pad(first),end=pad(final);
      const rows=transactions.filter(t=>t.isoDate>=start&&t.isoDate<=end);
      const overlap=Array.from({length},(_,i)=>{const d=new Date(first);d.setDate(first.getDate()+i);return d;}).filter(d=>d.getFullYear()===year&&d.getMonth()===monthIndex).length;
      const observedDays=today<start?0:today>=end?length:Math.max(0,Math.min(length,Math.round((Date.parse(today+"T12:00:00")-Date.parse(start+"T12:00:00"))/86400000)+1));
      return {label,start,end,days:length,rows,observedDays,amount:rows.reduce((n,t)=>n+(Number(t.amount)||0),0),target:dailyTarget*overlap};
    };
    const start=new Date(firstOfMonth);start.setDate(start.getDate()-start.getDay());
    const weeks:CalendarWeek[]=[];
    for(let d=new Date(start);d<=lastOfMonth;d.setDate(d.getDate()+7))weeks.push(makeWeek("W"+(weeks.length+1),new Date(d)));
    const index=Math.max(0,Math.min(calendarWeekIndex,weeks.length-1));
    const rangeLength=wowRange?Math.round((Date.parse(wowRange.to)-Date.parse(wowRange.from))/86400000)+1:0;
    const current=wowRange&&rangeLength>0?makeWeek("Custom Period",new Date(wowRange.from+"T12:00:00"),rangeLength):weeks[index]||null;
    let previous:CalendarWeek|null=null;
    if(current){const d=new Date(current.start+"T12:00:00");d.setDate(d.getDate()-current.days);previous=makeWeek(wowRange?"Previous Period":"Week sebelumnya",d,current.days);}
    return {weeks,current,previous,monthRows,dailyTarget};
  },[transactions,selectedMonth,calendarWeekIndex,targetSheetMonth,storeTotalTarget,wowRange]);

  const weeklyComparisonData = useMemo(() => {
    const weekRows = (week: string) => transactions.filter(t => week && getTransactionWeek(t) === week);
    const w1 = weekRows(w1Filter);
    const w2 = weekRows(w2Filter);
    const amount = (rows: RawTransaction[]) => rows.reduce((n,t) => n + (Number(t.amount) || 0),0);
    const qty = (rows: RawTransaction[]) => rows.reduce((n,t) => n + (Number(t.qty) || 0),0);
    const totalM1 = amount(w1), totalM2 = amount(w2);
    const staffIds = [...new Set([...w1,...w2].map(t => t.salesId || t.salesName))];
    const staffSales = staffIds.map(id => {
      const a = w1.filter(t => (t.salesId || t.salesName) === id);
      const b = w2.filter(t => (t.salesId || t.salesName) === id);
      return { id, name: (b[0] || a[0])?.salesName || id, m1: amount(a), m2: amount(b), growth: calcGrowth(amount(b),amount(a)) };
    }).sort((a,b) => b.m2 - a.m2);
    const daily = (rows: RawTransaction[]) => {
      const m = new Map<string,number>();
      rows.forEach(t => { if(t.isoDate) m.set(t.isoDate,(m.get(t.isoDate)||0)+(Number(t.amount)||0)); });
      return [...m.entries()].sort((a,b) => a[0].localeCompare(b[0])).map(([date,value])=>({date,value}));
    };
    const appleTypes = ["iPhone","iPad","MacBook","Apple Watch","AirPods"];
    const categoryOf = (t: RawTransaction) => {
      const name = (t.productName || "").toUpperCase(), type = (t.productType || "").toUpperCase();
      const p = name + " " + type;
      if (/\bAIRPODS?\b/.test(p)) return "AirPods";
      if (t.brand === "APPLE") {
        if (p.includes("IPHONE")) return "iPhone";
        if (p.includes("IPAD")) return "iPad";
        if (classifyAppleDeviceForReports(t)==="MacBook") return "MacBook";
        if (p.includes("WATCH")) return "Apple Watch";
        if (p.includes("AIRPOD")) return "AirPods";
        return "Apple Other";
      }
      if (p.includes("TABLET") || p.includes("TAB") || p.includes("PAD")) return "Tablet";
      if (p.includes("WATCH") || p.includes("BAND") || p.includes("FIT")) return "Watch";
      if (p.includes("PHONE") || p.includes("GALAXY") || p.includes("RENO") || p.includes("NOVA") || p.includes("PURA") || p.includes("MATE") || p.includes("FIND")) return "Phone";
      return "Other";
    };
    const build = (filter: (t: RawTransaction) => boolean, types: string[]) => {
      const rows = [w1.filter(filter),w2.filter(filter)];
      const period = rows.map(items => {
        const ids = [...new Set(items.map(t=>t.salesId || t.salesName))];
        return { qty:qty(items), amount:amount(items), staff: ids.map(id => {
          const own = items.filter(t=>(t.salesId || t.salesName)===id);
          return {id,name:own[0]?.salesName || id,qty:qty(own),amount:amount(own),categories:types.map(type=>{
            const matching = own.filter(t=>categoryOf(t)===type);
            return {name:type,qty:qty(matching),amount:amount(matching)};
          }).filter(c=>c.qty || c.amount)};
        }).sort((a,b)=>b.amount-a.amount)};
      });
      return {w1:period[0],w2:period[1],growth:calcGrowth(period[1].amount,period[0].amount),qtyGrowth:calcGrowth(period[1].qty,period[0].qty)};
    };
    return {
      p1Label:w1Filter,p2Label:w2Filter,totalM1,totalM2,storeGrowth:calcGrowth(totalM2,totalM1),
      staffSales, daily1:daily(w1),daily2:daily(w2),
      apple:build(t=>t.brand==="APPLE" && (t.groupCategory==="DEVICES" || (t.productType||"").toUpperCase().includes("AIRPOD")),appleTypes),
      android:["SAMSUNG","HUAWEI","OPPO"].map(brand=>({brand,...build(t=>t.groupCategory==="DEVICES" && (t.brand || "").toUpperCase()===brand,["Phone","Tablet","Watch","Other"])}))
    };
  }, [transactions,w1Filter,w2Filter]);

  const timeGoneStats = useMemo(() => {
    const dates = transactions.map(t => String(t.isoDate || "").trim()).filter(d => {
      if (!/^20\d{2}-\d{2}-\d{2}$/.test(d)) return false;
      const [y,m,day]=d.split("-").map(Number);
      const parsed=new Date(Date.UTC(y,m-1,day));
      return parsed.getUTCFullYear()===y && parsed.getUTCMonth()===m-1 && parsed.getUTCDate()===day;
    }).sort();
    const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    const idx=names.findIndex(n=>selectedMonth.startsWith(n));
    const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const prefix=idx>=0?selectedMonth.slice(-4)+"-"+String(idx+1).padStart(2,"0"):today.slice(0,7);
    const latestDate=prefix===today.slice(0,7)?today:prefix+"-"+String(prefix<today.slice(0,7)?new Date(Number(prefix.slice(0,4)),Number(prefix.slice(5,7)),0).getDate():0).padStart(2,"0");
    if (!latestDate) return {monthName:"BELUM ADA DATA",elapsedDays:0,totalDays:0,remainingDays:0,timeElapsedPct:0};
    const [yearText,monthText,dayText] = latestDate.split("-");
    const year = Number(yearText), monthIndex = Number(monthText) - 1;
    const totalDays = new Date(year,monthIndex + 1,0).getDate();
    const elapsedDays = Math.min(totalDays,Math.max(0,Number(dayText)));
    const remainingDays = totalDays - elapsedDays;
    const timeElapsedPct = Number((elapsedDays / totalDays * 100).toFixed(2));
    const monthName = new Date(year,monthIndex,1).toLocaleDateString("id-ID",{month:"long",year:"numeric"}).toUpperCase();
    return {monthName,elapsedDays,totalDays,remainingDays,timeElapsedPct};
  },[transactions,selectedMonth]);

  const dailyTrendStats = useMemo(() => {
    const monthMatch=selectedMonth.match(/^(.*?)(20\d{2})$/);
    const monthIdx=monthMatch?["januari","februari","maret","april","mei","juni","juli","agustus","september","oktober","november","desember"].indexOf(monthMatch[1].trim().toLowerCase()):-1;
    const daysInMonth=monthIdx>=0?new Date(Number(monthMatch![2]),monthIdx+1,0).getDate():timeGoneStats.totalDays || 31;
    const idealDaily = Math.round((selectedMonth===targetSheetMonth ? storeTotalTarget : 0) / daysInMonth);
    const arr = [];

    const datePrefix = periodType === "monthly" ? (() => { const m = selectedMonth.match(/^(.*?)(20\d{2})$/); const idx = m ? ["januari","februari","maret","april","mei","juni","juli","agustus","september","oktober","november","desember"].indexOf(m[1].toLowerCase()) : -1; return idx >= 0 ? `${m![2]}-${String(idx+1).padStart(2,"0")}` : momToday.slice(0,7); })() : selectedDate.slice(0,7);

    for (let i = 1; i <= daysInMonth; i++) {
      const dStr = String(i).padStart(2, "0");
      const fullIso = `${datePrefix}-${dStr}`;
      const dayTrx = transactions.filter((t) => t.isoDate === fullIso);
      const dayActual = dayTrx.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      arr.push({
        dayLabel: `${dStr} ${timeGoneStats.monthName.split(" ")[0].slice(0, 3)}`,
        actual: dayActual,
        target: idealDaily,
        gap: dayActual - idealDaily,
      });
    }
    return arr;
  }, [transactions, storeTotalTarget, selectedDate, selectedMonth, periodType, momToday, timeGoneStats]);

  const dailyTargetCalculated = useMemo(() => {
    const [yearText,monthText,dayText]=selectedDate.split("-");
    const year=Number(yearText),month=Number(monthText);
    const totalDaysInMonth=new Date(year,month,0).getDate();
    const daysPassed=Math.max(1,Math.min(totalDaysInMonth,Number(dayText)||1));
    const daysLeft=Math.max(0,totalDaysInMonth-daysPassed);
    const monthKey=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"][month-1]+year;
    const validTarget=targetSheetMonth===monthKey;
    const monthlyTarget=validTarget?storeTotalTarget:0;
    const monthPrefix=selectedDate.slice(0,7);
    const monthTrx=transactions.filter(t=>t.isoDate.startsWith(monthPrefix) && t.isoDate<=selectedDate);
    const latestRecordedDay=monthTrx.reduce((max,t)=>Math.max(max,Number(t.isoDate.slice(8,10))||0),0);
    const remainingSellingDays=Math.max(0,totalDaysInMonth-latestRecordedDay);
    const actualAchievedSoFar=monthTrx.reduce((a,t)=>a+(Number(t.amount)||0),0);
    const actualToday=monthTrx.filter(t=>t.isoDate===selectedDate).reduce((a,t)=>a+(Number(t.amount)||0),0);
    const remainingTarget=Math.max(0,monthlyTarget-actualAchievedSoFar);
    const targetStoreToday=Math.round(monthlyTarget/totalDaysInMonth);
    const requiredDailyRunRate=remainingTarget/Math.max(1,remainingSellingDays);
    const staffOnDuty=Object.entries(staffTargets).filter(([name])=>!name.includes("admin")&&!name.includes("leader")).map(([name,target])=>({
      name,targetToday:Math.round((validTarget?target:0)/totalDaysInMonth),
      runRate:Math.round(Math.max(0,(validTarget?target:0)-monthTrx.filter(t=>t.salesName.toLowerCase().trim()===name).reduce((a,t)=>a+(Number(t.amount)||0),0))/Math.max(1,remainingSellingDays))
    }));
    const staffCount=staffOnDuty.length;
    const targetPerStaffToday=staffCount?Math.round(targetStoreToday/staffCount):0;
    return {totalMonthTarget:monthlyTarget,totalDays:totalDaysInMonth,daysPassed,daysLeft,
      actualAchievedSoFar,remainingTarget,requiredDailyRunRate:Math.round(requiredDailyRunRate),
      staffOnDuty,staffCount,targetStoreToday,targetPerStaffToday,actualToday,remainingSellingDays,
      achvToday:targetStoreToday>0?Math.round(actualToday/targetStoreToday*100):0};
  },[transactions,selectedDate,storeTotalTarget,targetSheetMonth,staffTargets]);

  const scheduleDaySummary = useMemo(() => {
    const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
    return days.map((day) => {
      let morning = 0;
      let evening = 0;
      let off = 0;
      scheduleData.forEach((s) => {
        const val = s[day];
        if (val === "D047") morning++;
        else if (val === "D103") evening++;
        else if (val === "OFF") off++;
      });
      return { day, morning, evening, off, totalStaff: morning + evening };
    });
  }, [scheduleData]);

  const bnplSummary = useMemo(() => {
    const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    const selectedIdx=names.findIndex(n=>selectedMonth.toLowerCase().startsWith(n.toLowerCase()));
    const selectedPrefix=selectedIdx>=0?selectedMonth.slice(-4)+"-"+String(selectedIdx+1).padStart(2,"0"):"";
    // Resolve missing product descriptions in the WEBSITE, not only the PPTX export.
    const invoiceKey=(v:unknown)=>String(v??"").replace(/[^0-9A-Za-z]/g,"").toUpperCase();
    const productsByInvoice=new Map<string,Set<string>>();
    transactions.forEach(t=>{
      const key=invoiceKey(t.invoice);
      const product=String(t.productName||"").trim();
      if(!key||!product)return;
      if(!productsByInvoice.has(key))productsByInvoice.set(key,new Set());
      productsByInvoice.get(key)!.add(product);
    });
    const enrichedBnpl=bnplRecords.map(b=>({
      ...b,
      product:String(b.product||"").trim() ||
        [...(productsByInvoice.get(invoiceKey(b.invoice))||[])].join(" ; ") ||
        "Produk belum teridentifikasi (Invoice "+b.invoice+")"
    }));
    const filtered=enrichedBnpl.filter(b=>{
      const iso=parseNormalizedDate(b.date,b.month).isoDate;
      if(selectedPrefix && !iso.startsWith(selectedPrefix))return false;
      if(periodType==="daily")return iso===selectedDate;
      if(periodType==="weekly" && selectedWeek!=="ALL"){
        const weekMatch=selectedWeek.match(/Week\s*(\d+)/i);
        if(weekMatch){
          const matched=transactions.some(t=>t.isoDate===iso && String(t.weekLabel||"").trim().toLowerCase()==="week "+weekMatch[1]);
          if(!matched)return false;
        }
      }
      return true;
    });
    const map:Record<string,{amount:number;qty:number;records:BnplRecord[]}>={};
    filtered.forEach(b=>{
      const key=b.tender||"Other";
      if(!map[key])map[key]={amount:0,qty:0,records:[]};
      map[key].amount+=b.amount;
      map[key].qty+=b.qty;
      map[key].records.push(b);
    });
    const totalAmount=filtered.reduce((n,b)=>n+b.amount,0);
    const totalQty=filtered.reduce((n,b)=>n+b.qty,0);
    const tenders=Object.entries(map).map(([tender,d])=>({
      tender,...d,share:totalAmount>0?Number((d.amount/totalAmount*100).toFixed(1)):0
    })).sort((a,b)=>b.amount-a.amount);
    return {totalAmount,totalQty,tenders,list:filtered};
  },[bnplRecords,selectedMonth,selectedDate,selectedWeek,periodType,transactions]);

  const handleShareBnplWhatsApp = () => {
    const lines=[
      "*Pencapaian "+selectedMonth+" Tender BNPL*",
      "DIGIPLUS GRAND INDONESIA",
      "Periode: "+periodType.toUpperCase()+(periodType==="daily"?" ("+selectedDate+")":""),
      "",
      ...bnplSummary.tenders.map(t=>"*"+t.tender+"*\nQty: "+t.qty+"\nAmount Achievement: "+formatIDR(t.amount)),
      "",
      "*TOTAL BNPL*",
      "Qty: "+bnplSummary.totalQty,
      "Amount Achievement: "+formatIDR(bnplSummary.totalAmount)
    ];
    window.open("https://wa.me/?text="+encodeURIComponent(lines.join("\n")),"_blank","noopener,noreferrer");
  };

  const handleShareOverviewWhatsApp = () => {
    const rows = activeTransactions;
    const currency=(n:number)=>formatIDR(n);
    const metric=(items:RawTransaction[])=>({qty:items.reduce((n,t)=>n+(Number(t.qty)||0),0),value:items.reduce((n,t)=>n+(Number(t.amount)||0),0)});
    const appleType=classifyAppleDeviceForReports;
    const apple=(t:RawTransaction)=>appleType(t)!==null;
    const android=(t:RawTransaction)=>!apple(t)&&t.groupCategory==="DEVICES"&&t.brand!=="APPLE"&&!/CASE|GLASS|ADAPTER|CABLE/.test((t.productName||"").toUpperCase());
    const classify=(t:RawTransaction)=>{
      const n=(t.productName||"").toUpperCase(),b=(t.brand||"").toUpperCase();
      if(apple(t))return appleType(t)!;
      if(android(t))return "Android Devices · "+(b||"Other");
      if(t.groupCategory==="ACCESSORIES")return "Accessories";
      if(t.groupCategory==="VAS")return "VAS · "+(/QOALA|PROTEKSI/.test(n+b)?"Qoala":/TELKOMSEL/.test(n+b)?"Telkomsel":/INDOSAT/.test(n+b)?"Indosat":/\\bXL\\b|MYPRIO/.test(n+b)?"XL":b||"Other");
      return "Other";
    };
    const label=periodType==="daily"?selectedDate:periodType==="weekly"?(selectedWeek==="ALL"?"All weeks · "+selectedMonth:selectedWeek+" · "+selectedMonth):selectedMonth;
    const targetKnown=selectedMonth===targetSheetMonth&&overviewStats.target>0;
    const percent=targetKnown?(overviewStats.actual/overviewStats.target*100).toFixed(1)+"%":"N/A";
    const targetText=targetKnown?currency(overviewStats.target)+(periodType==="monthly"?"":" (alokasi target bulanan)"):"N/A (target periode tidak tersedia)";
    const variance=targetKnown?currency(overviewStats.actual-overviewStats.target):"N/A";
    const lines=[
      "*DIGIPLUS GRAND INDONESIA · QF01*",
      "*STORE PERFORMANCE REPORT*",
      "Period: "+periodType.toUpperCase()+" · "+label,
      "",
      "*STORE OVERVIEW*",
      "Target: "+targetText,
      "Sales: "+currency(overviewStats.actual),
      "Achievement: "+percent,
      "Variance (Sales - Target): "+variance,
      "",
      "*SALES BY CATEGORY*"
    ];
    const appleNames=["iPhone","iPad","MacBook","Apple Watch","AirPods"];
    const byCategory=(key:string,items:RawTransaction[]=rows)=>items.filter(t=>classify(t)===key);
    const line=(name:string,items:RawTransaction[])=>{const v=metric(items);return name+": "+v.qty+" Qty | "+currency(v.value)};
    const sorted=(groups:Map<string,RawTransaction[]>)=>[...groups.entries()].sort((a,b)=>metric(b[1]).value-metric(a[1]).value);
    const groupBy=(items:RawTransaction[],getKey:(t:RawTransaction)=>string)=>{
      const result=new Map<string,RawTransaction[]>();
      for(const t of items){const key=getKey(t);if(!result.has(key))result.set(key,[]);result.get(key)!.push(t)}
      return result;
    };
    const writeCategories=(items:RawTransaction[],indent="",includeOther=true)=>{
      const appleItems=items.filter(apple);
      lines.push(indent+"*Apple Devices* — "+line("",appleItems).replace(/^: /,""));
      for(const name of appleNames)lines.push(indent+"  • "+line(name,byCategory(name,appleItems)));
      const androidItems=items.filter(android);
      lines.push(indent+"*Android Devices* — "+line("",androidItems).replace(/^: /,""));
      const androidBrands=["SAMSUNG","XIAOMI","MOTOROLA","OPPO","INFINIX","HUAWEI"];
      const androidGroups=groupBy(androidItems,t=>(t.brand||"Other").trim().toUpperCase()||"OTHER");
      for(const brand of [...androidBrands,...[...androidGroups.keys()].filter(b=>!androidBrands.includes(b)).sort()])lines.push(indent+"  • "+line(brand,androidGroups.get(brand)||[]));
      lines.push(indent+"*Accessories* — "+line("",byCategory("Accessories",items)).replace(/^: /,""));
      const vasItems=items.filter(t=>classify(t).startsWith("VAS · "));
      lines.push(indent+"*VAS* — "+line("",vasItems).replace(/^: /,""));
      const vasBrands=["Qoala","Telkomsel","XL","Indosat"];
      const vasGroups=groupBy(vasItems,t=>classify(t).replace(/^VAS · /,""));
      for(const brand of [...vasBrands,...[...vasGroups.keys()].filter(b=>!vasBrands.includes(b)).sort()])lines.push(indent+"  • "+line(brand,vasGroups.get(brand)||[]));
      if(includeOther){const other=byCategory("Other",items);if(other.length)lines.push(indent+"*Other / Unclassified* — "+line("",other).replace(/^: /,""))}
    };
    writeCategories(rows);
    lines.push("","*STAFF CONTRIBUTION*");
    const staffMap=new Map<string,{name:string;items:RawTransaction[]}>();
    for(const t of rows){const key=(t.salesId||t.salesName||"UNKNOWN").trim();if(!staffMap.has(key))staffMap.set(key,{name:t.salesName||t.salesId||"Unknown Staff",items:[]});staffMap.get(key)!.items.push(t)}
    const staff=[...staffMap.values()].sort((a,b)=>metric(b.items).value-metric(a.items).value);
    if(!staff.length)lines.push("Tidak ada penjualan pada periode ini.");
    for(const [i,p] of staff.entries()){
      const m=metric(p.items),pct=overviewStats.actual!==0?(m.value/overviewStats.actual*100).toFixed(1)+"%":"N/A";
      lines.push("","*"+(i+1)+". "+p.name+"*","Sales: "+currency(m.value)+" | Contribution: "+pct);
      writeCategories(p.items,"  ");
    }
    lines.push("","_Source: Google Sheets · Overview Store. Target harian/mingguan merupakan alokasi target bulanan, bukan target resmi per hari._");
    const message=lines.join("\n");
    window.open("https://wa.me/?text="+encodeURIComponent(message),"_blank","noopener,noreferrer");
  };

  const handleShareDailyTargetStaffWA = (staffName: string, targetData: StaffDailyTargetDetail, todayTrx: RawTransaction[]) => {
    const calcSub = (filterFn: (t: RawTransaction) => boolean) => {
      const filtered = todayTrx.filter(filterFn);
      const qty = filtered.reduce((acc, t) => acc + (Number(t.qty) || 0), 0);
      const amt = filtered.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      return `${qty} / ${formatIDR(amt)}`;
    };

    const iphoneStr = calcSub((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("IPHONE"));
    const ipadStr = calcSub((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("IPAD"));
    const macbookStr = calcSub((t) => classifyAppleDeviceForReports(t)==="MacBook");
    const watchStr = calcSub((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("WATCH"));

    const samsungStr = calcSub((t) => t.brand === "SAMSUNG" && t.groupCategory === "DEVICES");
    const oppoStr = calcSub((t) => t.brand === "OPPO" && t.groupCategory === "DEVICES");
    const huaweiStr = calcSub((t) => t.brand === "HUAWEI" && t.groupCategory === "DEVICES");
    const xiaomiStr = calcSub((t) => (t.brand === "XIAOMI" || t.brand === "REDMI") && t.groupCategory === "DEVICES");
    const motorolaStr = calcSub((t) => t.brand === "MOTOROLA" && t.groupCategory === "DEVICES");
    const infinixStr = calcSub((t) => t.brand === "INFINIX" && t.groupCategory === "DEVICES");

    const accStr = calcSub((t) => t.groupCategory === "ACCESSORIES");
    const qoalaStr = calcSub((t) => t.groupCategory === "VAS" && (t.brand === "QOALA" || (t.productName || "").toUpperCase().includes("QOALA") || (t.productName || "").toUpperCase().includes("PROTEKSI")));
    const tselStr = calcSub((t) => t.groupCategory === "VAS" && (t.brand.includes("TELKOMSEL") || (t.productName || "").toUpperCase().includes("TELKOMSEL")));
    const xlStr = calcSub((t) => t.groupCategory === "VAS" && (t.brand.includes("XL") || (t.productName || "").toUpperCase().includes("MYPRIO")));
    const isatStr = calcSub((t) => t.groupCategory === "VAS" && (t.brand.includes("INDOSAT") || (t.productName || "").toUpperCase().includes("INDOSAT")));

    const totalAchvAmount = todayTrx.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const message = 
`Target & Achievement
Tanggal : ${selectedDate}

- ${staffName} -

Total Target : ${formatIDR(targetData.total)}
Apple Devices : ${formatIDR(targetData.apple)}
Android Device : ${formatIDR(targetData.android)}
Accessories : ${formatIDR(targetData.accessories)}
VAS : ${formatIDR(targetData.vas)}

Total Achievement : ${formatIDR(totalAchvAmount)}
1. Apple Devices :
- iPhone : ${iphoneStr}
- iPad : ${ipadStr}
- MacBook : ${macbookStr}
- Apple Watch : ${watchStr}

1. Android Device :
- Samsung : ${samsungStr}
- Oppo : ${oppoStr}
- Huawei : ${huaweiStr}
- Xiaomi : ${xiaomiStr}
- Motorola : ${motorolaStr}
- Infinix : ${infinixStr}

1. Accessories : ${accStr}

2. VAS :
- Qoala : ${qoalaStr}
- Telkomsel : ${tselStr}
- Xl : ${xlStr}
- Indosat : ${isatStr}`;

    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
  };

  const handleShareTargetWA = () => {
    const staffListMsg = dailyTargetCalculated.staffOnDuty
      .map((s: any) => `• ${s.name} : ${formatIDR(s.targetToday)} | Run Rate: ${formatIDR(s.runRate)}`)
      .join("\n");

    const text = 
`Target ${selectedDate}

Nama Staff:
${staffListMsg}

Total Target: ${formatIDR(dailyTargetCalculated.targetStoreToday)}
━━━━━━━━━━━━━━━━━━
Sisa Target Bulan: ${formatIDR(dailyTargetCalculated.remainingTarget)}
Sisa Waktu Berdasarkan Data: ${dailyTargetCalculated.remainingSellingDays} Hari Tersisa

Semangat closing team! Fokus capai target hari ini! 🔥💪`;

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleShareScheduleWA = () => {
    const dayNames = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
    const text = 
`*JADWAL SHIFT OPERASIONAL TOKO QF01 GRAND INDONESIA*
Periode: 1 Minggu (Senin s.d. Minggu)

👥 *Personil Standby per Hari:*
${scheduleDaySummary.map((d, i) => `• ${dayNames[i]}: ${d.totalStaff} Orang (Pagi D047: ${d.morning} | Siang D103: ${d.evening})`).join("\n")}

_Diperbarui via Digiplus Store Operations Engine._`;

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleShareStaffWA = (staff: any, staffTrx: RawTransaction[]) => {
    if (!staff) return;
    const currentTrx = staffTrx || [];

    const calcSub = (filterFn: (t: RawTransaction) => boolean) => {
      const filtered = currentTrx.filter(filterFn);
      const qty = filtered.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
      const amt = filtered.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      return `${qty} Unit / ${formatIDR(amt)}`;
    };

    const iphoneText = calcSub((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("IPHONE"));
    const ipadText = calcSub((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("IPAD"));
    const macbookText = calcSub((t) => classifyAppleDeviceForReports(t)==="MacBook");
    const watchText = calcSub((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("WATCH"));

    const samsungText = calcSub((t) => t.brand === "SAMSUNG" && t.groupCategory === "DEVICES");
    const oppoText = calcSub((t) => t.brand === "OPPO" && t.groupCategory === "DEVICES");
    const huaweiText = calcSub((t) => t.brand === "HUAWEI" && t.groupCategory === "DEVICES");
    const xiaomiText = calcSub((t) => (t.brand === "XIAOMI" || t.brand === "REDMI") && t.groupCategory === "DEVICES");
    const motoText = calcSub((t) => t.brand === "MOTOROLA" && t.groupCategory === "DEVICES");
    const infinixText = calcSub((t) => t.brand === "INFINIX" && t.groupCategory === "DEVICES");

    const accText = calcSub((t) => t.groupCategory === "ACCESSORIES");

    const qoalaText = calcSub((t) => t.groupCategory === "VAS" && (t.brand === "QOALA" || (t.productName || "").toUpperCase().includes("QOALA") || (t.productName || "").toUpperCase().includes("PROTEKSI")));
    const tselText = calcSub((t) => t.groupCategory === "VAS" && (t.brand.includes("TELKOMSEL") || (t.productName || "").toUpperCase().includes("TELKOMSEL")));
    const xlText = calcSub((t) => t.groupCategory === "VAS" && (t.brand.includes("XL") || (t.productName || "").toUpperCase().includes("MYPRIO")));
    const isatText = calcSub((t) => t.groupCategory === "VAS" && (t.brand.includes("INDOSAT") || (t.productName || "").toUpperCase().includes("INDOSAT")));

    const varianceVal = currentTrx.reduce((acc,t)=>acc+(Number(t.amount)||0),0) - (staff.targetAmount || 0);
    const varianceStr = varianceVal >= 0 ? `+${formatIDR(varianceVal)}` : formatIDR(varianceVal);

    const message = 
`- ${staff.name} -

Target : ${formatIDR(staff.targetAmount || 0)}
Achievement : ${formatIDR(currentTrx.reduce((acc,t)=>acc+(Number(t.amount)||0),0))}
% : ${staff.achvPct || 0}%
Variance : ${varianceStr}

Achievement

- Apple Devices
iPhone : ${iphoneText}
iPad : ${ipadText}
MacBook : ${macbookText}
Apple watch : ${watchText}

- Android Devices
Samsung : ${samsungText}
Oppo : ${oppoText}
Huawei : ${huaweiText}
Xiaomi : ${xiaomiText}
Motorola : ${motoText}
Infinix : ${infinixText}

- Accessories
Achievement : ${accText}

- VAS
Qoala Protection : ${qoalaText}
Telkomsel Halo/Data : ${tselText}
XL Prioritas : ${xlText}
Indosat IM3 : ${isatText}`;

    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
  };
  
  const handlePrintSchedule = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleExportToPptx = async () => {
    setIsExportingPptx(true);
    try {
      if (!transactions.length) throw new Error("Data penjualan belum tersedia. Refresh dashboard terlebih dahulu.");
      if (!(window as any).PptxGenJS) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Library PowerPoint gagal dimuat."));
          document.body.appendChild(script);
        });
      }
      const pptx = new (window as any).PptxGenJS();
      pptx.layout = "LAYOUT_WIDE";
      pptx.author = "Digiplus Grand Indonesia";
      pptx.subject = "Live store performance report";
      pptx.title = "Digiplus Grand Indonesia - Sales Performance";
      const BLUE = "174EA6", NAVY = "102D59", MUTED = "64748B", LIGHT = "EAF3FF", WHITE = "FFFFFF", RED = "B42318", GREEN = "147D64";
      // Embed the existing Digiplus brand asset into the PPTX (no external image links in exported file).
      let digiplusLogoData = "";
      try {
        const logoResponse = await fetch("/apple-touch-icon.png");
        if (logoResponse.ok) {
          const blob = await logoResponse.blob();
          digiplusLogoData = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("Logo gagal dibaca"));
            reader.readAsDataURL(blob);
          });
        }
      } catch (logoError) {
        console.warn("Logo Digiplus tidak dapat dimuat untuk PPTX", logoError);
      }

      const fmt = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
      const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      const cutoff = pptxCutoff;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cutoff) || cutoff > day || Number.isNaN(Date.parse(cutoff+"T00:00:00Z"))) throw new Error("Tanggal cut-off tidak valid atau di masa depan.");
      const [yy, mm, dd] = cutoff.split("-").map(Number);
      const previousMonth = new Date(Date.UTC(yy, mm - 2, 1));
      const previousPrefix = previousMonth.toISOString().slice(0, 7);
      const currentPrefix = cutoff.slice(0, 7);
      const prevLastDay = new Date(Date.UTC(yy, mm - 1, 0)).getUTCDate();
      const priorCutoff = previousPrefix + "-" + String(Math.min(dd, prevLastDay)).padStart(2, "0");
      const currentMTD = transactions.filter(t => t.isoDate >= currentPrefix + "-01" && t.isoDate <= cutoff);
      const previousMTD = transactions.filter(t => t.isoDate >= previousPrefix + "-01" && t.isoDate <= priorCutoff);
      const asDate = (iso: string) => new Date(iso + "T00:00:00Z");
      const sundayStart = (d: Date) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() - x.getUTCDay()); return x; };
      const toIso = (d: Date) => d.toISOString().slice(0, 10);
      const selectedCutoffDate = asDate(cutoff);
      // Weekly reporting period is Sunday through Saturday (7 days).
      const weeklyReferenceDate = new Date(selectedCutoffDate);
      const thisWeekStart = sundayStart(weeklyReferenceDate);
      if(pptxWeeklyMode==="previous")thisWeekStart.setUTCDate(thisWeekStart.getUTCDate()-7);
      if(pptxWeeklyMode==="selected"){
        const monthFirst = new Date(Date.UTC(Number(cutoff.slice(0,4)),Number(cutoff.slice(5,7))-1,1));
        const firstWeekStart = sundayStart(monthFirst);
        thisWeekStart.setTime(firstWeekStart.getTime()+pptxSelectedWeek*7*86400000);
      }
      const lastWeekStart = new Date(thisWeekStart); lastWeekStart.setUTCDate(lastWeekStart.getUTCDate() - 7);
      const weekCutoffDate = pptxWeeklyMode==="previous" ? new Date(thisWeekStart.getTime()+6*86400000) : pptxWeeklyMode==="selected" ? new Date(Math.min(thisWeekStart.getTime()+6*86400000,weeklyReferenceDate.getTime())) : weeklyReferenceDate;
      if(weekCutoffDate < thisWeekStart) throw new Error("Minggu yang dipilih berada setelah tanggal cut-off MTD. Pilih minggu sebelumnya atau ubah cut-off.");
      const elapsedDays = Math.floor((weekCutoffDate.getTime() - thisWeekStart.getTime()) / 86400000);
      const lastWeekCutoff = new Date(lastWeekStart); lastWeekCutoff.setUTCDate(lastWeekCutoff.getUTCDate() + elapsedDays);
      const currentWeek = transactions.filter(t => t.isoDate >= toIso(thisWeekStart) && t.isoDate <= toIso(weekCutoffDate));
      const previousWeek = pptxComparison==="previous" ? transactions.filter(t => t.isoDate >= toIso(lastWeekStart) && t.isoDate <= toIso(lastWeekCutoff)) : [];
      // Read-only operational snapshot for the PPTX; never mutate source Sheets.
      const readRows = async (url: string): Promise<any[] | null> => {
        try { const response = await fetch(url, {cache:"no-store"}); if(!response.ok) return null;
          const data = await response.json(); return Array.isArray(data.rows) ? data.rows : null;
        } catch { return null; }
      };
      const [trafficRowsExport, engagementRowsExport, nirwanaRowsExport] = await Promise.all([
        readRows("/api/store-traffic"), readRows("/api/customer-engagement"), readRows("/api/nirwana")
      ]);
      const trafficInRange = (from:string,to:string) => {
        if(!trafficRowsExport) return null;
        const byDay = new Map<string,number>();
        trafficRowsExport.forEach((r:any)=>{const date=String(r.date||"");if(date>=from&&date<=to)byDay.set(date,Number(r.traffic)||0);});
        const covered=new Set(byDay.keys());
        const count=[...byDay.values()].reduce((n,v)=>n+v,0);
        const invoices=new Set(transactions.filter(t=>t.isoDate>=from&&t.isoDate<=to&&covered.has(t.isoDate)).map(t=>String(t.invoice||"").trim().toUpperCase()).filter(Boolean)).size;
        return {traffic:count,invoices,days:covered.size,cvr:count>0?invoices/count*100:null};
      };
      const mtdTraffic = trafficInRange(currentPrefix+"-01",cutoff);
      const weekTraffic = trafficInRange(toIso(thisWeekStart),toIso(weekCutoffDate));
      const previousWeekTraffic = trafficInRange(toIso(lastWeekStart),toIso(lastWeekCutoff));
      const cvrLabel=(x:ReturnType<typeof trafficInRange>)=>x?.cvr==null?"N/A":x.cvr.toFixed(1)+"%";
      const countLabel=(v:number|null|undefined)=>v==null?"N/A":v.toLocaleString("id-ID");
      const groups = ["Total Amount", "Apple Devices", "Android Devices", "Accessories", "VAS"];
      const classify = (t: RawTransaction) => {
        const p = (t.productName || "").toUpperCase();
        const brand = (t.brand || "").toUpperCase();
        const g = (t.groupCategory || "").toUpperCase();
        if (g === "VAS" || /QOALA|PROTECTION|PROTEKSI|TELKOMSEL|INDOSAT|MYPRIO|(^|\\W)XL(\\W|$)/.test(p+" "+brand)) return "VAS";
        if (/\bAIRPODS?\b/.test(p)) return "Apple Devices";
        if (g === "ACCESSORIES") return "Accessories";
        if (brand === "APPLE" && (g === "DEVICES" || /IPHONE|IPAD|MAC|WATCH/.test(p))) return "Apple Devices";
        if (g === "DEVICES" || /SAMSUNG|MOTOROLA|XIAOMI|OPPO|VIVO|HUAWEI|INFINIX/.test(brand)) return "Android Devices";
        return "Other";
      };
      const detail = (t: RawTransaction) => {
        const group = classify(t);
        if (group === "Apple Devices") return (classifyAppleDeviceForReports(t)==="MacBook"?"Mac":classifyAppleDeviceForReports(t)==="Apple Watch"?"Watch":classifyAppleDeviceForReports(t)||"Other Apple");
        if (group === "Android Devices") return t.brand || "Other Android";
        if (group === "VAS") return /QOALA/i.test(t.productName + " " + t.brand) ? "Qoala" : (t.brand || t.productType || "Other VAS");
        if (group === "Accessories") return t.productType || t.brand || "Other Accessories";
        return "Other";
      };
      const amount = (arr: RawTransaction[], group?: string, sub?: string) => arr.reduce((sum, t) => sum + ((!group || group === "Total Amount" || classify(t) === group) && (!sub || detail(t) === sub) ? (Number(t.amount) || 0) : 0), 0);
      const growth = (now: number, before: number) => before > 0 ? ((now - before) / before) * 100 : now > 0 ? null : 0;
      const growthText = (now: number, before: number) => { const g = growth(now, before); return g === null ? "NEW" : (g > 0 ? "+" : "") + g.toFixed(1) + "%"; };
      const growthColor = (now: number, before: number) => { const g = growth(now, before); return g === null ? BLUE : g < 0 ? RED : GREEN; };
      const makeSlide = (heading: string, subtitle: string) => {
        const slide = pptx.addSlide();
        slide.background = { color: WHITE };
        if (digiplusLogoData) slide.addImage({ data: digiplusLogoData, x: 0.6, y: 0.34, w: 1.43, h: 0.6 });

        slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.11, line: { color: BLUE }, fill: { color: BLUE } });
        slide.addText(heading, { x: 2.25, y: 0.4, w: 10.45, h: 0.4, fontFace: "Aptos Display", fontSize: 23, bold: true, color: NAVY, margin: 0 });
        slide.addText(subtitle, { x: 2.25, y: 0.92, w: 10.45, h: 0.32, fontSize: 10, color: MUTED, margin: 0 });
        slide.addText("DIGIPLUS GRAND INDONESIA  •  QF01", { x: 0.6, y: 7.13, w: 8, h: 0.18, fontSize: 8, color: MUTED, margin: 0 });
        slide.addText("Cut-off " + cutoff, { x: 10.4, y: 7.13, w: 2.3, h: 0.18, align: "right", fontSize: 8, color: MUTED, margin: 0 });
        return slide;
      };
      const row = (slide: any, name: string, current: number, previous: number, y: number, height = 0.38, fontSize = 10, indent = 0) => {
        slide.addShape(pptx.ShapeType.rect, { x: 0.6, y, w: 12.1, h: height, line: { color: "EDF2F8", transparency: 100 }, fill: { color: Math.round(y * 10) % 2 ? "F8FAFD" : WHITE } });
        slide.addText(name, { x: 0.78 + indent, y: y + 0.04, w: 4.2 - indent, h: height - 0.06, fontSize, bold: indent === 0, color: indent ? MUTED : NAVY, margin: 0, breakLine: false });
        slide.addText(fmt(current), { x: 5.1, y: y + 0.04, w: 2.7, h: height - 0.06, fontSize, align: "right", color: NAVY, margin: 0 });
        slide.addText(fmt(previous), { x: 8.0, y: y + 0.04, w: 2.7, h: height - 0.06, fontSize, align: "right", color: MUTED, margin: 0 });
        slide.addText(growthText(current, previous), { x: 11, y: y + 0.04, w: 1.45, h: height - 0.06, fontSize, bold: true, align: "right", color: growthColor(current, previous), margin: 0 });
      };
      const tableHeader = (slide: any, nowLabel: string, beforeLabel: string) => {
        slide.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 1.5, w: 12.1, h: 0.48, rectRadius: 0.1, line: { color: LIGHT }, fill: { color: LIGHT } });
        [["Kategori", 0.78, 4.1], [nowLabel, 5.1, 2.7], [beforeLabel, 8, 2.7], ["Growth", 11, 1.45]].forEach(([label, x, w]: any) => slide.addText(label, { x, y: 1.62, w, h: 0.2, fontSize: 10, bold: true, color: NAVY, align: x > 4 ? "right" : "left", margin: 0 }));
      };
      const summaryRows = (slide: any, now: RawTransaction[], before: RawTransaction[], subcategories = false) => {
        const items: { label: string; group: string; sub?: string; indent: number }[] = [];
        groups.forEach(group => {
          items.push({ label: group, group, indent: 0 });
          if (subcategories && group !== "Total Amount") {
            const names = new Set([...now, ...before].filter(t => classify(t) === group).map(detail));
            [...names].sort((a, b) => amount(now, group, b) - amount(now, group, a)).forEach(name => items.push({ label: "↳ " + name, group, sub: name, indent: 0.28 }));
          }
        });
        // Keep all categories in the slide; adapt row height and font size to fit.
        const available = 4.78, height = Math.min(0.43, available / Math.max(items.length, 1)), fontSize = items.length > 16 ? 7 : items.length > 12 ? 8 : 10;
        items.forEach((item, i) => row(slide, item.label, amount(now, item.group, item.sub), amount(before, item.group, item.sub), 2.05 + i * height, height, fontSize, item.indent));
        if (!items.length) slide.addText("Belum ada transaksi pada periode ini.", { x: 0.7, y: 2.3, w: 11, h: 0.4, color: MUTED });
      };
      // Seven-slide operational report aligned with Digiplus_GI_7_Slides_FIXED reference.
      // All figures are computed from live transactions; no example values are hardcoded.
      const totalQty = (tx: RawTransaction[]) => tx.reduce((n,t)=>n+(Number(t.qty)||0),0);
      const normalizedStaff = (t:RawTransaction) => String(t.salesName||t.salesId||"Unknown").trim();
      const staffNames = [...new Set(currentMTD.map(normalizedStaff))].sort((a,b)=>amount(currentMTD.filter(t=>normalizedStaff(t)===a))-amount(currentMTD.filter(t=>normalizedStaff(t)===b))).reverse();
      const getStaffRows=(name:string)=>currentMTD.filter(t=>normalizedStaff(t)===name);
      const targetMonthKey=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"][mm-1]+yy;
      const targetValid=targetSheetMonth===targetMonthKey;
      const targetFor=(name:string)=>targetValid?(staffTargets[name.toLowerCase().trim()]||0):0;
      const storeTarget=targetValid?storeTotalTarget:0;
      const catTargets=targetValid?categoryTargets:{};
      const pct=(n:number,d:number)=>d>0?(n/d*100).toFixed(1)+"%":"N/A";
      const compact=(n:number)=>"Rp "+(n/1000000).toLocaleString("id-ID",{maximumFractionDigits:2})+" jt";
      const appleKind=(t:RawTransaction)=>{
        const p=String(t.productName||"").toUpperCase();
        return classifyAppleDeviceForReports(t)||"Other";
      };
      const androidBrands=["Samsung","Oppo","Xiaomi","Huawei","Motorola","Infinix"];
      const androidKind=(t:RawTransaction)=>{
        const b=String(t.brand||"").toUpperCase(),p=String(t.productName||"").toUpperCase();
        return androidBrands.find(v=>(b+" "+p).includes(v.toUpperCase()))||"Other";
      };
      const slideHeader=(heading:string,index:number)=>{
        const slide=pptx.addSlide();
        slide.background={color:WHITE};
        slide.addShape(pptx.ShapeType.rect,{x:0,y:0,w:13.333,h:0.16,line:{color:BLUE},fill:{color:BLUE}});
        if(digiplusLogoData)slide.addImage({data:digiplusLogoData,x:11.86,y:0.32,w:0.82,h:0.82});
        slide.addText(heading,{x:0.57,y:0.29,w:10.95,h:0.45,fontFace:"Aptos Display",fontSize:21,bold:true,color:NAVY,margin:0});
        slide.addText("DIGIPLUS  •  GRAND INDONESIA QF01   |   "+currentPrefix+"   |   "+String(index).padStart(2,"0")+"/07",{x:0.5,y:7.1,w:12.4,h:0.22,fontSize:8,color:MUTED,margin:0});
        return slide;
      };
      const table=(slide:any,headers:string[],data:string[][],widths:number[],top=1.45)=>{
        const left=0.57,full=12.2,headerH=0.48,rowH=Math.min(0.43,5.15/Math.max(data.length,1));
        slide.addShape(pptx.ShapeType.rect,{x:left,y:top,w:full,h:headerH,line:{color:LIGHT},fill:{color:LIGHT}});
        let x=left;
        headers.forEach((h,i)=>{slide.addText(h,{x:x+0.07,y:top+0.1,w:widths[i]-0.14,h:0.28,fontSize:headers.length>6?8:9,bold:true,color:NAVY,margin:0,breakLine:false});x+=widths[i];});
        data.forEach((values,i)=>{
          const y=top+headerH+i*rowH;
          if(i%2===0)slide.addShape(pptx.ShapeType.rect,{x:left,y,w:full,h:rowH,line:{color:"F5F8FC",transparency:100},fill:{color:"F5F8FC"}});
          let xx=left;
          values.forEach((v,j)=>{slide.addText(String(v),{x:xx+0.07,y:y+0.07,w:widths[j]-0.14,h:rowH-0.09,fontSize:headers.length>6||data.length>9?7.2:8.7,bold:j===0,color:j===0?NAVY:MUTED,margin:0,breakLine:false,fit:"shrink"});xx+=widths[j];});
        });
      };
      const cell=(tx:RawTransaction[])=>totalQty(tx)+" / "+compact(amount(tx));
      const by=(tx:RawTransaction[],fn:(t:RawTransaction)=>boolean)=>tx.filter(fn);
      // 01 — Store Overview: target, achievement and four LOB rows.
      {
        const slide=slideHeader("STORE OVERVIEW",1);
        slide.addText("MTD 1–"+dd+" "+new Intl.DateTimeFormat("id-ID",{month:"long",year:"numeric",timeZone:"UTC"}).format(asDate(cutoff)),{x:0.62,y:1.12,w:11.5,h:0.34,fontSize:14,color:MUTED,margin:0});
        const kpis=[["TOTAL SALES",fmt(amount(currentMTD))],["TARGET BULAN",storeTarget>0?fmt(storeTarget):"N/A"],["ACHIEVEMENT",pct(amount(currentMTD),storeTarget)]];
        kpis.forEach((k,i)=>{const x=0.6+i*4.15;slide.addShape(pptx.ShapeType.roundRect,{x,y:1.65,w:3.93,h:1.13,rectRadius:0.12,line:{color:"DCE8F7"},fill:{color:"F4F8FF"}});slide.addText(k[0],{x:x+0.19,y:1.86,w:3.55,h:0.23,fontSize:10,bold:true,color:MUTED,margin:0});slide.addText(k[1],{x:x+0.19,y:2.2,w:3.55,h:0.36,fontSize:18,bold:true,color:NAVY,margin:0,fit:"shrink"});});
        const trafficKpis=[["TRAFFIC MTD",countLabel(mtdTraffic?.traffic)],["INVOICE UNIK MTD",countLabel(mtdTraffic?.invoices)],["CVR MTD",cvrLabel(mtdTraffic)]];
        trafficKpis.forEach((k,i)=>{const x=0.6+i*4.15;slide.addShape(pptx.ShapeType.roundRect,{x,y:2.87,w:3.93,h:0.76,rectRadius:0.1,line:{color:"DCE8F7"},fill:{color:"F4F8FF"}});slide.addText(k[0],{x:x+0.16,y:2.97,w:3.5,h:0.17,fontSize:8.5,bold:true,color:MUTED,margin:0});slide.addText(k[1],{x:x+0.16,y:3.19,w:3.5,h:0.29,fontSize:15,bold:true,color:NAVY,margin:0});});
        const lobNames=["Apple Devices","Android Devices","Accessories","VAS"];
        const targetKeys=["apple","android","accessories","vas"];
        const lobRows=lobNames.map((name,i)=>{const tx=by(currentMTD,t=>classify(t)===name);const target=Number((catTargets as any)[targetKeys[i]]||0);return [name,target>0?fmt(target):"N/A",String(totalQty(tx)),fmt(amount(tx)),pct(amount(tx),target)];});
        table(slide,["LOB","TARGET BULAN","QTY","ACHIEVEMENT","ACH. %"],lobRows,[2.6,2.65,1.2,3.2,2.82],3.85);
      }
      // 02 — MTD Staff Performance: one row per staff, dynamic targets and LOB contribution.
      {
        const slide=slideHeader("MTD STAFF PERFORMANCE",2);
        const rows=staffNames.map(name=>{const tx=getStaffRows(name),target=targetFor(name);return [name,target>0?compact(target):"N/A",String(totalQty(tx)),compact(amount(tx)),pct(amount(tx),target),cell(by(tx,t=>classify(t)==="Apple Devices")),cell(by(tx,t=>classify(t)==="Android Devices"))];});
        table(slide,["STAFF","TARGET","QTY","TOTAL VALUE","ACH. %","APPLE Q / VALUE","ANDROID Q / VALUE"],rows,[1.67,1.84,0.65,1.94,0.9,2.73,2.74],1.48);
      }
      // 03 — Apple by staff and product.
      {
        const slide=slideHeader("MTD APPLE DEVICES  |  STAFF × PRODUCT",3);
        const kinds=["iPhone","iPad","MacBook","Apple Watch"];
        const rows=staffNames.map(name=>{const tx=by(getStaffRows(name),t=>classify(t)==="Apple Devices");return [name,...kinds.map(k=>cell(by(tx,t=>appleKind(t)===k))),cell(tx)];});
        table(slide,["STAFF",...kinds,"TOTAL"],rows,[1.55,2.18,2.18,2.18,2.18,2.18],1.55);
      }
      // 04 — Android by staff and brand.
      {
        const slide=slideHeader("MTD ANDROID DEVICES  |  STAFF × BRAND",4);
        const rows=staffNames.map(name=>{const tx=by(getStaffRows(name),t=>classify(t)==="Android Devices");return [name,...androidBrands.map(k=>cell(by(tx,t=>androidKind(t)===k))),cell(tx)];});
        table(slide,["STAFF",...androidBrands,"TOTAL"],rows,[1.55,1.56,1.56,1.56,1.56,1.56,1.56,1.56],1.55);
      }
      // 05 — WTD category growth, matching the selected weekly period.
      {
        const slide=slideHeader("WTD CATEGORY GROWTH  |  WEEK VS WEEK",5);
        slide.addText(toIso(lastWeekStart)+" – "+toIso(lastWeekCutoff)+"  VS  "+toIso(thisWeekStart)+" – "+toIso(weekCutoffDate),{x:0.6,y:1.07,w:12,h:0.26,fontSize:10,color:MUTED,margin:0});
        const names=["Apple Devices","Android Devices","Accessories","VAS"];
        const rows=names.map(name=>{const old=by(previousWeek,t=>classify(t)===name),now=by(currentWeek,t=>classify(t)===name);return [name,cell(old),cell(now),fmt(amount(now)-amount(old)),growthText(amount(now),amount(old))];});
        table(slide,["LOB","PREVIOUS WEEK QTY / VALUE","CURRENT WEEK QTY / VALUE","Δ VALUE","GROWTH"],rows,[2.1,3.3,3.3,2.35,1.42],1.8);
        const pp=previousWeekTraffic?.cvr==null||weekTraffic?.cvr==null?"N/A":((weekTraffic.cvr-previousWeekTraffic.cvr)>=0?"+":"")+(weekTraffic.cvr-previousWeekTraffic.cvr).toFixed(1)+" pp";
        const metrics=[["TRAFFIC",countLabel(previousWeekTraffic?.traffic),countLabel(weekTraffic?.traffic)],["INVOICE UNIK",countLabel(previousWeekTraffic?.invoices),countLabel(weekTraffic?.invoices)],["CVR",cvrLabel(previousWeekTraffic),cvrLabel(weekTraffic)]];
        slide.addText("WEEKLY TRAFFIC & CONVERSION",{x:0.62,y:4.55,w:11,h:0.28,fontSize:13,bold:true,color:NAVY,margin:0});
        table(slide,["METRIC","PREVIOUS WEEK","CURRENT WEEK","CHANGE"],metrics.map((m,i)=>[m[0],m[1],m[2],i===2?pp:"—"]),[3.0,3.0,3.0,3.47],4.97);
        slide.addText("CVR: invoice unik pada tanggal dengan traffic terinput. N/A jika traffic tidak tersedia.",{x:0.63,y:6.72,w:12,h:0.25,fontSize:8,color:MUTED,margin:0});
      }
      // 06 — Compact weekly brand drivers and MTM / LFL on the same slide.
      {
        const slide=slideHeader("WTD BRAND + MTM / LFL COMPARISON",6);
        const specs=[...["iPhone","MacBook","iPad","Apple Watch"].map(k=>({label:"Apple • "+k,match:(t:RawTransaction)=>classify(t)==="Apple Devices"&&appleKind(t)===k})),...androidBrands.map(k=>({label:"Android • "+k,match:(t:RawTransaction)=>classify(t)==="Android Devices"&&androidKind(t)===k}))];
        const weeklyDrivers=specs.map(v=>({name:v.label,old:amount(by(previousWeek,v.match)),now:amount(by(currentWeek,v.match))})).sort((a,b)=>Math.abs(b.now-b.old)-Math.abs(a.now-a.old)).slice(0,5);
        slide.addText("WEEKLY BRAND DRIVERS | TOP 5 BY ABSOLUTE CHANGE",{x:0.62,y:1.05,w:12,h:0.3,fontSize:11,bold:true,color:NAVY,margin:0});
        table(slide,["BRAND / PRODUCT","PREVIOUS WEEK","CURRENT WEEK","DELTA"],weeklyDrivers.map(v=>[v.name,fmt(v.old),fmt(v.now),fmt(v.now-v.old)]),[3.1,3.0,3.0,3.37],1.42);
        const lastYearPrefix=String(yy-1)+"-"+String(mm).padStart(2,"0");
        const lyEndDay=Math.min(dd,new Date(Date.UTC(yy-1,mm,0)).getUTCDate());
        const lastYearCutoff=lastYearPrefix+"-"+String(lyEndDay).padStart(2,"0");
        const lyRows=lastYearState==="ready"?lastYearRows.filter(r=>r.date>=lastYearPrefix+"-01"&&r.date<=lastYearCutoff):[];
        const lyCategory=(r:typeof lastYearRows[number])=>{
          const all=(r.brand+" "+r.division+" "+r.group+" "+r.category+" "+r.description).toUpperCase();
          if(/QOALA|TELKOMSEL|INDOSAT|MYPRIO|PROTEKSI|PROTECTION|(^|\\W)XL(\\W|$)/.test(all))return "VAS";
          if(r.group.includes("ACCESSOR")||r.category.includes("ACCESSOR"))return "Accessories";
          if(r.brand==="APPLE"||r.division.includes("APPLE")||r.group.includes("APPLE"))return "Apple Devices";
          if(["SAMSUNG","OPPO","XIAOMI","REDMI","MOTOROLA","HUAWEI","INFINIX","VIVO","REALME","HONOR"].some(b=>r.brand.includes(b)))return "Android Devices";
          return "Unmapped";
        };
        const lyAvailable=lastYearState==="ready"&&lyRows.length>0;
        const monthGrowth=(now:number,old:number,available:boolean)=>!available?"N/A":old===0?(now===0?"0.0%":"NEW"):growthText(now,old);
        const cats=["TOTAL STORE","Apple Devices","Android Devices","Accessories","VAS"];
        const comparisonRows=cats.map(cat=>{
          const current=cat==="TOTAL STORE"?currentMTD:by(currentMTD,t=>classify(t)===cat);
          const previous=cat==="TOTAL STORE"?previousMTD:by(previousMTD,t=>classify(t)===cat);
          const ly=lyRows.filter(r=>cat==="TOTAL STORE"||lyCategory(r)===cat).reduce((n,r)=>n+r.amount,0);
          const now=amount(current),prev=amount(previous);
          return [cat,compact(now),monthGrowth(now,prev,previousMTD.length>0),monthGrowth(now,ly,lyAvailable)];
        });
        slide.addText("MTM / LFL | MATCHED MTD CUT-OFF",{x:0.62,y:4.25,w:12,h:0.3,fontSize:12,bold:true,color:NAVY,margin:0});
        table(slide,["CATEGORY","CURRENT MTD","VS LAST MONTH","VS LAST YEAR"],comparisonRows,[3.1,3.0,3.0,3.37],4.66);
        slide.addText("MTM: "+previousPrefix+"-01 to "+priorCutoff+" | LFL: "+lastYearPrefix+"-01 to "+lastYearCutoff+" | LFL source: Breakdown MSR G–O | Missing data = N/A",{x:0.62,y:6.98,w:12.2,h:0.16,fontSize:7.5,color:MUTED,margin:0});
      }
      // 07 — Growth Intelligence: evidence-based insights, not invented stock explanations.
      {
        const slide=slideHeader("GROWTH INTELLIGENCE  |  ACTION PLAN",7);
        const categories=["Apple Devices","Android Devices","Accessories","VAS"];
        const box=(y:number,title:string,body:string,action:string)=>{
          const index=([1.38,2.68,3.98,5.28] as number[]).indexOf(y);
          const x=index%2===0?0.48:6.77;
          const top=index<2?1.47:3.76;
          slide.addShape(pptx.ShapeType.roundRect,{x,y:top,w:6.06,h:2.05,rectRadius:0.1,line:{color:"DCE8F7"},fill:{color:"F7FAFF"}});
          slide.addShape(pptx.ShapeType.rect,{x,y:top,w:0.05,h:2.05,line:{color:BLUE},fill:{color:BLUE}});
          slide.addText(title,{x:x+0.2,y:top+0.12,w:5.66,h:0.38,fontSize:13,bold:true,color:BLUE,margin:0,fit:"shrink"});
          slide.addText(body+"\n\nACTION: "+action,{x:x+0.2,y:top+0.55,w:5.66,h:1.27,fontSize:9.5,color:NAVY,margin:0,fit:"shrink"});
        };
        const trends=categories.map(name=>({name,now:amount(by(currentWeek,t=>classify(t)===name)),old:amount(by(previousWeek,t=>classify(t)===name))})).sort((a,b)=>(a.now-a.old)-(b.now-b.old));
        const weakest=trends[0],strongest=trends[trends.length-1];
        box(1.38,"NEED ATTENTION  |  "+weakest.name.toUpperCase()+"  "+growthText(weakest.now,weakest.old),"Perubahan weekly: "+fmt(weakest.now-weakest.old)+". Periksa detail produk, ketersediaan stok, dan conversion.","Follow-up lead, review stock allocation, evaluasi penawaran harian.");
        box(2.68,"GROWTH OPPORTUNITY  |  "+strongest.name.toUpperCase()+"  "+growthText(strongest.now,strongest.old),"Perubahan weekly: "+fmt(strongest.now-strongest.old)+". Identifikasi produk dan staff penyumbang pertumbuhan.","Replikasi product pitch, optimalkan demo, jaga stok produk terlaris.");
        const top=[...staffNames].sort((a,b)=>amount(getStaffRows(b))-amount(getStaffRows(a))).slice(0,3);
        box(3.98,"TOP SALES  |  MTD",top.map((name,i)=>(i+1)+". "+name+" "+compact(amount(getStaffRows(name)))).join("   |   ")||"Belum ada transaksi.","Sharing best practice, coaching dan roleplay penjualan.");
        const gaps=staffNames.filter(n=>targetFor(n)>0).map(n=>({name:n,p:amount(getStaffRows(n))/targetFor(n)*100})).sort((a,b)=>a.p-b.p).slice(0,3);
        box(5.28,"NEED ATTENTION  |  TARGET GAP",gaps.length?gaps.map(v=>v.name+" "+v.p.toFixed(1)+"%").join("   |   "):"Target staff belum tersedia untuk periode ini.","Daily pipeline, follow-up customer, target harian per LOB, coaching conversion.");
        slide.addText("Catatan: penyebab stok atau operasional memerlukan verifikasi manual; data transaksi saja tidak membuktikannya.",{x:0.68,y:6.3,w:12,h:0.23,fontSize:8,italic:true,color:MUTED,margin:0});
      }

      await pptx.writeFile({ fileName: "Digiplus_GI_7_Slides_" + cutoff + ".pptx" });
      setPptxConfigOpen(false);
    } catch (err) {
      alert("Gagal mengekspor slide PowerPoint: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsExportingPptx(false);
    }
  };

  const openCustomBottomSheet = (title: string, content: React.ReactNode) => {
    setSheetTitle(title);
    setSheetContent(content);
    setBottomSheetOpen(true);
  };

  const openLobDetailSheet = (lobName: string, items: RawTransaction[]) => {
    const activePeriodLabel = 
      periodType === "daily" 
        ? `Tanggal: ${selectedDate}` 
        : periodType === "weekly" 
        ? `Minggu: ${selectedWeek}` 
        : `Bulan: ${selectedMonth}`;

    openCustomBottomSheet(
      `${lobName} • (${activePeriodLabel})`,
      <div className="space-y-4 text-xs font-semibold">
        <div className="flex justify-between items-center p-3.5 rounded-2xl bg-black/10 dark:bg-black/25 border border-inherit shadow-inner">
          <div>
            <span className="font-bold text-slate-800 dark:text-slate-300 block">Total Qty Terjual:</span>
            <strong className="text-sky-600 dark:text-sky-400 font-black text-sm">
              {items.reduce((acc, c) => acc + (Number(c.qty) || 1), 0)} Unit
            </strong>
          </div>
          <div className="text-right">
            <span className="font-bold text-slate-800 dark:text-slate-300 block">Total Nilai Transaksi:</span>
            <strong className="text-emerald-700 dark:text-emerald-400 font-black text-sm sm:text-base font-mono">
              {formatIDR(items.reduce((acc, c) => acc + (Number(c.amount) || 0), 0))}
            </strong>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-inherit w-full">
          <table className="w-full text-left text-xs min-w-[550px]">
            <thead className="bg-slate-200/70 dark:bg-black/40 uppercase text-[10px] font-black tracking-wider border-b border-inherit text-slate-950 dark:text-slate-300">
              <tr>
                <th className="py-3 px-3">Tanggal</th>
                <th className="py-3 px-3">Invoice</th>
                <th className="py-3 px-3">Sales Person</th>
                <th className="py-3 px-3">Nama Produk</th>
                <th className="py-3 px-3 text-center">Qty</th>
                <th className="py-3 px-3 text-right">Nilai (Rp)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inherit font-semibold">
              {items.length > 0 ? (
                items.map((it, idx) => (
                  <tr key={idx} className="hover:opacity-90">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {it.date || it.isoDate}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                      {it.invoice}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {it.salesName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-950 dark:text-white max-w-xs">
                      {it.productName}
                    </td>
                    <td className="py-2.5 px-3 text-center font-black text-amber-600 dark:text-amber-400 font-mono">
                      {it.qty}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-emerald-700 dark:text-emerald-400 font-mono whitespace-nowrap">
                      {formatIDR(it.amount)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-500 font-bold italic">
                    Tidak ada transaksi pada periode {activePeriodLabel}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const isDark = theme === "dark";
  const bgMain = isDark 
    ? "bg-[#0A1128] bg-gradient-to-br from-[#070D1E] via-[#0A1128] to-[#0F1B3D]" 
    : "bg-[#F3F4F6] bg-gradient-to-br from-[#F8FAFC] via-[#F1F5F9] to-[#E2E8F0]";

  const cardBg = isDark 
    ? "bg-[#1c222b] border-[#414c5a] shadow-lg" 
    : "bg-white border-[#dce3eb] shadow-sm";

  const innerBg = isDark 
    ? "bg-[#29313c] border-[#414c5a]" 
    : "bg-[#edf1f5] border-[#dce3eb]";

  const textMain = isDark ? "text-[#f4f7fb]" : "text-[#17212f]";
  const textMuted = isDark ? "text-[#b9c6d6]" : "text-[#475569]";
  const accentText = isDark ? "text-[#82c2ff]" : "text-[#075bb5]";
  const activeTabBtn = isDark 
    ? "bg-sky-500/20 text-sky-400 border border-sky-400/40 shadow-sm" 
    : "bg-sky-50 text-sky-700 border border-sky-300 shadow-sm";
  const glassSidebar = isDark 
    ? "bg-[#1c222b]/95 border-[#414c5a]" 
    : "bg-white/95 border-[#dce3eb]";

  const mainNavItems = [
    { id: "store-overview", label: "Overview Store", icon: LayoutDashboard, group: "Dashboard" },
    { id: "weekly-sales", label: "Weekly Sales (WoW)", icon: ChartNoAxesColumnIncreasing, group: "Dashboard" },
    { id: "qoala-ar", label: "Qoala Protection (AR %)", icon: ShieldCheck, group: "Dashboard" },
    { id: "mom-comparison", label: "MTM / LFL Comparison", icon: ChartLine, group: "Dashboard" },
    { id: "est-incentive", label: "Est. Incentive", icon: Wallet, group: "Dashboard" },
    { id: "staff-performance", label: "Staff Performance", icon: Users, group: "Dashboard" },
    ...(currentSalesRole === "Admin" ? [{ id: "spec-studio", label: "Smart Spec Card", icon: Layers, group: "Dashboard" }] : []),
    { id:"staff-scorecard", label:"Staff 360° Performance", icon:ChartNoAxesColumnIncreasing, group:"Dashboard" },
    { id: "daily-target", label: "Daily Target & Run Rate", icon: Target, group: "Dashboard" },
    ...(currentSalesRole==="Admin" ? [{ id:"blackbook", label:"Blackbook Management", icon:ClipboardList, group:"Operations" }] : []),
    { id: "stock-on-hand", label: "Stock on Hand", icon: Package, group: "Operations" },
    { id: "price-center", label: "Price List & Promo", icon: Tags, group: "Operations" },
    { id: "stock-intelligence", label: "Smart Inventory Intelligence", icon: Layers, group: "Operations" },
    { id: "cheatsheet-promo", label: "Cheatsheet Promo", icon: Tags, group: "Operations" },
    { id: "accessories-scanner", label: "Cek Harga Accessories", icon: ScanBarcode, group: "Operations" },
    { id: "store-traffic", label: "Store Traffic", icon: Footprints, group: "Operations" },
    { id: "customer-engagement", label: "Customer Engagement", icon: Handshake, group: "Operations" },
    { id: "nirwana", label: "Nirwana · Apple Watch Demo", icon: Watch, group: "Operations" },
    { id: "whiteboard", label: "Whiteboard", icon: ClipboardList, group: "Operations" },
    { id: "brand-focus", label: "Brand Focus", icon: Layers, group: "Operations" },
    { id: "schedule", label: "Jadwal Shift 1 Minggu", icon: CalendarDays, group: "Operations" },
    { id: "feedback", label: "Feedback Tim", icon: MessageSquare, group: "Operations" },
    { id: "bnpl", label: "BNPL Transactions", icon: CreditCard, group: "Reports" },
    { id: "product-search", label: "Cari Produk Terjual", icon: Search, group: "Reports" },
    { id: "sales-detail", label: "Rincian Transaksi Log", icon: ListChecks, group: "Reports" },
    ...(currentSalesRole === "Admin" ? [{ id: "upload-sales-raw", label: "Upload Sales RAW (Admin)", icon: Receipt, group: "Reports" }, { id: "smart-issues", label: "Smart Issue Intelligence", icon: ShieldCheck, group: "Reports" }, { id: "access-log-v3", label: "Access Log V3 (Admin)", icon: History, group: "Reports" }] : []),
  ];
  const navGroups = ["Dashboard", "Operations", "Reports"] as const;
  const navGroupOf = (id: string) => mainNavItems.find(item => item.id === id)?.group || "Dashboard";
  const navGroupItems = (group: string) => mainNavItems.filter(item => item.group === group);
  useEffect(()=>{if(mobileDrawerOpen){setMobileOpenGroup(navGroupOf(activeTab));setMobileMenuSearch("");}},[mobileDrawerOpen,activeTab]);
  const navItemClass = (active: boolean, mobile: boolean) => `dg-nav-item w-full flex items-center gap-3 rounded-xl text-left transition-all duration-200 active:scale-[0.98] ${mobile ? "min-h-[48px] px-3 py-2 text-[13px]" : "px-3 py-2.5 text-xs"} ${active ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 font-semibold" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 font-medium"}`;
  const navGroupButtonClass = "w-full flex items-center justify-between px-3 py-2 text-[10px] uppercase tracking-[0.14em] font-bold text-slate-500 dark:text-slate-400";
  const renderComparisonSection = (data: typeof momAnalytics) => {
    const money=(n:number)=>formatIDR(n);
    const percent=(current:number,previous:number)=>previous>0?((current-previous)/previous*100):null;
    const pctText=(current:number,previous:number)=>{const v=percent(current,previous);return v===null?"N/A":(v>0?"+":"")+v.toFixed(1)+"%";};
    const categories=["All Categories","Apple Devices","Android Devices","Accessories","VAS"];
    const categoryOf=(t:RawTransaction)=>{
      if(/QOALA|TELKOMSEL|INDOSAT|MYPRIO|PROTEKSI|PROTECTION|(^|\\W)XL(\\W|$)/i.test((t.brand||"")+" "+(t.productName||""))||t.groupCategory==="VAS")return "VAS";
      if(t.groupCategory==="ACCESSORIES")return "Accessories";
      if(t.groupCategory==="DEVICES")return t.brand==="APPLE"?"Apple Devices":"Android Devices";
      return "VAS";
    };
    const inCat=(t:RawTransaction)=>growthCategory==="All Categories"||categoryOf(t)===growthCategory;
    const cut=Number(momToday.slice(-2))||1;
    
    const selectedMonthLastYear=priorYearPrefix(momBaseMonth);
    const lastYearFiltered=lastYearRows.filter(r=>!!selectedMonthLastYear&&r.date.startsWith(selectedMonthLastYear)&&Number(r.date.slice(8,10))<=cut);
    const lyCategory=(r:typeof lastYearRows[number])=>{
      if(["QOALA","TELKOMSEL","INDOSAT","XL","MYPRIO","VAS","PROTECTION","PROTEKSI"].some(b=>(r.brand+" "+r.group+" "+r.category+" "+r.description).includes(b)))return "VAS";
      if(r.group.includes("ACCESSOR")||r.category.includes("ACCESSOR"))return "Accessories";
      if(r.brand==="APPLE"||r.division.includes("APPLE")||r.group.includes("APPLE"))return "Apple Devices";
      if(["SAMSUNG","OPPO","XIAOMI","REDMI","MOTOROLA","HUAWEI","INFINIX","VIVO","REALME","HONOR"].some(b=>r.brand.includes(b)))return "Android Devices";
      if(["QOALA","TELKOMSEL","INDOSAT","XL","VAS","PROTECTION"].some(b=>(r.brand+" "+r.group+" "+r.category).includes(b)))return "VAS";
      return "Unmapped";
    };
    const lyTotal=(cat:string)=>lastYearFiltered.filter(r=>cat==="All Categories"||lyCategory(r)===cat).reduce((a,r)=>a+r.amount,0);
    const nowRows=transactions.filter(t=>t.monthKey===momBaseMonth&&((growthView==="mom"&&momMode==="full")||Number(t.isoDate.slice(8,10))<=cut));
    const priorRows=transactions.filter(t=>t.monthKey===momCompareMonth&&(momMode==="full"||Number(t.isoDate.slice(8,10))<=cut));
    const sum=(rows:RawTransaction[])=>rows.reduce((a,t)=>a+(Number(t.amount)||0),0);
    const current=sum(nowRows.filter(inCat)),previous=growthView==="mom"?sum(priorRows.filter(inCat)):lyTotal(growthCategory);
    const staffIds=[...new Set([...nowRows,...priorRows].map(t=>t.salesId||t.salesName).filter(Boolean))];
    const staffData=staffIds.map(id=>{
      const curr=nowRows.filter(t=>(t.salesId||t.salesName)===id&&inCat(t));
      const prev=priorRows.filter(t=>(t.salesId||t.salesName)===id&&inCat(t));
      return {id,name:curr[0]?.salesName||prev[0]?.salesName||id,current:sum(curr),previous:sum(prev),curr,prev,growth:percent(sum(curr),sum(prev))};
    }).filter(x=>x.current||x.previous).sort((a,b)=>growthRank==="contribution"?b.current-a.current:growthRank==="decline"?(a.growth??Infinity)-(b.growth??Infinity):(b.growth??-Infinity)-(a.growth??-Infinity));
    const causeRows=(cat:string)=>{
      const currentRows=nowRows.filter(t=>categoryOf(t)===cat);
      const comparisonRows=priorRows.filter(t=>categoryOf(t)===cat);
      const oldRows=lastYearFiltered.filter(r=>lyCategory(r)===cat);
      const keyNow=(t:RawTransaction)=>growthCauseDimension==="staff"?(t.salesName||t.salesId||"Tidak diketahui"):growthCauseDimension==="product"?(t.productName||"Tanpa nama"):(cat==="VAS"?(/QOALA/i.test(t.brand+" "+t.productName)?"Qoala":/TELKOMSEL/i.test(t.brand+" "+t.productName)?"Telkomsel":/INDOSAT/i.test(t.brand+" "+t.productName)?"Indosat":/(^|\\W)XL(\\W|$)|MYPRIO/i.test(t.brand+" "+t.productName)?"XL":"VAS Lainnya"):(t.brand||"Lainnya"));
      const keyOld=(r:typeof lastYearRows[number])=>growthCauseDimension==="product"?(r.description||"Tanpa nama"):(cat==="VAS"?(/QOALA/i.test(r.brand+" "+r.description)?"Qoala":/TELKOMSEL/i.test(r.brand+" "+r.description)?"Telkomsel":/INDOSAT/i.test(r.brand+" "+r.description)?"Indosat":/(^|\\W)XL(\\W|$)|MYPRIO/i.test(r.brand+" "+r.description)?"XL":"VAS Lainnya"):(r.brand||"Lainnya"));
      const groups=new Map<string,{name:string,current:number,previous:number,qtyCurrent:number,qtyPrevious:number}>();
      const add=(name:string,amount:number,qty:number,period:"current"|"previous")=>{const row=groups.get(name)||{name,current:0,previous:0,qtyCurrent:0,qtyPrevious:0};row[period]+=amount;row[period==="current"?"qtyCurrent":"qtyPrevious"]+=qty;groups.set(name,row);};
      currentRows.forEach(t=>add(keyNow(t),Number(t.amount)||0,Number(t.qty)||0,"current"));
      if(growthView==="mom")comparisonRows.forEach(t=>add(keyNow(t),Number(t.amount)||0,Number(t.qty)||0,"previous"));
      else oldRows.forEach(r=>add(keyOld(r),r.amount,r.qty,"previous"));
      return [...groups.values()].map(row=>({...row,delta:row.current-row.previous})).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
    };
    const card=`rounded-2xl border p-4 sm:p-5 ${cardBg}`;
    const available=growthView==="mom"||(lastYearState==="ready"&&!!selectedMonthLastYear&&lastYearRows.some(r=>r.date.startsWith(selectedMonthLastYear)));
    const subKey=(cat:string,name:string,brand:string,kind:string)=>{
      const n=(name+" "+kind).toUpperCase(),b=brand.toUpperCase().trim();
      if(cat==="Apple Devices"){if(/IPHONE/.test(n))return "iPhone";if(/IPAD/.test(n))return "iPad";if(/MACBOOK|MAC BOOK|\bMBA\b|\bMBP\b|IMAC|MAC MINI|MAC STUDIO/.test(n))return "MacBook / Mac";if(/WATCH/.test(n))return "Apple Watch";if(/AIRPODS|AIR POD/.test(n))return "AirPods";return "Apple Lainnya";}
      if(cat==="Android Devices"){if(b.includes("SAMSUNG"))return /TABLET|GALAXY TAB|\bTAB\b/.test(n)?"Samsung Tablet":/WATCH/.test(n)?"Samsung Watch":"Samsung Smartphone / Lainnya";return b||"Android Lainnya";}
      if(cat==="VAS"){if(/QOALA/.test(b+" "+n))return "Qoala";if(/TELKOMSEL/.test(b+" "+n))return "Telkomsel";if(/INDOSAT/.test(b+" "+n))return "Indosat";if(/(^|\W)XL(\W|$)|MYPRIO/.test(b+" "+n))return "XL";return "VAS Lainnya";}
      return b||"Lainnya";
    };
    const currentQty=(rows:RawTransaction[])=>rows.reduce((a,t)=>a+(Number(t.qty)||0),0);
    const catLines:GrowthCategory[]=(growthCategory==="All Categories"?[...categories.slice(1),...(growthView==="yoy"&&available&&lastYearFiltered.some(r=>lyCategory(r)==="Unmapped")?["Unmapped"]:[])]:[growthCategory]).map(cat=>{
      const ar=nowRows.filter(t=>categoryOf(t)===cat),br=priorRows.filter(t=>categoryOf(t)===cat),lr=lastYearFiltered.filter(r=>lyCategory(r)===cat);
      const groups=new Map<string,{name:string;current:number;previous:number|null;qtyCurrent:number;qtyPrevious:number|null}>();
      const add=(key:string,amt:number,qty:number,side:"current"|"previous")=>{const g=groups.get(key)||{name:key,current:0,previous:available?0:null,qtyCurrent:0,qtyPrevious:available?0:null};if(side==="current"){g.current+=amt;g.qtyCurrent+=qty}else if(available){g.previous=(g.previous??0)+amt;g.qtyPrevious=(g.qtyPrevious??0)+qty}groups.set(key,g)};
      ar.forEach(t=>add(subKey(cat,t.productName,t.brand,t.productType),Number(t.amount)||0,Number(t.qty)||0,"current"));
      if(growthView==="mom")br.forEach(t=>add(subKey(cat,t.productName,t.brand,t.productType),Number(t.amount)||0,Number(t.qty)||0,"previous"));else if(available)lr.forEach(t=>add(subKey(cat,t.description,t.brand,t.category),t.amount,t.qty,"previous"));
      return {name:cat,current:sum(ar),previous:available?(growthView==="mom"?sum(br):lyTotal(cat)):null,qtyCurrent:currentQty(ar),qtyPrevious:available?(growthView==="mom"?currentQty(br):lr.reduce((n,r)=>n+r.qty,0)):null,details:[...groups.values()].sort((a,b)=>b.current-a.current||((b.previous??0)-(a.previous??0)))};
    });
    const report:GrowthReport={mode:growthView==="mom"?"MTM":"LFL",period:momBaseMonth+" vs "+(growthView==="mom"?momCompareMonth:selectedMonthLastYear||"N/A")+" · "+(growthView==="mom"&&momMode==="full"?"Full Month":"MTD 1–"+cut+" WIB"),scope:growthCategory,total:{name:"Total",current,previous:available?previous:null,qtyCurrent:currentQty(nowRows.filter(inCat)),qtyPrevious:available?(growthView==="mom"?currentQty(priorRows.filter(inCat)):lastYearFiltered.filter(r=>growthCategory==="All Categories"||lyCategory(r)===growthCategory).reduce((n,r)=>n+r.qty,0)):null},categories:catLines};
    const details=(id:string,cur:RawTransaction[],prev:RawTransaction[])=>{
      const names=["Apple Devices","Android Devices","Accessories","VAS"];
      return <div className="grid sm:grid-cols-2 gap-2 mt-3">{names.map(cat=>{
        const a=sum(cur.filter(t=>categoryOf(t)===cat)),b=sum(prev.filter(t=>categoryOf(t)===cat));
        return <div key={cat} className={`rounded-xl p-3 ${innerBg}`}><p className="font-black text-xs text-slate-950 dark:text-white">{cat}</p><p className="text-[11px] text-slate-600 dark:text-slate-300">Last Month: {money(b)}</p><p className="text-[11px] text-slate-600 dark:text-slate-300">Current: {money(a)}</p><p className="text-xs font-black text-sky-600">{pctText(a,b)}</p></div>;
      })}</div>;
    };
    return <div className="space-y-4 sm:space-y-6">
      <div className={card+" space-y-4"}><div><p className="text-[11px] uppercase tracking-widest font-bold text-sky-600">QF01 · Growth Intelligence</p><h2 className="text-2xl font-black text-slate-950 dark:text-white">Growth Intelligence V2.0</h2><p className={`text-xs ${textMuted}`}>{report.period}</p></div>
      <div className="grid grid-cols-2 gap-2 rounded-xl p-1 bg-slate-500/10">{([{id:"mom",label:"MTM Comparison"},{id:"yoy",label:"LFL Comparison"}] as const).map(v=><button type="button" key={v.id} onClick={()=>{setGrowthView(v.id);setGrowthExpanded(null);setGrowthCauseCategory(null);setGrowthCauseDimension("brand")}} className={`py-3 rounded-xl font-black text-xs sm:text-sm ${growthView===v.id?"bg-blue-600 text-white":"text-slate-700 dark:text-slate-200"}`}>{v.label}</button>)}</div>
      {growthView==="mom"&&<div className="flex flex-wrap gap-2 items-center"><select aria-label="Periode" value={momMode} onChange={e=>setMomMode(e.target.value as "mtd"|"full")} className="rounded-xl border p-2 text-xs bg-white text-slate-900 dark:bg-slate-800 dark:text-white"><option value="mtd">MTD · Tanggal Setara</option><option value="full">Full Month</option></select><select aria-label="Bulan pembanding" value={momCompareMonth} onChange={e=>setMomCompareMonth(e.target.value)} className="rounded-xl border p-2 text-xs bg-white text-slate-900 dark:bg-slate-800 dark:text-white">{growthMonthOptions.map(m=><option key={m} value={m}>{m}</option>)}</select><span className="text-xs font-bold">vs</span><select aria-label="Bulan berjalan" value={momBaseMonth} onChange={e=>setMomBaseMonth(e.target.value)} className="rounded-xl border p-2 text-xs bg-white text-slate-900 dark:bg-slate-800 dark:text-white">{growthMonthOptions.map(m=><option key={m} value={m}>{m}</option>)}</select></div>}
      {growthView==="yoy"&&<label className="block text-xs font-bold">Bulan berjalan<select value={momBaseMonth} onChange={e=>setMomBaseMonth(e.target.value)} className="mt-1 w-full rounded-xl border p-2 text-sm bg-white dark:bg-slate-800">{growthMonthOptions.map(m=><option key={m} value={m}>{m}</option>)}</select></label>}<div className="flex flex-wrap gap-2 pb-1">{categories.map(cat=><button type="button" key={cat} onClick={()=>{setGrowthCategory(cat);setGrowthExpanded(null)}} className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold ${growthCategory===cat?"bg-sky-600 text-white":"bg-slate-500/10 text-slate-700 dark:text-slate-200"}`}>{cat}</button>)}</div></div>
      {growthView==="yoy"&&<p className="rounded-xl bg-blue-500/10 border border-blue-500/20 p-3 text-xs text-slate-700 dark:text-slate-200">Last Year: sumber <strong>breakdwon MSR</strong> kolom G–O (2025). Data transaksi tahun lalu tidak memuat Sales ID, sehingga ranking per staff hanya tersedia pada Last Month. {lastYearState==="loading"?"Memuat data tahun lalu…":lastYearState==="error"?"Data tahun lalu gagal dimuat.":!available?"Periode pembanding tidak tersedia; growth N/A.":""}</p>}
      <GrowthVisuals report={report} cardBg={cardBg} innerBg={innerBg} textMuted={textMuted}/>
      <div className={card+" space-y-3"}><div><h3 className="font-black text-slate-950 dark:text-white"><Search aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Faktor Perubahan Penjualan · {growthView==="mom"?"Last Month":"Last Year"}</h3><p className={`text-xs mt-1 ${textMuted}`}>Kontributor kenaikan dan penurunan berdasarkan selisih sales dan qty. Ini indikasi dari transaksi, bukan bukti penyebab seperti stok atau traffic.</p></div>
      {categories.slice(1).map(cat=>{const a=sum(nowRows.filter(t=>categoryOf(t)===cat)),b=growthView==="mom"?sum(priorRows.filter(t=>categoryOf(t)===cat)):lyTotal(cat);const opened=growthCauseCategory===cat;const rows=opened&&available?causeRows(cat):[];const up=rows.filter(r=>r.delta>0).sort((x,y)=>y.delta-x.delta);const down=rows.filter(r=>r.delta<0).sort((x,y)=>x.delta-y.delta);return <div key={cat} className={`rounded-xl border border-slate-500/20 p-3 ${innerBg}`}><button type="button" className="w-full flex items-center justify-between gap-2 text-left" onClick={()=>{setGrowthCauseCategory(opened?null:cat);setGrowthCauseDimension("brand");setGrowthCauseMore(false)}}><div><p className="font-black text-sm text-slate-950 dark:text-white">{cat}</p><p className={`text-xs ${textMuted}`}>{available?(a>=b?"Naik ":"Turun ")+money(Math.abs(a-b))+" · "+pctText(a,b):"Data pembanding belum tersedia"}</p></div><span className="text-xs font-black text-sky-600">{opened?"Tutup −":"Analisa +"}</span></button>{opened&&available&&<div className="mt-3 border-t border-slate-500/20 pt-3 space-y-3"><div className="flex gap-1 bg-slate-500/10 rounded-xl p-1">{(["brand","product",...(growthView==="mom"?["staff" as const]:[])] as ("brand"|"product"|"staff")[]).map(dim=><button type="button" key={dim} onClick={()=>{setGrowthCauseDimension(dim);setGrowthCauseMore(false)}} className={`flex-1 rounded-lg py-2 text-xs font-bold ${growthCauseDimension===dim?"bg-blue-600 text-white":"text-slate-700 dark:text-slate-200"}`}>{dim==="brand"?"Brand / Provider":dim==="product"?"Produk":"Staff"}</button>)}</div><div className="grid md:grid-cols-2 gap-3">{[{title:"Kontributor Kenaikan",items:up,color:"text-emerald-600"},{title:"Kontributor Penurunan",items:down,color:"text-rose-600"}].map(section=><div key={section.title} className="rounded-xl border border-slate-500/15 p-3"><h4 className={`text-xs font-black ${section.color}`}>{section.title}</h4>{section.items.length===0?<p className={`text-xs mt-2 ${textMuted}`}>Tidak ada selisih pada kelompok ini.</p>:section.items.slice(0,growthCauseMore?undefined:4).map(row=><div key={row.name} className="flex flex-wrap justify-between gap-2 py-2 border-b border-slate-500/10"><div className="min-w-0"><p className="text-xs font-semibold text-slate-950 dark:text-white break-words">{growthCauseDimension==="brand"&&androidIdentity(row.name)?<AndroidBrandLabel brand={row.name} size={22}/>:row.name}</p><p className={`text-[11px] ${textMuted}`}>Qty {row.qtyPrevious} → {row.qtyCurrent} · {money(row.previous)} → {money(row.current)}</p></div><p className={`text-xs font-black shrink-0 ${section.color}`}>{row.delta>0?"+":""}{money(row.delta)}</p></div>)}</div>)}</div>{rows.length>8&&<button type="button" onClick={()=>setGrowthCauseMore(!growthCauseMore)} className="w-full rounded-xl bg-slate-500/10 py-2 text-xs font-bold text-sky-600">{growthCauseMore?"Show Less":"Show More"}</button>}<p className={`text-[11px] ${textMuted}`}>Perubahan bersih {money(a-b)}. {growthView==="yoy"?"Data Last Year tidak menyediakan staff; analisis berdasarkan brand dan produk.":"Pilih Staff untuk melihat kontribusi tiap sales."} Cek ketersediaan stok, promosi, dan traffic sebelum menyimpulkan penyebab operasional.</p></div>}</div>})}</div>
      {growthView==="yoy"&&lastYearState==="ready"&&<div className={card}><h3 className="font-black text-slate-950 dark:text-white">Data Quality · Last Year</h3><p className={`text-xs mt-2 ${textMuted}`}>Unmapped: {money(lyTotal("Unmapped"))} · Seluruh nilai tetap dihitung dalam total store. Periksa klasifikasi brand yang belum terpetakan.</p></div>}
      {growthView==="mom"&&<div className={card+" space-y-3"}><div className="flex flex-wrap justify-between gap-2 items-center"><div><h3 className="font-black text-slate-950 dark:text-white"><Trophy aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Staff Growth Ranking</h3><p className={`text-xs ${textMuted}`}>Per staff · kategori dapat difilter · klik Show More</p></div><select aria-label="Urutkan ranking" value={growthRank} onChange={e=>setGrowthRank(e.target.value as "growth"|"decline"|"contribution")} className="rounded-xl border p-2 text-xs bg-white text-slate-900 dark:bg-slate-800 dark:text-white"><option value="growth">Growth Tertinggi</option><option value="decline">Penurunan Terbesar</option><option value="contribution">Sales Value</option></select></div>
      {staffData.slice(0,growthShowAll?undefined:6).map((st,i)=><div key={st.id} className={`rounded-xl border p-3 ${innerBg}`}><div className="flex justify-between gap-3"><div><p className="font-black text-sm text-slate-950 dark:text-white">#{i+1} · {st.name}</p><p className={`text-xs ${textMuted}`}>{money(st.previous)} → {money(st.current)}</p></div><div className="text-right"><p className="font-black text-sm text-sky-600">{pctText(st.current,st.previous)}</p><button type="button" className="text-xs text-sky-600 font-bold" onClick={()=>setGrowthExpanded(growthExpanded===st.id?null:st.id)}>{growthExpanded===st.id?"Show Less":"Show More"}</button></div></div>{growthExpanded===st.id&&details(st.id,st.curr,st.prev)}</div>)}
      {staffData.length>6&&<button type="button" onClick={()=>setGrowthShowAll(!growthShowAll)} className="w-full rounded-xl bg-slate-500/10 py-3 text-sm font-bold text-sky-600">{growthShowAll?"Show Less":"Show All Staff ("+staffData.length+")"}</button>}
      <div className="rounded-xl bg-blue-500/10 p-3 text-xs text-slate-700 dark:text-slate-200">Insight: {staffData.filter(x=>x.growth!==null&&x.growth<0).length} staff mengalami penurunan pada kategori terpilih. Evaluasi traffic, jadwal, ketersediaan stok, dan peluang cross-sell sebelum coaching.</div></div>}
      <p className={`text-xs ${textMuted}`}>Growth = (Current − Comparison) ÷ Comparison × 100%. Jika pembanding nol, ditampilkan N/A. Perbandingan YoY selalu MTD tanggal setara.</p>
    </div>;
  };

  if (isLoggedIn && showWelcome) {
    return (
      <div role="status" aria-live="polite" className={`relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-5 font-sans ${isDark ? "bg-[#030e27] text-white" : "bg-[#f6f9ff] text-slate-950"}`}>
        <div aria-hidden="true" className={`absolute h-80 w-80 animate-pulse rounded-full blur-3xl ${isDark ? "bg-blue-600/25" : "bg-sky-300/40"}`} />
        <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center motion-safe:animate-[fadeIn_.5s_ease-out]">
          <div className="mb-7 flex h-24 w-24 items-center justify-center rounded-[28px] bg-white p-3 shadow-2xl shadow-blue-500/15 motion-safe:animate-bounce">
            <img src="/apple-touch-icon.png" alt="Digiplus" className="h-full w-full object-contain" />
          </div>
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-3xl font-bold text-white shadow-lg shadow-emerald-500/25"><CircleCheck size={30} aria-hidden="true"/></div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-sky-500 dark:text-sky-400">Login Berhasil</p>
          <h1 className="max-w-full break-words text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome Back,</h1>
          <h2 className="mt-2 max-w-full break-words text-2xl font-bold text-blue-600 dark:text-sky-400 sm:text-3xl">{currentSalesName} <Hand aria-hidden="true" size={24} className="inline-block align-middle" /></h2>
          <p className={`mt-5 text-sm ${isDark ? "text-slate-300" : "text-slate-500"}`}>Ready to achieve more today?</p>
          <div className="mt-8 h-1 w-44 overflow-hidden rounded-full bg-slate-300/40"><div className="h-full w-full origin-left animate-[pulse_1s_ease-in-out_infinite] rounded-full bg-blue-500" /></div>
          <button type="button" onClick={()=>setShowWelcome(false)} className="mt-6 text-xs font-semibold text-slate-500 underline underline-offset-4 dark:text-slate-400">Lewati animasi</button>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className={`dg-retail-login relative min-h-[100dvh] overflow-hidden font-sans antialiased transition-colors duration-500 ${isDark?"bg-[#06142c] text-white":"bg-[#f3f7ff] text-slate-950"}`}>
        <style>{`
          @keyframes dgFloat {0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-19px) rotate(-1deg)}}
          @keyframes dgFloatAlt {0%,100%{transform:translateY(0) rotate(7deg)}50%{transform:translateY(15px) rotate(4deg)}}
          @keyframes dgOrbit {from{transform:rotate(0)}to{transform:rotate(360deg)}}
          @keyframes dgEnter {from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
          .dg-retail-login .dg-float{animation:dgFloat 5.5s ease-in-out infinite}
          .dg-retail-login .dg-float-alt{animation:dgFloatAlt 6.5s ease-in-out infinite}
          .dg-retail-login .dg-enter{animation:dgEnter .85s ease-out both}
          .dg-retail-login .dg-orbit{animation:dgOrbit 24s linear infinite}
          @keyframes dgGlow {0%,100%{opacity:.42;transform:translate3d(0,0,0) scale(1)}50%{opacity:.72;transform:translate3d(-12px,10px,0) scale(1.08)}}
          @keyframes dgSoftReveal {from{opacity:0;transform:translate3d(0,16px,0) scale(.985)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}
          .dg-retail-login .dg-glow{animation:dgGlow 11s ease-in-out infinite}
          .dg-retail-login .dg-login-card{animation:dgSoftReveal .75s cubic-bezier(.2,.8,.2,1) .15s both}
          .dg-retail-login .dg-login-brand{animation:dgSoftReveal .7s cubic-bezier(.2,.8,.2,1) .05s both}
          .dg-retail-login .dg-brand-tile{transition:transform .3s ease,background-color .3s ease,border-color .3s ease}
          .dg-retail-login .dg-brand-tile:hover{transform:translateY(-4px);background-color:rgba(255,255,255,.12);border-color:rgba(255,255,255,.35)}
          .dg-retail-login .dg-login-button{transition:transform .2s ease,box-shadow .25s ease,filter .25s ease}
          .dg-retail-login .dg-login-button:hover{transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 14px 30px rgba(30,64,175,.23)}
          .dg-retail-login .dg-login-button:active{transform:translateY(0) scale(.985)}
          @media(max-width:639px){.dg-retail-login .dg-glow{animation:none}.dg-retail-login .dg-brand-tile:hover{transform:none}}

          @media(prefers-reduced-motion:reduce){.dg-retail-login .dg-float,.dg-retail-login .dg-float-alt,.dg-retail-login .dg-enter,.dg-retail-login .dg-orbit,.dg-retail-login .dg-glow,.dg-retail-login .dg-login-card,.dg-retail-login .dg-login-brand{animation:none!important}.dg-retail-login .dg-brand-tile,.dg-retail-login .dg-login-button{transition:none!important;transform:none!important}}
        `}</style>
        <div className="relative mx-auto grid min-h-[100dvh] max-w-[1500px] grid-cols-1 lg:grid-cols-[1.12fr_.88fr]">
          <section className="relative isolate hidden overflow-hidden bg-gradient-to-br from-[#07152e] via-[#163e7e] to-[#83b8fa] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
            <div aria-hidden="true" className="dg-glow pointer-events-none absolute -right-32 top-1/4 h-[28rem] w-[28rem] rounded-full bg-sky-300/25 blur-3xl"/>
            <div className="dg-enter relative z-10"><p className="text-xs font-bold uppercase tracking-[.3em] text-blue-100">Digiplus Grand Indonesia · QF01</p><h1 className="mt-7 max-w-xl text-4xl font-black leading-[1.08] tracking-tight xl:text-6xl">Multibrand<br/>Retail Experience.</h1><p className="mt-5 text-sm text-blue-100">Apple Devices · Android Devices · Accessories · Services</p></div>
            <div aria-label="Brand multibrand Digiplus" className="relative mx-auto flex min-h-[270px] w-full max-w-[580px] items-center justify-center py-8"><div className="relative z-10 grid w-full grid-cols-4 gap-3 sm:gap-4">{["Apple","Samsung","Xiaomi","OPPO","Huawei","Infinix","Motorola"].map((name,index)=><div key={name} className="dg-brand-tile dg-enter flex h-20 items-center justify-center rounded-2xl border border-white/15 bg-white/[.045] px-3 backdrop-blur-sm" style={{animationDelay:(index*.09)+"s"}}><RetailBrandLogo brand={name} size={name==="Apple"?31:45} light/></div>)}</div></div>
            <p className="relative z-10 text-center text-xs tracking-widest text-white/60">APPLE · SAMSUNG · XIAOMI · OPPO · HUAWEI · INFINIX · MOTOROLA</p>
          </section>
          <section className="relative flex min-h-[100dvh] items-center justify-center px-4 py-10 sm:px-8 lg:px-12">
            <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl"/>
            <div className="relative w-full min-w-0 max-w-[450px]">
              <div className="dg-login-brand mb-7 flex items-center justify-center gap-3"><div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white p-2 shadow-lg"><img src="/apple-touch-icon.png" alt="Logo Digiplus" className="h-full w-full object-contain"/></div><div><p className="text-xl font-black tracking-tight">DIGIPLUS</p><p className="text-[10px] font-semibold uppercase tracking-[.22em] text-sky-600 dark:text-sky-300">Grand Indonesia · QF01</p></div></div>
              <div className={`dg-login-card min-w-0 rounded-[28px] border p-4 shadow-2xl sm:rounded-[32px] sm:p-9 ${isDark?"border-sky-300/20 bg-[#0d2345]/90 shadow-black/30":"border-white bg-white/95 shadow-blue-950/10"}`}>
                <p className="mb-2 text-xs font-bold uppercase tracking-[.22em] text-blue-600 dark:text-sky-400">Multibrand retail workspace</p>
                <h2 className="text-3xl font-black tracking-tight">Welcome back.</h2>
                <p className={`mb-7 mt-2 text-sm ${isDark?"text-slate-300":"text-slate-500"}`}>Masuk untuk mengakses dashboard penjualan dan aktivitas toko.</p>
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label htmlFor="login-sales-id" className="mb-2 block text-sm font-semibold">Sales ID / NIK Karyawan</label>
                <input id="login-sales-id" type="text" inputMode="numeric" autoComplete="username" required value={salesIdInput} onChange={(e)=>setSalesIdInput(e.target.value)} placeholder="Masukkan Sales ID" className={`w-full rounded-2xl border px-4 py-3.5 text-base font-medium outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 ${isDark ? "border-slate-600 bg-slate-800/80 text-white placeholder:text-slate-400" : "border-slate-200 bg-slate-50 text-slate-950 placeholder:text-slate-400"}`} />
              </div>
              <div>
                <label htmlFor="login-password" className="mb-2 block text-sm font-semibold">Kata Sandi</label>
                <div className="relative">
                  <input id="login-password" type={showLoginPassword ? "text" : "password"} autoComplete="current-password" required value={passwordInput} onChange={(e)=>setPasswordInput(e.target.value)} placeholder="Masukkan kata sandi" className={`w-full rounded-2xl border px-4 py-3.5 pr-20 text-base font-medium outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 ${isDark ? "border-slate-600 bg-slate-800/80 text-white placeholder:text-slate-400" : "border-slate-200 bg-slate-50 text-slate-950 placeholder:text-slate-400"}`} />
                  <button type="button" onClick={()=>setShowLoginPassword(v=>!v)} aria-label={showLoginPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className={`absolute inset-y-0 right-3 my-auto rounded-lg px-2 text-xs font-bold ${isDark ? "text-sky-300 hover:text-white" : "text-blue-700 hover:text-blue-900"}`}>{showLoginPassword ? "Sembunyikan" : "Lihat"}</button>
                </div>
              </div>
              {loginErr && <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-600 dark:text-red-300">{loginErr}</p>}
              <button type="submit" className="dg-login-button flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-blue-700/20 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.99]">Masuk Dashboard <span aria-hidden="true">→</span></button>
            </form>
                <div className="mt-7 flex items-center justify-center gap-2 border-t border-slate-400/20 pt-5 text-[11px] text-slate-500 dark:text-slate-300"><span><ShieldCheck aria-hidden="true" size={20} className="inline-block shrink-0" /></span><span>Secure Staff Access · QF01</span></div>
              </div>
              <div className="mt-5 grid grid-cols-4 gap-1.5 lg:hidden">{["Apple","Samsung","Xiaomi","OPPO","Huawei","Infinix","Motorola"].map((name,index)=><div key={name} className="dg-brand-tile dg-enter flex h-12 min-w-0 overflow-hidden items-center justify-center rounded-xl border border-sky-400/15 bg-sky-500/5 px-1" style={{animationDelay:(index*.07)+"s"}}><RetailBrandLogo brand={name} size={23}/></div>)}</div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex ${bgMain} ${isDark ? "text-slate-100" : "text-slate-900"} font-sans antialiased overflow-x-hidden w-full max-w-full relative`}>
      
      <style>{`
        /* Unified responsive typography: section titles grow, captions/table labels stay compact. */
        .dg-main[data-density="Comfortable"] { font-size: 15px; }
        .dg-main[data-density="Large"] { font-size: 17px; }
        .dg-main[data-density="Comfortable"] .text-xs { font-size: 13px; line-height: 1.4; }
        .dg-main[data-density="Comfortable"] .text-sm { font-size: 15px; line-height: 1.45; }
        .dg-main[data-density="Large"] .text-xs { font-size: 14px; line-height: 1.45; }
        .dg-main[data-density="Large"] .text-sm { font-size: 16px; line-height: 1.45; }
        .dg-main:not([data-density="Compact"]) .dg-matrix td { padding: 10px 8px; overflow-wrap: anywhere; }
        .dg-main:not([data-density="Compact"]) .dg-matrix .dg-progress-pct { font-size: 18px; font-weight: 700; }
        .dg-main:not([data-density="Compact"]) .dg-matrix .dg-actual { font-size: 15px; }
        @media(max-width:1023px){ .dg-main:not([data-density="Compact"]) .dg-matrix .dg-progress-pct { font-size: 20px; } .dg-main:not([data-density="Compact"]) .dg-matrix summary { min-height:44px; } }
        .dg-main h1 { font-size: clamp(1.5rem, 3.3vw, 2rem) !important; line-height: 1.25; letter-spacing: -.02em; }
        .dg-main h2 { font-size: clamp(1.28rem, 2.5vw, 1.65rem) !important; line-height: 1.3; letter-spacing: -.015em; }
        .dg-main h3 { font-size: clamp(1.07rem, 1.8vw, 1.25rem) !important; line-height: 1.35; }
        .dg-main h4 { font-size: clamp(.98rem, 1.5vw, 1.12rem) !important; line-height: 1.4; }
        .dg-main h1, .dg-main h2, .dg-main h3, .dg-main h4 { overflow-wrap: anywhere; }
        @media (max-width: 639px) {
          .dg-main h1 { font-size: 1.45rem !important; }
          .dg-main h2 { font-size: 1.3rem !important; }
          .dg-main h3 { font-size: 1.1rem !important; }
          .dg-main h4 { font-size: 1rem !important; }
        }
        /* Intentionally do not alter captions, descriptive text, table headers or numerical KPI values. */
        @media (hover: hover) and (pointer: fine) and (min-width: 1024px) {
          .dg-nav-item:hover { transform: translateX(5px) scale(1.025); box-shadow: 0 5px 18px rgba(14, 165, 233, .10); }
        }
        .dg-nav-item { transform-origin: left center; will-change: transform; }
        .dg-main .dg-scroll-reveal.dg-revealed { animation: dg-reveal .42s cubic-bezier(.2,.75,.3,1) both; }
        @keyframes dg-reveal { from { opacity: .72; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @media (prefers-reduced-motion: reduce) {
          .dg-nav-item, .dg-main *, [aria-label="Navigasi mobile Digiplus GI"] { animation: none !important; transition-duration: .01ms !important; }
        }
      `}</style>
      {/* 1. SIDEBAR DESKTOP */}
      <aside
        className={`hidden lg:flex flex-col justify-between ${desktopCollapsed?"w-[72px]":"w-[232px]"} h-screen sticky top-0 shrink-0 border-r backdrop-blur-2xl z-30 transition-all ${glassSidebar}`}
      >
        <div className={"flex flex-col h-full overflow-hidden "+(desktopCollapsed?"p-2":"p-4")}><button type="button" title={desktopCollapsed?"Expand sidebar":"Collapse sidebar"} aria-label="Toggle desktop sidebar" aria-expanded={!desktopCollapsed} onClick={()=>setDesktopCollapsed(!desktopCollapsed)} className="mb-3 rounded-lg border border-slate-400/30 p-2 text-sm">{desktopCollapsed?"»":"« Collapse sidebar"}</button>
          <div className={"flex items-center gap-3 pb-5 border-b border-inherit "+(desktopCollapsed?"hidden":"")}>
            <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200/80 dark:border-white/10 flex items-center justify-center overflow-hidden shadow-sm"><img src="/apple-touch-icon.png" alt="Logo Digiplus" className="h-full w-full object-contain p-1"/></div>
            <div>
              <h1 className="font-black text-sm tracking-wider leading-none text-slate-950 dark:text-white">DIGIPLUS</h1>
              <p className="text-[11px] text-sky-600 dark:text-sky-400 font-black mt-1">GRAND INDONESIA</p>
            </div>
          </div>

          <div className={`mt-4 p-3 rounded-2xl border ${innerBg} ${desktopCollapsed?"hidden":"flex"} items-center justify-between shadow-sm`}>
            <div className="overflow-hidden">
              <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold uppercase tracking-wider truncate">Masuk sebagai</span>
              <span className="text-xs font-black block truncate text-slate-950 dark:text-white">{currentSalesName}</span>
              <span className="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400">{currentSalesRole === "Admin" ? "Store Leader · Admin" : currentSalesRole}</span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20 shrink-0 ml-2"></span>
          </div>

          <nav className="mt-5 space-y-1.5 overflow-y-auto flex-1 pr-1 custom-scrollbar">
            {navGroups.map(group => (
              <div key={group} className="mb-2">
                <button type="button" aria-expanded={!collapsedNavGroups.includes(group)} onClick={() => toggleNavGroup(group)} className={navGroupButtonClass}>
                  <span className={desktopCollapsed?"hidden":""}>{group}</span><ChevronDown size={14} className={`transition-transform duration-200 ${collapsedNavGroups.includes(group) ? "-rotate-90" : ""}`}/>
                </button>
                {!collapsedNavGroups.includes(group) && <div className="space-y-0.5">
                  {navGroupItems(group).map(item => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return <button key={item.id} type="button" title={item.label} aria-current={active ? "page" : undefined} onClick={() => {if(item.id==="upload-sales-raw"){if(currentSalesRole==="Admin")setUploadModalOpen(true);}else setActiveTab(item.id as MenuTab);}} className={navItemClass(active,false)}>
                      <Icon size={19} strokeWidth={1.8} className="shrink-0"/><span className={desktopCollapsed?"hidden":"truncate flex-1"}>{item.label}</span>
                      {active && <span className="h-4 w-[3px] rounded-full bg-sky-600 dark:bg-sky-400"/>}
                    </button>;
                  })}
                </div>}
              </div>
            ))}

            <div className="pt-2">
              <button
                onClick={() => setPptxConfigOpen(true)}
                disabled={isExportingPptx}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-sky-500/20 to-blue-500/20 hover:from-sky-500/30 hover:to-blue-500/30 border border-sky-500/40 text-sky-700 dark:text-sky-400 font-black text-xs shadow-md transition active:scale-95"
              >
                <Presentation size={16} aria-hidden="true"/>
                <span className="truncate font-black">{isExportingPptx ? "Membuat Slide..." : "Export ke Slide PPTX"}</span>
              </button>
            </div>


          </nav>

          <div className="pt-4 border-t border-inherit space-y-2 shrink-0">
            <button
              onClick={toggleTheme}
              className={`w-full py-2 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition ${
                isDark ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-slate-200/80 border-slate-300 hover:bg-slate-300/80 text-slate-950"
              }`}
            >
              <span><span className="inline-flex items-center gap-2">{isDark?<Sun size={16}/>:<Moon size={16}/>} {isDark?"Light Mode":"Dark Mode"}</span></span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 border border-rose-500/20 text-xs font-black flex items-center justify-center gap-2 transition"
            >
              <span className="inline-flex items-center gap-2"><LogOut size={16}/> Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* 2. MOBILE NAVIGATION — premium Digiplus drawer, existing menu groups and permissions retained */}
      {mobileDrawerOpen && <div onClick={() => setMobileDrawerOpen(false)} className="lg:hidden fixed inset-0 bg-slate-950/45 backdrop-blur-[5px] z-50 print:hidden" />}
      <aside
        aria-label="Navigasi mobile Digiplus GI"
        aria-hidden={!mobileDrawerOpen}
        className={`lg:hidden fixed left-2 top-[max(8px,env(safe-area-inset-top))] bottom-[max(8px,env(safe-area-inset-bottom))] w-[min(350px,calc(100vw-24px))] z-50 transform transition-transform duration-300 ease-out flex flex-col overflow-hidden rounded-[28px] shadow-2xl border backdrop-blur-[32px] motion-reduce:transition-none print:hidden ${isDark ? "bg-gradient-to-br from-[#35465d]/95 via-[#172130]/95 to-[#293443]/95 text-white border-white/20" : "bg-gradient-to-br from-white/95 via-[#e3e8ef]/95 to-[#c7d1df]/95 text-slate-950 border-white/90"} ${mobileDrawerOpen ? "translate-x-0" : "-translate-x-[110%] invisible pointer-events-none"}`}
        style={{WebkitBackdropFilter:"blur(32px)",backdropFilter:"blur(32px)"}}
      >
        <div className="shrink-0 px-4 pt-4 pb-3">
          <div className="flex items-center gap-3 min-h-[64px] rounded-2xl p-2 border border-white/70 dark:border-white/15 bg-white/50 dark:bg-white/5 shadow-sm">
            <div className="h-14 w-14 shrink-0 rounded-2xl bg-white border border-slate-200/80 dark:border-white/10 shadow-sm flex items-center justify-center overflow-hidden">
              <img src="/apple-touch-icon.png" alt="Logo Digiplus" className="w-full h-full object-contain p-1"/>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-[14px] tracking-tight leading-5">DIGIPLUS GI</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-300 leading-5 truncate"><span className="text-sky-600 dark:text-sky-400 font-bold">QF01</span> · {currentSalesName || "Staff"}</p>
            </div>
            <button type="button" aria-label="Tutup menu" onClick={()=>setMobileDrawerOpen(false)} className="h-9 w-9 shrink-0 rounded-full bg-white/60 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-white active:scale-95"><span className="text-xl leading-none">×</span></button>
          </div>
        </div>
        <div className="mx-4 mb-3 flex items-center gap-2 rounded-2xl border border-white/80 dark:border-white/15 bg-white/60 dark:bg-white/10 px-3 py-2"><Search size={17} className="shrink-0 text-slate-500 dark:text-slate-300"/><input aria-label="Cari menu" placeholder="Cari menu..." value={mobileMenuSearch} onChange={e=>setMobileMenuSearch(e.target.value)} className="w-full min-w-0 bg-transparent outline-none text-base placeholder:text-slate-500 dark:placeholder:text-slate-400"/>{mobileMenuSearch&&<button type="button" aria-label="Hapus pencarian" onClick={()=>setMobileMenuSearch("")}>×</button>}</div>
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 pb-3 custom-scrollbar" aria-label="Menu utama">
          {navGroups.filter(group=>navGroupItems(group).some(item=>item.label.toLowerCase().includes(mobileMenuSearch.trim().toLowerCase()))).map(group => (
            <div key={group} className="mb-2 rounded-2xl border border-white/80 dark:border-white/10 bg-white/45 dark:bg-white/5 p-1.5">
              <button type="button" aria-expanded={(!collapsedNavGroups.includes(group)||!!mobileMenuSearch.trim())} onClick={()=>toggleNavGroup(group)} className="w-full flex items-center justify-between px-3 py-2 text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400 dark:text-slate-400">
                <span className="flex items-center gap-2">{group==="Dashboard"?<LayoutDashboard size={16}/>:group==="Operations"?<Layers size={16}/>:<ListChecks size={16}/>} {group}</span><ChevronDown size={14} className={`transition-transform duration-200 ${!collapsedNavGroups.includes(group)||mobileMenuSearch.trim()?"":"-rotate-90"}`}/>
              </button>
              {(!collapsedNavGroups.includes(group)||!!mobileMenuSearch.trim()) && <div className="space-y-1">
                {navGroupItems(group).filter(item=>item.label.toLowerCase().includes(mobileMenuSearch.trim().toLowerCase())).map(item=>{
                  const Icon=item.icon;const active=activeTab===item.id;
                  return <button key={item.id} type="button" aria-current={active?"page":undefined} onClick={()=>{if(item.id==="upload-sales-raw"){if(currentSalesRole==="Admin")setUploadModalOpen(true);}else setActiveTab(item.id as MenuTab);setMobileDrawerOpen(false)}} className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors duration-200 active:scale-[0.99] ${active?"bg-[#d3dfef] text-[#263c5a] dark:bg-[#344c6d] dark:text-white shadow-sm font-bold":"text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 font-medium"}`}>
                    <span className={`shrink-0 rounded-lg p-2 border border-white/60 dark:border-white/10 ${active?"bg-[#344e71] text-white dark:bg-[#5b7597]":"bg-[#e5ebf3] text-[#536b8c] dark:bg-[#2a3648] dark:text-[#a8bfd9]"}`}><Icon size={18} strokeWidth={1.8}/></span><span className="flex-1 min-w-0 break-words">{item.label}</span>{active&&<ChevronDown size={15} className="-rotate-90 shrink-0"/>}
                  </button>
                })}
              </div>}
            </div>
          ))}
        </nav>
        <div className="shrink-0 mx-3 mb-3 p-2.5 rounded-2xl border border-white/80 dark:border-white/15 bg-white/60 dark:bg-white/10 shadow-lg space-y-2">
          {currentSalesRole==="Admin"&&<button type="button" onClick={()=>{setMobileDrawerOpen(false);setUploadModalOpen(true)}} className="w-full min-h-[44px] rounded-xl border border-sky-300/80 dark:border-sky-500/40 bg-white/85 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 shadow-sm flex items-center justify-center gap-2 text-sm font-semibold"><Receipt size={18}/> Upload Sales RAW</button>}
          <button type="button" onClick={()=>{setMobileDrawerOpen(false);setPptxConfigOpen(true)}} disabled={isExportingPptx} className="w-full min-h-[44px] rounded-xl bg-gradient-to-b from-[#647c9d] to-[#263c5a] text-white shadow-md flex items-center justify-center gap-2 text-sm font-semibold disabled:opacity-60"><Presentation size={17}/>{isExportingPptx?"Membuat Slide...":"Export PPTX"}</button>
          <div className="flex gap-2">
            <button type="button" onClick={toggleTheme} className="flex-1 min-h-[42px] rounded-xl bg-white/60 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center justify-center gap-2">{isDark?<Sun size={16}/>:<Moon size={16}/>} {isDark?"Light":"Dark"}</button>
            <button type="button" onClick={handleLogout} className="flex-1 min-h-[42px] rounded-xl bg-white/60 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center justify-center gap-2"><LogOut size={16}/> Keluar</button>
          </div>
        </div>
      </aside>

      {/* 3. KONTEN UTAMA */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className={`lg:hidden flex items-center justify-between gap-2 px-3 py-2 min-h-[56px] border-b backdrop-blur-xl sticky top-0 z-30 print:hidden ${glassSidebar}`}>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="h-10 w-10 shrink-0 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-400/20 flex items-center justify-center active:scale-95 transition"
              aria-label="Buka Menu"
            >
              <span className="text-lg leading-none">☰</span>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 shrink-0 rounded-xl bg-white border border-slate-200/80 dark:border-white/10 flex items-center justify-center overflow-hidden shadow-sm"><img src="/apple-touch-icon.png" alt="Logo Digiplus" className="h-full w-full object-contain p-0.5"/></div>
              <div className="min-w-0">
                <h2 className="text-xs font-black leading-none text-slate-900 dark:text-white">DIGIPLUS GI</h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] text-sky-600 dark:text-sky-400 font-bold truncate max-w-[150px]">
                    {currentSalesName || "Staff"}
                  </span>
                  <span className="hidden sm:inline text-[9px] text-emerald-400 font-mono font-bold">
                    • {currentTime}
                  </span>
                </div>
                <span className="hidden sm:block text-[9px] text-slate-400 font-mono mt-0.5">
                  {todayFormatted}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <div className="min-w-0 text-right" aria-label={`Actual Sales ${formatIDR(overviewStats.actual)}`}>
              <div className="text-[9px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">ACTUAL</div>
              <div className="text-[12px] font-extrabold whitespace-nowrap tabular-nums text-slate-900 dark:text-white">{(() => { const n = Number(overviewStats.actual) || 0; return n >= 1e9 ? `Rp${(n/1e9).toLocaleString("id-ID",{maximumFractionDigits:2})} M` : n >= 1e6 ? `Rp${(n/1e6).toLocaleString("id-ID",{maximumFractionDigits:1})} jt` : formatIDR(n); })()}</div>
            </div>
            <button
              onClick={handleRefresh}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 border border-slate-700 active:scale-95 transition text-xs flex items-center gap-1 font-bold"
              title="Sync Live Data"
            >
              <RefreshCw size={16} aria-hidden="true"/>
            </button>
          </div>
        </header>
        
        <main data-density={displayDensity} className="dg-main px-2 sm:px-4 lg:px-5 pt-3 lg:pt-5 w-full max-w-none min-w-0 flex-1 overflow-x-hidden pb-20 lg:pb-6"><div className="flex justify-end items-center gap-2 mb-3 print:hidden"><label htmlFor="dg-density" className="text-sm">Display</label><select id="dg-density" value={displayDensity} onChange={e=>setDisplayDensity(e.target.value)} className="rounded-lg border border-slate-400/30 bg-white dark:bg-slate-900 px-3 py-2 text-sm">{["Compact","Comfortable","Large"].map(v=><option key={v}>{v}</option>)}</select></div>
          <header className="mb-3 sm:mb-6 border-b border-inherit pb-3 sm:pb-5 print:hidden">
            <div className="flex flex-wrap justify-between items-center gap-2 sm:gap-4 mb-2 sm:mb-4">
              <div>
                <div className={`hidden sm:flex text-xl sm:text-2xl font-black ${accentText} items-center gap-2`}>
                  <span>Halo, {currentSalesName}</span>
                </div>

                <div className="hidden sm:flex flex-wrap items-center gap-2 mt-1.5">
                  <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-400/30 text-xs font-black flex items-center gap-1.5 shadow-sm">
                    <CalendarDays size={15} aria-hidden="true"/>
                    <span>{todayFormatted}</span>
                  </span>

                  <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-400/30 text-xs font-black font-mono flex items-center gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>{currentTime || "Memuat..."}</span>
                  </span>

                  <span className={`text-[11px] ${textMuted} font-semibold hidden md:inline ml-1`}>
                    • Toko: <strong>QF01 (Grand Indonesia)</strong>
                  </span>
                </div>

                <p className={`hidden sm:block text-[11px] ${textMuted} mt-1.5 font-semibold`}>
                  Live Feed: <code>DATABASE</code> (gid: 602901290) &amp; <code>BNPL DATABASE</code> (gid: 2697970)
                </p>
              </div>

              <div className="hidden sm:flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                <button
                  onClick={handleShareOverviewWhatsApp}
                  className="px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black transition flex items-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95"
                >
                  <Share2 size={16} aria-hidden="true"/>
                  <span className="hidden sm:inline">Share Report</span><span className="sm:hidden">Share</span>
                </button>

                <button
                  onClick={fetchLiveGoogleSheets}
                  disabled={isLoading}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-black transition flex items-center gap-1.5 ${innerBg} text-slate-950 dark:text-white`}
                >
                  <RefreshCw size={16} aria-hidden="true"/>
                  <span className="hidden sm:inline">{isLoading ? "Mengambil Data..." : "Sync Live"}</span><span className="sm:hidden">{isLoading ? "Sync..." : "Sync"}</span>
                </button>

                <span className={`px-2 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-black ${
                  isDark ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" : "bg-emerald-100 text-emerald-950 border-emerald-300"
                }`}>
                  Actual: {formatIDR(overviewStats.actual)}
                </span>
              </div>
            </div>

            {activeTab === "store-overview" && <div className="sm:hidden mb-3 rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#1c2433] p-3 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 mb-2.5">Quick Access</div>
              <div className="grid grid-cols-4 gap-2">
                {([{id:"accessories-scanner",label:"Scan Barcode",icon:ScanBarcode},{id:"price-center",label:"Price List",icon:Tags},{id:"stock-on-hand",label:"SOH",icon:Package},{id:"cheatsheet-promo",label:"Promo",icon:TicketPercent}] as const).map(item=><button key={item.id} type="button" onClick={()=>setActiveTab(item.id as MenuTab)} className="min-w-0 min-h-[76px] rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 flex flex-col items-center justify-center gap-2 px-1 active:scale-[0.97] transition-transform text-slate-800 dark:text-white"><item.icon size={22} strokeWidth={1.8} className="text-sky-600 dark:text-sky-300"/><span className="text-[11px] font-semibold text-center leading-tight">{item.label}</span></button>)}
              </div>
            </div>}
            <div className={`sm:hidden rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#1c2433] p-3.5 space-y-3 shadow-sm`}>
              <div role="group" aria-label="Pilih periode laporan" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 dark:bg-[#121a29] p-1">
                {(["daily","weekly","monthly"] as const).map(mode=><button key={mode} type="button" aria-pressed={periodType===mode} onClick={()=>setPeriodType(mode)} className={`min-h-[42px] rounded-lg text-[13px] font-semibold capitalize transition-all duration-200 ${periodType===mode?"bg-white text-blue-700 dark:bg-[#24405c] dark:text-sky-300 shadow-sm ring-1 ring-blue-100 dark:ring-sky-500/30":"text-slate-600 dark:text-slate-300"}`}>{mode}</button>)}
              </div>
              <div className="flex items-center gap-2.5 min-w-0 rounded-xl bg-slate-50 dark:bg-[#263244] px-3 py-2.5">
                <CalendarDays size={19} className="shrink-0 text-sky-600 dark:text-sky-300" strokeWidth={1.8}/>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] tracking-[0.12em] uppercase font-bold text-slate-500 dark:text-slate-400">Selected Period</p>
                  <div className="mt-0.5">
                    <select aria-label="Pilih bulan" value={selectedMonth} onChange={(e)=>{setSelectedMonth(e.target.value);setSelectedWeek("ALL");setDateManuallySelected(false);const month=e.target.value;const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];const idx=names.findIndex(n=>month.startsWith(n));if(idx>=0)setSelectedDate(month.slice(-4)+"-"+String(idx+1).padStart(2,"0")+"-01")}} className="w-full min-w-0 bg-transparent text-[13px] font-semibold text-slate-900 dark:text-white outline-none">
                      <option value="ALL">Semua Bulan</option>{availableMonths.map(m=><option key={m} value={m}>{m.replace(/(20\d{2})$/," $1")}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              {periodType==="weekly"&&<div className="flex items-center gap-2"><CalendarDays size={17} className="text-sky-500 shrink-0"/><select aria-label="Pilih minggu" value={selectedWeek} onChange={e=>setSelectedWeek(e.target.value)} className="min-w-0 flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"><option value="ALL">Semua Minggu</option>{AUTO_WEEKS.map(w=><option key={w.key} value={w.label}>{w.label} {w.range?`(${w.range})`:""}</option>)}</select></div>}
              {periodType==="daily"&&<div className="flex items-center gap-2"><CalendarDays size={17} className="text-sky-500 shrink-0"/><input aria-label="Pilih tanggal" type="date" value={selectedDate} onChange={e=>{setDateManuallySelected(true);setSelectedDate(e.target.value)}} className="min-w-0 flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"/></div>}
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400"><span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"/><span>{activeTransactions.length} data terfilter</span></div>
              {dataLoadError&&<div role="alert" className="text-xs text-red-600">Data Google Sheets gagal dimuat: {dataLoadError}</div>}
            </div>
            <div className="hidden sm:block">
            <div className={`p-2 sm:p-3 ${cardBg} border rounded-2xl flex flex-wrap items-center gap-2 sm:gap-3 justify-between text-xs font-bold`}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 bg-black/10 dark:bg-black/20 p-1 rounded-xl">
                  {(["daily", "weekly", "monthly"] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setPeriodType(mode)}
                      className={`px-3 py-1 rounded-lg text-xs font-black capitalize transition ${
                        periodType === mode ? activeTabBtn : "text-slate-800 dark:text-slate-200 hover:opacity-100"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                {(
                  <div className="flex items-center gap-2">
                    <span className="font-black text-slate-900 dark:text-slate-200"><CalendarDays aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Bulan:</span>
                    <select
                      value={selectedMonth}
                      onChange={(e) => { setSelectedMonth(e.target.value); setSelectedWeek("ALL"); setDateManuallySelected(false); const month=e.target.value; const names=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];const idx=names.findIndex(n=>month.startsWith(n));if(idx>=0)setSelectedDate(month.slice(-4)+"-"+String(idx+1).padStart(2,"0")+"-01"); }}
                      className={`${innerBg} border rounded-xl px-2.5 py-1 font-black focus:outline-none text-slate-950 dark:text-white`}
                    >
                      <option value="ALL">Semua Bulan</option>
                      {availableMonths.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                )}

                {dataLoadError && <div role="alert" className="w-full p-3 rounded-xl bg-red-50 border border-red-300 text-red-800 text-xs font-bold"><TriangleAlert aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Data Google Sheets gagal dimuat: {dataLoadError}. Periksa akses Google Sheets, lalu klik Sync Live.</div>}
                {periodType === "weekly" && (
                  <div className="flex items-center gap-2">
                    <span className="font-black text-slate-900 dark:text-slate-200"><ChartNoAxesColumnIncreasing aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Week:</span>
                    <select
                      value={selectedWeek}
                      onChange={(e) => setSelectedWeek(e.target.value)}
                      className={`${innerBg} border rounded-xl px-2.5 py-1 font-black focus:outline-none text-slate-950 dark:text-white`}
                    >
                      <option value="ALL">Semua Minggu</option>
                      {AUTO_WEEKS.map((w) => (
                        <option key={w.key} value={w.label}>
                          {w.label} {w.range ? `(${w.range})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {periodType === "daily" && (
                  <div className="flex items-center gap-2">
                    <span className="font-black text-slate-900 dark:text-slate-200"><CalendarDays aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Tanggal:</span>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => { setDateManuallySelected(true); setSelectedDate(e.target.value); }}
                      className={`${innerBg} border rounded-xl px-2.5 py-1 font-black focus:outline-none text-slate-950 dark:text-white`}
                    >
                    </input>
                  </div>
                )}
              </div>

              <div className={`text-[11px] ${accentText} font-black flex items-center gap-1.5`}>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Terfilter: {activeTransactions.length} Baris ({periodType.toUpperCase()} - {periodType === "daily" ? selectedDate : periodType === "weekly" ? selectedWeek : selectedMonth})</span>
              </div>
            </div>
            </div>
          </header>

          {isLoading ? (
            <div className="py-20 text-center text-sm font-black opacity-70 animate-pulse text-slate-950 dark:text-white">
              <Hourglass size={18} aria-hidden="true" className="inline-block mr-1"/> Mengambil dan mengkalkulasi data langsung dari Google Sheets...
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW STORE */}
              {activeTab === "access-log-v3" && currentSalesRole === "Admin" && <AccessLogV3 />}
              {activeTab === "blackbook" && currentSalesRole === "Admin" && <BlackbookManagement />}
              {activeTab === "spec-studio" && currentSalesRole === "Admin" && <React.Suspense fallback={<p>Memuat PDF…</p>}><SpecCardStudio role={currentSalesRole} isDark={isDark}/></React.Suspense>}
              {activeTab === "smart-issues" && currentSalesRole === "Admin" && <SmartIssueInbox role={currentSalesRole} isDark={isDark}/>}
              {activeTab === "staff-scorecard" && <StaffScorecard360 salesId={currentSalesId} salesName={currentSalesName} role={currentSalesRole} isDark={isDark} />}
              {activeTab === "access-log" && currentSalesRole === "Admin" && (
                <div className={cardBg + " p-5 rounded-3xl border space-y-4"}>
                  <h2 className="font-black text-lg text-slate-950 dark:text-white"><LockKeyhole aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Access Log — Riwayat Login</h2>
                  <p className="text-sm text-slate-700 dark:text-slate-300">Khusus admin. Masukkan password Access Log yang berbeda dari password login sales.</p>
                  <div className="flex flex-wrap gap-2">
                    <input type="password" placeholder="Password khusus Access Log" value={accessPassword} onChange={e=>setAccessPassword(e.target.value)} className="p-2 rounded-lg border bg-white text-slate-950 dark:bg-slate-800 dark:text-white" />
                    <button disabled={!accessPassword || accessLoading} onClick={()=>void loadAccessLog()} className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-bold disabled:opacity-50">{accessLoading ? "Memuat..." : "Buka / Refresh"}</button>
                  </div>
                  {accessError && <p className="text-rose-600 text-sm">{accessError}</p>}
                  <section className="space-y-3">
                    <h3 className="font-black text-slate-950 dark:text-white"><Trophy aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Ranking Aktivitas Staff</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">Ranking berdasarkan estimasi total durasi aktif dari heartbeat. Login hari ini dihitung menurut tanggal WIB.</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[["Staff Tercatat",accessRanking.length],["Login Hari Ini",accessRanking.reduce((n,x)=>n+x.loginsToday,0)],["Online",accessRanking.filter(x=>x.online).length]].map(([label,value])=><div key={label} className={`rounded-xl border p-3 ${innerBg}`}><p className="text-xs text-slate-600 dark:text-slate-300">{label}</p><p className="text-xl font-black text-slate-950 dark:text-white">{value}</p></div>)}
                    </div>
                    <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-xs text-slate-900 dark:text-slate-100">
                      <thead><tr>{["Rank","Sales ID","Nama Staff","Total Durasi Aktif","Login Hari Ini","Login Terakhir (WIB)","Status"].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead>
                      <tbody>{accessRanking.filter(x=>(x.id+" "+x.name).toLowerCase().includes(accessSearch.toLowerCase())).map((x,i)=><tr key={x.id} className="border-t border-slate-300 dark:border-slate-700">
                        <td className="p-2 font-black text-sky-600 dark:text-sky-400">#{i+1}</td><td className="p-2">{x.id}</td><td className="p-2 font-semibold">{x.name}</td><td className="p-2">{Math.floor(x.duration/3600)}j {Math.floor(x.duration%3600/60)}m</td><td className="p-2">{x.loginsToday}x</td><td className="p-2">{x.lastLogin?new Date(x.lastLogin).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"}):"Belum tercatat"}</td><td className="p-2">{<span className="inline-flex items-center gap-1"><Circle size={10} aria-hidden="true" className={x.online?"fill-emerald-500 text-emerald-500":"text-slate-400"}/>{x.online?"Online":"Offline"}</span>}</td>
                      </tr>)}</tbody>
                    </table>{accessRanking.length===0&&<p className="p-3 text-sm text-slate-500">Belum ada aktivitas staff yang tercatat.</p>}</div>
                  </section>
                  <div className="space-y-2">
                    <h3 className="font-black text-slate-950 dark:text-white"><Radio aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Staff Activity Monitor</h3>
                    <p className="text-xs text-slate-700 dark:text-slate-300">Estimasi durasi aktif berdasarkan heartbeat 60 detik saat tab terlihat dan tidak idle. Klik Refresh untuk memperbarui status.</p>
                    <div className="overflow-x-auto"><table className="w-full min-w-[550px] text-xs text-slate-900 dark:text-slate-100">
                      <thead><tr>{["Sales ID", "Nama Staff", "Durasi Aktif", "Terakhir Aktif (WIB)", "Status"].map(h => <th key={h} className="p-2 text-left">{h}</th>)}</tr></thead>
                      <tbody>{staffActivity.filter(item => (item.id + " " + item.name).toLowerCase().includes(accessSearch.toLowerCase())).map(item => <tr key={item.id} className="border-t border-slate-300 dark:border-slate-700">
                        <td className="p-2">{item.id}</td><td className="p-2">{item.name}</td>
                        <td className="p-2">{Math.floor(item.duration / 3600)}j {Math.floor(item.duration % 3600 / 60)}m</td>
                        <td className="p-2">{new Date(item.last).toLocaleString("id-ID", {timeZone:"Asia/Jakarta"})}</td>
                        <td className="p-2">{<span className="inline-flex items-center gap-1"><Circle size={10} aria-hidden="true" className={item.online?"fill-emerald-500 text-emerald-500":"text-slate-400"}/>{item.online?"Online":"Offline"}</span>}</td>
                      </tr>)}</tbody>
                    </table></div>
                  </div>
                  <input placeholder="Cari Sales ID / Nama" value={accessSearch} onChange={e=>setAccessSearch(e.target.value)} className="p-2 rounded-lg border bg-white text-slate-950 dark:bg-slate-800 dark:text-white" />
                  <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-xs text-slate-900 dark:text-slate-100">
                    <thead><tr>{["Tanggal","Waktu WIB","Sales ID","Nama Sales","Lokasi","Status Lokasi"].map(h=><th key={h} className="p-3 text-left">{h}</th>)}</tr></thead>
                    <tbody>{accessRows.filter(row=>row.slice(3,5).join(" ").toLowerCase().includes(accessSearch.toLowerCase())).map((row,i)=><tr key={i} className="border-t border-slate-300 dark:border-slate-700">{[row[1],row[2],row[3],row[4],row[5],row[6]].map((v,j)=><td key={j} className="p-3">{v || "—"}</td>)}</tr>)}</tbody>
                  </table></div>
                </div>
              )}
              {activeTab === "nirwana" && <NirwanaTracking staff={staffList} salesId={currentSalesId} salesName={currentSalesName} isDark={isDark}/>}
              {activeTab === "store-traffic" && <StoreTraffic transactions={transactions} isAdmin={currentSalesRole==="Admin"} salesId={currentSalesId} salesName={currentSalesName} isDark={isDark}/>}
              {(activeTab === "price-center" || activeTab === "stock-on-hand") && <PriceCenter transactions={transactions} historyReady={!dataLoadError} isAdmin={currentSalesRole==="Admin"} isDark={isDark} mode={activeTab==="stock-on-hand"?"soh":"price"} onNavigate={mode=>setActiveTab(mode==="soh"?"stock-on-hand":"price-center")}/>}
              {activeTab === "stock-intelligence" && <StockIntelligence isDark={isDark} transactions={transactions}/>}
              {activeTab === "cheatsheet-promo" && <CheatsheetPromo isDark={isDark} isAdmin={currentSalesRole==="Admin"||currentSalesRole==="PIC"}/>} 
              {activeTab === "accessories-scanner" && <AccessoriesScanner isDark={isDark}/>}
              {activeTab === "whiteboard" && (
                <div className={`space-y-4 dg-scroll-reveal rounded-3xl border p-4 shadow-xl lg:hidden ${cardBg}`}>
                  <header className="flex items-start justify-between gap-3">
                    <div><p className="text-[11px] font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">QF01 · Digiplus Grand Indonesia</p><h2 className="mt-1 text-2xl font-black text-slate-950 dark:text-white"><ChartNoAxesColumnIncreasing aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Whiteboard</h2><p className="text-xs text-slate-600 dark:text-slate-300">{whiteboard.monthLabel} · Bulan berjalan (WIB)</p></div>
                    <span className="rounded-xl bg-sky-100 px-3 py-2 text-xs font-bold text-sky-800 dark:bg-sky-950 dark:text-sky-200">Live MTD</span>
                  </header>
                  {!whiteboard.valid && <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">Target {whiteboard.monthLabel} belum tersedia. Achievement tetap ditampilkan tanpa perkiraan target.</p>}
                  <section className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                    <div className="mb-2 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"><span>Time Gone</span><span>{timeGoneStats.timeElapsedPct}%</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-300 dark:bg-slate-600"><div className="h-full rounded-full bg-blue-600" style={{width:`${whiteboard.day/whiteboard.days*100}%`}} /></div>
                  </section>
                  <div className="grid grid-cols-2 gap-3">
                    {[["Total Sales",whiteboard.actual,"total"],["Apple",whiteboard.apple,"apple"],["Android",whiteboard.android,"android"],["Accessories",whiteboard.accessories,"accessories"],["VAS",whiteboard.vas,"vas"]].map(([label,actual,key]:any)=><div key={key} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">{label}</p>
                      <p className="mt-1 min-w-0 break-all text-[clamp(0.78rem,3.1vw,1.12rem)] font-extrabold leading-snug text-blue-700 dark:text-sky-300">{formatIDR(actual)}</p>
                      <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">Target: {whiteboard.valid?formatIDR(whiteboard.targets[key]||0):"—"}</p>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{whiteboard.valid&&whiteboard.targets[key]>0?(actual/whiteboard.targets[key]*100).toFixed(1)+"% Achievement":"—"}</p>
                      <div className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-700">
                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-300">Variance vs Target</p>
                        <p className={`mt-0.5 break-all text-[clamp(0.7rem,2.7vw,0.92rem)] font-bold leading-snug ${whiteboard.valid&&whiteboard.targets[key]>0&&actual-whiteboard.targets[key]<0?"text-rose-600 dark:text-rose-400":"text-emerald-600 dark:text-emerald-400"}`}>{whiteboard.valid&&whiteboard.targets[key]>0?formatIDR(actual-whiteboard.targets[key]):"—"}</p>
                      </div>
                    </div>)}
                  </div>
                  <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                    <h3 className="mb-3 font-black text-slate-950 dark:text-white">LOB Target vs Achievement</h3>
                    <div className="space-y-2">{whiteboard.categoryRows.map(([label,key])=><details key={key} className="group rounded-xl bg-slate-100 px-3 py-3 dark:bg-slate-800">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-900 dark:text-white"><span>{label}</span><span className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-sky-300">Rp {formatIDR(whiteboard.totals[key]?.amount||0)} <span aria-hidden="true" className="transition-transform group-open:rotate-180">⌄</span></span></summary>
                      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-300 pt-3 text-xs dark:border-slate-600">
                        <div><p className="text-slate-500 dark:text-slate-300">Target</p><strong className="text-slate-900 dark:text-white">{whiteboard.valid?formatIDR(whiteboard.targets[key]||0):"—"}</strong></div>
                        <div><p className="text-slate-500 dark:text-slate-300">Qty terjual</p><strong className="text-slate-900 dark:text-white">{whiteboard.totals[key]?.qty||0}</strong></div>
                        <div><p className="text-slate-500 dark:text-slate-300">Achievement</p><strong className="text-slate-900 dark:text-white">Rp {formatIDR(whiteboard.totals[key]?.amount||0)}</strong></div>
                        <div><p className="text-slate-500 dark:text-slate-300">Ach %</p><strong className="text-slate-900 dark:text-white">{whiteboard.valid&&whiteboard.targets[key]>0?((whiteboard.totals[key]?.amount||0)/whiteboard.targets[key]*100).toFixed(1)+"%":"—"}</strong></div><div className="col-span-2"><p className="text-slate-500 dark:text-slate-300">Variance / Kekurangan Target</p><strong className={whiteboard.valid&&(whiteboard.totals[key]?.amount||0)<(whiteboard.targets[key]||0)?"text-rose-600 dark:text-rose-400":"text-emerald-600 dark:text-emerald-400"}>{whiteboard.valid&&whiteboard.targets[key]>0?formatIDR((whiteboard.totals[key]?.amount||0)-whiteboard.targets[key]):"—"}</strong></div>
                      </div>
                    </details>)}</div>
                  </section>
                  <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                    <h3 className="mb-3 font-black text-slate-950 dark:text-white">Today Target</h3>
                    {([["Total Value","total"],["Apple / Staff","apple"],["Android / Staff","android"],["Accessories / Staff","accessories"],["VAS / Staff","vas"]] as [string,string][]).map(([label,key])=><div key={key} className="flex justify-between gap-2 border-b border-slate-200 py-2 text-xs text-slate-900 dark:border-slate-700 dark:text-white"><span>{label}</span><strong>{whiteboard.valid?formatIDR((whiteboard.targets[key]||0)/whiteboard.days/(key==="total"?1:Math.max(1,Object.keys(whiteboard.staffTargets).length))):"—"}</strong></div>)}
                  </section>
                  <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                    <h3 className="mb-1 font-black text-slate-950 dark:text-white">Staff Monthly Performance</h3>
                    <p className="mb-3 text-xs text-slate-500 dark:text-slate-300">Ranking berdasarkan achievement bulan berjalan</p>
                    <div className="space-y-2">{whiteboard.staff.map((x,i)=>{const target=whiteboard.valid?(whiteboard.staffTargets[x.name.toLowerCase().trim()]||0):0;return <div key={x.id} className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
                      <div className="flex items-center justify-between gap-2"><span className="text-sm font-bold text-slate-900 dark:text-white">#{i+1} {x.name}</span><span className="text-sm font-extrabold text-blue-700 dark:text-sky-300">Rp {formatIDR(x.amount)}</span></div>
                      <div className="mt-2 flex justify-between text-xs text-slate-600 dark:text-slate-300"><span>Target: {whiteboard.valid?formatIDR(target):"—"}</span><span>{target>0?(x.amount/target*100).toFixed(1)+"%":"—"}</span></div>
                      {target>0&&<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-300 dark:bg-slate-600"><div className="h-full rounded-full bg-blue-600" style={{width:`${Math.min(100,x.amount/target*100)}%`}} /></div>}
                    </div>})}{whiteboard.staff.length===0&&<p className="text-sm text-slate-500">Belum ada transaksi bulan berjalan.</p>}</div>
                  </section>
                </div>
              )}
              {activeTab === "whiteboard" && (
                <div className={`hidden space-y-6 rounded-3xl lg:block border p-4 shadow-xl sm:p-7 ${cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-4 dark:border-slate-700">
                    <div><h2 className="text-xl font-black text-slate-950 dark:text-white"><ChartNoAxesColumnIncreasing aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> WHITEBOARD — QF01 DIGIPLUS GRAND INDONESIA</h2><p className="text-xs text-slate-600 dark:text-slate-300">Ringkasan otomatis bulan berjalan • Data transaksi sampai hari ini (WIB)</p></div>
                    <div className="rounded-xl bg-sky-100 px-4 py-2 text-sm font-bold text-sky-800 dark:bg-sky-950 dark:text-sky-200">{new Date(whiteboard.today+"T12:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})}</div>
                  </div>
                  {!whiteboard.valid && <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">Target bulan {whiteboard.monthLabel} belum tersedia pada sumber data. Achievement tetap ditampilkan, target dan variance tidak dihitung.</p>}
                  <div className="text-center text-sm font-black text-slate-950 dark:text-white">TARGET THIS MONTH — TIME GONE: {timeGoneStats.timeElapsedPct}%</div>
                  <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-sm text-slate-950 dark:text-white">
                    <thead><tr><th className="p-3 text-left">METRIC</th>{["VALUE","APPLE","ANDROID","ACCESSORIES","VAS"].map(x=><th key={x} className="p-3 text-right">{x} (Rp)</th>)}</tr></thead>
                    <tbody>{[["TARGET",["total","apple","android","accessories","vas"].map(k=>whiteboard.valid&&whiteboard.targets[k]>0?whiteboard.targets[k]:null)],["ACHIEVEMENT",[whiteboard.actual,whiteboard.apple,whiteboard.android,whiteboard.accessories,whiteboard.vas]],["ACHIEVEMENT %",["total","apple","android","accessories","vas"].map((k,i)=>whiteboard.valid&&whiteboard.targets[k]>0?[whiteboard.actual,whiteboard.apple,whiteboard.android,whiteboard.accessories,whiteboard.vas][i]/whiteboard.targets[k]*100:null)],["VARIANCE",["total","apple","android","accessories","vas"].map((k,i)=>whiteboard.valid&&whiteboard.targets[k]>0?[whiteboard.actual,whiteboard.apple,whiteboard.android,whiteboard.accessories,whiteboard.vas][i]-whiteboard.targets[k]:null)]].map(([label,values]:any)=><tr key={label} className="border-t border-slate-300 dark:border-slate-700"><td className="p-3 font-bold">{label}</td>{values.map((v:number|null,i:number)=><td key={i} className={`p-3 text-right font-semibold ${label==="VARIANCE"&&v!==null&&v<0?"text-rose-600 dark:text-rose-400":label==="ACHIEVEMENT"?"text-blue-600 dark:text-sky-400":""}`}>{v===null?"—":label==="ACHIEVEMENT %"?v.toFixed(1)+"%":formatIDR(v)}</td>)}</tr>)}</tbody>
                  </table></div>
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <section className="rounded-2xl border border-slate-300 p-4 dark:border-slate-700 xl:col-span-1">
                      <h3 className="mb-3 border-b pb-2 text-center font-black text-slate-950 dark:text-white">LOB TARGET VS ACHIEVEMENT</h3>
                      <div className="overflow-x-auto"><table className="w-full text-xs text-slate-950 dark:text-white"><thead><tr>{["LOB","TARGET","QTY","ACHIEVEMENT","ACHIEVEMENT %","VARIANCE"].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead><tbody>{whiteboard.categoryRows.map(([label,key])=><tr key={key} className="border-t border-slate-200 dark:border-slate-700"><td className="p-2 font-semibold">{label}</td><td className="p-2">{whiteboard.valid?formatIDR(whiteboard.targets[key]||0):"—"}</td><td className="p-2 text-blue-600 dark:text-sky-400">{whiteboard.totals[key]?.qty||0}</td><td className="p-2 font-bold text-blue-600 dark:text-sky-400">{formatIDR(whiteboard.totals[key]?.amount||0)}</td><td className="p-2 font-semibold">{whiteboard.valid&&whiteboard.targets[key]>0?(((whiteboard.totals[key]?.amount||0)/whiteboard.targets[key])*100).toFixed(1)+"%":"—"}</td><td className={"p-2 font-semibold "+(whiteboard.valid&&(whiteboard.totals[key]?.amount||0)<(whiteboard.targets[key]||0)?"text-rose-500":"text-emerald-500")}>{whiteboard.valid&&whiteboard.targets[key]>0?formatIDR((whiteboard.totals[key]?.amount||0)-whiteboard.targets[key]):"—"}</td></tr>)}</tbody></table></div>
                    </section>
                    <section className="rounded-2xl border border-slate-300 p-4 dark:border-slate-700">
                      <h3 className="mb-4 border-b pb-2 text-center font-black text-slate-950 dark:text-white">TODAY TARGET</h3>
                      <div className="space-y-3 text-sm text-slate-900 dark:text-slate-100">{[["TOTAL VALUE","total"],["APPLE / STAFF","apple"],["ANDROID / STAFF","android"],["ACC / STAFF","accessories"],["VAS / STAFF","vas"]].map(([label,key])=><div key={key} className="flex justify-between gap-3 border-b border-slate-200 pb-2 dark:border-slate-700"><span>{label}</span><strong>{whiteboard.valid?formatIDR((whiteboard.targets[key]||0)/whiteboard.days/(key==="total"?1:Math.max(1,Object.keys(whiteboard.staffTargets).length))):"—"}</strong></div>)}</div>
                      <p className="mt-4 text-xs text-slate-500">Target harian = target bulanan ÷ jumlah hari kalender. Target per staff = target kategori ÷ hari ÷ jumlah staff bertarget.</p>
                    </section>
                    <section className="rounded-2xl border border-slate-300 p-4 dark:border-slate-700">
                      <h3 className="mb-3 border-b pb-2 text-center font-black text-slate-950 dark:text-white">STAFF MONTHLY TARGET VS ACHIEVEMENT</h3>
                      <div className="max-h-[560px] overflow-auto"><table className="w-full text-xs text-slate-950 dark:text-white"><thead><tr>{["STAFF","TARGET","ACTUAL"].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead><tbody>{whiteboard.staff.map(x=>{const key=x.name.toLowerCase().trim();return <tr key={x.id} className="border-t border-slate-200 dark:border-slate-700"><td className="p-2 font-semibold">{x.name}</td><td className="p-2">{whiteboard.valid?formatIDR(whiteboard.staffTargets[key]||0):"—"}</td><td className="p-2 font-bold text-blue-600 dark:text-sky-400">{formatIDR(x.amount)}</td></tr>})}</tbody></table>{whiteboard.staff.length===0&&<p className="p-3 text-sm text-slate-500">Belum ada transaksi bulan ini.</p>}</div>
                    </section>
                  </div>
                  <p className="text-xs text-slate-500">Whiteboard hanya menampilkan bulan berjalan ({whiteboard.monthLabel}), tidak mengikuti filter bulan pada menu lain. Kategori dihitung berdasarkan brand, nama produk, dan grup kategori dari database.</p>
                </div>
              )}
              {activeTab === "store-overview" && (
                <>
                <div className="space-y-4 pb-24 lg:pb-6">
                  {(() => {
                    const catData = [
                      {name:"Apple Devices",icon: "",items:overviewStats.appleItems,target:overviewStats.lobs[0].target},
                      {name:"Android Devices",icon: "",items:overviewStats.androidItems,target:overviewStats.lobs[1].target},
                      {name:"Accessories",icon: "",items:overviewStats.accItems,target:overviewStats.lobs[2].target},
                      {name:"VAS",icon: "",items:overviewStats.vasItems,target:overviewStats.lobs[3].target}
                    ];
                    const totalFor=(items:typeof activeTransactions)=>items.reduce((a,t)=>a+(Number(t.amount)||0),0);
                    const physical=activeTransactions.filter(t=>t.groupCategory==="DEVICES"||t.groupCategory==="ACCESSORIES");
                    const physicalQty=physical.reduce((a,t)=>a+Math.max(0,Number(t.qty)||0),0);
                    const invoiceCount=new Set(activeTransactions.map(t=>String(t.invoice||"").trim()).filter(Boolean)).size;
                    const upt=invoiceCount?physicalQty/invoiceCount:null;
                    const atv=invoiceCount?overviewStats.actual/invoiceCount:null;
                    const unitCount=activeTransactions.reduce((a,t)=>a+Math.max(0,Number(t.qty)||0),0);
                    const asp=unitCount?overviewStats.actual/unitCount:null;
                    const appleSubCategories = [
                      {label:"iPhone",filterKey:"IPHONE",targetKey:"iphone"},
                      {label:"iPad",filterKey:"IPAD",targetKey:"ipad"},
                      {label:"MacBook",filterKey:"MAC",targetKey:"macbook"},
                      {label:"Apple Watch",filterKey:"WATCH",targetKey:"applewatch"}
                    ];
                    const appleSubTarget=(key:string)=>{
                      if(selectedMonth!==targetSheetMonth)return 0;
                      const full=categoryTargets[key]||0;
                      return Math.round(full*(periodType==="monthly"?1:overviewStats.target>0&&storeTotalTarget>0?overviewStats.target/storeTotalTarget:0));
                    };
                    const appleSubDetails=(items:typeof activeTransactions)=>(
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                        {appleSubCategories.map(sub=>{
                          const matched=items.filter(t=>classifyAppleDeviceForReports(t)===sub.label);
                          const value=matched.reduce((a,t)=>a+(Number(t.amount)||0),0);
                          const qty=matched.reduce((a,t)=>a+Math.max(0,Number(t.qty)||0),0);
                          const target=appleSubTarget(sub.targetKey);
                          const pct=target>0?value/target*100:null;
                          const contribution=totalFor(items)>0?value/totalFor(items)*100:0;
                          return <div key={sub.label} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3 space-y-2">
                            <div className="flex justify-between gap-2 items-center"><strong className="text-sm text-slate-900 dark:text-white">{sub.label}</strong><span className="text-xs font-bold text-blue-600 dark:text-sky-300">{pct===null?"N/A":pct.toFixed(1)+"%"}</span></div>
                            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"><div className="h-full bg-blue-600 rounded-full" style={{width:Math.min(100,pct||0)+"%"}}/></div>
                            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                              <div><p>Target Value</p><strong className="text-slate-900 dark:text-white">{target>0?formatIDR(target):"Belum tersedia"}</strong></div>
                              <div><p>Achievement Value</p><strong className="text-slate-900 dark:text-white">{formatIDR(value)}</strong></div>
                              <div><p>Achievement Qty</p><strong className="text-slate-900 dark:text-white">{qty} unit</strong></div>
                              <div><p>Gap to Target</p><strong className="text-slate-900 dark:text-white">{target>0?formatIDR(target-value):"N/A"}</strong></div>
                              <div><p>Contribution</p><strong className="text-slate-900 dark:text-white">{contribution.toFixed(1)}%</strong></div>
                            </div>
                            <button type="button" onClick={()=>openLobDetailSheet("Transaksi "+sub.label,matched)} className="w-full rounded-lg border border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300 py-2 text-xs font-semibold">Lihat Transaksi & Invoice</button>
                          </div>;
                        })}
                      </div>
                    );
                    const selected=mobileOverviewCategory===null?null:catData[mobileOverviewCategory];
                    const groupBy=(items:typeof activeTransactions,key:"brand"|"product"|"staff")=>{
                      const grouped=new Map<string,{name:string,amount:number,qty:number,items:typeof activeTransactions}>();
                      for(const t of items){const name=key==="brand"?(t.brand||"Lainnya"):key==="product"?(t.productName||"Tanpa Nama"):(t.salesName||t.salesId||"Lainnya");const found=grouped.get(name)||{name,amount:0,qty:0,items:[]};found.amount+=Number(t.amount)||0;found.qty+=Number(t.qty)||0;found.items.push(t);grouped.set(name,found);}
                      return [...grouped.values()].sort((a,b)=>b.amount-a.amount);
                    };
                    const ranking=[...staffList].sort((a,b)=>mobileOverviewRankBy==="upt"?Number(b.upt)-Number(a.upt):mobileOverviewRankBy==="totalAmount"?b.totalAmount-a.totalAmount:b.achvPct-a.achvPct||b.totalAmount-a.totalAmount);
                    const monthNamesOverview=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
                    const monthIndexOverview=monthNamesOverview.findIndex(n=>selectedMonth.startsWith(n));
                    const yearOverview=Number(selectedMonth.slice(-4));
                    const prefixOverview=monthIndexOverview>=0&&yearOverview>=2020?yearOverview+"-"+String(monthIndexOverview+1).padStart(2,"0"):"";
                    const todayOverview=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
                    const totalDaysOverview=prefixOverview?new Date(yearOverview,monthIndexOverview+1,0).getDate():0;
                    const isCurrentOverview=prefixOverview===todayOverview.slice(0,7);
                    const isPastOverview=!!prefixOverview&&prefixOverview<todayOverview.slice(0,7);
                    const elapsedOverview=isCurrentOverview?Number(todayOverview.slice(-2)):isPastOverview?totalDaysOverview:0;
                    const actualMonthOverview=transactions.filter(t=>prefixOverview&&t.isoDate?.startsWith(prefixOverview)&&(!isCurrentOverview||t.isoDate<=todayOverview)).reduce((sum,t)=>sum+(Number(t.amount)||0),0);
                    const estimateOverview=elapsedOverview>0?Math.round(actualMonthOverview*totalDaysOverview/elapsedOverview):null;
                    const estimatePctOverview=estimateOverview!==null&&overviewStats.target>0?estimateOverview/overviewStats.target*100:null;
                    const estimateGapOverview=estimateOverview!==null&&overviewStats.target>0?estimateOverview-overviewStats.target:null;
                    const report=["*DIGIPLUS GRAND INDONESIA*","*OVERVIEW STORE*","Periode: "+(periodType==="monthly"?selectedMonth:periodType==="daily"?selectedDate:"Weekly"),"Sales: "+formatIDR(overviewStats.actual),"Target: "+(overviewStats.target>0?formatIDR(overviewStats.target):"Belum tersedia"),"Achievement: "+(overviewStats.target>0?overviewStats.achv+"%":"—"),"Time Elapsed: "+timeGoneStats.timeElapsedPct+"%", "Estimated Month-End: "+(estimateOverview===null?"N/A":formatIDR(estimateOverview)), "Projected Achievement: "+(estimatePctOverview===null?"N/A":estimatePctOverview.toFixed(1)+"%"),"Estimated Gap vs Target: "+(estimateGapOverview===null?"N/A":(estimateGapOverview>=0?"+":"-")+formatIDR(Math.abs(estimateGapOverview))),...catData.map(c=>c.name+": "+formatIDR(totalFor(c.items)))].join("\n");
                    const card="rounded-[22px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1d2734] shadow-sm";
                    return <>
                      <div className="flex justify-between items-center gap-2"><div><p className="text-[10px] font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">QF01 · Store Command Center</p><h2 className="text-xl font-black text-slate-950 dark:text-white">Overview Store</h2><p className="text-xs text-slate-600 dark:text-slate-300">{periodType==="monthly"?selectedMonth:periodType==="daily"?selectedDate:"Weekly"}</p></div><button type="button" onClick={handleShareOverviewWhatsApp} className="rounded-xl bg-emerald-600 text-white text-xs font-bold px-3 py-3 flex items-center gap-1.5 shrink-0" aria-label="Share Report ke WhatsApp"><MessageCircle size={15} aria-hidden="true"/>Share Report</button></div>
                      {mobileOverviewTab==="overview"&&<>
                        <div className="rounded-[24px] border border-white/90 dark:border-[#435269] bg-gradient-to-br from-white via-[#f4f7fb] to-[#e3eaf3] dark:from-[#29374a] dark:via-[#202c3e] dark:to-[#182334] backdrop-blur-[32px] p-4 shadow-sm text-[#17263c] dark:text-white min-w-0">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-[#b9c8dc]"><ChartNoAxesColumnIncreasing size={18} className="shrink-0 text-[#536b8c] dark:text-[#a8c4e9]"/><span>Sales Achievement</span><span className="ml-auto text-[10px] uppercase tracking-wider">{periodType==="monthly"?"MTD":periodType==="daily"?"Daily":"Weekly"}</span></div>
                          <p className="mt-3 text-[clamp(20px,6.5vw,32px)] leading-tight font-bold tracking-tight tabular-nums break-words">{formatIDR(overviewStats.actual)}</p>
                          <div className="mt-3 flex items-center justify-between gap-2"><span className="min-w-0 break-words text-xs text-slate-600 dark:text-[#b9c8dc]">Target: {overviewStats.target>0?formatIDR(overviewStats.target):"Belum tersedia"}</span><strong className="shrink-0 text-lg tabular-nums text-[#345d95] dark:text-[#9bc5ff]">{overviewStats.target>0?overviewStats.achv+"%":"—"}</strong></div>
                          <div className="mt-2 h-[7px] rounded-full bg-slate-300/70 dark:bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-[#536b8c] to-[#7799c4] dark:from-[#647c9d] dark:to-[#a8c4e9] transition-all duration-300 motion-reduce:transition-none" style={{width:(overviewStats.target>0?Math.min(100,overviewStats.actual/overviewStats.target*100):0)+"%"}}/></div>
                          <div className="mt-4 border-t border-slate-300/70 dark:border-white/10 pt-3">
                            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-[#b9c8dc]"><TrendingUp size={15} className="shrink-0"/>{isPastOverview?"Final Sales":"Estimated Month-End · Run Rate"}</div>
                            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1"><p className="min-w-0 break-words text-[clamp(17px,5vw,24px)] font-bold tracking-tight tabular-nums">{estimateOverview===null?"N/A":formatIDR(estimateOverview)}</p><p className="text-lg font-semibold tabular-nums text-[#345d95] dark:text-[#a8c4e9]">{estimatePctOverview===null?"N/A":estimatePctOverview.toFixed(1)+"%"}</p></div>
                            <div className="mt-1 flex flex-wrap justify-between gap-x-2 text-[11px] text-slate-600 dark:text-[#b9c8dc]"><span>{elapsedOverview?totalDaysOverview+" hari / "+elapsedOverview+" hari berjalan":"Data periode tidak tersedia"}</span><span>Projected Achievement</span></div>
                            <div className="mt-3 rounded-xl border border-white/80 dark:border-white/10 bg-white/50 dark:bg-white/5 px-3 py-2"><p className="text-[11px] text-slate-600 dark:text-[#b9c8dc]">Est. Gap vs Target</p><p className={`mt-0.5 break-words text-sm font-semibold tabular-nums ${estimateGapOverview===null?"text-slate-600 dark:text-slate-300":estimateGapOverview<0?"text-rose-700 dark:text-rose-300":"text-emerald-700 dark:text-emerald-300"}`}>{estimateGapOverview===null?"N/A":(estimateGapOverview>=0?"+":"-")+formatIDR(Math.abs(estimateGapOverview))}</p></div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">{[{label:"Time Elapsed",value:timeGoneStats.timeElapsedPct+"%",icon: ""},{label:"UPT · Physical",value:upt===null?"—":upt.toFixed(2),icon: ""},{label:"ASP · All Items",value:asp===null?"—":formatIDR(asp),icon: ""},{label:"ATV",value:atv===null?"—":formatIDR(atv),icon: ""},{label:"Gap to Target",value:overviewStats.target>0?formatIDR(Math.max(0,overviewStats.target-overviewStats.actual)):"—",icon: ""}].map(k=><div key={k.label} className={card+" p-3"}><p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-300">{k.label==="Time Elapsed"?<Clock3 size={15}/>:k.label.startsWith("UPT")?<Package size={15}/>:k.label.startsWith("ASP")?<TrendingUp size={15}/>:k.label==="ATV"?<Receipt size={15}/>:<Target size={15}/>} {k.label}</p><p className="break-words text-[clamp(12px,3.3vw,18px)] leading-snug font-black text-slate-950 dark:text-white mt-1">{k.value}</p></div>)}</div>
                        <StoreForecastOverview transactions={transactions} selectedMonth={selectedMonth} isDark={isDark}/>
                        <div className={card+" p-4"}><div className="flex justify-between items-center"><h3 className="font-black text-slate-950 dark:text-white">Daily Sales Trend</h3><span className="text-xs text-slate-500">Actual vs Target</span></div><div className="mt-4 flex gap-1.5 items-end h-32 overflow-x-auto pb-1">{dailyTrendStats.filter(d=>d.dayLabel && (periodType!=="monthly" || Number(d.dayLabel.slice(0,2))<=timeGoneStats.elapsedDays)).map((d,i,arr)=><button type="button" key={i} title={d.dayLabel+" · "+formatIDR(d.actual)+" / Target "+formatIDR(d.target)} onClick={()=>{const msg=d.dayLabel+" · Actual "+formatIDR(d.actual)+" · Target "+formatIDR(d.target);window.alert(msg)}} className="min-w-[22px] flex-1 flex flex-col justify-end items-center gap-1 h-full"><div className="w-full rounded-t-md bg-gradient-to-t from-blue-700 to-sky-400" style={{height:Math.max(3,d.actual/Math.max(1,...arr.map(v=>v.actual),...arr.map(v=>v.target))*100)+"%"}}/><span className="text-[9px] text-slate-500 dark:text-slate-300">{d.dayLabel.slice(0,2)}</span></button>)}</div><p className="text-[10px] text-slate-500 mt-2">Ketuk batang untuk melihat nilai harian.</p></div>
                        <button type="button" onClick={()=>setMobileOverviewTab("categories")} className={card+" p-4 w-full text-left flex justify-between items-center"}><div><h3 className="font-black text-slate-950 dark:text-white">Category Explorer</h3><p className="text-xs text-slate-500 dark:text-slate-300">Apple · Android · Accessories · VAS</p></div><span className="text-sky-600 font-bold">Lihat →</span></button>
                        <button type="button" onClick={()=>setMobileOverviewTab("staff")} className={card+" p-4 w-full text-left flex justify-between items-center"}><div><h3 className="font-black text-slate-950 dark:text-white">Staff Leaderboard</h3><p className="text-xs text-slate-500 dark:text-slate-300">Ranking achievement dan UPT</p></div><span className="text-sky-600 font-bold">Lihat →</span></button>
                      </>}
                      {mobileOverviewTab==="categories"&&<><h3 className="font-black text-lg text-slate-950 dark:text-white">Kategori Penjualan</h3><div className="grid grid-cols-2 lg:grid-cols-4 gap-2">{catData.map((c,i)=><button key={c.name} type="button" onClick={()=>{setMobileOverviewCategory(i);setMobileOverviewDetailTab("brand");setMobileOverviewShowAll(false)}} className={card+" min-w-0 overflow-hidden text-left p-3 border-2 "+(mobileOverviewCategory===i?"!border-blue-500":"")}><RetailBrandLogo brand={c.name} size={27}/><p className="text-sm font-black text-slate-950 dark:text-white mt-2">{c.name}</p><p className="break-words text-[clamp(11px,3.2vw,14px)] leading-snug font-bold text-blue-600 dark:text-sky-400">{formatIDR(totalFor(c.items))}</p><p className="text-xs text-slate-500 dark:text-slate-300">{c.target>0?(totalFor(c.items)/c.target*100).toFixed(1)+"% of target":"Target belum tersedia"}</p></button>)}</div>{selected&&<div className={card+" p-4 space-y-3"}><div className="flex justify-between items-center"><h3 className="font-black text-slate-950 dark:text-white"><span className="inline-flex items-center gap-2"><RetailBrandLogo brand={selected.name} size={22}/> Detail {selected.name}</span></h3><button type="button" onClick={()=>setMobileOverviewCategory(null)} aria-label="Tutup detail" className="text-slate-500 p-2">✕</button></div><div className="grid grid-cols-2 gap-2 text-sm"><div><p className="text-slate-500 text-xs">Sales Value</p><strong className="text-slate-950 dark:text-white">{formatIDR(totalFor(selected.items))}</strong></div><div><p className="text-slate-500 text-xs">Qty</p><strong className="text-slate-950 dark:text-white">{selected.items.reduce((a,t)=>a+(Number(t.qty)||0),0)}</strong></div></div>{selected.name==="Apple Devices"&&appleSubDetails(selected.items)}<div className="flex gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">{(["brand","product","staff"] as const).map(tab=><button key={tab} type="button" onClick={()=>{setMobileOverviewDetailTab(tab);setMobileOverviewShowAll(false)}} className={"flex-1 rounded-lg px-2 py-2 text-xs font-bold "+(mobileOverviewDetailTab===tab?"bg-blue-600 text-white":"text-slate-600 dark:text-slate-300")}>Per {tab==="brand"?"Brand":tab==="product"?"Produk":"Staff"}</button>)}</div>{selected.name==="Android Devices"&&mobileOverviewDetailTab==="brand"?<AndroidBrandPerformance groups={groupBy(selected.items,"brand")} total={totalFor(selected.items)} onOpen={openLobDetailSheet}/>:<>{groupBy(selected.items,mobileOverviewDetailTab).slice(0,mobileOverviewShowAll?undefined:5).map(g=><button key={g.name} type="button" onClick={()=>openLobDetailSheet(g.name,g.items)} className="w-full flex justify-between gap-2 items-center border-b border-slate-200 dark:border-slate-700 py-3 text-left"><div className="min-w-0"><p className="font-bold text-sm text-slate-950 dark:text-white truncate">{g.name}</p><p className="text-xs text-slate-500">{g.qty} Qty</p></div><span className="font-bold text-sm text-sky-600 shrink-0">{formatIDR(g.amount)} ›</span></button>)}{groupBy(selected.items,mobileOverviewDetailTab).length>5&&<button type="button" onClick={()=>setMobileOverviewShowAll(!mobileOverviewShowAll)} className="w-full text-center text-sm font-bold text-blue-600 py-2">{mobileOverviewShowAll?"Show Less":"Show More"}</button>}</>}<button type="button" onClick={()=>openLobDetailSheet("Rincian Transaksi "+selected.name,selected.items)} className="w-full rounded-xl bg-blue-600 text-white py-3 text-sm font-bold">Lihat Semua Transaksi & Invoice →</button></div>}</>}
                      {mobileOverviewTab==="staff"&&<div className={card+" p-4 space-y-3"}><h3 className="font-black text-lg text-slate-950 dark:text-white">Staff Leaderboard</h3><div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">{([{key:"achvPct",label:"Achievement"},{key:"totalAmount",label:"Sales Value"},{key:"upt",label:"UPT"}] as const).map(m=><button type="button" key={m.key} onClick={()=>setMobileOverviewRankBy(m.key)} className={"flex-1 py-2 rounded-lg text-[11px] font-bold "+(mobileOverviewRankBy===m.key?"bg-blue-600 text-white":"text-slate-600 dark:text-slate-300")}>{m.label}</button>)}</div>{ranking.slice(0,mobileOverviewShowAll?undefined:5).map((st,i)=><button type="button" key={st.salesId} onClick={()=>{setSelectedStaffId(st.salesId);setActiveTab("staff-performance")}} className="w-full flex gap-3 items-center py-3 border-b border-slate-200 dark:border-slate-700 text-left"><span className="font-black text-amber-500 w-6">#{i+1}</span><span className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">{st.initials}</span><div className="min-w-0 flex-1"><p className="font-bold text-sm text-slate-950 dark:text-white truncate">{st.name}</p><p className="text-xs text-slate-500">{formatIDR(st.totalAmount)}</p></div><span className="font-black text-sky-600">{mobileOverviewRankBy==="upt"?st.upt:mobileOverviewRankBy==="totalAmount"?formatIDR(st.totalAmount):st.targetAmount>0?st.achvPct+"%":"—"}</span></button>)}{ranking.length>5&&<button type="button" onClick={()=>setMobileOverviewShowAll(!mobileOverviewShowAll)} className="w-full py-2 text-sm font-bold text-blue-600">{mobileOverviewShowAll?"Show Less":"Show More"}</button>}</div>}
                      {mobileOverviewTab==="insights"&&<div className={card+" p-4 space-y-4"}><h3 className="text-lg font-black text-slate-950 dark:text-white">Store Insights</h3>{overviewStats.target>0?<p className="text-sm text-slate-700 dark:text-slate-200">{overviewStats.achv<timeGoneStats.timeElapsedPct?<><TriangleAlert size={16} className="inline-block mr-1 text-amber-500" aria-hidden="true"/>Achievement di bawah Time Elapsed. Prioritaskan closing dan follow-up pelanggan.</>:<><CircleCheck size={16} className="inline-block mr-1 text-emerald-500" aria-hidden="true"/>Achievement berada di atas atau sama dengan Time Elapsed.</>}</p>:<p className="text-sm text-slate-600 dark:text-slate-300">Target store belum tersedia untuk periode ini.</p>}{catData.filter(c=>c.target>0&&totalFor(c.items)<c.target).map(c=><div key={c.name} className="rounded-xl bg-blue-500/10 p-3 text-sm text-slate-800 dark:text-slate-200"><strong>{c.name}</strong> · Gap {formatIDR(c.target-totalFor(c.items))}. Evaluasi kontribusi kategori dan peluang cross-sell.</div>)}<p className="text-xs text-slate-500 dark:text-slate-300">Insights berbasis aturan dari data transaksi, bukan prediksi AI.</p></div>}
                      <nav aria-label="Navigasi Overview Store mobile" className="sticky bottom-2 lg:bottom-auto lg:top-2 z-30 grid grid-cols-4 gap-1 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 p-2 shadow-xl backdrop-blur">{([{id:"overview",label:"Overview",icon:LayoutDashboard},{id:"categories",label:"Kategori",icon:Layers},{id:"staff",label:"Staff",icon:Users},{id:"insights",label:"Insights",icon:TrendingUp}] as const).map(t=><button type="button" key={t.id} onClick={()=>{setMobileOverviewTab(t.id);setMobileOverviewShowAll(false)}} aria-current={mobileOverviewTab===t.id?"page":undefined} className={"rounded-xl py-2 flex flex-col items-center gap-1 text-[11px] font-bold "+(mobileOverviewTab===t.id?"bg-blue-600 text-white":"text-slate-600 dark:text-slate-300")}><t.icon size={18} strokeWidth={1.8} aria-hidden="true"/>{t.label}</button>)}</nav>
                    </>;
                  })()}
                </div>
                <div className="hidden space-y-6 sm:space-y-8">
                  <section className={`p-4 sm:p-6 ${cardBg} border-2 rounded-3xl shadow-xl`}>
                    <div className="mb-4">
                      <h2 className="text-base sm:text-lg font-black text-slate-950 dark:text-white"><Trophy aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> STAFF RANKING — TARGET VS ACHIEVEMENT</h2>
                      <p className={`text-xs ${textMuted}`}>Diurutkan berdasarkan achievement % tertinggi, kemudian sales value. Klik avatar atau More Details untuk rincian kategori.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {[...staffList].sort((a,b) => b.achvPct - a.achvPct || b.totalAmount - a.totalAmount).map((st, index) => (
                        <button type="button" key={st.salesId} onClick={() => setOverviewStaffPopupId(st.salesId)} className={`text-left p-4 rounded-2xl border ${innerBg} hover:border-sky-400 transition-colors`}>
                          <div className="flex items-center gap-3">
                            <span className="font-black text-sm text-amber-500 w-7">#{index + 1}</span>
                            <span className="h-12 w-12 shrink-0 rounded-full bg-gradient-to-br from-sky-500 to-indigo-700 text-white font-black flex items-center justify-center ring-2 ring-sky-400/30">{st.initials}</span>
                            <div className="min-w-0 flex-1">
                              <p className="font-black text-sm text-slate-950 dark:text-white truncate">{st.name}</p>
                              <p className={`text-[11px] ${textMuted}`}>Sales ID: {st.salesId}</p>
                            </div>
                            <span className={`text-sm font-black ${st.achvPct >= 100 ? "text-emerald-500" : "text-sky-500"}`}>{st.achvPct}%</span>
                          </div>
                          <div className="mt-3 space-y-1 text-xs">
                            <div className="flex justify-between gap-2"><span className={textMuted}>Achievement</span><strong className="text-slate-950 dark:text-white">{formatIDR(st.totalAmount)}</strong></div>
                            <div className="flex justify-between gap-2"><span className={textMuted}>Target</span><strong className="text-slate-950 dark:text-white">{formatIDR(st.targetAmount)}</strong></div>
                            <div className="h-2 rounded-full bg-slate-300/40 overflow-hidden"><div className="h-full bg-sky-500 rounded-full" style={{width: `${Math.min(100, Math.max(0, st.achvPct))}%`}} /></div>
                          </div>
                          <p className="text-right mt-2 text-xs font-bold text-sky-600 dark:text-sky-300">More Details <ArrowUpRight size={14} aria-hidden="true" className="inline-block"/></p>
                        </button>
                      ))}
                    </div>
                    {staffList.length === 0 && <p className={`text-sm ${textMuted}`}>Belum ada data transaksi untuk periode yang dipilih.</p>}
                  </section>
                  {overviewStaffPopupId && (() => {
                    const st = staffList.find(item => item.salesId === overviewStaffPopupId);
                    if (!st) return null;
                    const cats = [
                      {label:"Apple Devices",value:st.appleAmount},
                      {label:"Android Devices",value:st.androidAmount},
                      {label:"Accessories",value:st.accAmount},
                      {label:"VAS",value:st.vasAmount}
                    ];
                    return <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" onClick={() => setOverviewStaffPopupId(null)}>
                      <div role="dialog" aria-modal="true" aria-label={`Detail pencapaian ${st.name}`} className={`w-full max-w-md p-5 sm:p-6 rounded-3xl border-2 ${cardBg} shadow-2xl`} onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between gap-3 mb-4">
                          <div className="flex items-center gap-3">
                            <span className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-500 to-indigo-700 text-white flex items-center justify-center font-black">{st.initials}</span>
                            <div><h3 className="font-black text-slate-950 dark:text-white">{st.name}</h3><p className={`text-xs ${textMuted}`}>Achievement {st.achvPct}%</p></div>
                          </div>
                          <button type="button" onClick={() => setOverviewStaffPopupId(null)} aria-label="Tutup" className="px-3 py-2 rounded-lg border text-slate-900 dark:text-white">✕</button>
                        </div>
                        <div className="space-y-3">
                          {cats.map(cat => <div key={cat.label} className={`rounded-xl p-3 border ${innerBg}`}>
                            <div className="flex justify-between gap-3 text-xs"><span className="font-bold text-slate-900 dark:text-white">{cat.label}</span><strong className="text-sky-600 dark:text-sky-300">{formatIDR(cat.value)}</strong></div>
                            <div className="mt-2 h-1.5 bg-slate-300/30 rounded-full overflow-hidden"><div className="h-full bg-sky-500 rounded-full" style={{width: `${st.totalAmount > 0 ? Math.min(100, cat.value / st.totalAmount * 100) : 0}%`}} /></div>
                          </div>)}
                          <div className="flex justify-between text-sm font-black text-slate-950 dark:text-white pt-2 border-t"><span>Total Achievement</span><span>{formatIDR(st.totalAmount)}</span></div>
                          <div className="flex justify-between text-xs text-slate-900 dark:text-white"><span>Target</span><span>{formatIDR(st.targetAmount)}</span></div>
                        </div>
                      </div>
                    </div>;
                  })()}

                  <div className={`p-4 sm:p-6 ${cardBg} border-2 rounded-3xl shadow-xl relative overflow-hidden`}>
                    <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-2xl ${innerBg} border flex items-center justify-center text-2xl font-black ${accentText}`}>
                          <Hourglass aria-hidden="true" size={24} />
                        </div>
                        <div>
                          <h2 className="text-base font-black tracking-wide text-slate-950 dark:text-white">
                            TIME GONE ANALYTICS ({timeGoneStats.monthName})
                          </h2>
                          <p className={`text-xs ${textMuted}`}>
                            Hari Berjalan: <strong className={textMain}>{timeGoneStats.elapsedDays} hari</strong> dari {timeGoneStats.totalDays} hari ({timeGoneStats.remainingDays} hari tersisa)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-black text-slate-600 dark:text-slate-400 block">Time Elapsed</span>
                          <span className={`text-2xl font-black ${accentText}`}>{timeGoneStats.timeElapsedPct}%</span>
                        </div>
                        <div className="h-8 w-px bg-inherit mx-1 opacity-25"></div>
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-black text-slate-600 dark:text-slate-400 block">Achv Pace</span>
                          <span className="text-2xl font-black text-emerald-700 dark:text-emerald-500">{overviewStats.achv}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div>
                        <div className="flex justify-between text-[11px] font-bold mb-1">
                          <span className={textMuted}>Waktu Berjalan (Time Gone):</span>
                          <span className={`font-black ${accentText}`}>{timeGoneStats.timeElapsedPct}%</span>
                        </div>
                        <div className={`w-full ${innerBg} h-2.5 rounded-full overflow-hidden`}>
                          <div className="bg-sky-500 h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(timeGoneStats.timeElapsedPct, 100)}%` }}></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] font-bold mb-1">
                          <span className={textMuted}>Pencapaian Omset Terfilter:</span>
                          <span className="font-black text-emerald-700 dark:text-emerald-500">{overviewStats.achv}% ({formatIDR(overviewStats.actual)})</span>
                        </div>
                        <div className={`w-full ${innerBg} h-2.5 rounded-full overflow-hidden`}>
                          <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(overviewStats.achv, 100)}%` }}></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className={`p-5 rounded-3xl border ${cardBg} space-y-3 overflow-hidden`}>
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-wider text-slate-950 dark:text-white">Trend Daily Sales vs Target Ideal Harian</h3>
                      </div>
                    </div>
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[550px]">
                        <thead className={`${innerBg} uppercase text-[10px] font-black border-b border-inherit text-slate-900 dark:text-slate-300`}>
                          <tr>
                            <th className="py-3 px-3">Tanggal</th>
                            <th className="py-3 px-3 text-right">Actual Omset</th>
                            <th className="py-3 px-3 text-right">Target Ideal</th>
                            <th className="py-3 px-3 text-right">Gap Harian</th>
                            <th className="py-3 px-3 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-inherit font-bold">
                          {dailyTrendStats.map((d, i) => (
                            <tr key={i} className="hover:opacity-90">
                              <td className="py-3 px-3 font-black text-slate-950 dark:text-white">{d.dayLabel}</td>
                              <td className="py-3 px-3 text-right font-black text-emerald-700 dark:text-emerald-400 font-mono">{formatIDR(d.actual)}</td>
                              <td className="py-3 px-3 text-right text-slate-800 dark:text-slate-300 font-mono">{formatIDR(d.target)}</td>
                              <td className={`py-3 px-3 text-right font-mono font-black ${d.gap >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600"}`}>
                                {formatIDR(d.gap)}
                              </td>
                              <td className="py-3 px-3 text-center">
                                <span className={`px-2.5 py-0.5 rounded text-[10px] font-black ${d.actual >= d.target ? "bg-emerald-500/20 text-emerald-800 dark:text-emerald-400" : "bg-rose-500/20 text-rose-800 dark:text-rose-400"}`}>
                                  {d.actual >= d.target ? "Tercapai" : "Under"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className={`p-5 sm:p-6 ${cardBg} border-2 rounded-3xl shadow-xl space-y-6`}>
                    <div className="flex flex-wrap justify-between items-center pb-4 border-b border-inherit gap-3">
                      <div>
                        <h3 className="text-base sm:text-lg font-black flex items-center gap-2 text-slate-950 dark:text-white">
                          <span><Target aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                          <span>TARGET VS ACHIEVEMENT (T/A) &amp; DRILLDOWN PRODUK</span>
                        </h3>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {/* Apple Devices */}
                      {(() => {
                        const items = overviewStats.appleItems || [];
                        const actual = items.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                        const target = targetAppleLOB;
                        const achv = calcAchv(actual, target);
                        const gap = actual - target;

                        const subList = [
                          {label:"iPhone",filterKey:"IPHONE",targetKey:"iphone"},
                          {label:"iPad",filterKey:"IPAD",targetKey:"ipad"},
                          {label:"MacBook",filterKey:"MAC",targetKey:"macbook"},
                          {label:"Apple Watch",filterKey:"WATCH",targetKey:"applewatch"}
                        ];


                        return (
                          <div className={`p-4 sm:p-5 rounded-2xl border ${innerBg} space-y-4`}>
                            <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-inherit/50">
                              <div className="flex items-center gap-3">
                                <RetailBrandLogo brand="Apple" size={26}/>
                                <div>
                                  <h4 className="text-sm sm:text-base font-black text-sky-600 dark:text-sky-400">
                                    Apple Devices
                                  </h4>
                                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-0.5">
                                    <strong>T/A:</strong> {formatIDR(target)} / <strong className="text-emerald-600 dark:text-emerald-400">{formatIDR(actual)}</strong>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-4 text-right">
                                <div>
                                  <div className={`text-sm sm:text-base font-black font-mono ${achv >= 100 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                                    {achv}% ({gap >= 0 ? `+${formatIDR(gap)}` : formatIDR(gap)})
                                  </div>
                                  <span className="text-[11px] text-slate-500 font-bold block">
                                    Estimate: <strong className="text-slate-800 dark:text-slate-200">{formatIDR(calcEst(actual))}</strong>
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => openLobDetailSheet("Seluruh Apple Devices Terjual", items)}
                                  className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-400 border border-sky-400/30 text-xs font-black transition active:scale-95"
                                >
                                  More Details ➔
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                              {subList.map((sub, idx) => {
                                const subItems = items.filter((t) => classifyAppleDeviceForReports(t)===sub.label);
                                const subActual = subItems.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                                const subTarget = selectedMonth !== targetSheetMonth ? 0 : Math.round((categoryTargets[sub.targetKey] || 0) * (periodType === "monthly" ? 1 : overviewStats.target > 0 && storeTotalTarget > 0 ? overviewStats.target / storeTotalTarget : 0));
                                const subAchv = subTarget>0?calcAchv(subActual, subTarget):null;
                                const subGap = subActual - subTarget;

                                return (
                                  <div key={idx} className={`p-3.5 rounded-xl border ${cardBg} text-xs space-y-2 shadow-sm`}>
                                    <div className="flex justify-between items-center">
                                      <span className="font-black text-[#17212f] dark:text-[#f4f7fb] uppercase tracking-wider">{sub.label}</span>
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${subAchv >= 100 ? "bg-emerald-500/15 text-[#087443] dark:text-[#75e4a9]" : "bg-amber-100 text-[#8b5500] dark:bg-amber-900/40 dark:text-[#ffd07d]"}`}>
                                        {subAchv===null?"N/A":subAchv+"%"}
                                      </span>
                                    </div>
                                    <div className="text-[11px] font-mono text-[#334155] dark:text-[#d3dce7] space-y-0.5">
                                      <div><strong>T/A:</strong> {formatIDR(subTarget)} / <span className="font-bold text-[#087443] dark:text-[#75e4a9]">{formatIDR(subActual)}</span></div>
                                      <div><strong>-/+:</strong> <span className={subGap >= 0 ? "text-[#087443] dark:text-[#75e4a9]" : "text-[#b42342] dark:text-[#ff8da4]"}>{subGap >= 0 ? `+${formatIDR(subGap)}` : formatIDR(subGap)}</span></div>
                                      <div><strong>Achievement Qty:</strong> {subItems.reduce((a,t)=>a+Math.max(0,Number(t.qty)||0),0)} unit</div><div><strong>Contribution:</strong> {actual>0?(subActual/actual*100).toFixed(1):"0.0"}%</div>
                                    </div>
                                    <div className="pt-1 border-t border-inherit/40 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => openLobDetailSheet(`Daftar ${sub.label} Terjual`, subItems)}
                                        className="text-[10px] font-black text-[#075bb5] dark:text-[#82c2ff] hover:underline flex items-center gap-1"
                                      >
                                        <span>More Details</span>
                                        <span>➔</span>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Android Devices */}
                      {(() => {
                        const items = overviewStats.androidItems || [];
                        const actual = items.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                        const target = targetAndroidLOB;
                        const achv = calcAchv(actual, target);
                        const gap = actual - target;

                        const androidBrands = [
                          { label: "Samsung Device", brandKey: "SAMSUNG", icon: "", weight: 0.55 },
                          { label: "Huawei Device", brandKey: "HUAWEI", icon: "", weight: 0.18 },
                          { label: "Xiaomi / Redmi Device", brandKey: "XIAOMI", icon: "", weight: 0.14 },
                          { label: "Oppo Device", brandKey: "OPPO", icon: "", weight: 0.08 },
                          { label: "Motorola & Lainnya", brandKey: "OTHER", icon: "", weight: 0.05 },
                        ];

                        return (
                          <div className={`p-4 sm:p-5 rounded-2xl border ${innerBg} space-y-4`}>
                            <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-inherit/50">
                              <div className="flex items-center gap-3">
                                <RetailBrandLogo brand="Android" size={26}/>
                                <div>
                                  <h4 className="text-sm sm:text-base font-black text-indigo-600 dark:text-indigo-400">
                                    Android Devices
                                  </h4>
                                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-0.5">
                                    <strong>T/A:</strong> {formatIDR(target)} / <strong className="text-emerald-600 dark:text-emerald-400">{formatIDR(actual)}</strong>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-4 text-right">
                                <div>
                                  <div className={`text-sm sm:text-base font-black font-mono ${achv >= 100 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                                    {achv}% ({gap >= 0 ? `+${formatIDR(gap)}` : formatIDR(gap)})
                                  </div>
                                  <span className="text-[11px] text-slate-500 font-bold block">
                                    Estimate: <strong className="text-slate-800 dark:text-slate-200">{formatIDR(calcEst(actual))}</strong>
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => openLobDetailSheet("Seluruh Android Devices Terjual", items)}
                                  className="px-3 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-400 border border-indigo-400/30 text-xs font-black transition active:scale-95"
                                >
                                  More Details ➔
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                              {androidBrands.map((b, idx) => {
                                const brandItems = b.brandKey === "OTHER"
                                  ? items.filter((t) => !["SAMSUNG", "HUAWEI", "XIAOMI", "OPPO"].includes((t.brand || "").toUpperCase()))
                                  : items.filter((t) => (t.brand || "").toUpperCase().includes(b.brandKey));

                                const bActual = brandItems.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                                const bTarget = Math.round(target * b.weight);
                                const bAchv = calcAchv(bActual, bTarget);
                                const bGap = bActual - bTarget;

                                return (
                                  <div key={idx} className={`p-3.5 rounded-xl border ${cardBg} text-xs space-y-2 shadow-sm`}>
                                    <div className="flex justify-between items-center">
                                      <span className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                        <AndroidBrandLabel brand={b.label} size={22}/>
                                      </span>
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${bAchv >= 100 ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-amber-500/15 text-amber-600 dark:text-amber-400"}`}>
                                        {bAchv}%
                                      </span>
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 space-y-0.5">
                                      <div><strong>T/A:</strong> {formatIDR(bTarget)} / <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatIDR(bActual)}</span></div>
                                      <div><strong>-/+:</strong> <span className={bGap >= 0 ? "text-emerald-600" : "text-rose-600"}>{bGap >= 0 ? `+${formatIDR(bGap)}` : formatIDR(bGap)}</span></div>
                                      <div><strong>Estimate:</strong> {formatIDR(calcEst(bActual))}</div>
                                    </div>
                                    <div className="pt-1 border-t border-inherit/40 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => openLobDetailSheet(`Daftar ${b.label} Terjual`, brandItems)}
                                        className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                                      >
                                        <span>More Details</span>
                                        <span>➔</span>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Accessories */}
                      {(() => {
                        const items = overviewStats.accItems || [];
                        const actual = items.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                        const target = targetAccessoriesLOB;
                        const achv = calcAchv(actual, target);
                        const gap = actual - target;

                        return (
                          <div className={`p-4 sm:p-5 rounded-2xl border ${innerBg} space-y-4`}>
                            <div className="flex flex-wrap justify-between items-center gap-3">
                              <div className="flex items-center gap-3">
                                <span className="text-2xl"><Plug aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                                <div>
                                  <h4 className="text-sm sm:text-base font-black text-amber-600 dark:text-amber-400">
                                    Accessories (Cases, Chargers &amp; Audio)
                                  </h4>
                                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-0.5">
                                    <strong>T/A:</strong> {formatIDR(target)} / <strong className="text-emerald-600 dark:text-emerald-400">{formatIDR(actual)}</strong>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-4 text-right">
                                <div>
                                  <div className={`text-sm sm:text-base font-black font-mono ${achv >= 100 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                                    {achv}% ({gap >= 0 ? `+${formatIDR(gap)}` : formatIDR(gap)})
                                  </div>
                                  <span className="text-[11px] text-slate-500 font-bold block">
                                    Estimate: <strong className="text-slate-800 dark:text-slate-200">{formatIDR(calcEst(actual))}</strong>
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => openLobDetailSheet("Seluruh Aksesoris Supplier Terjual", items)}
                                  className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-400 border border-amber-400/30 text-xs font-black transition active:scale-95"
                                >
                                  More Details ➔
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* VAS */}
                      {(() => {
                        const items = overviewStats.vasItems || [];
                        const actual = items.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                        const target = targetVasLOB;
                        const achv = calcAchv(actual, target);
                        const gap = actual - target;

                        const vasSubs = [
                          { label: "Qoala Protection", filterKey: "QOALA", icon: "", weight: 0.65 },
                          { label: "Telkomsel Halo/Data", filterKey: "TELKOMSEL", icon: "", weight: 0.15 },
                          { label: "XL Prioritas (MyPrio)", filterKey: "XL", icon: "", weight: 0.12 },
                          { label: "Indosat IM3", filterKey: "INDOSAT", icon: "", weight: 0.08 },
                        ];

                        return (
                          <div className={`p-4 sm:p-5 rounded-2xl border ${innerBg} space-y-4`}>
                            <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-inherit/50">
                              <div className="flex items-center gap-3">
                                <ShieldCheck size={24}/>
                                <div>
                                  <h4 className="text-sm sm:text-base font-black text-purple-600 dark:text-purple-400">
                                    Value-Added Services (VAS &amp; Warranty)
                                  </h4>
                                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-0.5">
                                    <strong>T/A:</strong> {formatIDR(target)} / <strong className="text-emerald-600 dark:text-emerald-400">{formatIDR(actual)}</strong>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-4 text-right">
                                <div>
                                  <div className={`text-sm sm:text-base font-black font-mono ${achv >= 100 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                                    {achv}% ({gap >= 0 ? `+${formatIDR(gap)}` : formatIDR(gap)})
                                  </div>
                                  <span className="text-[11px] text-slate-500 font-bold block">
                                    Estimate: <strong className="text-slate-800 dark:text-slate-200">{formatIDR(calcEst(actual))}</strong>
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => openLobDetailSheet("Seluruh Transaksi Layanan VAS Terjual", items)}
                                  className="px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-700 dark:text-purple-400 border border-purple-400/30 text-xs font-black transition active:scale-95"
                                >
                                  More Details ➔
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                              {vasSubs.map((vs, idx) => {
                                const vsItems = items.filter((t) => {
                                  const pUpper = (t.productName || "").toUpperCase();
                                  const bUpper = (t.brand || "").toUpperCase();
                                  return bUpper.includes(vs.filterKey) || pUpper.includes(vs.filterKey);
                                });

                                const vsActual = vsItems.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                                const vsTarget = Math.round(target * vs.weight);
                                const vsAchv = calcAchv(vsActual, vsTarget);
                                const vsGap = vsActual - vsTarget;

                                return (
                                  <div key={idx} className={`p-3.5 rounded-xl border ${cardBg} text-xs space-y-2 shadow-sm`}>
                                    <div className="flex justify-between items-center">
                                      <span className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                        <RetailBrandLogo brand={vs.filterKey} size={20}/>
                                        <span>{vs.label}</span>
                                      </span>
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${vsAchv >= 100 ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-amber-500/15 text-amber-600 dark:text-amber-400"}`}>
                                        {vsAchv}%
                                      </span>
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 space-y-0.5">
                                      <div><strong>T/A:</strong> {formatIDR(vsTarget)} / <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatIDR(vsActual)}</span></div>
                                      <div><strong>-/+:</strong> <span className={vsGap >= 0 ? "text-emerald-600" : "text-rose-600"}>{vsGap >= 0 ? `+${formatIDR(vsGap)}` : formatIDR(vsGap)}</span></div>
                                      <div><strong>Estimate:</strong> {formatIDR(calcEst(vsActual))}</div>
                                    </div>
                                    <div className="pt-1 border-t border-inherit/40 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => openLobDetailSheet(`Daftar ${vs.label} Terjual`, vsItems)}
                                        className="text-[10px] font-black text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"
                                      >
                                        <span>More Details</span>
                                        <span>➔</span>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
                </>
              )}

              {/* TAB 2: WEEKLY SALES (WoW) */}
              {activeTab === "weekly-sales" && (
                <div className="space-y-5">
                  <section className={`p-5 ${cardBg} border-2 rounded-3xl shadow-xl space-y-5`}>
                    <div className="flex justify-between items-center flex-wrap gap-3">
                      <div><h2 className="text-lg font-black text-slate-950 dark:text-white">WEEKLY PERFORMANCE — MINGGU–SABTU</h2><p className="text-xs text-slate-500">Target mingguan = target bulanan ÷ jumlah hari bulan × hari dalam week. Week selalu Minggu–Sabtu (7 hari), termasuk lintas bulan. Target hanya dihitung untuk hari pada bulan terpilih.</p></div>
                      <select className="rounded-xl border px-3 py-2 bg-white text-slate-950 dark:bg-slate-800 dark:text-white" value={Math.min(calendarWeekIndex,Math.max(0,calendarWeekly.weeks.length-1))} onChange={e=>{setWowRange(null);setCalendarWeekIndex(Number(e.target.value));}}>{calendarWeekly.weeks.map((w,i)=><option key={i} value={i}>{w.label} · {w.start} s.d. {w.end}</option>)}</select>
                    </div>
                    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-400/30 p-3"><label className="text-xs font-semibold">From Date<input type="date" value={wowFrom} onChange={e=>setWowFrom(e.target.value)} className="block mt-1 rounded-xl border p-2 bg-white dark:bg-slate-800"/></label><label className="text-xs font-semibold">To Date<input type="date" min={wowFrom||undefined} value={wowTo} onChange={e=>setWowTo(e.target.value)} className="block mt-1 rounded-xl border p-2 bg-white dark:bg-slate-800"/></label><button disabled={!wowFrom||!wowTo||wowTo<wowFrom} onClick={()=>setWowRange({from:wowFrom,to:wowTo})} className="rounded-xl bg-slate-700 text-white px-4 py-2 disabled:opacity-40">Apply</button><button onClick={()=>{setWowRange(null);setWowFrom("");setWowTo("");}} className="rounded-xl border px-4 py-2">Reset</button>{wowRange&&<span className="text-xs">Custom: {wowRange.from} – {wowRange.to} · Pembanding periode sebelumnya dengan durasi sama. Target hanya untuk bulan terpilih.</span>}</div>
                    {calendarWeekly.current && (() => {
                      const w=calendarWeekly.current, prev=calendarWeekly.previous;
                      const amount=(rows:RawTransaction[])=>rows.reduce((n,t)=>n+t.amount,0);
                      const qty=(rows:RawTransaction[])=>rows.reduce((n,t)=>n+t.qty,0);
                      const growth=prev&&prev.amount>0?(w.amount-prev.amount)/prev.amount*100:null;
                      const dailyGrowth=prev&&prev.amount>0&&w.observedDays>0&&prev.observedDays>0?((w.amount/w.observedDays)/(prev.amount/prev.observedDays)-1)*100:null;
                      const inv=new Set(w.rows.map(t=>t.invoice).filter(Boolean)).size;
                      const groups=["Apple","Android","ACC","VAS"];
                      const groupOf=(t:RawTransaction)=>{const g=(t.groupCategory||"").toUpperCase(),p=(t.productType||"").toUpperCase(),b=(t.brand||"").toUpperCase();return g.includes("VAS")||p.includes("VAS")?"VAS":g.includes("ACC")||p.includes("ACC")?"ACC":g.includes("APPLE")||b.includes("APPLE")||b.includes("IPHONE")?"Apple":"Android";};
                      const staff=[...new Set(w.rows.map(t=>t.salesId||t.salesName))].map(id=>{const rows=w.rows.filter(t=>(t.salesId||t.salesName)===id);const monthly=staffTargets[id]||0;return {id,name:rows[0]?.salesName||id,amount:amount(rows),qty:qty(rows),invoices:new Set(rows.map(t=>t.invoice)).size,target:monthly/(new Date(Number(selectedMonth.slice(-4)),["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"].findIndex(n=>selectedMonth.startsWith(n))+1,0).getDate()||30)*w.days,acc:amount(rows.filter(t=>groupOf(t)==="ACC")),vas:amount(rows.filter(t=>groupOf(t)==="VAS"))};}).sort((a,b)=>b.amount-a.amount);
                      const products=[...new Set(w.rows.map(t=>t.productName))].map(name=>{const rows=w.rows.filter(t=>t.productName===name);return {name,qty:qty(rows),amount:amount(rows)};}).sort((a,b)=>b.qty-a.qty).slice(0,10);
                      const days=Array.from({length:w.days},(_,i)=>{const d=new Date(w.start+"T12:00:00");d.setDate(d.getDate()+i);const iso=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");const rows=w.rows.filter(t=>t.isoDate===iso);return {iso,amount:amount(rows),rows};});
                      const maxDay=Math.max(calendarWeekly.dailyTarget,...days.map(d=>d.amount),1);
                      return <div className="space-y-5">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          {([{label:"SALES "+w.label,value:formatIDR(w.amount),detail:"Target "+formatIDR(w.target)+" · "+(w.target>0?(w.amount/w.target*100).toFixed(1)+"%":"Target belum tersedia")},{label:"GROWTH ACTUAL",value:growth===null?"—":(growth>=0?"+":"")+growth.toFixed(1)+"%",detail:prev?prev.start+" – "+prev.end:"Week sebelumnya tidak tersedia"},{label:"TRANSAKSI · UPT",value:inv+" · "+(inv?qty(w.rows)/inv:0).toFixed(2),detail:qty(w.rows)+" unit"},{label:"GROWTH DAILY AVG",value:dailyGrowth===null?"—":(dailyGrowth>=0?"+":"")+dailyGrowth.toFixed(1)+"%",detail:w.observedDays+" hari teramati vs "+(prev?.observedDays||0)+" hari sebelumnya"}] as const).map(k=><div key={k.label} className={`min-w-0 overflow-hidden p-3 sm:p-4 rounded-2xl border ${innerBg}`}><div className="text-xs font-bold text-slate-500">{k.label}</div><div className="min-w-0 break-words text-[clamp(12px,3.4vw,18px)] leading-snug font-black text-slate-950 dark:text-white">{k.value}</div><div className="min-w-0 break-words text-xs text-slate-500">{k.detail}</div></div>)}
                        </div>
                        <div className={`p-4 rounded-2xl border ${innerBg}`}><h3 className="font-black text-slate-950 dark:text-white mb-3">{wowRange?"Harian Custom Period":"Harian Minggu–Sabtu"} · Target/Hari {formatIDR(calendarWeekly.dailyTarget)}</h3><div className="grid gap-2 items-end h-44 overflow-x-auto" style={{gridTemplateColumns:`repeat(${days.length}, minmax(36px, 1fr))`}}>{days.map(d=><div key={d.iso} className="flex flex-col items-center justify-end h-full gap-1"><span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{formatCompactIDR(d.amount)}</span><div className={`w-full rounded-t-lg ${d.amount>=calendarWeekly.dailyTarget?"bg-blue-500":"bg-rose-400"}`} style={{height:Math.max(3,d.amount/maxDay*115)+"px"}}/><span className="text-[10px] text-slate-500">{d.iso.slice(8)}</span></div>)}</div><div className="overflow-x-auto mt-4"><table className="w-full min-w-[620px] text-xs"><thead><tr>{["Hari","Sales","Apple","Android","ACC","VAS","Inv","UPT","ACH"].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead><tbody>{days.map(d=><tr key={d.iso} className="border-t border-slate-400/20"><td className="p-2">{d.iso}</td><td className="p-2 font-bold">{formatCompactIDR(d.amount)}</td>{groups.map(g=><td key={g} className="p-2">{formatCompactIDR(amount(d.rows.filter(t=>groupOf(t)===g)))}</td>)}<td className="p-2">{new Set(d.rows.map(t=>t.invoice)).size}</td><td className="p-2">{(qty(d.rows)/Math.max(1,new Set(d.rows.map(t=>t.invoice)).size)).toFixed(1)}</td><td className="p-2">{calendarWeekly.dailyTarget?(d.amount/calendarWeekly.dailyTarget*100).toFixed(0)+"%":"—"}</td></tr>)}</tbody></table></div></div>
                        <div className="grid lg:grid-cols-2 gap-4">
                          <div className={`p-4 rounded-2xl border ${innerBg}`}><h3 className="font-black text-slate-950 dark:text-white mb-3">Per Grup · Actual vs Target Week</h3>{groups.map(g=>{const actual=amount(w.rows.filter(t=>groupOf(t)===g));return <div key={g} className="py-2 border-b border-slate-400/20 text-xs"><div className="flex justify-between"><strong>{g}</strong><span>{formatIDR(actual)}</span></div><div className="h-2 bg-slate-400/20 rounded-full mt-1"><div className="h-full bg-blue-500 rounded-full" style={{width:Math.min(100,w.amount?actual/w.amount*100:0)+"%"}}/></div></div>})}</div>
                          <div className={`p-4 rounded-2xl border ${innerBg}`}><h3 className="font-black text-slate-950 dark:text-white mb-3">Staff {w.label} · Ranking</h3>{staff.map((st,i)=><div key={st.id} className="flex justify-between gap-2 py-2 border-b border-slate-400/20 text-xs"><span>{i+1}. {st.name}<span className="block text-[10px] text-slate-500">ACC {formatCompactIDR(st.acc)} · VAS {formatCompactIDR(st.vas)} · {st.invoices} trx</span></span><strong>{formatCompactIDR(st.amount)} · {st.target?(st.amount/st.target*100).toFixed(0)+"%":"—"}</strong></div>)}</div>
                          <div className={`p-4 rounded-2xl border ${innerBg}`}><h3 className="font-black text-slate-950 dark:text-white mb-3">Top Produk {w.label}</h3>{products.map((p,i)=><div key={p.name} className="flex justify-between gap-2 py-2 border-b border-slate-400/20 text-xs"><span>{i+1}. {p.name}</span><strong>{p.qty} · {formatCompactIDR(p.amount)}</strong></div>)}</div>
                          <div className={`p-4 rounded-2xl border ${innerBg}`}><h3 className="font-black text-slate-950 dark:text-white mb-3">Tren Week Bulan Ini</h3><div className="flex items-end gap-3 h-36">{calendarWeekly.weeks.map((wk,i)=><button key={i} onClick={()=>{setWowRange(null);setCalendarWeekIndex(i);}} className="flex-1 flex flex-col items-center justify-end h-full gap-1"><span className="text-[10px]">{formatCompactIDR(wk.amount)}</span><div className="w-full bg-blue-500 rounded-t" style={{height:Math.max(3,wk.amount/Math.max(1,...calendarWeekly.weeks.map(x=>x.amount))*95)+"px"}}/><span className="text-xs">{wk.label}</span></button>)}</div></div>
                        </div>
                        <div className={`p-4 rounded-2xl border overflow-x-auto ${innerBg}`}><h3 className="font-black text-slate-950 dark:text-white mb-3">Comparison per LOB · {w.label} vs Week Lalu</h3><table className="w-full min-w-[600px] text-xs"><thead><tr>{["LOB","Qty Ini","Qty Lalu","Δ Qty","Value Ini","Value Lalu","Δ Value","Growth"].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead><tbody>{groups.map(g=>{const a=w.rows.filter(t=>groupOf(t)===g),b=prev?.rows.filter(t=>groupOf(t)===g)||[];const va=amount(a),vb=amount(b);return <tr key={g} className="border-t border-slate-400/20"><td className="p-2 font-bold">{g}</td><td className="p-2">{qty(a)}</td><td className="p-2">{prev?qty(b):"—"}</td><td className="p-2">{prev?qty(a)-qty(b):"—"}</td><td className="p-2">{formatIDR(va)}</td><td className="p-2">{prev?formatIDR(vb):"—"}</td><td className="p-2">{prev?formatIDR(va-vb):"—"}</td><td className="p-2">{prev&&vb?(va/vb*100-100).toFixed(1)+"%":"—"}</td></tr>})}</tbody></table></div>
                      </div>;
                    })()}
                  </section>
                  {calendarWeekly.current && (()=>{const w=calendarWeekly.current,prev=calendarWeekly.previous; const get=(rows:RawTransaction[])=>buildAccessories(rows.map(t=>({...t,groupCategory:t.accessorySourceGroup??t.groupCategory}))).filter(x=>currentSalesRole!=="Staff"||x.salesId===currentSalesId);return <AccessoriesIntelligence rows={get(w.rows)} previous={prev?get(prev.rows):undefined} period={w.label+" · "+w.start+" – "+w.end+(prev?" vs "+prev.start+" – "+prev.end:"")} isDark={isDark}/>})()}
                  <section className={`p-5 ${cardBg} border-2 rounded-3xl shadow-xl space-y-4`}>
                    <h2 className="text-lg font-black text-slate-950 dark:text-white"><Package aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> RINCIAN PENJUALAN WEEK BERJALAN VS WEEK SEBELUMNYA</h2>
                    <p className="text-xs text-slate-500">Pembanding lintas bulan otomatis. Growth Actual = perubahan omzet total; Growth Daily Average = perubahan rata-rata omzet per hari teramati.</p>
                    {calendarWeekly.current && (() => {
                      const w=calendarWeekly.current,prev=calendarWeekly.previous;
                      const focus=["AVANA","INCASE","INCIPIO","ITSKIN","RIVERCASE","TUCANO","UAG","IFROGZ","ZAG","ZAAG","MUTUALL","KRATOS","VERBATIM","MEDPOIN","ARC PULSE","FLAUNT","CARE","KATE SPADE","IBACKS","KAIZEN","RAPTIC"];
                      const sum=(rows:RawTransaction[])=>({qty:rows.reduce((n,t)=>n+(Number(t.qty)||0),0),amount:rows.reduce((n,t)=>n+(Number(t.amount)||0),0)});
                      const category=(t:RawTransaction)=>{
                        const group=(t.groupCategory||"").toUpperCase(),type=(t.productType||"").toUpperCase(),brand=(t.brand||"").toUpperCase(),name=(t.productName||"").toUpperCase();
                        if(group.includes("VAS")||type.includes("VAS")||/QOALA|TELKOMSEL|INDOSAT|\bXL\b/.test(name+" "+brand+" "+group))return "VAS";
                        if(group.includes("ACC")||type.includes("ACC")||group.includes("ACCESSOR"))return "Accessories";
                        if(group.includes("APPLE")||brand.includes("APPLE")||/IPHONE|IPAD|MACBOOK|AIRPODS|APPLE WATCH/.test(name))return "Apple Devices";
                        if(group.includes("ANDROID")||/SAMSUNG|OPPO|HUAWEI|XIAOMI|MOTOROLA|INFINIX/.test(brand+" "+name))return "Android Devices";
                        return "Lainnya";
                      };
                      const specs=[
                        {title:"Apple Devices",filter:(t:RawTransaction)=>category(t)==="Apple Devices",detail:(t:RawTransaction)=>classifyAppleDeviceForReports(t)||t.productType||"Apple"},
                        {title:"Android Devices",filter:(t:RawTransaction)=>category(t)==="Android Devices",detail:(t:RawTransaction)=>["SAMSUNG","OPPO","HUAWEI","XIAOMI","MOTOROLA","INFINIX"].find(x=>(t.brand+" "+t.productName).toUpperCase().includes(x))||t.brand||"Android Lainnya"},
                        {title:"Accessories (All Category)",filter:(t:RawTransaction)=>category(t)==="Accessories",detail:(t:RawTransaction)=>t.productType||t.brand||"Accessories"},
                        {title:"Accessories Referensi (Brand Focus)",filter:(t:RawTransaction)=>category(t)==="Accessories"&&focus.some(x=>(t.supplier+" "+t.brand+" "+t.productName).toUpperCase().includes(x)),detail:(t:RawTransaction)=>focus.find(x=>(t.supplier+" "+t.brand+" "+t.productName).toUpperCase().includes(x))||"Lainnya"},
                        {title:"VAS",filter:(t:RawTransaction)=>category(t)==="VAS",detail:(t:RawTransaction)=>["QOALA","TELKOMSEL","INDOSAT","XL"].find(x=>(t.brand+" "+t.productName+" "+t.productType).toUpperCase().includes(x))||"VAS Lainnya"}
                      ];
                      return <div className="space-y-4">{specs.map(spec=>{
                        const current=w.rows.filter(spec.filter),prior=(prev?.rows||[]).filter(spec.filter),now=sum(current),before=sum(prior);
                        const names=[...new Set([...current,...prior].map(spec.detail))].sort();
                        const actualGrowth=prev&&before.amount>0?(now.amount/before.amount-1)*100:null;
                        const dailyAvgGrowth=prev&&before.amount>0&&w.observedDays&&prev.observedDays?((now.amount/w.observedDays)/(before.amount/prev.observedDays)-1)*100:null;
                        return <div key={spec.title} className={`p-4 rounded-2xl border ${innerBg} space-y-3`}>
                          <div className="flex flex-wrap justify-between gap-3 items-center"><h3 className="font-black text-slate-950 dark:text-white">{spec.title}</h3><span className="text-xs text-slate-500">{w.label} ({w.start} – {w.end}) {prev?"vs "+prev.label+" ("+prev.start+" – "+prev.end+")":"· belum ada week sebelumnya"}</span></div>
                          <div className="grid grid-cols-2 gap-3 text-xs"><div className="p-3 rounded-xl bg-blue-500/10"><strong className="block">Week Berjalan · {w.label}</strong><span>{now.qty} Qty · {formatIDR(now.amount)}</span></div><div className="p-3 rounded-xl bg-slate-500/10"><strong className="block">Week Sebelumnya · {prev?.label||"—"}</strong><span>{prev?before.qty+" Qty · "+formatIDR(before.amount):"Belum tersedia"}</span></div></div>
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-200">Growth Actual: {actualGrowth===null?"—":actualGrowth.toFixed(1)+"%"} · Growth Daily Average: {dailyAvgGrowth===null?"—":dailyAvgGrowth.toFixed(1)+"%"}</div><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-xs text-left"><thead><tr className="border-b border-slate-400/30">{["Brand / Kategori","Qty Week Ini","Amount Week Ini","Qty Week Lalu","Amount Week Lalu","Δ Qty","Δ Amount","Growth Actual","Growth Daily Avg"].map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{names.map(name=>{const a=sum(current.filter(t=>spec.detail(t)===name)),b=sum(prior.filter(t=>spec.detail(t)===name));const expandable=spec.title==="Android Devices"||spec.title==="Apple Devices";const selected=spec.title==="Apple Devices"?weeklyAppleCategory:weeklyAndroidBrand;const setSelected=spec.title==="Apple Devices"?setWeeklyAppleCategory:setWeeklyAndroidBrand;return <React.Fragment key={name}><tr className="border-b border-slate-400/20"><td className="p-2 font-bold">{expandable?<button type="button" aria-expanded={selected===name} onClick={()=>setSelected(selected===name?"":name)} className="flex items-center gap-2 text-left text-sky-700 dark:text-sky-300"><ChevronDown size={16} className={selected===name?"":"-rotate-90"}/>{spec.title==="Android Devices"?<AndroidBrandLabel brand={name} size={24}/>:name}</button>:name}</td><td className="p-2">{a.qty}</td><td className="p-2">{formatIDR(a.amount)}</td><td className="p-2">{prev?b.qty:"—"}</td><td className="p-2">{prev?formatIDR(b.amount):"—"}</td><td className="p-2">{prev?a.qty-b.qty:"—"}</td><td className="p-2">{prev?formatIDR(a.amount-b.amount):"—"}</td><td className="p-2">{prev&&b.amount?((a.amount/b.amount-1)*100).toFixed(1)+"%":"—"}</td><td className="p-2">{prev&&b.amount&&w.observedDays&&prev.observedDays?(((a.amount/w.observedDays)/(b.amount/prev.observedDays)-1)*100).toFixed(1)+"%":"—"}</td></tr>{expandable&&selected===name&&<tr><td colSpan={9} className="p-2"><div className="rounded-2xl border border-slate-400/30 bg-white/70 dark:bg-slate-800/70 p-3 space-y-3"><div className="flex flex-wrap gap-4 items-center"><strong>{name} · {weeklyBreakdownTabs[spec.title+"|"+name]==="staff"?"Staff Contribution":"Product Breakdown"}</strong><span>ASP: {a.qty>0?formatIDR(a.amount/a.qty):"—"}</span><span>Contribution {spec.title==="Apple Devices"?"Apple":"Android"}: {now.amount>0?(a.amount/now.amount*100).toFixed(1)+"%":"—"}</span></div>{(()=>{const c=current.filter(t=>spec.detail(t)===name),p=prior.filter(t=>spec.detail(t)===name);const tabKey=spec.title+"|"+name;const staffMode=weeklyBreakdownTabs[tabKey]==="staff";const key=(t:RawTransaction)=>staffMode?(String(t.salesId||"").trim()||t.salesName?.trim()||"Unknown"):(t.sapArticle?.trim()||t.productName?.trim()||"Unknown");const rows=[...new Set([...c,...p].map(key))].map(k=>{const cr=c.filter(t=>key(t)===k),pr=p.filter(t=>key(t)===k),sample=cr[0]||pr[0];return {k,label:staffMode?(sample.salesName||"Staff tidak diketahui"):(sample.productName||"Tanpa nama"),sku:staffMode?null:sample.sapArticle,ca:sum(cr),pa:sum(pr)}}).sort((x,y)=>staffMode?y.ca.amount-x.ca.amount:y.ca.qty-x.ca.qty||y.ca.amount-x.ca.amount);return <><div className="flex flex-wrap gap-2" role="group" aria-label="Breakdown view">{["product","staff"].map(mode=><button key={mode} type="button" aria-pressed={staffMode===(mode==="staff")} onClick={()=>setWeeklyBreakdownTabs(old=>({...old,[tabKey]:mode}))} className={"rounded-lg px-3 py-2 font-semibold "+(staffMode===(mode==="staff")?"bg-blue-600 text-white":"bg-slate-500/10")}>{mode==="staff"?"Staff Contribution":"Product Breakdown"}</button>)}</div><table className="w-full text-xs"><thead><tr className="border-b border-slate-400/30">{[staffMode?"Staff":"Product / SAP Article","Qty Ini","Value Ini","Qty Lalu","Value Lalu","Δ Qty","Δ Value","Growth","ASP","Contribution"].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.k} className="border-b border-slate-400/20"><td className="p-2 font-semibold">{row.label}<span className="block text-[10px] text-slate-500 dark:text-slate-400">{row.sku||""}</span></td><td className="p-2">{row.ca.qty}</td><td className="p-2">{formatIDR(row.ca.amount)}</td><td className="p-2">{prev?row.pa.qty:"—"}</td><td className="p-2">{prev?formatIDR(row.pa.amount):"—"}</td><td className="p-2">{prev?row.ca.qty-row.pa.qty:"—"}</td><td className="p-2">{prev?formatIDR(row.ca.amount-row.pa.amount):"—"}</td><td className="p-2">{prev&&row.pa.amount>0?((row.ca.amount/row.pa.amount-1)*100).toFixed(1)+"%":"N/A"}</td><td className="p-2">{row.ca.qty>0?formatIDR(row.ca.amount/row.ca.qty):"—"}</td><td className="p-2">{a.amount>0?(row.ca.amount/a.amount*100).toFixed(1)+"%":"—"}</td></tr>)}</tbody></table></>})()}</div></td></tr>}</React.Fragment>})}</tbody></table>{names.length===0&&<p className="text-xs text-slate-500 py-3">Belum ada penjualan pada kategori ini.</p>}</div>
                        </div>;
                      })}</div>;
                    })()}
                  </section>
                </div>
              )}

              {/* TAB KHUSUS: QOALA PROTECTION */}
              {activeTab === "qoala-ar" && (
                <div className="space-y-6 sm:space-y-8">
                  <div className={`p-5 sm:p-6 ${cardBg} border-2 rounded-3xl shadow-xl space-y-4`}>
                    <div className="flex flex-wrap justify-between items-center gap-4">
                      <div>
                        <h2 className="text-base sm:text-lg font-black flex items-center gap-2 text-slate-950 dark:text-white">
                          <ShieldCheck size={17}/>
                          <span>QOALA PROTECTION &amp; ATTACHMENT RATE (AR %)</span>
                        </h2>
                        <p className={`text-xs ${textMuted} mt-0.5`}>
                          Periode: {periodType.toUpperCase()} ({periodType === "daily" ? selectedDate : periodType === "weekly" ? selectedWeek : selectedMonth})
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
                      <div className={`p-4 rounded-2xl border ${innerBg}`}>
                        <span className={`text-[10px] font-black uppercase tracking-wider ${textMuted} block`}>Store Attachment Rate</span>
                        <div className="text-2xl sm:text-3xl font-black mt-1 font-mono text-emerald-600 dark:text-emerald-400">
                          {qoalaAnalytics.storeAR}%
                        </div>
                      </div>
                      <div className={`p-4 rounded-2xl border ${innerBg}`}>
                        <span className={`text-[10px] font-black uppercase tracking-wider ${textMuted} block`}>Total Polis Terjual</span>
                        <div className="text-2xl sm:text-3xl font-black mt-1 text-sky-600 dark:text-sky-400 font-mono">
                          {qoalaAnalytics.totalQoalaQty} Unit
                        </div>
                      </div>
                      <div className={`p-4 rounded-2xl border ${innerBg}`}>
                        <span className={`text-[10px] font-black uppercase tracking-wider ${textMuted} block`}>Total Device Terjual</span>
                        <div className="text-2xl sm:text-3xl font-black mt-1 text-slate-900 dark:text-white font-mono">
                          {qoalaAnalytics.totalDeviceQty} Unit
                        </div>
                      </div>
                      <div className={`p-4 rounded-2xl border ${innerBg}`}>
                        <span className={`text-[10px] font-black uppercase tracking-wider ${textMuted} block`}>Total Omset Premi</span>
                        <div className="text-2xl sm:text-3xl font-black mt-1 text-emerald-600 dark:text-emerald-400 font-mono">
                          {formatIDR(qoalaAnalytics.totalQoalaAmount)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* QOALA RANKING AND PRODUCT DETAIL */}
              {activeTab === "qoala-ar" && (
                <div className="space-y-6">
                  <div className={cardBg + " p-5 sm:p-6 border rounded-3xl space-y-3"}>
                    <h3 className="text-base font-black text-slate-950 dark:text-white"><Trophy aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Top to Bottom Staff — Qoala AR %</h3>
                    <p className={textMuted + " text-xs"}>AR = Qty Qoala ÷ Qty device terjual × 100%. Staff tanpa penjualan device ditampilkan tanpa AR.</p>
                    <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-xs text-slate-900 dark:text-slate-100">
                      <thead><tr className="border-b border-slate-300 dark:border-slate-700">{["Rank","Staff / Sales ID","Device Qty","Qoala Qty","AR %","Omset Qoala"].map(h=><th key={h} className="p-3 text-left">{h}</th>)}</tr></thead>
                      <tbody>{qoalaDetails.ranking.map((staff,i)=><tr key={staff.id} className="border-b border-slate-200 dark:border-slate-700">
                        <td className="p-3 font-black">{i+1}</td><td className="p-3">{staff.name}<div className="opacity-60">{staff.id}</div></td>
                        <td className="p-3">{staff.devices}</td><td className="p-3">{staff.qoala}</td>
                        <td className="p-3 font-black">{staff.devices ? staff.ar.toFixed(1)+"%" : "N/A"}</td>
                        <td className="p-3">{formatIDR(staff.amount)}</td>
                      </tr>)}</tbody>
                    </table></div>
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <div className={cardBg + " p-5 border rounded-3xl space-y-3"}>
                      <h3 className="font-black text-slate-950 dark:text-white"><ShieldCheck aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Detail Produk Qoala Terjual</h3>
                      <div className="overflow-x-auto"><table className="w-full text-xs text-slate-900 dark:text-slate-100">
                        <thead><tr><th className="p-2 text-left">Produk Qoala</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Omset</th></tr></thead>
                        <tbody>{qoalaDetails.products.map(p=><tr key={p.name} className="border-t border-slate-200 dark:border-slate-700"><td className="p-2">{p.name}</td><td className="p-2 text-right">{p.qty}</td><td className="p-2 text-right">{formatIDR(p.amount)}</td></tr>)}</tbody>
                      </table></div>
                    </div>
                    <div className={cardBg + " p-5 border rounded-3xl space-y-3"}>
                      <h3 className="font-black text-slate-950 dark:text-white"><ScanBarcode aria-hidden="true" size={18} className="inline-block shrink-0 align-[-3px] mr-1" /> Detail Device Terjual &amp; Attachment</h3>
                      <p className={textMuted + " text-xs"}>Attachment diestimasi dari kecocokan nomor invoice antara Qoala dan device.</p>
                      <div className="overflow-x-auto"><table className="w-full text-xs text-slate-900 dark:text-slate-100">
                        <thead><tr><th className="p-2 text-left">Device</th><th className="p-2 text-right">Terjual</th><th className="p-2 text-right">Qoala Attached</th></tr></thead>
                        <tbody>{(showAllQoalaDevices ? qoalaDetails.devices : qoalaDetails.devices.slice(0, 10)).map(p=><tr key={p.name} className="border-t border-slate-200 dark:border-slate-700"><td className="p-2">{p.name}</td><td className="p-2 text-right">{p.qty}</td><td className="p-2 text-right">{p.attached}</td></tr>)}</tbody>
                      </table></div>
                      {qoalaDetails.devices.length > 10 && (
                        <button type="button" onClick={() => setShowAllQoalaDevices(v => !v)} className="w-full rounded-xl border border-sky-500/40 px-4 py-2 text-xs font-black text-sky-700 dark:text-sky-300 hover:bg-sky-500/10">
                          {showAllQoalaDevices ? "Show Less — Tampilkan 10 Device" : "More Details — Lihat Semua " + qoalaDetails.devices.length + " Device"}
                        </button>
                      )}
                      {qoalaDetails.unmatchedQty > 0 && <p className="text-xs text-amber-600">Sebanyak {qoalaDetails.unmatchedQty} polis belum dapat dipasangkan dengan device berdasarkan invoice.</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* CUSTOMER ENGAGEMENT TRACKER */}
{activeTab==="customer-engagement"&&(()=>{
const people=new Map<string,string>();transactions.forEach(t=>{if(t.salesId&&t.salesName)people.set(t.salesId,t.salesName)});if(currentSalesId&&currentSalesId!==ADMIN_ID&&currentSalesName&&currentSalesName!=="Staff"&&!people.has(currentSalesId))people.set(currentSalesId,currentSalesName);
const now=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const from=engPeriod==="today"?now:engPeriod==="week"?(()=>{const d=new Date(now+"T12:00:00Z");d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)})():now.slice(0,7)+"-01";
const within=(d:string)=>d>=from&&d<=now;
const rows=engRows.filter(r=>within(r.date)),sales=transactions.filter(t=>within(t.isoDate));
const cats=["CX","New Member","Google Review"];
const sums=cats.map(c=>rows.filter(r=>r.category===c).reduce((n,r)=>n+Number(r.qty||0),0));
const invoices=new Map<string,Set<string>>();sales.forEach(t=>{if(!t.invoice?.trim())return;if(!invoices.has(t.salesId))invoices.set(t.salesId,new Set());invoices.get(t.salesId)!.add(t.invoice.trim().toUpperCase())});
const grand=new Set(sales.map(t=>t.invoice?.trim().toUpperCase()).filter(Boolean)).size;
const staff=[...new Set([...invoices.keys(),...rows.map(r=>r.salesId)])].filter(Boolean).map(id=>({id,name:people.get(id)||rows.find(r=>r.salesId===id)?.salesName||id,invoice:invoices.get(id)?.size||0,values:cats.map(c=>rows.filter(r=>r.salesId===id&&r.category===c).reduce((n,r)=>n+Number(r.qty||0),0))})).sort((a,b)=>b.invoice-a.invoice);
const save=async(e:React.FormEvent)=>{e.preventDefault();setEngBusy(true);try{const r=await fetch("/api/customer-engagement",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({date:engDate,salesId:engStaff,salesName:people.get(engStaff),category:engCategory,qty:Number(engQty),enteredBy:currentSalesId})});const d=await r.json();if(!r.ok)throw Error(d.error);setEngQty("1");await loadEng()}catch(e){setEngError(String(e))}finally{setEngBusy(false)}};
const remove=async(id:string)=>{if(!window.confirm("Hapus aktivitas ini?"))return;setEngBusy(true);try{const r=await fetch("/api/customer-engagement",{method:"DELETE",headers:{"Content-Type":"application/json","x-admin-access-password":engPassword},body:JSON.stringify({id})});const d=await r.json();if(!r.ok)throw Error(d.error);await loadEng()}catch(e){setEngError(String(e))}finally{setEngBusy(false)}};
return <div className="space-y-5">
<div className={`dg-scroll-reveal rounded-3xl border p-5 ${cardBg}`}><h2 className="text-2xl font-bold">Customer Engagement Tracker</h2><p className="opacity-70 text-sm">Manual CX · New Member · Google Review vs unique invoices</p><div className="flex gap-2 mt-4">{[["today","Today"],["week","This Week"],["month","MTD"]].map(([v,l])=><button key={v} onClick={()=>setEngPeriod(v)} className={`px-4 py-2 rounded-xl border ${engPeriod===v?"bg-blue-600 text-white":""}`}>{l}</button>)}</div></div>
<div className="grid grid-cols-2 xl:grid-cols-4 gap-3">{[["Unique Invoice",grand],...cats.map((c,i)=>[c,sums[i]])].map(([label,value])=><div key={label} className={`rounded-2xl border p-4 ${cardBg}`}><p className="opacity-70 text-sm">{label}</p><p className="text-3xl font-bold mt-2">{value}</p></div>)}</div>
<form onSubmit={save} className={`dg-scroll-reveal rounded-3xl border p-5 space-y-4 ${cardBg}`}><h3 className="text-xl font-bold">Manual Input</h3><div className="grid md:grid-cols-2 gap-3"><label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Activity Date<input type="date" required value={engDate} onChange={e=>setEngDate(e.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-900 shadow-sm outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-sky-400"/></label><label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Staff<select required value={engStaff} onChange={e=>setEngStaff(e.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-900 shadow-sm outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-sky-400"><option value="">Pilih staff</option>{[...people.entries()].sort((a,b)=>a[1].localeCompare(b[1])).map(([id,name])=><option key={id} value={id}>{name} · {id}</option>)}</select></label><label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Category<select value={engCategory} onChange={e=>setEngCategory(e.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-900 shadow-sm outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-sky-400">{cats.map(c=><option key={c}>{c}</option>)}</select></label><label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Qty<input type="number" min="1" max="10000" required value={engQty} onChange={e=>setEngQty(e.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-900 shadow-sm outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-sky-400"/></label></div><button disabled={engBusy||!currentSalesId} type="submit" className="bg-blue-600 text-white px-5 py-3 rounded-xl disabled:opacity-50">{engBusy?"Menyimpan...":"Simpan Aktivitas"}</button>{engError&&<p role="alert" className="text-rose-500 text-sm">{engError}</p>}</form>
<div className={`dg-scroll-reveal rounded-3xl border p-5 overflow-x-auto ${cardBg}`}><h3 className="text-xl font-bold mb-3">Staff Performance · COUNTUNIQUE Invoice</h3><table className="w-full text-sm"><thead><tr><th className="p-2 text-left">Staff</th><th className="p-2">Invoice</th>{cats.map(c=><th className="p-2" key={c}>{c}</th>)}</tr></thead><tbody>{staff.map(r=><tr key={r.id} className="border-t border-gray-500/20"><td className="p-2">{r.name}</td><td className="p-2 text-center">{r.invoice}</td>{r.values.map((v,i)=><td className="p-2 text-center" key={i}>{v}</td>)}</tr>)}<tr className="font-bold border-t"><td className="p-2">GRAND TOTAL</td><td className="p-2 text-center">{grand}</td>{sums.map((v,i)=><td className="p-2 text-center" key={i}>{v}</td>)}</tr></tbody></table><p className="opacity-60 text-xs mt-3">Grand total invoice dihitung unik untuk seluruh store.</p></div>
<div className={`dg-scroll-reveal rounded-3xl border p-5 overflow-x-auto ${cardBg}`}><h3 className="text-xl font-bold mb-3">Riwayat Input</h3>{currentSalesRole==="Admin"&&<input type="password" placeholder="Admin password untuk hapus" value={engPassword} onChange={e=>setEngPassword(e.target.value)} className="p-2 rounded-xl text-gray-900 mb-3"/>}<table className="w-full text-sm"><thead><tr><th>Date</th><th>Staff</th><th>Category</th><th>Qty</th>{currentSalesRole==="Admin"&&<th>Action</th>}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-t border-gray-500/20"><td className="p-2">{r.date}</td><td className="p-2">{r.salesName}</td><td className="p-2">{r.category}</td><td className="p-2 text-center">{r.qty}</td>{currentSalesRole==="Admin"&&<td className="p-2"><button className="text-rose-500" onClick={()=>void remove(r.id)}>Hapus</button></td>}</tr>)}</tbody></table></div>
</div>})()}
{/* EST. INCENTIVE V2 — finance-blue responsive dashboard, sourced from DATABASE R:V. */}
              {activeTab === "est-incentive" && (() => {
                const labels = ["Apple", "3rd Party", "Android", "Qoala", "Accessories"];
                const colors = ["#0B3D91", "#1266D6", "#3293E6", "#74B6EF", "#C3DFF8"];
                const sums = [0, 0, 0, 0, 0];
                const staffMap = new Map<string, { id: string; name: string; amounts: number[]; transactions: RawTransaction[] }>();
                activeTransactions.forEach(t => {
                  const key = t.salesId || t.salesName.toLowerCase();
                  if (!key) return;
                  if (!staffMap.has(key)) staffMap.set(key, { id: t.salesId, name: t.salesName, amounts: [0, 0, 0, 0, 0], transactions: [] });
                  const entry = staffMap.get(key)!;
                  entry.transactions.push(t);
                  t.incentives.forEach((v, i) => { entry.amounts[i] += v; sums[i] += v; });
                });
                const staff = [...staffMap.values()].map(v => ({ ...v, total: v.amounts.reduce((a, b) => a + b, 0) })).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
                const total = sums.reduce((a, b) => a + b, 0);
                const topIndex = sums.indexOf(Math.max(...sums));
                const maxStaff = Math.max(1, ...staff.map(v => v.total));
                const percent = (v: number, base = total) => base ? (100 * v / base).toFixed(1).replace(".", ",") + "%" : "0%";
                const donut = total ? "conic-gradient(" + sums.map((v, i) => {
                  const from = sums.slice(0, i).reduce((a, b) => a + b, 0) / total * 100;
                  return colors[i] + " " + from + "% " + (from + v / total * 100) + "%";
                }).join(",") + ")" : "conic-gradient(#e2e8f0 0% 100%)";
                const currentStaff = staff.find(v => (v.id || v.name) === expandedIncentiveStaff);
                const recommendations = [
                  { title: "Devices + Accessories", body: "Tawarkan case, charger, audio, atau aksesori kompatibel bersama perangkat.", index: 4 },
                  { title: "Devices + Qoala", body: "Jelaskan manfaat perlindungan dan persyaratannya; tawarkan hanya jika sesuai kebutuhan pelanggan.", index: 3 },
                  { title: "Apple / Android + 3rd Party", body: "Periksa produk pelengkap yang relevan, stok, dan nominal insentif tercatat.", index: 1 }
                ];
                return <div className="space-y-4 sm:space-y-6 text-slate-900">
                  <div className="rounded-3xl border border-blue-100 bg-white p-4 sm:p-6 dark:bg-slate-950 dark:border-blue-900/40 dark:text-white">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><div className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-600">Finance Blue · V2</div><h2 className="mt-1 text-2xl font-black tracking-tight">Est. Incentive</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Executive Dashboard · Digiplus Grand Indonesia</p></div>
                      <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-800 dark:bg-blue-900/30 dark:text-blue-200">Estimasi dari DATABASE R–V</span>
                    </div>
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Periode: {periodType === "daily" ? selectedDate : periodType === "weekly" ? selectedWeek : selectedMonth} · {staff.length} staff terdata. Mengikuti filter periode global.</p>
                  </div>
                  <div className="rounded-3xl bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600 p-5 sm:p-7 text-white shadow-lg shadow-blue-900/10">
                    <p className="text-sm font-medium text-blue-100">Total Est. Incentive</p><div className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">{formatIDR(total)}</div>
                    <p className="mt-3 text-xs text-blue-100">Akumulasi insentif tercatat pada periode yang dipilih · bukan nominal payout final</p>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      { title: "Top Incentive Staff", value: staff[0]?.name || "—", sub: staff[0] ? formatIDR(staff[0].total) : "Belum ada data" },
                      { title: "Active Staff", value: String(staff.length), sub: "Staff dengan transaksi" },
                      { title: "Top Category", value: total ? labels[topIndex] : "—", sub: total ? percent(sums[topIndex]) + " kontribusi" : "Belum ada insentif" }
                    ].map(item => <div key={item.title} className="rounded-2xl border border-blue-100 bg-white p-4 dark:border-blue-900/40 dark:bg-slate-950 dark:text-white"><p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{item.title}</p><div className="mt-2 text-lg sm:text-xl font-black break-words">{item.value}</div><p className="mt-1 text-xs text-blue-700 dark:text-blue-300">{item.sub}</p></div>)}
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <section className="rounded-3xl border border-blue-100 bg-white p-4 sm:p-6 dark:border-blue-900/40 dark:bg-slate-950 dark:text-white">
                      <h3 className="font-bold text-base">Kontribusi Incentive per Kategori</h3>
                      <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
                        <div className="relative h-48 w-48 shrink-0 rounded-full" style={{ background: donut }}><div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-white dark:bg-slate-950"><strong className="text-sm">{formatIDR(total)}</strong><span className="text-[10px] text-slate-500">Total Incentive</span></div></div>
                        <div className="w-full space-y-3">{labels.map((name, i) => <div key={name} className="flex justify-between gap-3 text-xs"><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colors[i] }}/>{name}</span><span className="text-right"><b>{percent(sums[i])}</b><span className="block text-slate-500 dark:text-slate-400">{formatIDR(sums[i])}</span></span></div>)}</div>
                      </div>
                    </section>
                    <section className="rounded-3xl border border-blue-100 bg-white p-4 sm:p-6 dark:border-blue-900/40 dark:bg-slate-950 dark:text-white">
                      <div className="flex flex-wrap justify-between items-center gap-2"><h3 className="font-bold text-base">Perbandingan Incentive per Staff</h3><div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">{(["stacked","grouped"] as const).map(mode => <button key={mode} type="button" onClick={() => setIncentiveChartMode(mode)} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (incentiveChartMode === mode ? "bg-blue-700 text-white" : "text-slate-600 dark:text-slate-300")}>{mode === "stacked" ? "Stacked" : "Grouped"}</button>)}</div></div>
                      <div className="mt-5 space-y-3 max-h-72 overflow-y-auto">{staff.length === 0 && <p className="text-sm text-slate-500">Tidak ada transaksi pada periode ini.</p>}{staff.map(v => <div key={v.id || v.name} className="grid grid-cols-[90px_1fr] sm:grid-cols-[120px_1fr] items-center gap-2 text-xs"><span className="truncate font-semibold" title={v.name}>{v.name}</span><div><div className="flex h-4 w-full overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800" style={incentiveChartMode === "grouped" ? { gap: "3px", background: "transparent" } : {}}>{v.amounts.map((amount, i) => <div key={i} title={labels[i] + ": " + formatIDR(amount)} style={{ width: (incentiveChartMode === "grouped" ? 20 : amount / maxStaff * 100) + "%", height: incentiveChartMode === "grouped" ? (amount / maxStaff * 100) + "%" : "100%", minHeight: incentiveChartMode === "grouped" && amount > 0 ? "3px" : undefined, backgroundColor: colors[i] }} className="rounded-sm" />)}</div><span className="text-[10px] text-slate-500 dark:text-slate-400">{formatIDR(v.total)}</span></div></div>)}</div>
                      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2">{labels.map((name, i) => <span key={name} className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400"><i className="h-2 w-2 rounded-sm" style={{ backgroundColor: colors[i] }}/>{name}</span>)}</div>
                    </section>
                  </div>
                  <section className="rounded-3xl border border-blue-100 bg-white p-4 sm:p-6 dark:border-blue-900/40 dark:bg-slate-950 dark:text-white">
                    <h3 className="font-bold text-base">Ranking Est. Incentive per Staff</h3>
                    <div className="mt-4 space-y-2">{staff.map((v, index) => <button type="button" key={v.id || v.name} onClick={() => setExpandedIncentiveStaff(v.id || v.name)} className="flex w-full items-center gap-3 rounded-xl border border-blue-50 p-3 text-left hover:bg-blue-50/60 dark:border-blue-900/30 dark:hover:bg-blue-900/20"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 font-black text-blue-800 dark:bg-blue-900 dark:text-blue-100">{index + 1}</div><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{v.name}</div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-blue-600" style={{ width: (v.total / maxStaff * 100) + "%" }}/></div></div><div className="text-right"><strong className="block text-xs sm:text-sm">{formatIDR(v.total)}</strong><span className="text-[10px] text-slate-500">{percent(v.total)}</span></div><span className="text-blue-600">›</span></button>)}{staff.length === 0 && <p className="text-sm text-slate-500">Tidak ada data staff.</p>}</div>
                  </section>
                  <section className="rounded-3xl border border-blue-100 bg-blue-50/50 p-4 sm:p-6 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-white">
                    <h3 className="font-bold text-base">Tips & Trick · Incentive Booster</h3><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Rekomendasi kombinasi produk, bukan jaminan tambahan insentif. Pastikan kecocokan, kebutuhan pelanggan, dan program yang berlaku.</p>
                    <div className="mt-4 grid gap-3 md:grid-cols-3">{recommendations.map(rec => <div key={rec.title} className="rounded-2xl border border-blue-100 bg-white p-4 dark:border-blue-900/40 dark:bg-slate-950"><h4 className="text-sm font-bold">{rec.title}</h4><p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{rec.body}</p><p className="mt-3 text-xs font-bold text-blue-700 dark:text-blue-300">Insentif kategori tercatat: {formatIDR(sums[rec.index])}</p></div>)}</div>
                  </section>
                  {currentStaff && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 sm:p-6" role="presentation" onClick={() => setExpandedIncentiveStaff(null)}>
                    <section role="dialog" aria-modal="true" aria-label={"Detail incentive " + currentStaff.name} onClick={e => e.stopPropagation()} className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-5 sm:p-7 text-slate-900 shadow-2xl dark:bg-slate-950 dark:text-white">
                      <div className="flex justify-between gap-3"><div><h3 className="text-xl font-black">{currentStaff.name}</h3><p className="text-xs text-slate-500">Detail Est. Incentive · {currentStaff.id || "Sales ID tidak tersedia"}</p></div><button type="button" aria-label="Tutup detail" onClick={() => setExpandedIncentiveStaff(null)} className="rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-800">✕</button></div>
                      <div className="mt-4 rounded-2xl bg-blue-800 p-4 text-white"><p className="text-xs text-blue-100">Total Est. Incentive</p><strong className="text-2xl">{formatIDR(currentStaff.total)}</strong></div>
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2">{labels.map((name, i) => <div key={name} className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/40"><p className="text-[10px] text-slate-500">{name}</p><strong className="text-xs">{formatIDR(currentStaff.amounts[i])}</strong></div>)}</div>
                      <h4 className="mt-5 font-bold">Rincian Transaksi</h4><div className="mt-2 overflow-x-auto"><table className="w-full min-w-[650px] text-xs"><thead><tr className="border-b text-left">{["Tanggal","Invoice","Produk","Qty",...labels].map(v => <th key={v} className="p-2">{v}</th>)}</tr></thead><tbody>{currentStaff.transactions.map((t, i) => <tr key={t.invoice + t.sapArticle + i} className="border-b border-slate-100 dark:border-slate-800"><td className="p-2">{t.isoDate}</td><td className="p-2">{t.invoice}</td><td className="p-2">{t.productName}</td><td className="p-2">{t.qty}</td>{t.incentives.map((v, j) => <td key={j} className="p-2 whitespace-nowrap">{formatIDR(v)}</td>)}</tr>)}</tbody></table></div>
                    </section>
                  </div>}
                </div>;
              })()}

              {/* TAB: MoM GROWTH ANALYSIS */}
              {activeTab === "mom-comparison" && renderComparisonSection(momAnalytics)}

              {/* TAB 3: STAFF PERFORMANCE */}
              {activeTab === "staff-performance" && (
                <div className="space-y-8">{periodType==="weekly"&&<div className={`p-3 rounded-2xl border ${cardBg} flex flex-wrap gap-2 items-center`}><strong className="text-xs">Week Minggu–Sabtu:</strong>{staffCalendarWeeks.map((w,i)=><button key={w.label} type="button" onClick={()=>setCalendarWeekIndex(i)} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${calendarWeekIndex===i?"bg-sky-600 text-white":"bg-slate-500/10 text-slate-800 dark:text-slate-100"}`}>{w.label} · {w.start.slice(5)}–{w.end.slice(5)}</button>)}</div>}
                  {(() => {
                    const monthNames=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
                    const monthIndex=monthNames.findIndex(n=>selectedMonth.toLowerCase().startsWith(n.toLowerCase()));
                    const year=Number(selectedMonth.slice(-4));
                    const monthDays=monthIndex>=0&&Number.isFinite(year)?new Date(year,monthIndex+1,0).getDate():30;
                    const currentMonth=monthIndex>=0&&Number.isFinite(year)?year+"-"+String(monthIndex+1).padStart(2,"0"):"";
                    const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
                    const elapsedDays=currentMonth===today.slice(0,7)?Number(today.slice(8,10)):monthDays;
                    const periodDays=periodType==="daily"?1:periodType==="weekly"?(staffSelectedWeek?.monthDays||7):elapsedDays;
                    const targetScale=periodType==="monthly"?1:periodDays/monthDays;
                    const leaderboard=staffList.map(person=>{
                      const key=person.name.toLowerCase().normalize("NFKC").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
                      const monthly=selectedMonth===targetSheetMonth?Number(staffTargets[key]||0):0;
                      const target=monthly>0?monthly*targetScale:null;
                      return {...person,periodTarget:target,periodPct:target?person.totalAmount/target*100:null};
                    }).sort((a,b)=>staffLeaderboardSort==="sales"?b.totalAmount-a.totalAmount:(b.periodPct??-1)-(a.periodPct??-1)||b.totalAmount-a.totalAmount);
                    const pace=periodType==="monthly"?elapsedDays/monthDays*100:periodType==="daily"?100:Math.min(100,Math.max(0,(Date.parse(today+"T00:00:00Z")-Date.parse((staffSelectedWeek?.start||today)+"T00:00:00Z"))/86400000+1)/7*100);
                    const matrix=leaderboard.map(person=>{
                      const rows=staffPeriodTransactions.filter(t=>t.salesId===person.salesId);
                      const key=person.name.toLowerCase().normalize("NFKC").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
                      const targets=selectedMonth===targetSheetMonth?(staffCategoryTargets[key]||{}):{};
                      const groups=[["Apple Devices","apple",rows.filter(t=>(t.brand==="APPLE"&&t.groupCategory==="DEVICES")||/\bAIRPODS?\b/i.test(t.productName||""))],["Android Devices","android",rows.filter(t=>t.groupCategory==="DEVICES"&&["SAMSUNG","OPPO","HUAWEI","XIAOMI","REDMI","MOTOROLA","INFINIX"].includes(t.brand))],["Accessories","accessories",rows.filter(t=>t.groupCategory==="ACCESSORIES"&&!/\bAIRPODS?\b/i.test(t.productName||""))],["VAS","vas",rows.filter(t=>t.groupCategory==="VAS")]] as [string,string,RawTransaction[]][];
                      const trx=new Set(rows.map(t=>t.invoice?.trim()).filter(Boolean)).size;
                      const qty=rows.filter(t=>t.groupCategory==="DEVICES"||t.groupCategory==="ACCESSORIES").reduce((n,t)=>n+Math.max(0,Number(t.qty)||0),0);
                      return {...person,trx,upt:trx?qty/trx:null,atv:trx?person.totalAmount/trx:null,lobs:groups.map(([label,k,items])=>({label,target:Number(targets[k])>0?Number(targets[k])*targetScale:null,actual:items.reduce((n,t)=>n+(Number(t.amount)||0),0)}))};
                    });
                    const money=(v:number|null)=>v===null?"N/A":formatIDR(Math.round(v));
                    const compact=(v:number|null)=>v===null?"N/A":"Rp"+(Math.abs(v)>=1e9?(v/1e9).toLocaleString("id-ID",{maximumFractionDigits:2})+" M":(v/1e6).toLocaleString("id-ID",{maximumFractionDigits:2})+" jt");
                    const progress=(pct:number|null)=><div className="min-w-0"><div className="font-semibold dg-progress-pct">{pct===null?"N/A":pct.toFixed(1)+"%"}</div><div className="relative mt-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700"><div className={"h-full rounded-full "+(pct!==null&&pct>=pace?"bg-emerald-600":"bg-sky-600")} style={{width:Math.min(100,Math.max(0,pct||0))+"%"}}/><span className="absolute top-[-2px] h-3 w-px bg-slate-900 dark:bg-white" style={{left:Math.min(100,pace)+"%"}}/></div></div>;
                    const status=(pct:number|null)=>pct===null?"No Target":pct>=pace?"On Track":"Behind";
                    const variance=(actual:number,target:number|null)=><span className={target===null?"text-slate-500":actual>=target?"text-emerald-600":"text-rose-600"}>{money(target===null?null:actual-target)}</span>;
                    const drill=(p:typeof matrix[number],label:string,mobile:boolean)=>{
                      const rows=staffPeriodTransactions.filter(t=>t.salesId===p.salesId);
                      const norm=p.name.toLowerCase().normalize("NFKC").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
                      const targets=selectedMonth===targetSheetMonth?(staffCategoryTargets[norm]||{}):{};
                      const name=(t:RawTransaction)=>(t.productName||"").toUpperCase();
                      const apple=rows.filter(t=>(t.brand==="APPLE"&&t.groupCategory==="DEVICES")||/\bAIRPODS?\b/i.test(t.productName||""));
                      const android=rows.filter(t=>t.groupCategory==="DEVICES"&&["SAMSUNG","OPPO","HUAWEI","XIAOMI","REDMI","MOTOROLA","INFINIX"].includes(t.brand));
                      const acc=rows.filter(t=>t.groupCategory==="ACCESSORIES"&&!/\bAIRPODS?\b/i.test(t.productName||""));
                      const vas=rows.filter(t=>t.groupCategory==="VAS");
                      const defs:[string,string,RawTransaction[]][] = label==="Apple Devices"?[["iPhone","iphone",apple.filter(t=>classifyAppleDeviceForReports(t)==="iPhone")],["iPad","ipad",apple.filter(t=>classifyAppleDeviceForReports(t)==="iPad")],["MacBook","macbook",apple.filter(t=>classifyAppleDeviceForReports(t)==="MacBook")],["Apple Watch","applewatch",apple.filter(t=>classifyAppleDeviceForReports(t)==="Apple Watch")],["AirPods","airpods",apple.filter(t=>classifyAppleDeviceForReports(t)==="AirPods")]]:label==="Android Devices"?["SAMSUNG","OPPO","XIAOMI","HUAWEI","MOTOROLA","INFINIX"].map(b=>[b,b.toLowerCase(),android.filter(t=>t.brand===b||(b==="XIAOMI"&&t.brand==="REDMI"))]):label==="VAS"?["QOALA","TELKOMSEL","INDOSAT","XL"].map(b=>[b,b.toLowerCase(),vas.filter(t=>t.brand===b||name(t).includes(b))]):[...new Set(acc.map(t=>t.supplier||"Unknown"))].map(b=>[b,"",acc.filter(t=>(t.supplier||"Unknown")===b)]);
                      const data=defs.map(([n,k,items])=>({n,items,actual:items.reduce((v,t)=>v+(Number(t.amount)||0),0),target:k&&Number(targets[k])>0?Number(targets[k])*targetScale:null}));
                      return <div className="rounded-xl border border-slate-400/25 p-3 space-y-2 bg-slate-500/5"><div className="flex justify-between items-center"><strong>{label} · {p.name}</strong><button type="button" onClick={()=>setMatrixLob("")} aria-label="Close detail">×</button></div>{mobile?<div className="space-y-2">{data.map(d=><details key={d.n} className="rounded-lg border border-slate-400/20 p-2"><summary className="cursor-pointer"><strong>{d.n}</strong><div>{money(d.actual)}</div>{progress(d.target?d.actual/d.target*100:null)}</summary><div className="grid grid-cols-2 gap-2 mt-2 text-xs"><div>Target<br/>{money(d.target)}</div><div>Actual<br/>{money(d.actual)}</div><div>Achievement %<br/>{d.target?(d.actual/d.target*100).toFixed(1)+"%":"N/A"}</div><div>Variance<br/>{variance(d.actual,d.target)}</div></div></details>)}</div>:<table className="w-full table-fixed text-xs"><thead><tr>{["Category","Target","Actual","Ach %","Variance"].map(h=><th key={h} className="text-left p-2">{h}</th>)}</tr></thead><tbody>{data.map(d=><tr key={d.n} className="border-t border-slate-400/20"><td className="p-2 break-words">{d.n}</td><td className="p-2 break-words">{compact(d.target)}</td><td className="p-2 break-words">{compact(d.actual)}</td><td className="p-2">{progress(d.target?d.actual/d.target*100:null)}</td><td className="p-2 break-words">{variance(d.actual,d.target)}</td></tr>)}</tbody></table>}<p className="text-[10px] text-slate-500">N/A: target subkategori belum tersedia.</p></div>;
                    };
                    return <section className={`dg-matrix rounded-[28px] border p-3 sm:p-4 ${cardBg} space-y-4`}>
                      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Staff Performance — Executive Matrix</h2><p className="text-xs text-slate-500">Time Gone {pace.toFixed(1)}% · {matrix.filter(p=>p.periodPct!==null&&p.periodPct>=pace).length} On Track · {matrix.filter(p=>p.periodPct!==null&&p.periodPct<pace).length} Behind</p></div><select value={staffLeaderboardSort} onChange={e=>setStaffLeaderboardSort(e.target.value as "achievement"|"sales")} className="rounded-xl border bg-white dark:bg-slate-900 px-3 py-2 text-xs"><option value="achievement">Achievement %</option><option value="sales">Sales Value</option></select></div>
                      <div className="hidden lg:block"><table className="w-full table-fixed text-xs"><thead className="bg-slate-500/10"><tr>{["Staff","Overall","Apple","Android","ACC","VAS"].map((h,i)=><th key={h} className={"p-2 text-left "+(i===0?"w-[22%]":"")}>{h}</th>)}</tr></thead><tbody>{matrix.map((p,i)=><React.Fragment key={p.salesId}><tr className="border-b border-slate-400/20 align-top even:bg-slate-500/5"><td className="p-2 break-words"><button className="font-semibold text-left" onClick={()=>{setSelectedStaffId(p.salesId);setStaffExpandedDetail(null)}}>{i+1}. {p.name}</button><div className="mt-1 text-slate-500">{status(p.periodPct)}</div><div className="mt-1 text-[10px]">UPT {p.upt?.toFixed(1)??"N/A"} · TRX {p.trx}</div><div className="text-[10px]" title={money(p.atv)}>ATV {compact(p.atv)}</div></td>{[{label:"Overall",actual:p.totalAmount,target:p.periodTarget},...p.lobs].map(l=><td key={l.label} className="p-2 break-words" title={"Actual: "+money(l.actual)+" | Target: "+money(l.target)+" | Variance: "+money(l.target===null?null:l.actual-l.target)}>{l.label!=="Overall"&&<button type="button" className="w-full text-left text-sky-600 dark:text-sky-300 mb-1" aria-expanded={matrixLob===p.salesId+"|"+l.label} onClick={()=>setMatrixLob(matrixLob===p.salesId+"|"+l.label?"":p.salesId+"|"+l.label)}>Detail <ChevronDown size={12} className="inline"/></button>}{progress(l.target?l.actual/l.target*100:null)}<div className="mt-1 font-bold dg-actual">{compact(l.actual)}</div><div className="text-slate-500">T: {compact(l.target)}</div><div className={l.target===null?"text-slate-500":l.actual>=l.target?"text-emerald-600":"text-rose-600"}>Δ {compact(l.target===null?null:l.actual-l.target)}</div></td>)}</tr>{p.lobs.filter(l=>matrixLob===p.salesId+"|"+l.label).map(l=><tr key={l.label}><td colSpan={6} className="p-2">{drill(p,l.label,false)}</td></tr>)}</React.Fragment>)}</tbody></table></div>
                      <div className="lg:hidden space-y-3">{matrix.map((p,i)=><details key={p.salesId} className="rounded-2xl border border-slate-400/25 p-3"><summary className="cursor-pointer list-none space-y-2"><div className="flex justify-between gap-2"><strong>{i+1}. {p.name}</strong><span className="text-xs">{status(p.periodPct)} ▾</span></div><div className="text-lg font-bold">{money(p.totalAmount)}</div>{progress(p.periodPct)}<div className="grid grid-cols-2 gap-2 text-xs"><div>Target<br/>{money(p.periodTarget)}</div><div>Variance<br/>{variance(p.totalAmount,p.periodTarget)}</div></div></summary><div className="mt-3 space-y-2 border-t border-slate-400/20 pt-3">{p.lobs.map((l,j)=><div key={l.label} className="rounded-xl bg-slate-500/5 p-3"><div className="flex items-center gap-2 font-semibold text-sm"><RetailBrandLogo brand={["Apple","Android","Accessories","VAS"][j]} size={18}/>{l.label}<button type="button" className="ml-auto text-sky-600" aria-expanded={matrixLob===p.salesId+"|"+l.label} onClick={()=>setMatrixLob(matrixLob===p.salesId+"|"+l.label?"":p.salesId+"|"+l.label)}><ChevronDown size={18}/></button></div>{progress(l.target?l.actual/l.target*100:null)}<div className="grid grid-cols-2 gap-2 text-xs mt-2"><div>Target<br/>{money(l.target)}</div><div>Achievement<br/>{money(l.actual)}</div><div>Variance<br/>{variance(l.actual,l.target)}</div></div>{matrixLob===p.salesId+"|"+l.label&&drill(p,l.label,true)}</div>)}<div className="grid grid-cols-3 text-xs gap-2"><div>UPT<br/>{p.upt?.toFixed(1)??"N/A"}</div><div>ATV<br/>{money(p.atv)}</div><div>TRX<br/>{p.trx}</div></div><button className="text-sky-600 text-xs font-bold" onClick={()=>{setSelectedStaffId(p.salesId);setStaffExpandedDetail(null)}}>Pilih untuk detail brand & produk</button></div></details>)}</div>
                      <p className="text-xs text-slate-500">Variance = achievement − target. Garis progress menunjukkan Time Gone. Target tidak tersedia: N/A.</p>
                    </section>;
                  })()}
                  {(() => {
                    const st = staffList.find(x => x.salesId === selectedStaffId) || staffList[0];
                    if (!st) return null;
                    const rows = staffPeriodTransactions.filter(t => t.salesId === st.salesId);
                    const sum = (items: RawTransaction[]) => ({qty:items.reduce((n,t)=>n+(Number(t.qty)||0),0),amount:items.reduce((n,t)=>n+(Number(t.amount)||0),0)});
                    const apple = rows.filter(t=>(t.brand==="APPLE" && t.groupCategory==="DEVICES") || /\bAIRPODS?\b/i.test(t.productName||""));
                    const android = rows.filter(t=>t.groupCategory==="DEVICES" && ["SAMSUNG","OPPO","HUAWEI","XIAOMI","REDMI","MOTOROLA","INFINIX"].includes(t.brand));
                    const accessories = rows.filter(t=>t.groupCategory==="ACCESSORIES" && !/\bAIRPODS?\b/i.test(t.productName||""));
                    const vas = rows.filter(t=>t.groupCategory==="VAS");
                    const name = (t:RawTransaction)=>(t.productName||"").toUpperCase();
                    const groups = [
                      {title:"Apple Devices",items:apple,sub:[["iPhone",apple.filter(t=>classifyAppleDeviceForReports(t)==="iPhone")],["iPad",apple.filter(t=>classifyAppleDeviceForReports(t)==="iPad")],["MacBook",apple.filter(t=>classifyAppleDeviceForReports(t)==="MacBook")],["Apple Watch",apple.filter(t=>classifyAppleDeviceForReports(t)==="Apple Watch")],["AirPods",apple.filter(t=>classifyAppleDeviceForReports(t)==="AirPods")]] as [string,RawTransaction[]][]},
                      {title:"Android Devices",items:android,sub:["SAMSUNG","OPPO","HUAWEI","XIAOMI","MOTOROLA","INFINIX"].map(b=>[b,android.filter(t=>t.brand===b || (b==="XIAOMI" && t.brand==="REDMI"))] as [string,RawTransaction[]])},
                      {title:"Accessories",items:accessories,sub:[...new Set(accessories.map(t=>t.supplier||"Supplier Tidak Diketahui"))].map(b=>[b,accessories.filter(t=>(t.supplier||"Supplier Tidak Diketahui")===b)] as [string,RawTransaction[]])},
                      {title:"VAS",items:vas,sub:["QOALA","TELKOMSEL","INDOSAT","XL"].map(b=>[b,vas.filter(t=>t.brand===b || name(t).includes(b))] as [string,RawTransaction[]])}
                    ];
                    
                    // Target matched by exact normalized staff name; missing names have target zero.
                    const normalizedStaffKey = st.name.toLowerCase().normalize("NFKC").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
                    const categoryTarget = selectedMonth===targetSheetMonth ? (staffCategoryTargets[normalizedStaffKey] || {}) : {};
                    const targetFor = (category:string):number => {
                      const value=Number(categoryTarget[category])||0;
                      if(periodType==="monthly")return value;
                      const monthIndex=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"].findIndex(m=>selectedMonth.toLowerCase().startsWith(m.toLowerCase()));
                      const year=Number(selectedMonth.slice(-4));
                      const days=monthIndex>=0&&Number.isFinite(year)?new Date(year,monthIndex+1,0).getDate():30;
                      if(periodType==="daily")return Math.round(value/days);
                      if(periodType==="weekly"){
                        const week=staffSelectedWeek;
                        const dates=week?[week.start,week.end]:[];
                        const count=dates.length>=2?Math.max(1,Math.min(7,Math.round((Date.parse(dates[1]+"T00:00:00Z")-Date.parse(dates[0]+"T00:00:00Z"))/86400000)+1)):7;
                        return Math.round(value/days*(week?.monthDays||count));
                      }
                      return value;
                    };
                    const dailyTargetFor = (title:string) => targetFor(title==="Apple Devices"?"apple":title==="Android Devices"?"android":title==="Accessories"?"accessories":"vas");
                    const renderMetric = (label:string,items:RawTransaction[],targetValue:number|null,detailKey:string) => {
                      const actual=sum(items);
                      const hasTarget=targetValue!==null&&Number.isFinite(targetValue)&&targetValue>0;
                      const variance=hasTarget?actual.amount-targetValue!:null;
                      const percentage=hasTarget?actual.amount/targetValue!*100:null;
                      const expanded=staffExpandedDetail===detailKey;
                      return <div key={detailKey} className={`rounded-2xl border p-4 ${innerBg} space-y-3`}>
                        <button type="button" onClick={()=>setStaffExpandedDetail(expanded?null:detailKey)} className="flex w-full items-center justify-between gap-2 text-left"><span className="font-bold text-sm text-slate-950 dark:text-white">{androidIdentity(label)?<AndroidBrandLabel brand={label} size={24}/>:label}</span><span className="text-xs font-semibold text-sky-600 dark:text-sky-300">{expanded?"Show Less ↑":"More Details ↓"}</span></button>
                        <div className="grid grid-cols-2 gap-2">
                          {[{title:"Target",value:hasTarget?formatIDR(targetValue!):"N/A"},{title:"Achievement",value:formatIDR(actual.amount)},{title:"Achievement %",value:percentage===null?"N/A":percentage.toFixed(1)+"%"},{title:"Variance",value:variance===null?"N/A":(variance>=0?"+":"")+formatIDR(variance)}].map(k=><div key={k.title} className="rounded-xl bg-slate-500/5 p-2.5"><p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{k.title}</p><p className="mt-1 break-words text-xs sm:text-sm font-bold text-slate-950 dark:text-white">{k.value}</p></div>)}
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-sky-600" style={{width:Math.min(100,Math.max(0,percentage||0))+"%"}}/></div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{actual.qty} Qty · {hasTarget?"Sisa target "+formatIDR(Math.max(0,targetValue!-actual.amount)):"Target belum tersedia"}</p>
                        {expanded&&<div className="max-h-64 overflow-y-auto space-y-1 border-t border-slate-400/20 pt-2">{items.length===0?<p className="text-xs text-slate-500">Tidak ada penjualan pada periode ini.</p>:Object.values(items.reduce((map,t)=>{const key=(t.productName||"Unknown")+"|"+(t.supplier||"");if(!map[key])map[key]={product:t.productName||"Unknown",qty:0,amount:0};map[key].qty+=Number(t.qty)||0;map[key].amount+=Number(t.amount)||0;return map;},{} as Record<string,{product:string,qty:number,amount:number}>)).sort((x,y)=>y.amount-x.amount).map((p,i)=><div key={i} className="flex justify-between gap-2 border-b border-slate-400/10 py-1 text-[11px] text-slate-900 dark:text-white"><span>{p.product}</span><span className="shrink-0">{p.qty} Qty · {formatIDR(p.amount)}</span></div>)}</div>}
                      </div>;
                    };
                    const physical=rows.filter(t=>t.groupCategory==="DEVICES"||t.groupCategory==="ACCESSORIES");
                    const uniqueInvoices=new Set(rows.map(t=>t.invoice?.trim()).filter(Boolean));
                    const physicalQty=physical.reduce((n,t)=>n+Math.max(0,Number(t.qty)||0),0);
                    const upt=uniqueInvoices.size?physicalQty/uniqueInvoices.size:null;
                    const periodDates=Array.from(new Set(rows.map(t=>t.isoDate).filter(Boolean))).sort();
                    const selectedDateKey=periodType==="daily"?selectedDate:periodType==="weekly"?(staffSelectedWeek?.end||""):selectedMonth!== "ALL" ? (()=>{const monthIndex=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"].findIndex(m=>selectedMonth.startsWith(m));return monthIndex<0?"":selectedMonth.slice(-4)+"-"+String(monthIndex+1).padStart(2,"0");})():"";
                    const todayWib=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
                    const startDate=periodType==="daily"?selectedDate:periodType==="weekly"?(staffSelectedWeek?.start||""):selectedDateKey?selectedDateKey+"-01":"";
                    const endDate=periodType==="daily"?selectedDate:periodType==="weekly"?(staffSelectedWeek?.end||""):selectedDateKey?selectedDateKey+"-"+String(new Date(Number(selectedDateKey.slice(0,4)),Number(selectedDateKey.slice(5,7)),0).getDate()).padStart(2,"0"):"";
                    const effectiveEnd=endDate && endDate>todayWib?todayWib:endDate;
                    const calendarDays:string[]=[];
                    if(startDate&&effectiveEnd&&startDate<=effectiveEnd){
                      let cursor=new Date(startDate+"T12:00:00Z");
                      for(let i=0;i<32;i++){const day=cursor.toISOString().slice(0,10);if(day>effectiveEnd)break;calendarDays.push(day);cursor.setUTCDate(cursor.getUTCDate()+1);}
                    }
                    const noSalesFor=(items:RawTransaction[])=>{const sold=new Set(items.filter(t=>(Number(t.qty)||0)>0||(Number(t.amount)||0)>0).map(t=>t.isoDate));return calendarDays.filter(day=>!sold.has(day)).length;};
                    const noSalesCards=[{label:"All Sales",items:rows},{label:"Apple Devices",items:apple},{label:"Android Devices",items:android},{label:"Accessories",items:accessories},{label:"VAS",items:vas},{label:"Qoala",items:vas.filter(t=>t.brand==="QOALA"||name(t).includes("QOALA"))}];
                    const noSalesStreak=(items:RawTransaction[])=>{const sold=new Set(items.filter(t=>(Number(t.qty)||0)>0||(Number(t.amount)||0)>0).map(t=>t.isoDate));let count=0;for(let i=calendarDays.length-1;i>=0&&!sold.has(calendarDays[i]);i--)count++;return count;};
                    const reportText=["📊 *DIGIPLUS GRAND INDONESIA*","*STAFF PERFORMANCE 360°*",st.name+" · "+st.salesId,"Periode: "+(periodType==="daily"?selectedDate:periodType==="weekly"?(staffSelectedWeek?.start+" s/d "+staffSelectedWeek?.end):selectedMonth),"","*SALES & PRODUCTIVITY*","Sales: "+formatIDR(sum(rows).amount),"Target: "+(targetFor("total")>0?formatIDR(targetFor("total")):"Belum tersedia"),"Achievement: "+(targetFor("total")>0?(sum(rows).amount/targetFor("total")*100).toFixed(1)+"%":"—"),"UPT: "+(upt===null?"—":upt.toFixed(2)),"","*CATEGORY*",
                      ...groups.map(g=>g.title+": "+formatIDR(sum(g.items).amount)+" · "+sum(g.items).qty+" qty"),"","*NO SALES (HARI KALENDER)*",...noSalesCards.map(c=>c.label+": "+noSalesFor(c.items)+" hari (streak "+noSalesStreak(c.items)+")"),"","_Hari off/cuti belum dikecualikan karena jadwal historis belum diverifikasi._"].join("\n");
                    const insights:string[]=[];
                    if(noSalesStreak(android)>=3)insights.push("Prioritaskan demo Android dan follow-up prospek.");
                    if(noSalesStreak(vas)>=3)insights.push("Tawarkan VAS pada setiap transaksi yang eligible.");
                    if(noSalesStreak(rows)>=2)insights.push("Evaluasi traffic, follow-up dan aktivitas closing.");
                    if(targetFor("total")>0&&sum(rows).amount/targetFor("total")*100<timeGoneStats.timeElapsedPct)insights.push("Achievement di bawah Time Elapsed; evaluasi kebutuhan sales harian.");
                    if(!insights.length)insights.push("Pertahankan konsistensi sales dan tingkatkan attach rate.");
                    return <section className={`p-4 sm:p-7 rounded-[28px] border ${cardBg} shadow-xl space-y-6`}>
                      <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-700 text-white flex items-center justify-center text-xl font-black shadow-lg">{st.initials}</div><div><p className="text-[10px] uppercase tracking-[0.2em] font-bold text-sky-600 dark:text-sky-400">Individual Performance · Rank #{st.rank}</p><h2 className="font-black text-xl sm:text-2xl text-slate-950 dark:text-white">{st.name}</h2><p className={`text-xs ${textMuted}`}>{st.salesId} · {periodType.toUpperCase()} · {periodType==="daily"?selectedDate:periodType==="weekly"?(staffSelectedWeek?.label+" · "+staffSelectedWeek?.start+" – "+staffSelectedWeek?.end):selectedMonth}</p></div></div><button type="button" onClick={()=>window.open("https://wa.me/?text="+encodeURIComponent(reportText),"_blank")} className="px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg"><ArrowUpRight size={16} aria-hidden="true" className="inline-block mr-1"/> Share WhatsApp</button></div>
                      <div className="flex flex-wrap gap-2 items-center"><label htmlFor="staff-profile-select" className="text-xs font-bold text-slate-600 dark:text-slate-300">Pilih Staff</label><select id="staff-profile-select" value={st.salesId} onChange={e=>{setSelectedStaffId(e.target.value);setStaffExpandedDetail(null)}} className="min-w-[200px] max-w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white">{staffList.map(person=><option key={person.salesId} value={person.salesId}>{person.name}</option>)}</select></div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[{label:"Sales Value",value:formatIDR(sum(rows).amount)},{label:"Achievement",value:targetFor("total")>0?(sum(rows).amount/targetFor("total")*100).toFixed(1)+"%":"—"},{label:"UPT · Physical Units",value:upt===null?"—":upt.toFixed(2)},{label:"Unique Invoice",value:String(uniqueInvoices.size)}].map(k=><div key={k.label} className={`rounded-2xl p-3 border ${innerBg}`}><p className="text-[11px] text-slate-600 dark:text-slate-400 font-bold">{k.label}</p><p className="break-words text-[clamp(12px,3.3vw,18px)] leading-snug font-black text-slate-950 dark:text-white mt-1">{k.value}</p></div>)}
                      </div>
                      <div className={`rounded-2xl border p-4 ${innerBg} space-y-3`}>
                        <div className="flex flex-wrap justify-between items-center gap-2"><div><h3 className="font-black text-slate-950 dark:text-white">No Sales Tracker</h3><p className="text-[11px] text-slate-600 dark:text-slate-400">Hari kalender pada periode terpilih · bukan hari kerja/off · {calendarDays.length} hari</p></div><button type="button" onClick={()=>window.open("https://wa.me/?text="+encodeURIComponent(reportText)," _blank".trim())} className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black"><ArrowUpRight size={16} aria-hidden="true" className="inline-block mr-1"/> Share Performance 360°</button></div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">{noSalesCards.map(c=><div key={c.label} className="rounded-xl bg-slate-500/10 p-3"><p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">{c.label}</p><p className="text-2xl font-black text-slate-950 dark:text-white">{noSalesFor(c.items)} <span className="text-xs font-medium">hari</span></p><p className="text-[10px] text-slate-600 dark:text-slate-400">Streak: {noSalesStreak(c.items)} hari</p></div>)}</div>
                        <div className="flex flex-wrap gap-1.5">{calendarDays.map(day=><div key={day} title={day+" · "+(rows.some(t=>t.isoDate===day)?"Ada transaksi":"No sales")} className={`w-9 h-10 rounded-lg flex flex-col items-center justify-center text-[10px] font-bold ${rows.some(t=>t.isoDate===day)?"bg-emerald-500/15 text-emerald-700 dark:text-emerald-300":"bg-rose-500/15 text-rose-700 dark:text-rose-300"}`}><span>{day.slice(-2)}</span><span>{rows.some(t=>t.isoDate===day)?"●":"—"}</span></div>)}</div>
                        <div className="rounded-xl bg-sky-500/10 p-3"><h4 className="text-xs font-black text-sky-700 dark:text-sky-300 mb-2">Performance Insights</h4>{insights.map((insight,i)=><p key={i} className="text-xs text-slate-800 dark:text-slate-200 py-1">• {insight}</p>)}</div>
                      </div>
                      {renderMetric("TOTAL STAFF",rows,targetFor("total"),"total")}
                      <p className={`text-xs ${textMuted}`}>Sumber target: Pembagian target (gid 685849310). Staff atau kategori yang tidak ditemukan memiliki target Rp 0. Target Daily/Weekly diprorata dari target bulanan. Estimate adalah sisa target, bukan prediksi penjualan.</p>
                      <div className="space-y-3"><div><h3 className="text-lg font-black text-slate-950 dark:text-white">Category Explorer</h3><p className={`text-xs ${textMuted}`}>Pilih kategori untuk melihat rincian brand, produk, target dan achievement.</p></div><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{groups.map((g,i)=><button key={g.title} type="button" onClick={()=>{setStaffActiveCategory(g.title);setStaffExpandedDetail(null)}} className={`text-left rounded-2xl border p-4 transition-all hover:-translate-y-0.5 ${staffActiveCategory===g.title?"bg-sky-500/10 border-sky-500 ring-1 ring-sky-500/30":"bg-slate-500/5 border-slate-300/50 dark:border-slate-700"}`}><span className="text-xl">{<RetailBrandLogo brand={["Apple","Android","Accessories","VAS"][i]} size={22}/>}</span><p className="text-sm font-black text-slate-950 dark:text-white mt-2">{g.title}</p><p className="text-sm font-black text-sky-700 dark:text-sky-300 mt-1">{formatIDR(sum(g.items).amount)}</p><p className={`text-[11px] ${textMuted}`}>{sum(g.items).qty} Qty · {g.sub.length} subkategori</p></button>)}</div>{groups.filter(g=>g.title===staffActiveCategory).map(g=><div key={g.title} className={`rounded-2xl border p-3 sm:p-4 ${innerBg} space-y-3`}><div className="flex justify-between items-center"><h4 className="font-black text-slate-950 dark:text-white">{g.title} · Breakdown</h4><span className="text-xs font-bold text-sky-600 dark:text-sky-300">{sum(g.items).qty} Qty</span></div>{renderMetric(g.title,g.items,dailyTargetFor(g.title),"group-"+g.title)}<div className="grid md:grid-cols-2 gap-2">{g.sub.map(([label,items])=>renderMetric(label,items,(categoryTarget[({iPhone:"iphone",iPad:"ipad",MacBook:"macbook","Apple Watch":"applewatch",Qoala:"qoala",Telkomsel:"telkomsel",XL:"xl",Indosat:"indosat",SAMSUNG:"samsung",XIAOMI:"xiaomi",OPPO:"oppo",MOTOROLA:"motorola",HUAWEI:"huawei",INFINIX:"infinix"} as Record<string,string>)[label] || label.toLowerCase()]||0)>0?targetFor(({iPhone:"iphone",iPad:"ipad",MacBook:"macbook","Apple Watch":"applewatch",Qoala:"qoala",Telkomsel:"telkomsel",XL:"xl",Indosat:"indosat",SAMSUNG:"samsung",XIAOMI:"xiaomi",OPPO:"oppo",MOTOROLA:"motorola",HUAWEI:"huawei",INFINIX:"infinix"} as Record<string,string>)[label] || label.toLowerCase()):null,g.title+"-"+label))}</div></div>)}</div>
                    </section>;
                  })()}
                </div>
              )}

              {/* TAB 4: DAILY TARGET & RUN RATE PER STAFF */}
              {activeTab === "daily-target" && (
                <div className="space-y-6 sm:space-y-8">
                  <div className={`p-4 sm:p-6 ${cardBg} border-2 rounded-3xl shadow-xl space-y-5 overflow-hidden`}>
                    <div className="flex flex-wrap justify-between items-center gap-4">
                      <div>
                        <h2 className="text-base sm:text-lg font-black flex items-center gap-2 text-slate-950 dark:text-white">
                          <span><Target aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                          <span>DAILY TARGET &amp; RUN RATE HARIAN (QF01)</span>
                        </h2>
                        <p className={`text-xs ${textMuted} mt-0.5`}>
                          Tanggal: {selectedDate} • Hari ke-{dailyTargetCalculated.daysPassed} ({dailyTargetCalculated.daysLeft} Hari Tersisa)
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleShareTargetWA}
                          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black transition flex items-center gap-2 border border-slate-700 shadow-md active:scale-95"
                        >
                          <span><Megaphone aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                          <span>Share Rekap Toko</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className={`p-4 rounded-2xl border ${innerBg}`}>
                        <span className={`text-[11px] font-black ${textMuted} uppercase block tracking-wider`}>
                          TARGET TOKO HARI INI
                        </span>
                        <div className={`text-xl sm:text-2xl font-black mt-1 font-mono ${textMain}`}>
                          {formatIDR(dailyTargetCalculated.targetStoreToday)}
                        </div>
                      </div>

                      <div className={`p-4 rounded-2xl border ${innerBg}`}>
                        <span className={`text-[11px] font-black ${textMuted} uppercase block tracking-wider`}>
                          PENCAPAIAN TOKO HARI INI
                        </span>
                        <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1 font-mono">
                          {formatIDR(dailyTargetCalculated.actualToday)}
                        </div>
                      </div>

                      <div className={`p-4 rounded-2xl border ${innerBg}`}>
                        <span className={`text-[11px] font-black ${textMuted} uppercase block tracking-wider`}>
                          RUN RATE SISA TARGET / HARI
                        </span>
                        <div className="text-xl sm:text-2xl font-black text-sky-700 dark:text-sky-400 mt-1 font-mono">
                          {formatIDR(dailyTargetCalculated.requiredDailyRunRate)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* DETAIL TARGET VS ACHIEVEMENT PER STAFF */}
                  {(() => {
                    const availableStaffNames = Object.keys(staffDailyTargets).filter(name => !name.includes("admin") && !name.includes("leader"));
                    
                    const activeName = selectedDailyStaff || availableStaffNames[0] || "";

                    const targetData: StaffDailyTargetDetail = (targetSheetMonth===selectedMonth ? staffDailyTargets[activeName] : undefined) || {
                        total: 0,
                        apple: 0,
                        android: 0,
                        accessories: 0,
                        vas: 0,
                      };

                    const staffTodayTrx = transactions.filter((t) => {
                      const matchDate = t.isoDate === selectedDate;
                      const sName = (t.salesName || "").trim().toLowerCase();
                      const matchStaff = sName === activeName || sName.includes(activeName) || activeName.includes(sName);
                      return matchDate && matchStaff;
                    });

                    const totalAchv = staffTodayTrx.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

                    const getMetrics = (filterFn: (t: RawTransaction) => boolean) => {
                      const filtered = staffTodayTrx.filter(filterFn);
                      const qty = filtered.reduce((acc, t) => acc + (Number(t.qty) || 1), 0);
                      const amount = filtered.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
                      return { qty, amount };
                    };

                    const appleIphone = getMetrics((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("IPHONE"));
                    const appleIpad = getMetrics((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("IPAD"));
                    const appleMac = getMetrics((t) => classifyAppleDeviceForReports(t)==="MacBook");
                    const appleWatch = getMetrics((t) => t.brand === "APPLE" && (t.productName || "").toUpperCase().includes("WATCH"));

                    const androidSamsung = getMetrics((t) => t.brand === "SAMSUNG" && t.groupCategory === "DEVICES");
                    const androidOppo = getMetrics((t) => t.brand === "OPPO" && t.groupCategory === "DEVICES");
                    const androidHuawei = getMetrics((t) => t.brand === "HUAWEI" && t.groupCategory === "DEVICES");
                    const androidXiaomi = getMetrics((t) => (t.brand === "XIAOMI" || t.brand === "REDMI") && t.groupCategory === "DEVICES");
                    const androidMoto = getMetrics((t) => t.brand === "MOTOROLA" && t.groupCategory === "DEVICES");
                    const androidInfinix = getMetrics((t) => t.brand === "INFINIX" && t.groupCategory === "DEVICES");

                    const accTotal = getMetrics((t) => t.groupCategory === "ACCESSORIES");

                    const vasQoala = getMetrics((t) => t.groupCategory === "VAS" && (t.brand === "QOALA" || (t.productName || "").toUpperCase().includes("QOALA") || (t.productName || "").toUpperCase().includes("PROTEKSI")));
                    const vasTsel = getMetrics((t) => t.groupCategory === "VAS" && (t.brand.includes("TELKOMSEL") || (t.productName || "").toUpperCase().includes("TELKOMSEL")));
                    const vasXl = getMetrics((t) => t.groupCategory === "VAS" && (t.brand.includes("XL") || (t.productName || "").toUpperCase().includes("MYPRIO")));
                    const vasIsat = getMetrics((t) => t.groupCategory === "VAS" && (t.brand.includes("INDOSAT") || (t.productName || "").toUpperCase().includes("INDOSAT")));

                    const displayName = activeName.toUpperCase();

                    return (
                      <div className={`p-5 sm:p-7 ${cardBg} border-2 rounded-3xl shadow-2xl space-y-6`}>
                        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-inherit">
                          <div>
                            <span className="text-xs font-black uppercase tracking-wider text-sky-600 dark:text-sky-400 block">
                              Target &amp; Realisasi Per Staf
                            </span>
                            <h3 className="text-xl font-black text-slate-950 dark:text-white mt-1">
                              - Daily Target -
                            </h3>
                            <h4 className="text-lg font-black text-slate-800 dark:text-slate-200 mt-0.5">
                              {displayName}
                            </h4>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <div className={`flex items-center gap-2 ${innerBg} px-3 py-1.5 rounded-xl border`}>
                              <span className="text-xs font-bold text-slate-500">Pilih Staf:</span>
                              <select
                                value={activeName}
                                onChange={(e) => setSelectedDailyStaff(e.target.value)}
                                className="bg-transparent font-black text-xs text-slate-900 dark:text-white focus:outline-none cursor-pointer uppercase"
                              >
                                {availableStaffNames.map((name) => (
                                  <option key={name} value={name} className={isDark ? "bg-[#0A1128] text-white" : "bg-white text-slate-900"}>
                                    {name.toUpperCase()}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleShareDailyTargetStaffWA(displayName, targetData, staffTodayTrx)}
                              className="px-4 py-2 rounded-xl bg-[#25D366] hover:bg-emerald-600 text-white text-xs font-black transition flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95"
                            >
                              <Share2 size={16} aria-hidden="true"/>
                              <span>Share WA Daily Target</span>
                            </button>
                          </div>
                        </div>

                        <div className={`p-4 sm:p-5 rounded-2xl border ${innerBg} space-y-3`}>
                          <div className="flex justify-between items-center pb-2 border-b border-inherit/40">
                            <span className="text-xs font-black text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                              Target Harian (Pembagian target ÷ Hari Bulan)
                            </span>
                            <strong className="text-sm sm:text-base font-black font-mono text-slate-950 dark:text-white">
                              Total Target : {formatIDR(targetData.total)}
                            </strong>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div className={`p-3 rounded-xl border ${cardBg}`}>
                              <span className="text-slate-500 block text-[11px] font-bold">Apple Devices :</span>
                              <strong className="text-sky-600 dark:text-sky-400 font-black font-mono text-xs sm:text-sm">
                                {formatIDR(targetData.apple)}
                              </strong>
                            </div>
                            <div className={`p-3 rounded-xl border ${cardBg}`}>
                              <span className="text-slate-500 block text-[11px] font-bold">Android Device :</span>
                              <strong className="text-indigo-600 dark:text-indigo-400 font-black font-mono text-xs sm:text-sm">
                                {formatIDR(targetData.android)}
                              </strong>
                            </div>
                            <div className={`p-3 rounded-xl border ${cardBg}`}>
                              <span className="text-slate-500 block text-[11px] font-bold">Accessories :</span>
                              <strong className="text-amber-600 dark:text-amber-400 font-black font-mono text-xs sm:text-sm">
                                {formatIDR(targetData.accessories)}
                              </strong>
                            </div>
                            <div className={`p-3 rounded-xl border ${cardBg}`}>
                              <span className="text-slate-500 block text-[11px] font-bold">VAS :</span>
                              <strong className="text-purple-600 dark:text-purple-400 font-black font-mono text-xs sm:text-sm">
                                {formatIDR(targetData.vas)}
                              </strong>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="flex justify-between items-center pb-2 border-b border-inherit/40">
                            <h4 className="text-sm font-black uppercase tracking-wider text-slate-950 dark:text-white flex items-center gap-2">
                              <Package size={17}/>
                              <span>Total Achievement :</span>
                            </h4>
                            <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                              {formatIDR(totalAchv)}
                            </span>
                          </div>

                          <div className={`p-4 rounded-2xl border ${innerBg} space-y-2.5`}>
                            <span className="text-xs font-black text-sky-600 dark:text-sky-400 flex items-center gap-1.5 uppercase">
                              <RetailBrandLogo brand="Apple" size={17}/> 1. Apple Devices :
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-semibold">
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="text-slate-700 dark:text-slate-300">- iPhone :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{appleIphone.qty} / {formatIDR(appleIphone.amount)}</strong>
                              </div>
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="text-slate-700 dark:text-slate-300">- iPad :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{appleIpad.qty} / {formatIDR(appleIpad.amount)}</strong>
                              </div>
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="text-slate-700 dark:text-slate-300">- MacBook :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{appleMac.qty} / {formatIDR(appleMac.amount)}</strong>
                              </div>
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="text-slate-700 dark:text-slate-300">- Apple Watch :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{appleWatch.qty} / {formatIDR(appleWatch.amount)}</strong>
                              </div>
                            </div>
                          </div>

                          <div className={`p-4 rounded-2xl border ${innerBg} space-y-2.5`}>
                            <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5 uppercase">
                              <RetailBrandLogo brand="Android" size={17}/> 1. Android Device :
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-semibold">
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-700 dark:text-slate-300"><RetailBrandLogo brand="Samsung" size={15}/> Samsung :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{androidSamsung.qty} / {formatIDR(androidSamsung.amount)}</strong>
                              </div>
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-700 dark:text-slate-300"><RetailBrandLogo brand="Oppo" size={15}/> Oppo :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{androidOppo.qty} / {formatIDR(androidOppo.amount)}</strong>
                              </div>
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-700 dark:text-slate-300"><RetailBrandLogo brand="Huawei" size={15}/> Huawei :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{androidHuawei.qty} / {formatIDR(androidHuawei.amount)}</strong>
                              </div>
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-700 dark:text-slate-300"><RetailBrandLogo brand="Xiaomi" size={15}/> Xiaomi :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{androidXiaomi.qty} / {formatIDR(androidXiaomi.amount)}</strong>
                              </div>
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-700 dark:text-slate-300"><RetailBrandLogo brand="Motorola" size={15}/> Motorola :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{androidMoto.qty} / {formatIDR(androidMoto.amount)}</strong>
                              </div>
                              <div className={`p-2.5 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-700 dark:text-slate-300"><RetailBrandLogo brand="Infinix" size={15}/> Infinix :</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{androidInfinix.qty} / {formatIDR(androidInfinix.amount)}</strong>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className={`p-4 rounded-2xl border ${innerBg} space-y-2.5`}>
                              <span className="text-xs font-black text-amber-600 dark:text-amber-400 flex items-center gap-1.5 uppercase">
                                <RetailBrandLogo brand="Accessories" size={17}/> 1. Accessories :
                              </span>
                              <div className={`p-3 rounded-xl border ${cardBg} flex justify-between items-center text-xs font-semibold`}>
                                <span className="text-slate-700 dark:text-slate-300">Total Accessories Terjual:</span>
                                <strong className="font-mono text-slate-950 dark:text-white">{accTotal.qty} Unit / {formatIDR(accTotal.amount)}</strong>
                              </div>
                            </div>

                            <div className={`p-4 rounded-2xl border ${innerBg} space-y-2.5`}>
                              <span className="text-xs font-black text-purple-600 dark:text-purple-400 flex items-center gap-1.5 uppercase">
                                <RetailBrandLogo brand="VAS" size={17}/> 2. VAS :
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold">
                                <div className={`p-2 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                  <span className="text-slate-700 dark:text-slate-300">- Qoala :</span>
                                  <strong className="font-mono text-slate-950 dark:text-white">{vasQoala.qty} / {formatIDR(vasQoala.amount)}</strong>
                                </div>
                                <div className={`p-2 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                  <span className="text-slate-700 dark:text-slate-300">- Telkomsel :</span>
                                  <strong className="font-mono text-slate-950 dark:text-white">{vasTsel.qty} / {formatIDR(vasTsel.amount)}</strong>
                                </div>
                                <div className={`p-2 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                  <span className="text-slate-700 dark:text-slate-300">- Xl :</span>
                                  <strong className="font-mono text-slate-950 dark:text-white">{vasXl.qty} / {formatIDR(vasXl.amount)}</strong>
                                </div>
                                <div className={`p-2 rounded-xl border ${cardBg} flex justify-between items-center`}>
                                  <span className="text-slate-700 dark:text-slate-300">- Indosat :</span>
                                  <strong className="font-mono text-slate-950 dark:text-white">{vasIsat.qty} / {formatIDR(vasIsat.amount)}</strong>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* ========================================================= */}
              {/* TAB: BRAND FOCUS (20 SELECTED ACCESSORIES BRANDS) */}
              {/* ========================================================= */}
              {activeTab === "brand-focus" && (() => {
                const TARGET_SUPPLIERS = ["AVANA","INCASE","INCIPIO","ITSKIN","RIVERCASE","TUCANO","UAG","IFROGZ","ZAAG","MUTUALL","KRATOS","VERBATIM","MEDPOIN","FLAUNT","CARE","KATE SPADE","IBACKS","KAIZEN","RAPTIC"];
                const currentFilteredTrx = activeTransactions || [];

                const totalAccAmount = currentFilteredTrx
                  .filter((t) => t.groupCategory === "ACCESSORIES" || (t.brand || "").includes("ACC"))
                  .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

                const supplierDataMap: Record<string, { qty: number; amount: number; items: RawTransaction[] }> = {};
                TARGET_SUPPLIERS.forEach((sup) => {
                  supplierDataMap[sup] = { qty: 0, amount: 0, items: [] };
                });

                currentFilteredTrx.forEach((t) => {
                  const rawSup = (t.supplier || "").trim().toUpperCase();
                  const rawBrand = (t.brand || "").trim().toUpperCase();
                  const matchedSup = t.groupCategory === "ACCESSORIES" ? TARGET_SUPPLIERS.find((s) => rawSup.includes(s) || rawBrand.includes(s)) : undefined;
                  if (matchedSup) {
                    supplierDataMap[matchedSup].qty += Number(t.qty) || 1;
                    supplierDataMap[matchedSup].amount += Number(t.amount) || 0;
                    supplierDataMap[matchedSup].items.push(t);
                  }
                });

                const staffSupplierMap: Record<string, Record<string, { qty: number; amount: number }>> = {};
                currentFilteredTrx.forEach((t) => {
                  const sName = (t.salesName || "").trim().toUpperCase();
                  const rawSup = (t.supplier || "").trim().toUpperCase();
                  const rawBrand = (t.brand || "").trim().toUpperCase();
                  const matchedSup = t.groupCategory === "ACCESSORIES" ? TARGET_SUPPLIERS.find((s) => rawSup.includes(s) || rawBrand.includes(s)) : undefined;

                  if (sName && matchedSup) {
                    if (!staffSupplierMap[sName]) {
                      staffSupplierMap[sName] = {};
                      TARGET_SUPPLIERS.forEach((s) => {
                        staffSupplierMap[sName][s] = { qty: 0, amount: 0 };
                      });
                    }
                    staffSupplierMap[sName][matchedSup].qty += Number(t.qty) || 1;
                    staffSupplierMap[sName][matchedSup].amount += Number(t.amount) || 0;
                  }
                });

                return (
                  <div className="space-y-6 sm:space-y-8 animate-fade-in">
                    <div className={`p-4 sm:p-6 ${cardBg} border-2 rounded-3xl shadow-xl flex flex-wrap justify-between items-center gap-4`}>
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-amber-500 block">
                          Supplier Monitoring &amp; Contribution
                        </span>
                        <h2 className="text-lg sm:text-2xl font-black text-slate-950 dark:text-white mt-0.5 flex items-center gap-2">
                          <span><Tags aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                          <span>BRAND FOCUS ACCESSORIES</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Data penjualan supplier: AVANA, INCASE, INCIPIO, ITSKIN, RIVERCASE, TUCANO, UAG, IFROGZ, ZAG, MUTUALL, KRATOS, VERBATIM, MEDPOIN, ARC PULSE, FLAUNT, CARE, KATE SPADE, IBACKS, KAIZEN, RAPTIC (Filter: {periodType.toUpperCase()})
                        </p>
                      </div>

                      <div className={`px-4 py-2.5 rounded-2xl border ${innerBg} text-right`}>
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                          Total Achievement Accessories
                        </span>
                        <span className="text-base sm:text-lg font-black font-mono text-amber-600 dark:text-amber-400">
                          {formatIDR(totalAccAmount)}
                        </span>
                      </div>
                    </div>

                    {currentFilteredTrx.length === 0 && <div className={`p-4 rounded-xl border ${innerBg} text-sm text-amber-600`}>Tidak ada transaksi pada filter periode yang dipilih. Periksa tanggal, minggu, atau bulan di bagian atas.</div>}
                    {currentFilteredTrx.length > 0 && TARGET_SUPPLIERS.every(s => supplierDataMap[s].items.length === 0) && <div className={`p-4 rounded-xl border ${innerBg} text-sm text-amber-600`}>Tidak ditemukan transaksi Accessories untuk supplier Brand Focus pada periode ini. Periksa kolom P (Supplier) atau kolom K (Brand Name) di DATABASE.</div>}
                    {/* CUPCARDS */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                      {TARGET_SUPPLIERS.map((sup) => {
                        const s = supplierDataMap[sup];
                        const contribPercent = totalAccAmount > 0 ? ((s.amount / totalAccAmount) * 100).toFixed(1) : "0.0";

                        return (
                          <div
                            key={sup}
                            className={`p-4 rounded-2xl border-2 ${cardBg} hover:border-amber-500/50 transition-all shadow-md relative overflow-hidden`}
                          >
                            <div className="flex justify-between items-center mb-1.5">
                              <h3 className="font-black text-sm text-slate-900 dark:text-white tracking-wide">
                                {sup}
                              </h3>
                              <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                {contribPercent}%
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 font-bold">Qty: <span className="font-mono text-slate-900 dark:text-white">{s.qty} Unit</span></div>
                            <div className="text-xs sm:text-sm font-black font-mono text-amber-600 dark:text-amber-400 mt-0.5">
                              {formatIDR(s.amount)}
                            </div>
                            <div className="text-[9px] text-slate-400 mt-1 font-semibold">
                              Kontribusi Sales Acc
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* DETAIL TRANSAKSI PER SUPPLIER */}
                    <div className="space-y-5">
                      <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                        <span><ClipboardList aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                        <span>Rincian Transaksi Produk Per Supplier</span>
                      </h3>

                      <div className="grid grid-cols-1 gap-5">
                        {TARGET_SUPPLIERS.map((sup, idx) => {
                          const s = supplierDataMap[sup];
                          const contrib = totalAccAmount > 0 ? ((s.amount / totalAccAmount) * 100).toFixed(1) : "0.0";

                          return (
                            <div key={sup} className={`p-5 rounded-3xl border-2 ${cardBg} shadow-lg space-y-4`}>
                              <div className="flex flex-wrap justify-between items-center pb-3 border-b border-inherit gap-3">
                                <div>
                                  <h4 className="text-base font-black text-slate-900 dark:text-white">
                                    {idx + 1}. {sup}
                                  </h4>
                                  <span className="text-xs text-slate-500">
                                    Total: <strong className="font-mono text-slate-900 dark:text-white">{s.qty} Unit</strong> / <strong className="font-mono text-amber-600 dark:text-amber-400">{formatIDR(s.amount)}</strong> • Kontribusi Acc: <strong className="text-amber-500">{contrib}%</strong>
                                  </span>
                                </div>
                                <button type="button" aria-expanded={Boolean(openSupplierCards[sup])} onClick={()=>setOpenSupplierCards(prev=>({...prev,[sup]:!prev[sup]}))} className="shrink-0 rounded-xl bg-sky-500/10 border border-sky-500/25 px-4 py-2 text-xs font-black text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition">
                                  {openSupplierCards[sup]?"⌃ Show Less":"⌄ Show More · "+s.items.length+" transaksi"}
                                </button>
                              </div>

                              {openSupplierCards[sup] && (s.items.length === 0 ? (
                                <div className={`p-4 rounded-xl text-center text-xs font-semibold text-slate-400 ${innerBg}`}>
                                  Belum ada penjualan untuk supplier {sup} pada periode ini.
                                </div>
                              ) : (
                                <div className="overflow-x-auto rounded-xl border border-inherit">
                                  <table className="w-full text-left text-xs">
                                    <thead className={`text-[10px] uppercase font-black tracking-wider ${innerBg} text-slate-500`}>
                                      <tr>
                                        <th className="p-2.5">Tanggal</th>
                                        <th className="p-2.5">Invoice</th>
                                        <th className="p-2.5">Nama Produk</th>
                                        <th className="p-2.5">Nama Staff</th>
                                        <th className="p-2.5 text-center">Qty</th>
                                        <th className="p-2.5 text-right">Value (Amount)</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-inherit">
                                      {(expandedSupplierDetails[sup] ? s.items : s.items.slice(0,3)).map((item, itemIdx) => (
                                        <tr key={itemIdx} className="hover:bg-slate-500/5 transition">
                                          <td className="p-2.5 font-mono text-slate-500">{item.isoDate || item.date}</td>
                                          <td className="p-2.5 font-mono font-bold text-slate-700 dark:text-slate-300">{item.invoice || "-"}</td>
                                          <td className="p-2.5 font-bold text-slate-900 dark:text-white">{item.productName}</td>
                                          <td className="p-2.5 uppercase font-semibold text-sky-600 dark:text-sky-400">{item.salesName || "-"}</td>
                                          <td className="p-2.5 text-center font-mono font-bold">{item.qty || 1}</td>
                                          <td className="p-2.5 text-right font-mono font-black text-amber-600 dark:text-amber-400">
                                            {formatIDR(item.amount)}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                  {s.items.length>3 && (
                                    <button type="button" onClick={()=>setExpandedSupplierDetails(prev=>({...prev,[sup]:!prev[sup]}))} className="w-full py-3 text-sm font-bold text-sky-600 hover:underline">
                                      {expandedSupplierDetails[sup]?"Show Less":"Show More ("+(s.items.length-3)+" transaksi lainnya)"}
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* PENJUALAN PER STAFF */}
                    <div className={`p-5 sm:p-7 rounded-3xl border-2 ${cardBg} shadow-xl space-y-6`}>
                      <div className="border-b border-inherit pb-3">
                        <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                          <span><UserRound aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                          <span>Penjualan Supplier Per Staff</span>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Pencapaian penjualan masing-masing brand focus per anggota staf
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.keys(staffSupplierMap).length === 0 ? (
                          <div className={`col-span-full p-4 rounded-xl text-center text-xs text-slate-400 ${innerBg}`}>
                            Tidak ada data penjualan staf untuk brand focus pada periode ini.
                          </div>
                        ) : (
                          Object.entries(staffSupplierMap).map(([staffName, sups]) => {
                            const staffTotalAmt = Object.values(sups).reduce((a, b) => a + b.amount, 0);
                            const staffTotalQty = Object.values(sups).reduce((a, b) => a + b.qty, 0);

                            return (
                              <div key={staffName} className={`p-4 rounded-2xl border ${innerBg} space-y-3`}>
                                <div className="flex justify-between items-center pb-2 border-b border-inherit">
                                  <span className="font-black text-sm uppercase text-slate-900 dark:text-white">
                                    {staffName}
                                  </span>
                                  <span className="text-xs font-mono font-black text-amber-600 dark:text-amber-400">
                                    {staffTotalQty} Unit / {formatIDR(staffTotalAmt)}
                                  </span>
                                </div>

                                <div className="space-y-1.5 text-xs">
                                  {TARGET_SUPPLIERS.map((sup) => (
                                    <div key={sup} className="flex justify-between items-center py-0.5">
                                      <span className="text-slate-500 font-bold">{sup} :</span>
                                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                        {sups[sup]?.qty || 0} Unit / {formatIDR(sups[sup]?.amount || 0)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* TAB 5: SCHEDULE */}
              {activeTab === "schedule" && (
                <div className="space-y-6">
                  <div className={`p-4 sm:p-6 ${cardBg} border-2 rounded-3xl shadow-xl space-y-4 overflow-hidden`}>
                    <div className="flex flex-wrap justify-between items-center gap-4">
                      <div>
                        <h2 className="text-base sm:text-lg font-black flex items-center gap-2 text-slate-950 dark:text-white">
                          <span><CalendarDays aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                          <span>JADWAL OPERASIONAL KERJA 1 MINGGU (SENIN - MINGGU)</span>
                        </h2>
                      </div>

                      <div className="flex items-center gap-2 print:hidden">
                        <button
                          onClick={handlePrintSchedule}
                          className={`px-3.5 py-1.5 rounded-xl border text-xs font-black transition flex items-center gap-1.5 ${innerBg} text-slate-950 dark:text-white`}
                        >
                          <span><Printer aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                          <span>Print</span>
                        </button>

                        <button
                          onClick={handleShareScheduleWA}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-black transition flex items-center gap-1.5"
                        >
                          <Share2 size={16} aria-hidden="true"/>
                          <span>Share WA</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-center">
                      {scheduleDaySummary.map((d, i) => {
                        const dayNames = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
                        return (
                          <div key={d.day} className={`p-3 rounded-2xl border ${innerBg}`}>
                            <span className={`text-xs font-black block ${accentText}`}>{dayNames[i]}</span>
                            <span className="text-base sm:text-lg font-black block mt-0.5 text-slate-950 dark:text-white">{d.totalStaff} Orang</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: FEEDBACK TIM */}
              {activeTab === "feedback" && <TeamFeedbackTimeline salesId={currentSalesId} salesName={currentSalesName} isAdmin={currentSalesRole==="Admin"}/>}

              {/* TAB 7: BNPL TRANSACTIONS */}
              {activeTab === "bnpl" && (()=>{ const brand=(n:string)=>{const k=n.toLowerCase().replace(/[^a-z0-9]/g,"");const catalog=[{aliases:["indodana"],name:"Indodana",color:"#33a852",domain:"indodana.id"},{aliases:["shopeepaylater","spaylater","shopeepay"],name:"SPayLater",color:"#ee6535",domain:"shopee.co.id"},{aliases:["laku6"],name:"Laku6",color:"#60a5fa",domain:"laku6.com"},{aliases:["akulaku"],name:"Akulaku",color:"#ef5364",domain:"akulaku.com"},{aliases:["kredivo"],name:"Kredivo",color:"#f58220",domain:"kredivo.id"},{aliases:["homecredit","hci"],name:"Home Credit",color:"#e31837",domain:"homecredit.co.id"},{aliases:["atome"],name:"Atome",color:"#a3c62c",domain:"atome.id"},{aliases:["gopaylater","gopaypaylater"],name:"GoPay Later",color:"#00aed6",domain:"gopay.co.id"}];const v=catalog.find(b=>b.aliases.some(a=>k===a||k.startsWith(a)));return v?{...v,url:"https://www.google.com/s2/favicons?domain="+v.domain+"&sz=64"}:{name:n,color:"#64748b",url:""};}; const logo=(n:string)=>{const v=brand(n);return <span className="inline-flex items-center min-w-0 h-9" style={{color:v.color}}>{v.url?<><img src={v.url} alt={v.name} className="h-7 w-7 object-contain mr-2" onError={e=>{e.currentTarget.style.display="none";e.currentTarget.nextElementSibling?.classList.remove("hidden")}}/><span className="font-black text-base">{v.name}</span></>:<span className="font-black text-lg tracking-tight">{v.name}</span>}</span>}; let offset=0; const total=bnplSummary.totalAmount; const stops=bnplSummary.tenders.map(t=>{const start=offset;offset+=total>0?t.amount/total*100:0;return brand(t.tender).color+" "+start+"% "+offset+"%"}); return (
                <div className="space-y-6">
                  <div className={`p-4 sm:p-6 ${cardBg} border-2 rounded-3xl shadow-xl space-y-4 overflow-hidden`}>
                    <div className="flex flex-wrap justify-between items-center gap-4">
                      <div>
                        <h2 className="text-base sm:text-lg font-black flex items-center gap-2 text-slate-950 dark:text-white">
                          
                          <span>TRANSAKSI PEMBIAYAAN KONSUMEN (BNPL)</span>
                        </h2>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button type="button" onClick={handleShareBnplWhatsApp} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black">Share WhatsApp</button>
                        <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border border-emerald-400/30">
                          Total BNPL: {formatIDR(bnplSummary.totalAmount)}
                        </span>
                        <span className="px-3 py-1 rounded-full text-xs font-black bg-sky-500/15 text-sky-800 dark:text-sky-400 border border-sky-400/30">
                          {bnplSummary.totalQty} Unit
                        </span>
                      </div>
                    </div>

                    <BnplManualInput onSaved={handleRefresh}/>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                      {bnplSummary.tenders.map((td, idx) => (
                        <div key={idx} className={`p-3.5 rounded-2xl border ${innerBg}`}>
                          <div className="flex items-center justify-between gap-2 sm:block">{logo(td.tender)}<div className="sm:hidden font-bold tabular-nums text-sm">{formatIDR(td.amount)}</div></div>
                          <div className="hidden sm:block text-lg font-bold tabular-nums mt-2">{formatIDR(td.amount)}</div>
                          <span className="text-[11px] text-slate-500 block">{td.qty} Qty · {td.share}% Share</span><div className="mt-3 h-2 rounded-full bg-slate-400/20 overflow-hidden"><div className="h-full rounded-full" style={{width:Math.max(0,Math.min(100,Number(td.share)||0))+"%",backgroundColor:brand(td.tender).color}}/></div>
                        </div>
                      ))}
                    </div>
                    {total>0&&<div className={`rounded-2xl border ${innerBg} p-4 flex flex-wrap items-center gap-6`}><div className="relative w-36 h-36 shrink-0 rounded-full grid place-items-center" role="img" aria-label="BNPL contribution chart" style={{background:"conic-gradient("+stops.join(",")+")"}}><div className="absolute inset-5 rounded-full bg-white dark:bg-slate-900 flex flex-col items-center justify-center"><span className="text-xs">Total BNPL</span><strong className="text-xs">{formatIDR(total)}</strong></div></div><div className="flex-1 min-w-[160px] space-y-2"><h3 className="font-bold">BNPL Contribution</h3>{bnplSummary.tenders.map(t=><div key={t.tender} className="flex items-center gap-2 text-sm"><span className="w-3 h-3 rounded-full" style={{background:brand(t.tender).color}}/><span className="flex-1">{brand(t.tender).name}</span><strong>{t.share}%</strong></div>)}</div></div>}<div className="space-y-4 pt-3">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">Rincian Transaksi per Tender BNPL — {selectedMonth}</h3>
                      {bnplSummary.tenders.length===0 && <p className="text-sm text-slate-500">Tidak ada transaksi BNPL pada periode terpilih.</p>}
                      {bnplSummary.tenders.map(td=>(
                        <div key={td.tender} className={`rounded-2xl border ${innerBg} p-3 space-y-3`}>
                          <div className="flex justify-between items-center gap-3 flex-wrap">
                            <div>{logo(td.tender)}<p className="text-xs text-slate-500">{td.qty} Qty · {formatIDR(td.amount)}</p></div>
                            <button type="button" onClick={()=>setExpandedBnplTenders(prev=>({...prev,[td.tender]:!prev[td.tender]}))} className="text-xs font-bold text-sky-600">{expandedBnplTenders[td.tender]?"Show Less":"Show More ("+td.records.length+" transaksi)"}</button>
                          </div>
                          {expandedBnplTenders[td.tender] && <div className="overflow-x-auto">
                            <table className="w-full min-w-[700px] text-xs text-left">
                              <thead><tr className="border-b"><th className="p-2">Date</th><th className="p-2">Invoice</th><th className="p-2">Qty</th><th className="p-2 text-right">Amount Tender</th><th className="p-2">Description Product</th></tr></thead>
                              <tbody>{td.records.map((rec,i)=><tr key={i} className="border-b border-slate-200/20"><td className="p-2">{rec.date}</td><td className="p-2">{rec.invoice}</td><td className="p-2">{rec.qty}</td><td className="p-2 text-right">{formatIDR(rec.amount)}</td><td className="p-2">{rec.product||"-"}</td></tr>)}</tbody>
                            </table>
                          </div>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
               );})()}

              {/* TAB 8: SALES DETAIL LOG */}
              {activeTab === "sales-detail" && (
                <div className="space-y-4">
                  <div className={`p-4 sm:p-6 ${cardBg} border rounded-3xl overflow-x-auto w-full shadow-xl`}>
                    <h3 className="text-base font-black mb-4 text-slate-950 dark:text-white">Rincian Transaksi Log (50 Terkini)</h3>
                    <table className="w-full text-left text-xs min-w-[650px]">
                      <thead className={`${innerBg} uppercase text-[11px] font-black border-b border-inherit text-slate-900 dark:text-slate-300`}>
                        <tr>
                          <th className="p-3">Tanggal</th>
                          <th className="p-3">No. Invoice</th>
                          <th className="p-3">Salesperson</th>
                          <th className="p-3">Nama Produk</th>
                          <th className="p-3 text-center">Qty</th>
                          <th className="p-3 text-right">Nominal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-inherit font-bold">
                        {activeTransactions.slice(0, 50).map((t, idx) => (
                          <tr key={idx} className="hover:opacity-90">
                            <td className="p-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">{t.date}</td>
                            <td className="p-3 font-mono font-black text-sky-600 dark:text-sky-400">{t.invoice}</td>
                            <td className="p-3 font-black text-slate-950 dark:text-white">{t.salesName}</td>
                            <td className="p-3 text-slate-900 dark:text-white">{t.productName}</td>
                            <td className="p-3 text-center text-amber-600 font-mono">{t.qty}</td>
                            <td className="p-3 text-right font-black text-emerald-600 font-mono">{formatIDR(t.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 9: CARI PRODUK TERJUAL */}
              {activeTab === "product-search" && (
                <div className="space-y-6">
                  <div className={`p-6 ${cardBg} border rounded-2xl shadow-xl space-y-4`}>
                    <h2 className="text-lg font-black flex items-center gap-2 text-slate-950 dark:text-white">
                      <span><Search aria-hidden="true" size={20} className="inline-block shrink-0" /></span> PENCARIAN PRODUK TERJUAL
                    </h2>
                    <input
                      type="text"
                      value={productSearchQuery}
                      onChange={(e) => setProductSearchQuery(e.target.value)}
                      placeholder="Ketik kode artikel SAP atau nama produk..."
                      className={`w-full p-3.5 pl-4 rounded-xl ${innerBg} border text-sm font-bold focus:outline-none focus:border-sky-400 text-slate-950 dark:text-white`}
                    />
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[600px]">
                        <thead className={`${innerBg} uppercase text-[10px] font-black border-b border-inherit`}>
                          <tr>
                            <th className="p-3">Tanggal</th>
                            <th className="p-3">Invoice</th>
                            <th className="p-3">Produk</th>
                            <th className="p-3 text-center">Qty</th>
                            <th className="p-3 text-right">Nominal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-inherit">
                          {activeTransactions
                            .filter((t) => t.productName.toLowerCase().includes(productSearchQuery.toLowerCase()) || t.sapArticle.includes(productSearchQuery))
                            .slice(0, 30)
                            .map((t, idx) => (
                              <tr key={idx} className="hover:opacity-90">
                                <td className="p-3 font-mono">{t.date}</td>
                                <td className="p-3 font-mono text-sky-600 font-bold">{t.invoice}</td>
                                <td className="p-3 font-bold">{t.productName}</td>
                                <td className="p-3 text-center text-amber-500 font-bold">{t.qty}</td>
                                <td className="p-3 text-right font-mono font-black text-emerald-600">{formatIDR(t.amount)}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Floating Action Button (FAB) Mobile */}
      <button
        type="button"
        onClick={() => setMobileDrawerOpen(true)}
        className={`lg:hidden fixed bottom-[calc(env(safe-area-inset-bottom)+20px)] right-4 z-40 w-14 h-14 rounded-full flex items-center justify-center border backdrop-blur-md active:scale-95 focus-visible:opacity-100 hover:opacity-100 transition-all duration-300 print:hidden ${isMobileScrolled ? "bg-slate-200/50 dark:bg-white/15 text-slate-500 dark:text-slate-300 border-slate-300/30 dark:border-white/10 opacity-30 shadow-none" : "bg-slate-900 dark:bg-sky-500 text-white border-slate-700 dark:border-sky-400/30 opacity-100 shadow-lg shadow-slate-900/20 dark:shadow-sky-500/25"}`}
        aria-label="Buka Menu Navigasi"
      >
        <span className="flex items-center justify-center" aria-hidden="true"><Menu size={23} strokeWidth={2}/></span>
      </button>

      {pptxConfigOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 print:hidden" role="dialog" aria-modal="true" aria-label="Filter Export PowerPoint">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white space-y-4">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Export Sales Presentation</h2><button onClick={()=>setPptxConfigOpen(false)} aria-label="Tutup" className="text-lg">✕</button></div>
            <label className="block text-sm font-semibold">MTD Cut-off Date<input type="date" value={pptxCutoff} max={new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())} onChange={e=>setPptxCutoff(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent p-2 dark:border-slate-600"/></label>
            <label className="block text-sm font-semibold">Weekly Period<select value={pptxWeeklyMode} onChange={e=>setPptxWeeklyMode(e.target.value as "current"|"previous"|"selected")} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-slate-900"><option value="current">Current Week (Minggu – cut-off)</option><option value="previous">Previous Full Week (Minggu – Sabtu)</option><option value="selected">Pilih W1 / W2 / W3 / W4 / W5 / W6 (WoW)</option></select></label>
            {pptxWeeklyMode==="selected" && <label className="block text-sm font-semibold">Pilih Minggu (mengikuti kalender WoW)<select value={pptxSelectedWeek} onChange={e=>setPptxSelectedWeek(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-slate-900"><option value={0}>W1</option><option value={1}>W2</option><option value={2}>W3</option><option value={3}>W4</option><option value={4}>W5</option><option value={5}>W6</option></select></label>}
            <label className="block text-sm font-semibold">Weekly Comparison<select value={pptxComparison} onChange={e=>setPptxComparison(e.target.value as "previous"|"none")} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-slate-900"><option value="previous">Vs Previous Week (hari setara)</option><option value="none">Tanpa pembanding</option></select></label>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={pptxIncludeAnalysis} onChange={e=>setPptxIncludeAnalysis(e.target.checked)}/>Sertakan Analysis &amp; Action Plan</label>
            <p className="text-xs text-slate-500 dark:text-slate-400">Periode Weekly: Minggu–Sabtu (7 hari), termasuk hari Minggu. Filter hanya berlaku untuk file PPTX. Data transaksi dan Google Sheets tidak diubah.</p>
            <button disabled={isExportingPptx || !pptxCutoff} onClick={handleExportToPptx} className="w-full rounded-xl bg-blue-600 p-3 font-bold text-white disabled:opacity-50">{isExportingPptx?"Membuat PPTX...":"Generate & Download PPTX"}</button>
          </div>
        </div>
      )}
      {/* BOTTOM SHEET MODAL DRILLDOWN */}
      {bottomSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm transition-opacity animate-in fade-in overflow-hidden p-0 sm:p-4">
          <div className={`w-full sm:max-w-3xl max-h-[85vh] rounded-t-3xl sm:rounded-3xl ${cardBg} border-2 border-inherit shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300`}>
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-inherit bg-black/10 dark:bg-black/20">
              <h3 className={`text-sm sm:text-base font-black ${textMain} flex items-center gap-2 truncate`}>
                <span><ClipboardList aria-hidden="true" size={20} className="inline-block shrink-0" /></span>
                <span className="truncate">{sheetTitle}</span>
              </h3>

              <button
                onClick={() => setBottomSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-300 dark:bg-slate-700/40 hover:bg-slate-400 dark:hover:bg-slate-700/60 flex items-center justify-center text-sm font-black text-slate-900 dark:text-slate-300 shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs font-semibold">
              {sheetContent}
            </div>
          </div>
        </div>
      )}

      {/* Modal Upload RAW */}
      <UploadRawSalesModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        isAdmin={currentSalesRole==="Admin"}
        isDark={isDark}
        onMasterChanged={handleRefresh}
      />
    </div>
  );
}
