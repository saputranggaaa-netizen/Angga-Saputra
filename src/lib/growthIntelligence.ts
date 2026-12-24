export type GrowthLine={name:string;current:number;previous:number|null;qtyCurrent:number;qtyPrevious:number|null};
export type GrowthCategory=GrowthLine&{details:GrowthLine[]};
export type GrowthReport={mode:"MTM"|"LFL";period:string;scope:string;total:GrowthLine;categories:GrowthCategory[]};
export const growthDelta=(r:GrowthLine)=>r.previous===null?null:r.current-r.previous;
export const growthPercent=(r:GrowthLine)=>r.previous!==null&&r.previous>0?(r.current-r.previous)/r.previous*100:null;
export function contributionRows(rows:GrowthLine[],direction:"up"|"down"){
 const sign=direction==="up"?1:-1;
 const items=rows.map(r=>({name:r.name,delta:growthDelta(r)})).filter(r=>r.delta!==null&&r.delta*sign>0).map(r=>({name:r.name,value:Math.abs(r.delta!)})).sort((a,b)=>b.value-a.value);
 const total=items.reduce((n,r)=>n+r.value,0);
 return {total,items:items.map(r=>({...r,share:total?r.value/total:0}))};
}
const months=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export function priorYearPrefix(month:string){const i=months.findIndex(m=>month===m+month.slice(-4));const year=Number(month.slice(-4));return i>=0&&Number.isInteger(year)&&year>=2000?(year-1)+"-"+String(i+1).padStart(2,"0"):"";}
export function reportRows(report:GrowthReport){
 return [report.total,...report.categories.flatMap(c=>[c,...c.details.map(d=>({...d,name:c.name+" / "+d.name}))])].map(r=>({Category:r.name,"Current Sales":r.current,"Comparison Sales":r.previous??"N/A","Growth Value":growthDelta(r)??"N/A","Growth %":growthPercent(r)??"N/A","Current Qty":r.qtyCurrent,"Comparison Qty":r.qtyPrevious??"N/A"}));
}
