export type PromoImportRow={article:string;description:string;kind:string;name:string;period:string;mechanism:string;combination:string;source:string;benefit?:number|null;benefitCode?:string};
type Grid={name:string; rows:unknown[][]; cell:(r:number,c:number)=>unknown};
type Range=(period:string)=>[number,number]|null;
const str=(v:unknown)=>String(v??"").trim();
const header=(v:unknown)=>str(v).toUpperCase().replace(/\s+/g," ");
const model=(v:unknown)=>header(v).replace(/\b(?:SAMSUNG|GALAXY)\s+/g,"").replace(/^Z\s+/,"").replace(/(\d+)\s*GB\s*\//g,"$1/").replace(/\s*\/\s*/g,"/").trim();
const family=(v:unknown)=>/TRADE/i.test(str(v))?"TRADE IN":/PWP/i.test(str(v))?"PWP":/CASHBACK/i.test(str(v))?"CASHBACK":"";
const sku=(v:unknown)=>/^SSU[A-Z0-9]+-[A-Z0-9/-]{5,}$/i.test(str(v));
const amount=(v:unknown)=>{if(typeof v==="number")return Number.isSafeInteger(v)&&v>=0?v:null;const s=str(v).replace(/^Rp\s*/i,"");if(!s||!/^\d+(?:[.,]\d{3})*$/.test(s))return null;return Number(s.replace(/[.,]/g,""))};
const sameRange=(a:string,b:string,range:Range)=>JSON.stringify(range(a))===JSON.stringify(range(b));
export function parseSamsungSimulation(grids:Grid[],range:Range):{promos:PromoImportRow[];preview:string[][];warnings:string[]}|null{
 const summary=grids.find(g=>g.rows.slice(0,30).some(r=>["NAMA PRODUCT","TIPE PROMO","PROMO BENEFIT","PROMO CODE","PERIODE"].every(k=>r.some(v=>header(v)===k))));
 const sim=grids.find(g=>g.rows.slice(0,30).some(r=>r.some(v=>header(v)==="ARTICLE")&&r.some(v=>header(v)==="TYPE & RAM")&&r.some(v=>/^CASHBACK\b/.test(header(v)))&&r.some(v=>/^PWP\b/.test(header(v)))&&r.some(v=>/^TRADE IN\b/.test(header(v)))));
 if(!sim)return null;
 if(!summary)throw Error("Template simulasi Samsung ditemukan, namun header Summary tidak lengkap.");
 const warns=new Set<string>();
 const sh=summary.rows.findIndex(r=>["NAMA PRODUCT","TIPE PROMO","PROMO BENEFIT","PROMO CODE","PERIODE"].every(k=>r.some(v=>header(v)===k)));
 const h=summary.rows[sh].map(header), col=(k:string)=>h.indexOf(k);
 const programs:PromoImportRow[]=[];
 for(let r=sh+1;r<summary.rows.length;r++){
  const get=(k:string)=>str(summary.cell(r,col(k))),name=get("NAMA PRODUCT"),kind=family(get("TIPE PROMO")),period=get("PERIODE"),code=get("PROMO CODE"),benefit=amount(summary.cell(r,col("PROMO BENEFIT")));
  if(!name||!kind)continue;
  if(!range(period))throw Error("Periode Summary tidak valid: "+name+" "+period);
  if(!benefit||!code){warns.add("Summary: "+name+" tidak memiliki nominal/kode; tidak dihitung.");continue}
  programs.push({article:"",description:"",name,kind,period,benefit,benefitCode:code,source:"Summary",mechanism:"Kode promo: "+code+" | Benefit Summary Rp"+benefit.toLocaleString("id-ID")+" | Verifikasi SAP Article.",combination:get("DETAILS")});
 }
 if(!programs.length)throw Error("Summary tidak memiliki program promo valid.");
 const ambiguousDetail=new Set<string>();
 const detail=new Map<string,{code:string;benefit:number;period:string;partners:string[];rules:string;tab:string}>();
 for(const g of grids){const kind=/^PWP\b/i.test(g.name)?"PWP":/^TRADE IN\b/i.test(g.name)?"TRADE IN":"";if(!kind)continue;
  const i=g.rows.findIndex(r=>r.some(v=>header(v)==="ARTICLE CODE")&&r.some(v=>header(v)==="PRODUCT VARIANT"));if(i<0)continue;
  const hr=g.rows[i].map(header),a=hr.indexOf("ARTICLE CODE"),b=hr.findIndex(v=>/^(PWP|TRADE IN) BENEFIT$/.test(v)),c=hr.indexOf("PROMO CODE");if(b<0||c<0)continue;
  let period="";for(let r=0;r<i;r++)for(const v of g.rows[r])if(!period&&range(str(v)))period=str(v);
  const partners=new Set<string>();for(const [j,v] of hr.entries())if(v==="KODE ARTIKEL")for(let r=i+1;r<g.rows.length;r++){const a=str(g.cell(r,j)).toUpperCase();if(sku(a))partners.add(a)}
  const ri=g.rows.findIndex(row=>row.some(v=>/^Promo Rules:?$/i.test(str(v))));const rc=ri<0?-1:g.rows[ri].findIndex(v=>/^Promo Rules:?$/i.test(str(v)));const rules=rc<0?"":g.rows.slice(ri).map(row=>[str(row[rc]),rc>a?str(row[rc+1]):""].filter(Boolean).join(" ")).filter(Boolean).join(" ").slice(0,6000);
  for(let r=i+1;r<g.rows.length;r++){
   const article=str(g.cell(r,a)).toUpperCase(),benefit=amount(g.cell(r,b)),code=str(g.cell(r,c));if(!sku(article)||!benefit||!code||code==="0")continue;
   const key=article+"|"+kind;if(detail.has(key)||ambiguousDetail.has(key)){warns.add("Detail ganda: "+article+" "+kind);detail.delete(key);ambiguousDetail.add(key);continue}
   detail.set(key,{code,benefit,period,partners:[...partners],rules,tab:g.name});
  }
 }
 const si=sim.rows.findIndex(r=>r.some(v=>header(v)==="ARTICLE")&&r.some(v=>header(v)==="TYPE & RAM")&&r.some(v=>/^CASHBACK\b/.test(header(v))));
 const hh=sim.rows[si].map(header),sub=sim.rows[si+1].map(header),ac=hh.indexOf("ARTICLE"),nc=hh.indexOf("TYPE & RAM"),dc=hh.indexOf("GENERIC ARTICLE"),pc=hh.findIndex(v=>/^PERIODE PROMO/.test(v));
 if(ac<0||nc<0||dc<0||pc<0)throw Error("Kolom SAP, produk atau periode Simulasi tidak lengkap.");
 const groups=["CASHBACK","PWP","TRADE IN"].map(kind=>{const c=hh.findIndex(v=>v.startsWith(kind));if(c<0||sub[c]!=="SAMSUNG"||!["DIGI","DIGIPLUS"].includes(sub[c+1]))throw Error("Kolom Samsung/Digi tidak lengkap: "+kind);return {kind,c}});
 const exact:PromoImportRow[]=[];const seen=new Set<string>();
 for(let r=si+2;r<sim.rows.length;r++){
  const article=str(sim.cell(r,ac)).toUpperCase();if(!sku(article))continue;
  const name=str(sim.cell(r,nc)),description=str(sim.cell(r,dc))||name,n=model(name);
  if(!n)continue;
  for(const {kind,c} of groups){
   const samsung=amount(sim.cell(r,c)),digi=amount(sim.cell(r,c+1));if(samsung===null||digi===null){warns.add("Nominal kosong/tidak valid: "+article+" "+kind);continue}
   const benefit=samsung+digi;if(!benefit)continue;
   // Prefer the longest summary model prefix and never merge a base model with Plus/Ultra/FE.
   const candidates=programs.filter(p=>p.kind===kind&&(n===model(p.name)||n.startsWith(model(p.name)+" "))&&!/^(?:PLUS|ULTRA|FE)\b/.test(n.slice(model(p.name).length).trim())).sort((a,b)=>model(b.name).length-model(a.name).length);
   const p=candidates[0];if(!p||candidates.filter(x=>model(x.name).length===model(p.name).length).length>1){warns.add("Tidak ada Summary unik: "+name+" · "+kind);continue}
   const k=article+"|"+kind;if(seen.has(k))throw Error("SAP/promo ganda di Simulasi: "+k);seen.add(k);
   const d=detail.get(k),notes:string[]=[];
   if(benefit!==p.benefit){warns.add("Nominal Summary/Simulasi berbeda: "+p.name+" · "+kind);notes.push("PERLU KONFIRMASI: nominal Summary berbeda dari Simulasi.")}
   const simPeriod=str(sim.cell(r,pc));if(!simPeriod||!sameRange(p.period,simPeriod,range)){warns.add("Periode Summary/Simulasi berbeda: "+p.name+" · "+kind);notes.push("Periode mengikuti Summary; Simulasi: "+simPeriod+".")}
   if(kind!=="CASHBACK"&&!d){warns.add("Detail eligibility tidak tersedia: "+name+" · "+kind);notes.push("PERLU KONFIRMASI: SAP tidak tercantum di sheet detail.")}
   if(d){if(d.benefit!==samsung||!sameRange(p.period,d.period,range)){warns.add("Nominal/periode detail berbeda: "+p.name+" · "+kind);notes.push("PERLU KONFIRMASI: nominal/periode detail berbeda dari sumber acuan.")}
    if(d.code!==p.benefitCode){warns.add("Kode Summary/detail berbeda: "+p.name+" · "+kind);notes.push("Kode detail Samsung: "+d.code+"; kode utama mengikuti Summary.");if(!digi)notes.push("PERLU KONFIRMASI: kode detail berbeda.")}
   }
   exact.push({...p,article,description,name,source:d?.tab||sim.name,benefit,mechanism:"Kode promo: "+p.benefitCode+" | Samsung Rp"+samsung.toLocaleString("id-ID")+" + Digi Rp"+digi.toLocaleString("id-ID")+(d?.partners.length?" | PWP hanya dengan pasangan eligible: "+d.partners.join(", "):"")+(d?.rules?" | "+d.rules:"")+(notes.length?" | "+notes.join(" "):"")});
  }
 }
 if(!exact.length)throw Error("Tidak ada benefit SAP valid yang cocok dengan Summary; data lama tidak diubah.");
 const promos=[...programs,...exact];if(promos.length>4900||JSON.stringify(promos).length>1800000)throw Error("Data promo terlalu besar; data lama tidak diubah.");
 return {promos,preview:[["SAP Article","Produk","Jenis Promo","Samsung + Digi","Kode","Periode"],...exact.map(p=>[p.article,p.name,p.kind,String(p.benefit),p.benefitCode||"",p.period])],warnings:[...warns]};
}
