import { createHash } from "node:crypto";
type Cell=string|number|null;
const MAX_ROWS=15000,MAX_FILE=2*1024*1024;
const str=(x:unknown)=>String(x??"").trim();
const iso=(x:unknown)=>{const m=str(x).match(/^(\d{2})-(\d{2})-(\d{4})$/);if(!m)return "";const v=m[3]+"-"+m[2]+"-"+m[1];const d=new Date(v+"T00:00:00Z");return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===v?v:""};
const numeric=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
export async function parseRawSalesWorkbook(filename:unknown,encoded:unknown){
 const XLSX=await import("xlsx");
 if(typeof filename!=="string"||filename.length>180||!/\.(xls|xlsx)$/i.test(filename))throw Error("Pilih file Salespersonwise .xls atau .xlsx.");
 if(typeof encoded!=="string"||encoded.length>Math.ceil(MAX_FILE/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error("File tidak valid atau lebih dari 2 MB.");
 const bytes=Buffer.from(encoded,"base64");if(!bytes.length||bytes.length>MAX_FILE)throw Error("Ukuran file tidak valid.");
 const ole=bytes.subarray(0,8).equals(Buffer.from([208,207,17,224,161,177,26,225])),zip=bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4;
 if(/\.xls$/i.test(filename)?!ole:!zip)throw Error("Isi file bukan Excel asli sesuai ekstensi.");
 const book=XLSX.read(bytes,{type:"buffer",cellFormula:true,cellDates:false,sheetRows:MAX_ROWS+1});
 if(book.SheetNames.length!==1)throw Error("Gunakan laporan Salespersonwise dengan satu worksheet.");
 const ws=book.Sheets[book.SheetNames[0]],ref=ws["!fullref"]||ws["!ref"];if(!ref)throw Error("Worksheet kosong.");
 const range=XLSX.utils.decode_range(ref);if(range.e.r>=MAX_ROWS)throw Error("Laporan melebihi kapasitas 15.000 baris.");
 for(const [k,c] of Object.entries(ws)){if(k.startsWith("!"))continue;const cell=c as import("xlsx").CellObject;if(cell.f||cell.t==="e")throw Error("File RAW mengandung formula atau error; gunakan hasil export SAP asli.");if(XLSX.utils.decode_cell(k).c>2&&str(cell.v)!=="")throw Error("Struktur berbeda: data hanya boleh di kolom A:C.");}
 const input=XLSX.utils.sheet_to_json<unknown[]>(ws,{header:1,raw:true,defval:null,blankrows:true,range:{s:{r:0,c:0},e:{r:range.e.r,c:2}}});
 const rows:Cell[][]=input.map(row=>[0,1,2].map(i=>{const x=row[i];if(x===null||x===undefined||x==="")return null;if(typeof x==="string"){if(x.length>500)throw Error("Isi sel terlalu panjang.");return x}if(numeric(x))return x;throw Error("Jenis sel tidak didukung.")}));
 while(rows.length&&rows[rows.length-1].every(x=>x===null))rows.pop();
 const date=iso(rows[0]?.[0]);if(!date||rows[0][1]!==null||rows[0][2]!==null)throw Error("Baris A1 harus berisi tanggal laporan DD-MM-YYYY.");
 let staff=0,products=0,transactions=0,grand:number|null=null,subtotal=0,hasStaff=false,hasProduct=false,groupTotal=0,groupTransactions=0,staffId="",activeDate=date,dayTransactions=0;
 const dates=new Set<string>([date]),staffIds=new Set<string>(),invoices=new Set<string>();
 for(let i=1;i<rows.length;i++){
  const [a,b,c]=rows[i],v=str(a),line=i+1;
  if(a===null&&b===null&&c===null)continue;
  if(/^Page\s*:\s*\d+\s+of\s+\d+\s*$/i.test(v)&&b===null&&c===null)continue;
  if(grand!==null)throw Error("Ada transaksi setelah Grand Total (baris "+line+").");
  const nextDate=b===null&&c===null?iso(a):"";
  if(nextDate){if(hasStaff)throw Error("Subtotal staff belum lengkap sebelum tanggal pada baris "+line+".");if(!dayTransactions)throw Error("Blok tanggal sebelumnya tidak berisi transaksi (baris "+line+").");if(nextDate<activeDate||dates.has(nextDate))throw Error("Tanggal berulang atau tidak berurutan pada baris "+line+".");dates.add(nextDate);activeDate=nextDate;dayTransactions=0;hasProduct=false;continue;}
  if(/^\d{6,12}\s*\/\s*\S/.test(v)&&b===null&&c===null){if(hasStaff)throw Error("Subtotal staff belum lengkap sebelum baris "+line+".");hasStaff=true;hasProduct=false;staff++;groupTotal=0;groupTransactions=0;staffId=v.split("/")[0].trim();staffIds.add(staffId);continue}
  if(/^Total\s+For\b/i.test(v)&&numeric(b)&&c===null){if(!hasStaff||!groupTransactions||!new RegExp("^Total\\s+For\\s+"+staffId+"\\s*/","i").test(v)||Math.abs(b-groupTotal)>1)throw Error("Subtotal staff tidak cocok pada baris "+line+".");subtotal+=b;hasStaff=false;hasProduct=false;continue}
  if(/^Grand\s+Total\s*:/i.test(v)&&numeric(b)&&c===null){if(hasStaff)throw Error("Subtotal staff terakhir belum lengkap.");grand=b;continue}
  if(hasStaff&&typeof a==="string"&&v&&typeof b==="string"&&str(b)&&c===null){hasProduct=true;products++;continue}
  if(hasStaff&&hasProduct&&numeric(a)&&/^[0-9]{5,20}$/.test(str(b))&&numeric(c)){rows[i][1]=str(b);transactions++;dayTransactions++;groupTransactions++;invoices.add(str(b));groupTotal+=c;continue}
  throw Error("Format Salespersonwise tidak dikenali pada baris "+line+".");
 }
 if(!staff||!products||!transactions||!dayTransactions||grand===null||Math.abs(grand-subtotal)>1)throw Error("Laporan tidak lengkap atau Grand Total tidak sesuai jumlah subtotal.");
 const pages=rows.map(r=>str(r[0]).match(/^Page\s*:\s*(\d+)\s+of\s+(\d+)\s*$/i)).filter(Boolean) as RegExpMatchArray[];
 if(!pages.length||Number(pages.at(-1)![1])!==Number(pages.at(-1)![2])||new Set(pages.map(p=>Number(p[1]))).size!==Number(pages.at(-1)![2]))throw Error("Halaman laporan tidak lengkap.");
 return {rows,date,endDate:activeDate,dates:[...dates],staff:staffIds.size,staffGroups:staff,products,transactions,invoices:invoices.size,grand,filename:filename.replace(/[\r\n]/g," ").slice(0,180),fileHash:createHash("sha256").update(bytes).digest("hex")};
}
