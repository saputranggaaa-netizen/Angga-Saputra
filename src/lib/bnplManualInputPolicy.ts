export const BNPL_PARTNERS=["Kredivo","Indodana","HCI","Laku 6","Shopeepaylater","Akulaku","SF+"] as const;
export type BnplManualValue={invoice:string;amount:number;tender:string};
export type BnplValidation={ok:true;value:BnplManualValue}|{ok:false;error:string};
const clean=(v:unknown)=>String(v??"").trim();
export const normalizeBnplInvoice=(v:unknown)=>clean(v).replace(/\.0$/,"");
export function parseBnplAmount(v:unknown){
 if(typeof v==="number")return Number.isSafeInteger(v)?v:NaN;
 const raw=clean(v);if(!raw)return NaN;
 const amount=Number(raw.replace(/[.,\s]/g,""));return Number.isSafeInteger(amount)?amount:NaN;
}
const rupiah=(v:unknown)=>{if(typeof v==="number")return Number.isSafeInteger(v)?v:NaN;const raw=clean(v);if(!raw)return NaN;const n=Number(raw.replace(/[^0-9-]/g,""));return Number.isSafeInteger(n)?n:NaN};
export function validateBnplManualInput(invoiceValue:unknown,amountValue:unknown,tenderValue:unknown):BnplValidation{
 const invoice=normalizeBnplInvoice(invoiceValue),amount=parseBnplAmount(amountValue),tender=clean(tenderValue);
 if(!/^[A-Za-z0-9][A-Za-z0-9/_-]{3,39}$/.test(invoice))return {ok:false,error:"Nomor invoice tidak valid."};
 if(!Number.isSafeInteger(amount)||amount<=0)return {ok:false,error:"Nominal transaksi harus berupa angka rupiah bulat di atas 0."};
 if(!(BNPL_PARTNERS as readonly string[]).includes(tender))return {ok:false,error:"Tender partner tidak sesuai pilihan yang tersedia."};
 return {ok:true,value:{invoice,amount,tender}};
}
export function hasDuplicateBnplTender(rows:unknown[][],invoice:string,tender:string){return rows.some(row=>normalizeBnplInvoice(row?.[1])===invoice&&clean(row?.[3])===tender)}
export function existingBnplTenderTotal(rows:unknown[][],invoice:string):number|null{
 let total=0;
 for(const row of rows){if(normalizeBnplInvoice(row?.[1])!==invoice)continue;const amount=rupiah(row?.[2]);if(!Number.isSafeInteger(amount)||amount<=0)return null;total+=amount;if(!Number.isSafeInteger(total))return null}
 return total;
}
