export const ACCESSORIES_RATIO_TARGET=.05;
export const ACCESSORIES_ATTACHMENT_TARGET=.40;
export type AccessorySale={salesId:string;salesName:string;invoice:string;amount:number;qty:number;groupCategory:string;productType?:string;brand?:string;productName?:string};
export function accessoryLob(row:AccessorySale):"devices"|"accessories"|null {
 const g=row.groupCategory.trim().toUpperCase(),p=(row.productType||"").toUpperCase(),b=(row.brand||"").toUpperCase(),n=(row.productName||"").toUpperCase();
 if(g==="VAS"||p==="VAS"||["QOALA","TELKOMSEL","XL","INDOSAT"].includes(b)||/PROTEKSI|MYPRIO/.test(n))return null;
 if(/^(ACC|ACCESSORY|ACCESSORIES)$/.test(g)||/^(ACC|ACCESSORY|ACCESSORIES)$/.test(p))return "accessories";
 if(/^(DEVICES?|APPLE DEVICES?|ANDROID DEVICES?)$/.test(g))return "devices";
 return null;
}
export function buildAccessories(rows:AccessorySale[]){
 const byId=new Map<string,{salesId:string;salesName:string;deviceSales:number;accessorySales:number;deviceUnits:number;accessoryUnits:number;deviceInvoices:Set<string>;accessoryInvoices:Set<string>}>();
 let totalAccessories=0;
 for(const r of rows){
  const id=r.salesId.trim(),invoice=r.invoice.trim(),lob=accessoryLob(r);
  if(!lob||!invoice||!Number.isFinite(r.amount)||r.amount<=0||!Number.isFinite(r.qty)||r.qty<=0)continue;
  if(lob==="accessories")totalAccessories+=r.amount;
  if(!id)continue;
  const x=byId.get(id)||{salesId:id,salesName:r.salesName||id,deviceSales:0,accessorySales:0,deviceUnits:0,accessoryUnits:0,deviceInvoices:new Set<string>(),accessoryInvoices:new Set<string>()};
  if(lob==="devices"){x.deviceSales+=r.amount;x.deviceUnits+=r.qty;x.deviceInvoices.add(invoice)}
  else{x.accessorySales+=r.amount;x.accessoryUnits+=r.qty;x.accessoryInvoices.add(invoice)}
  byId.set(id,x);
 }
 return [...byId.values()].map(x=>{
  const attachedInvoices=[...x.deviceInvoices].filter(i=>x.accessoryInvoices.has(i)).length;
  const salesRatio=x.deviceSales>0?x.accessorySales/x.deviceSales:null;
  const attachmentRate=x.deviceInvoices.size?attachedInvoices/x.deviceInvoices.size:null;
  const target=x.deviceSales*ACCESSORIES_RATIO_TARGET;
  return {salesId:x.salesId,salesName:x.salesName,deviceSales:x.deviceSales,accessorySales:x.accessorySales,deviceUnits:x.deviceUnits,accessoryUnits:x.accessoryUnits,deviceInvoices:x.deviceInvoices.size,attachedInvoices,salesRatio,attachmentRate,unitRatio:x.deviceUnits?x.accessoryUnits/x.deviceUnits:null,contribution:totalAccessories>0?x.accessorySales/totalAccessories:null,achievement:target>0?x.accessorySales/target:null,target:target>0?target:null,gap:target>0?Math.max(0,target-x.accessorySales):null};
 });
}
export type AccessoriesMetric=ReturnType<typeof buildAccessories>[number];
