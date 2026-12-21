import {articleKey,reconcileStock,type Identity} from "../sohReconciliation";
import {stockMatchesFilter,type SohProduct} from "./sohExplorer";

export type DemandTransaction={isoDate:string;sapArticle:string;qty:number;productName:string;brand:string;groupCategory?:string;accessorySourceGroup?:string;barcodes?:string[];amount?:number};
export type DemandWeeks=[number,number,number];
export type DemandData={demandWeeks?:DemandWeeks;demandLastSale?:string};
export type DemandProduct=SohProduct&DemandData;
export function jakartaToday(now=new Date()){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(now)}
const dateAt=(day:string)=>new Date(day+"T00:00:00Z");
const shift=(day:string,n:number)=>{const d=dateAt(day);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export function previousWeeks(today:string){
 const d=dateAt(today);if(!Number.isFinite(d.getTime()))throw Error("Tanggal histori tidak valid");
 const sunday=shift(today,-d.getUTCDay());
 return [1,2,3].map(i=>({label:"W-"+i,start:shift(sunday,-i*7),end:shift(sunday,-i*7+6)}));
}
export function demandTotal(p:DemandData){return (p.demandWeeks??[0,0,0]).reduce((n,v)=>n+v,0)}
export function demandPriority(p:DemandData){const w=p.demandWeeks??[0,0,0];return w[0]>0?"High":w[1]>0?"Medium":w[2]>0?"Normal":"—"}
export function activeDemand(p:DemandProduct){return demandTotal(p)>0&&(p.stock===null||p.stock<=0)}
export function demandFilter(p:DemandProduct,status:string){return status==="out"?activeDemand(p):status==="catalog-out"?p.stock===0||((p.source==="Apple"||p.source==="Android")&&stockMatchesFilter(p,"out")):stockMatchesFilter(p,status)}
export function demandCompare(a:DemandData,b:DemandData){const rank=(p:DemandData)=>p.demandWeeks?.findIndex(v=>v>0)??-1;return (rank(a)<0?3:rank(a))-(rank(b)<0?3:rank(b))||demandTotal(b)-demandTotal(a)}
export function attachWeeklyDemand<T extends DemandProduct>(collection:T[],catalog:T[],tx:DemandTransaction[],today:string,createMissing:(p:Identity)=>T):T[]{
 const weeks=previousWeeks(today),actual=collection.filter(p=>p.stockEvidence==="report"),actualKeys=new Set(actual.map(p=>articleKey(p.article)));
 const collected=new Map<string,T>(collection.map(p=>[articleKey(p.article),{...p,demandWeeks:[0,0,0] as DemandWeeks,demandLastSale:undefined}]));
 const raw=new Map<string,{identity:Identity;weeks:DemandWeeks;last:string}>();
 for(const t of tx){
  const idx=weeks.findIndex(w=>t.isoDate>=w.start&&t.isoDate<=w.end),key=articleKey(t.sapArticle),qty=Number(t.qty),group=articleKey(t.accessorySourceGroup||t.groupCategory);
  if(idx<0||!key||!t.productName||!Number.isFinite(qty)||qty<=0||(t.amount!==undefined&&!(t.amount>0)))continue;
  if(!/^(DEVICES|APPLE DEVICES?|ANDROID DEVICES?)$/.test(group)&&!actualKeys.has(key))continue;
  if(/\b(DEMO|DUMMY|DISPLAY|MOCKUP|SAMPLE|NFS|NOT FOR SALE)\b/i.test(t.productName))continue;
  const row=raw.get(key)??{identity:{article:key,name:t.productName,brand:t.brand,barcodes:[]},weeks:[0,0,0] as DemandWeeks,last:""};
  row.weeks[idx]+=qty;row.last=t.isoDate>row.last?t.isoDate:row.last;row.identity.barcodes=[...new Set([...(row.identity.barcodes??[]),...(t.barcodes??[])])];raw.set(key,row);
 }
 const identities=[...raw.values()].map(r=>r.identity);
 const stockMatches=reconcileStock(identities,actual,catalog);
 // First match actual SOH, then use the catalogue only for grouping unknown rows.
 const unresolved=identities.filter(p=>!stockMatches.get(articleKey(p.article))?.method);
 const catalogMatches=reconcileStock(unresolved,collection.filter(p=>p.stockEvidence!=="report"),catalog);
 for(const [key,r] of raw){
  const match=stockMatches.get(key),cm=catalogMatches.get(key);
  const matchedKey=match?.method?articleKey(match.article):cm?.method?articleKey(cm.article):key;
  let p=collected.get(matchedKey);
  if(!p){
   const ambiguous=!!match?.candidates.length||!!cm?.candidates.length;
   p={...createMissing(r.identity),stock:null,stockEvidence:ambiguous?"ambiguous":"not-listed",stockReason:ambiguous?"SAP historis perlu verifikasi identitas SOH":"Pernah terjual di QF01, tidak tercantum pada SOH; cek stok fisik",demandWeeks:[0,0,0]};
  }
  // Never attach an unverified alias to a positive SOH record.
  if(p.stockEvidence==="report"&&!match?.method&&matchedKey!==key)continue;
  const w=p.demandWeeks??[0,0,0];
  collected.set(matchedKey,{...p,demandWeeks:[w[0]+r.weeks[0],w[1]+r.weeks[1],w[2]+r.weeks[2]],demandLastSale:!p.demandLastSale||p.demandLastSale<r.last?r.last:p.demandLastSale});
 }
 return [...collected.values()];
}
