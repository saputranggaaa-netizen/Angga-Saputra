import {activeDemand,demandCompare,demandPriority,demandTotal,type DemandProduct,type previousWeeks} from "./sohDemand";
import {stockEvidenceLabel} from "./sohExplorer";
import {buildA4LandscapeReportPdf,type SpecCardPdfImage} from "./specCardPdf";
export type DemandReportRow={rank:number;article:string;brand:string;product:string;stock:number|null;status:string;evidence:string;w1:number;w2:number;w3:number;total:number;lastSale:string;priority:string};
export type DemandReport={rows:DemandReportRow[];weeks:ReturnType<typeof previousWeeks>;scope:string;synced:string;confirmed:number;verify:number;units:number};
export function createDemandReport(products:DemandProduct[],weeks:ReturnType<typeof previousWeeks>,scope:string,synced:string):DemandReport{
 const rows=products.filter(activeDemand).sort((a,b)=>demandCompare(a,b)||a.name.localeCompare(b.name)||a.article.localeCompare(b.article)).map((p,i)=>({rank:i+1,article:p.article,brand:p.brand,product:p.name,stock:p.stock,status:stockEvidenceLabel(p),evidence:p.stockReason||"Stock Position Report",w1:p.demandWeeks?.[0]??0,w2:p.demandWeeks?.[1]??0,w3:p.demandWeeks?.[2]??0,total:demandTotal(p),lastSale:p.demandLastSale||"—",priority:demandPriority(p)}));
 return {rows,weeks,scope,synced,confirmed:rows.filter(r=>r.stock===0).length,verify:rows.filter(r=>r.stock!==0).length,units:rows.reduce((n,r)=>n+r.total,0)};
}
export function demandReportSheet(report:DemandReport){
 return report.rows.map(r=>({"No":r.rank,"Brand":r.brand,"SAP Article":r.article,"Product":r.product,"SOH":r.stock??"N/A","Status":r.status,"W-1":r.w1,"W-2":r.w2,"W-3":r.w3,"Total 3W":r.total,"Last Sale":r.lastSale,"Priority":r.priority,"Evidence":r.evidence}));
}
export function demandReportSummary(report:DemandReport){
 return [["DIGIPLUS GRAND INDONESIA","QF01"],["Report","OOS · Active Demand"],["Scope",report.scope],["Sync (WIB)",report.synced],["Total articles",report.rows.length],["Confirmed SOH 0",report.confirmed],["Verify SOH",report.verify],["Total 3W units",report.units],[],["Period","Start","End"],...report.weeks.map(w=>[w.label,w.start,w.end]),[],["Note","SOH N/A or negative needs verification; never treat as confirmed zero."]];
}
type LayoutRow={cells:string[][];height:number;source:DemandReportRow};
export function paginateDemandRows<T extends {height:number}>(rows:T[],capacity:number):T[][]{
 if(!Number.isFinite(capacity)||capacity<=0)throw Error("Kapasitas halaman tidak valid");
 const pages:T[][]=[];let page:T[]=[];let used=0;
 for(const r of rows){if(r.height>capacity)throw Error("Baris laporan terlalu panjang");if(page.length&&used+r.height>capacity){pages.push(page);page=[];used=0}page.push(r);used+=r.height}
 if(page.length)pages.push(page);return pages;
}
function wrap(ctx:CanvasRenderingContext2D,value:string,max:number){
 const out:string[]=[];let line="";
 for(const word of value.split(/\s+/)){
  let part=word;
  while(part&&ctx.measureText(part).width>max){let n=part.length;while(n>1&&ctx.measureText(part.slice(0,n)).width>max)n--;if(line){out.push(line);line=""}out.push(part.slice(0,n));part=part.slice(n)}
  if(line&&ctx.measureText(line+" "+part).width>max){out.push(line);line=part}else line+=(line?" ":"")+part;
 }
 if(line)out.push(line);return out.length?out:[""];
}
export function makeDemandPdf(report:DemandReport){
 if(!report.rows.length)throw Error("Tidak ada artikel Active Demand untuk diexport.");
 const W=1684,H=1191,margin=46,blue="#174A83",dark="#14243D",muted="#52657D";
 const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas tidak tersedia.");
 const font=(n:number,b=false)=>{ctx.font=(b?"600 ":"400 ")+n+"px Arial, sans-serif"};
 const txt=(v:string,x:number,y:number,n:number,c=dark,b=false)=>{font(n,b);ctx.fillStyle=c;ctx.fillText(v,x,y)};
 const fill=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const cols=[{label:"No.",width:48},{label:"Brand",width:115},{label:"SAP Article",width:180},{label:"Product / Variant",width:320},{label:"SOH",width:82},{label:"Status",width:219},{label:"W-1",width:70},{label:"W-2",width:70},{label:"W-3",width:70},{label:"Total",width:77},{label:"Last Sale",width:150},{label:"Priority",width:119}];
 const tableWidth=cols.reduce((n,c)=>n+c.width,0);
 font(22);
 const layouts:LayoutRow[]=report.rows.map(r=>{
  const values=[String(r.rank),r.brand,r.article,r.product,r.stock===null?"N/A":String(r.stock),r.status,String(r.w1),String(r.w2),String(r.w3),String(r.total),r.lastSale,r.priority];
  const cells=values.map((v,i)=>wrap(ctx,v,cols[i].width-16));return {cells,height:Math.max(50,Math.max(...cells.map(c=>c.length))*27+18),source:r};
 });
 font(22);const scopeLines=wrap(ctx,"Scope: "+report.scope+"  |  Sync (WIB): "+report.synced,tableWidth);
 const headerY=176+scopeLines.length*28;
 const bodyY=headerY+46;
 const pages=paginateDemandRows(layouts,H-bodyY-72);
 const images:SpecCardPdfImage[][]=[];
 pages.forEach((page,i)=>{
  fill(0,0,W,H,"#FFFFFF");fill(0,0,W,12,blue);
  txt("DIGIPLUS GRAND INDONESIA · QF01",margin,52,26,blue,true);
  txt("OOS · Active Demand",margin,98,38,dark,true);
  txt("Artikel: "+report.rows.length+"  |  SOH 0: "+report.confirmed+"  |  Perlu verifikasi: "+report.verify+"  |  Sales 3W: "+report.units+" unit",margin,132,24,dark,true);
  txt(report.weeks.map(w=>w.label+": "+w.start+" – "+w.end).join("   |   "),margin,163,22,muted);
  scopeLines.forEach((line,j)=>txt(line,margin,191+j*28,22,muted));
  fill(margin,headerY,tableWidth,46,blue);let x=margin;
  for(const col of cols){txt(col.label,x+8,headerY+29,20,"#FFFFFF",true);x+=col.width}
  let y=bodyY;
  page.forEach((r,j)=>{
   fill(margin,y,tableWidth,r.height,j%2?"#F1F5FA":"#FFFFFF");
   let x=margin;
   r.cells.forEach((lines,k)=>{
    const c=k===5||k===11?(r.source.stock===0?"#B42328":"#9A611A"):dark;
    lines.forEach((line,l)=>txt(line,x+8,y+30+l*27,21,c,k===4||k===9||k===11));
    x+=cols[k].width;
   });
   fill(margin,y+r.height-1,tableWidth,1,"#DCE3EC");y+=r.height;
  });
  txt("SOH N/A / negatif memerlukan verifikasi. Data bukan konfirmasi stok kosong.",margin,H-42,20,muted);
  ctx.textAlign="right";txt("Halaman "+(i+1)+" / "+pages.length,W-margin,H-42,20,muted);ctx.textAlign="left";
  images.push([{dataUrl:canvas.toDataURL("image/jpeg",.93),pixelWidth:W,pixelHeight:H,widthMm:297,heightMm:210,leftMm:0,topMm:0}]);
 });
 return buildA4LandscapeReportPdf(images);
}
export async function exportDemandFile(file:File){
 if(typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[file]})){
  try{await navigator.share({files:[file],title:"QF01 · OOS Active Demand"});return "Laporan dibagikan."}catch(e){if(e instanceof Error&&e.name==="AbortError")return "Export dibatalkan.";}
 }
 const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);return "File laporan siap diunduh.";
}
