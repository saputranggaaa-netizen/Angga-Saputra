import { ACCESSORIES_RATIO_TARGET, ACCESSORIES_ATTACHMENT_TARGET, type AccessoriesMetric } from "./accessoriesIntelligence";
import { buildA4ReportPdf } from "./specCardPdf";

export const pct=(v:number|null|undefined)=>v==null?"N/A":(v*100).toFixed(1)+"%";
export const rp=(v:number|null|undefined)=>v==null?"N/A":new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(v);
export const delta=(a:number|null|undefined,b:number|null|undefined)=>a==null||b==null?"N/A":((a-b)>=0?"+":"")+((a-b)*100).toFixed(1)+" pp";
export function performanceNotes(x:AccessoriesMetric){
 return x.salesRatio==null?"Sales devices belum tersedia; ratio tidak dapat dihitung.":(x.salesRatio>=.07?"Excellent":x.salesRatio>=.05?"Achieved":x.salesRatio>=.03?"Need Improvement":"Underperform")+" — setiap Rp100 juta devices menghasilkan "+rp(x.salesRatio*100000000)+" accessories. "+(x.gap?"Tambahan "+rp(x.gap)+" diperlukan untuk mencapai target pada sales devices saat ini.":"Target ratio tercapai.");
}
export function actionPlan(x:AccessoriesMetric){
 return x.attachmentRate==null?"Evaluasi transaksi devices setelah data tersedia.":x.attachmentRate<ACCESSORIES_ATTACHMENT_TARGET?"Prioritaskan penawaran aksesoris kompatibel pada setiap invoice devices; evaluasi stok dan kebutuhan customer.":x.salesRatio!=null&&x.salesRatio<ACCESSORIES_RATIO_TARGET?"Attachment baik; tingkatkan nilai bundling dengan aksesoris relevan.":"Pertahankan konsistensi bundling dan bagikan teknik selling.";
}
export function accessoryDetail(x:AccessoriesMetric,p:AccessoriesMetric|undefined,compare:boolean):[string,string][]{
 return [["Devices",rp(x.deviceSales)],["Accessories",rp(x.accessorySales)],["Sales Ratio",pct(x.salesRatio)],["Achievement",pct(x.achievement)],["GAP",rp(x.gap)],...(compare?[["Ratio lalu",pct(p?.salesRatio)],["Δ Ratio",delta(x.salesRatio,p?.salesRatio)],["AR lalu",pct(p?.attachmentRate)],["Δ AR",delta(x.attachmentRate,p?.attachmentRate)]] as [string,string][]:[])];
}
export function coreMetrics(x:AccessoriesMetric):[string,string][]{
 return [["Invoice attached",x.attachedInvoices+"/"+x.deviceInvoices],["Unit Ratio",pct(x.unitRatio)],["Contribution",pct(x.contribution)]];
}
export type ReportRow={metric:AccessoriesMetric;rank:number;previous?:AccessoriesMetric};
export function reportGroups<T>(rows:T[],size=3):T[][]{
 if(!Number.isInteger(size)||size<1)throw Error("Ukuran halaman tidak valid.");
 return Array.from({length:Math.ceil(rows.length/size)},(_,i)=>rows.slice(i*size,(i+1)*size));
}
function font(ctx:CanvasRenderingContext2D,size:number,bold=false){ctx.font=(bold?"600 ":"400 ")+size+"px Arial, sans-serif";}
function wrap(ctx:CanvasRenderingContext2D,value:string,max:number){
 const lines:string[]=[];let line="";
 for(const word of value.split(/\s+/)){let part=word;while(ctx.measureText(part).width>max){let n=part.length;while(n>1&&ctx.measureText(part.slice(0,n)).width>max)n--;if(line){lines.push(line);line=""}lines.push(part.slice(0,n));part=part.slice(n)}
 if(line&&ctx.measureText(line+" "+part).width>max){lines.push(line);line=part}else line+=(line?" ":"")+part}
 if(line)lines.push(line);return lines;
}
function drawReport(rows:ReportRow[],period:string,compare:boolean,logo:HTMLImageElement|null,page:number,total:number,pdf:boolean){
 const W=1200,margin=48,cardW=W-2*margin,canvas=document.createElement("canvas");
 canvas.width=W;const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas tidak tersedia.");
 // Measure the actual strings first so notes never overlap the next row.
 font(ctx,25,true);const periodLines=wrap(ctx,period,W-2*margin);
 const cards=rows.map(({metric:x})=>{font(ctx,30,true);const names=wrap(ctx,x.salesName,cardW-290);font(ctx,23);const notes=wrap(ctx,"Performance Notes: "+performanceNotes(x),cardW-48);const action=wrap(ctx,"Action Plan: "+actionPlan(x),cardW-48);return {names,notes,action,height:116+Math.max(0,names.length-1)*36+Math.ceil((compare?12:8)/3)*60+(notes.length+action.length)*29+22}});
 const header=174+periodLines.length*32;
 const needed=header+cards.reduce((a,b)=>a+b.height+16,0)+60;
 canvas.height=pdf?Math.max(1697,needed):needed;
 if(canvas.height>12000)throw Error("Laporan terlalu panjang untuk PNG. Pilih PDF atau satu staff.");
 const dark="#142845",blue="#185A9D",muted="#52637A";
 const txt=(v:string,x:number,y:number,size:number,color=dark,bold=false)=>{font(ctx,size,bold);ctx.fillStyle=color;ctx.fillText(v,x,y)};
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 rect(0,0,W,canvas.height,"#F3F6FA");rect(0,0,W,10,blue);
 if(logo?.complete&&logo.naturalWidth){ctx.drawImage(logo,margin,31,64,64)}else txt("DIGIPLUS",margin,57,26,blue,true);
 const hx=logo?.naturalWidth?margin+82:margin+180;
 txt("QF01 · Grand Indonesia",hx,57,28,dark,true);
 txt("Attachment Rate · KPI & Target",margin,116,37,dark,true);
 periodLines.forEach((l,i)=>txt(l,margin,153+i*32,25,muted));
 txt("Target: Attachment "+pct(ACCESSORIES_ATTACHMENT_TARGET)+"  /  Sales Ratio "+pct(ACCESSORIES_RATIO_TARGET)+"  /  Unit Ratio 50%",margin,header-18,24,blue,true);
 let y=header;
 rows.forEach(({metric:x,rank,previous},i)=>{
 const c=cards[i],color=x.attachmentRate==null?muted:x.attachmentRate>=ACCESSORIES_ATTACHMENT_TARGET?"#23805D":"#B36A19";
 rect(margin,y,cardW,c.height,"#FFFFFF");
 c.names.forEach((n,j)=>txt((j===0?rank+". ":"")+n,margin+24,y+46+j*36,30,dark,true));
 ctx.textAlign="right";txt(pct(x.attachmentRate),W-margin-24,y+46,38,color,true);ctx.textAlign="left";
 const barY=y+62+Math.max(0,c.names.length-1)*36;
 rect(margin+24,barY,cardW-48,8,"#E0E7EF");
 if(x.attachmentRate!=null)rect(margin+24,barY,(cardW-48)*Math.max(0,Math.min(1,x.attachmentRate)),8,color);
 const fields=[...coreMetrics(x),...accessoryDetail(x,previous,compare)];
 let base=barY+34;const col=(cardW-48)/3;
 fields.forEach(([label,value],j)=>{let left=margin+24+(j%3)*col,top=base+Math.floor(j/3)*60;txt(label,left,top,21,muted);txt(value,left,top+28,24,dark,true)});
 let ny=base+Math.ceil(fields.length/3)*60+9;
 c.notes.forEach(l=>{txt(l,margin+24,ny,23,muted);ny+=29});
 c.action.forEach(l=>{txt(l,margin+24,ny,23,muted);ny+=29});
 y+=c.height+16;
 });
 txt("Digiplus · Accessories Sales Intelligence",margin,canvas.height-24,22,muted);
 ctx.textAlign="right";txt(page+" / "+total,W-margin,canvas.height-24,22,muted);ctx.textAlign="left";
 return canvas;
}
function dataBytes(url:string){return Uint8Array.from(atob(url.split(",")[1]),c=>c.charCodeAt(0))}
export function makeAttachmentReport(rows:ReportRow[],period:string,compare:boolean,format:"png"|"pdf",logo:HTMLImageElement|null){
 if(!rows.length)throw Error("Tidak ada staff untuk diexport.");
 const filename="QF01-Attachment-Rate-"+(new Date().toISOString().slice(0,10))+"."+format;
 if(format==="png"){const canvas=drawReport(rows,period,compare,logo,1,1,false);const data=dataBytes(canvas.toDataURL("image/png"));return new File([data.buffer as ArrayBuffer],filename,{type:"image/png"});}
 const groups=reportGroups(rows,3);
 const images=groups.map((group,i)=>{const c=drawReport(group,period,compare,logo,i+1,groups.length,true);const scale=Math.min(210/c.width,297/c.height);const w=c.width*scale,h=c.height*scale;
 return [{dataUrl:c.toDataURL("image/jpeg",.94),pixelWidth:c.width,pixelHeight:c.height,widthMm:w,heightMm:h,leftMm:(210-w)/2,topMm:(297-h)/2}]});
 const bytes=buildA4ReportPdf(images);
 return new File([bytes.slice().buffer as ArrayBuffer],filename,{type:"application/pdf"});
}
export async function shareAttachmentReport(file:File){
 if(typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[file]})){
 try{await navigator.share({files:[file],title:"QF01 · Attachment Rate"});return "Laporan dibagikan."}catch(e){if(e instanceof Error&&e.name==="AbortError")return "Share dibatalkan.";}
 }
 const url=URL.createObjectURL(file);const a=document.createElement("a");a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 return "File laporan siap diunduh.";
}
