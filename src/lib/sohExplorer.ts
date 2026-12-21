import { articleKey,reconcileStock,type Identity } from "../sohReconciliation";
export type SohProduct=Identity&{stock:number|null;source:string;deviceCategory?:string;catalogStatus?:string;category:string;price:number|null;normal:number|null;stockEvidence?:"report"|"not-listed"|"ambiguous";stockReason?:string};
export function isEligibleCatalogDevice(p:SohProduct){
 if(!p.article||!p.name||!(Number(p.price)>0||Number(p.normal)>0))return false;
 const category=(p.deviceCategory||"").trim().toUpperCase();
 if(/\b(DEMO|DUMMY|DISPLAY|MOCKUP|SAMPLE|NFS|NOT FOR SALE)\b/i.test(p.name))return false;
 if(p.source==="Android")return p.catalogStatus==="ACTIVE"&&/^(PHONE|SMARTPHONE|TABLET|TABLETS|WATCH|SMARTWATCH|LAPTOP|NOTEBOOK|DESKTOP)$/.test(category);
 return p.source==="Apple"&&p.catalogStatus==="PRICE_LISTED"&&/^APPLE DEVICE\b/.test(category);
}
export function buildSohCollection<T extends SohProduct>(stocks:T[],catalog:T[]):T[]{
 const actual=stocks.map(p=>({...p,stockEvidence:"report" as const}));
 if(!actual.length)return actual;
 const rows=new Map<string,T>();
 const duplicates=new Set<string>();
 for(const p of catalog.filter(isEligibleCatalogDevice)){
  const k=articleKey(p.article),prev=rows.get(k);
  if(prev&&articleKey(prev.name)!==articleKey(p.name))duplicates.add(k);
  else if(!prev)rows.set(k,p);
 }
 const known=new Set(actual.map(p=>articleKey(p.article)));
 const missing=[...rows.values()].filter(p=>!known.has(articleKey(p.article)));
 const matched=reconcileStock(missing,actual,catalog);
 const candidates:T[]=[];
 for(const p of missing){
  const k=articleKey(p.article),m=matched.get(k);
  if(m?.method&&!duplicates.has(k)){
   // Stock is already represented under its actual SAP article; never duplicate units.
   continue;
  }
  const ambiguous=duplicates.has(k)||!!m?.candidates.length;
  candidates.push({...p,stock:null,stockEvidence:ambiguous?"ambiguous":"not-listed",stockReason:ambiguous?"Identitas SKU perlu diverifikasi":"Tidak tercantum dalam Stock Position Report; stok belum terverifikasi"});
 }
 return [...actual,...candidates];
}
export function isSohCandidate(p:SohProduct){return p.stock===null&&p.stockEvidence==="not-listed"}
export function stockMatchesFilter(p:SohProduct,status:string){
 if(status==="available")return p.stock!==null&&p.stock>0;
 if(status==="low")return p.stock!==null&&p.stock>0&&p.stock<=2;
 if(status==="out")return p.stock===0||isSohCandidate(p);
 if(status==="unknown")return p.stock===null||p.stock<0;
 return true;
}
export function stockEvidenceLabel(p:SohProduct){
 return p.stock===null?p.stockEvidence==="not-listed"?"Kandidat OOS · belum terverifikasi":p.stockEvidence==="ambiguous"?"Identitas perlu dicek":"SOH belum terverifikasi":p.stock<0?"Stok negatif · verifikasi":p.stock===0?"Out of stock · terkonfirmasi":p.stock<=2?"Low stock":"Ready stock";
}
