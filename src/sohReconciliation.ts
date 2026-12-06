// Read-only reconciliation: deterministic identifiers before description matching.
export type Identity={article:string;name:string;brand:string;barcodes?:string[];stock?:number|null};
export type Match={article:string;method:string;reason:string;candidates:Identity[]};
export const articleKey=(v:unknown)=>String(v??"").normalize("NFKC").trim().toUpperCase();
const compact=(v:unknown)=>articleKey(v).replace(/[\s/_-]+/g,"");
const brandKey=(v:unknown)=>articleKey(v).replace(/\s+/g," ");
const barcodeKey=(v:unknown)=>{const x=String(v??"").trim().replace(/\s+/g,"");return /^\d{8,14}$/.test(x)?x:""};
const nameKey=(n:unknown,b:unknown)=>{
 const brand=brandKey(b),v=articleKey(n).replace(/(\d+)\s+(GB|TB)\b/g,"$1$2").replace(/[^A-Z0-9]+/g," ").trim().replace(/\s+/g," ");
 return brand&&v.startsWith(brand+" ")?v.slice(brand.length+1):v;
};
const named=(p:Identity)=>brandKey(p.brand)+"|"+nameKey(p.name,p.brand);
const variantComplete=(p:Identity)=>{
 const n=nameKey(p.name,p.brand);
 // A name-only automatic match requires a full capacity AND explicit color.
 // Exact identifiers do not need these fields. Other names remain review-only.
 return /\b\d+(?:GB|TB)\b/.test(n)&&/\b(BLACK|WHITE|BLUE|SILVER|GOLD|GRAY|GREY|GREEN|PURPLE|PINK|RED|ORANGE|YELLOW|BEIGE|BROWN|TITANIUM|BURGUNDY|BURGUN|GLACIER|MIDNIGHT|STARLIGHT|TEAL|LAVENDER|GRAPHITE|CREAM|NAVY|MINT|CORAL|DESERT|NATURAL|SKY|CITRUS)\b/.test(n);
};
export const strictVariant=(a:Identity,b:Identity)=>!!a.brand&&named(a)===named(b)&&variantComplete(a)&&variantComplete(b);
const add=(m:Map<string,Identity[]>,k:string,p:Identity)=>{if(!k)return;const a=m.get(k)||[];if(!a.some(x=>articleKey(x.article)===articleKey(p.article)))m.set(k,[...a,p])};
const sameBrand=(a:Identity,b:Identity)=>!!brandKey(a.brand)&&brandKey(a.brand)===brandKey(b.brand);
const usable=(p:Identity)=>p.stock!==null&&p.stock!==undefined&&Number.isFinite(Number(p.stock))&&Number(p.stock)>=0;
export function reconcileStock(sales:Identity[],stocks:Identity[],catalog:Identity[]):Map<string,Match>{
 const result=new Map<string,Match>(),byArticle=new Map<string,Identity>(),byCompact=new Map<string,Identity[]>(),byBarcode=new Map<string,Identity[]>(),byName=new Map<string,Identity[]>(),catalogArticle=new Map<string,Identity[]>(),catalogNames=new Map<string,Identity[]>();
 for(const p of stocks){const k=articleKey(p.article);if(!k)continue;byArticle.set(k,p);add(byCompact,compact(k),p);for(const b of p.barcodes??[])add(byBarcode,barcodeKey(b),p);if(p.name&&p.brand)add(byName,named(p),p)}
 for(const p of [...catalog,...sales]){if(!p.article)continue;add(catalogArticle,compact(p.article),p);if(p.name&&p.brand)add(catalogNames,named(p),p)}
 const assign=(x:Identity,p:Identity,method:string)=>result.set(articleKey(x.article),{article:articleKey(p.article),method,reason:"",candidates:[]});
 const review=(x:Identity,reason:string,candidates:Identity[]=[])=>result.set(articleKey(x.article),{article:articleKey(x.article),method:"",reason,candidates:candidates.slice(0,3)});
 const suggestions=(x:Identity)=>{
   const tokens=new Set(nameKey(x.name,x.brand).split(" ").filter(Boolean));
   return stocks.filter(p=>sameBrand(p,x)&&usable(p)).map(p=>{const a=new Set(nameKey(p.name,p.brand).split(" ").filter(Boolean));const common=[...a].filter(t=>tokens.has(t)).length;return {p,score:common/Math.max(1,new Set([...a,...tokens]).size),common}})
    .filter(z=>z.common>=3&&z.score>=0.55).sort((a,b)=>b.score-a.score||articleKey(a.p.article).localeCompare(articleKey(b.p.article))).slice(0,3).map(z=>z.p);
 };
 for(const x of sales){
  const k=articleKey(x.article),exact=byArticle.get(k);
  if(exact){assign(x,exact,"SAP Article");continue}
  const normalized=byCompact.get(compact(k))??[];
  if(normalized.length===1){
   const p=normalized[0];
   const conflicts=(catalogArticle.get(compact(k))??[]).some(c=>articleKey(c.article)!==k&&articleKey(c.article)!==articleKey(p.article)&&!sameBrand(c,x));
   if(!conflicts&&sameBrand(x,p)){assign(x,p,"SAP Article · normalisasi");continue}
   review(x,"Kode mirip, tetapi identitas brand perlu diperiksa",normalized);continue;
  }
  if(normalized.length>1){review(x,"SAP Article normalisasi ambigu",normalized);continue}
  const barcodeHits=new Map<string,Identity>();
  for(const b of [barcodeKey(k),...(x.barcodes??[]).map(barcodeKey)].filter(Boolean))for(const p of byBarcode.get(b)??[])barcodeHits.set(articleKey(p.article),p);
  const bar=[...barcodeHits.values()];
  if(bar.length===1&&sameBrand(x,bar[0])){assign(x,bar[0],"EAN / Barcode");continue}
  if(bar.length){review(x,"Barcode ambigu atau brand berbeda",bar);continue}
  const namedHits=byName.get(named(x))??[];
  if(namedHits.length===1&&variantComplete(x)){
   const p=namedHits[0];
   // Reject name aliases when another distinct catalogue/sales SKU has the same full description.
   const competing=(catalogNames.get(named(x))??[]).filter(c=>![compact(k),compact(p.article)].includes(compact(c.article)));
   // A distinct explicit barcode must not be ignored in favor of a description.
   if(!competing.length&&!(x.barcodes??[]).some(b=>barcodeKey(b)&&!(p.barcodes??[]).map(barcodeKey).includes(barcodeKey(b)))){assign(x,p,"Brand + nama varian identik");continue}
  }
  if(namedHits.length){review(x,"Nama identik, varian/identitas belum cukup unik",namedHits);continue}
  const catalogHit=(catalogArticle.get(compact(k))??[]).some(p=>catalog.includes(p));
  const candidates=suggestions(x).filter(p=>strictVariant(x,p));
  review(x,candidates.length?"Varian identik; verifikasi SAP Article":catalogHit?"Terdaftar di Price List, tidak tercantum dalam SOH":"Tidak tercantum dalam laporan SOH",candidates);
 }
 // Reject multiple distinct sales aliases to one stock SKU unless the match is exact.
 const groups=new Map<string,string[]>();
 for(const [k,m] of result){if(m.method){const keys=groups.get(m.article)||[];keys.push(k);groups.set(m.article,keys)}}
 for(const [target,keys] of groups){if(keys.length>1){for(const k of keys){if(k===target)continue;const p=byArticle.get(target);result.set(k,{article:k,method:"",reason:"Beberapa SAP sales mengarah ke satu SKU SOH; verifikasi alias",candidates:p?[p]:[]})}}}
 return result;
}
