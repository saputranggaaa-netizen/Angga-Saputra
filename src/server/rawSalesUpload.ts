import {createSign,createHash} from "node:crypto";
import * as XLSX from "xlsx";
const SHEET="1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM",TAB="RAW SalesPerson",SHEET_ID=483282286,MAX_ROWS=15000,MAX_FILE=2*1024*1024;
type Cell=string|number|null;
const str=(x:unknown)=>String(x??"").trim();
const iso=(x:unknown)=>{const m=str(x).match(/^(\d{2})-(\d{2})-(\d{4})$/);if(!m)return "";const v=m[3]+"-"+m[2]+"-"+m[1];const d=new Date(v+"T00:00:00Z");return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===v?v:""};
const numeric=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
const sha=(v:unknown)=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const b64=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString("base64url");
async function token(){
 const raw=process.env.GOOGLE_SERVICE_ACCOUNT_JSON;if(!raw)throw Error("Service account Google Sheets belum dikonfigurasi");
 const a=JSON.parse(raw),now=Math.floor(Date.now()/1000);
 const unsigned=b64({alg:"RS256",typ:"JWT"})+"."+b64({iss:a.client_email,scope:"https://www.googleapis.com/auth/spreadsheets",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600});
 const sign=createSign("RSA-SHA256");sign.update(unsigned);sign.end();
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:unsigned+"."+sign.sign(a.private_key).toString("base64url")})});
 const d=await r.json();if(!r.ok||!d.access_token)throw Error("Google OAuth gagal");return String(d.access_token);
}
async function google(access:string,path:string,body?:unknown){const r=await fetch("https://sheets.googleapis.com/v4/spreadsheets/"+SHEET+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+access,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error("Google Sheets: "+String(d.error?.message||r.status).slice(0,220));return d}
function parseFile(filename:unknown,encoded:unknown){
 if(typeof filename!=="string"||filename.length>180||!/\.(xls|xlsx)$/i.test(filename))throw Error("Pilih file Salespersonwise .xls atau .xlsx.");
 if(typeof encoded!=="string"||encoded.length>Math.ceil(MAX_FILE/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error("File tidak valid atau lebih dari 2 MB.");
 const bytes=Buffer.from(encoded,"base64");if(!bytes.length||bytes.length>MAX_FILE)throw Error("Ukuran file tidak valid.");
 const ole=bytes.subarray(0,8).equals(Buffer.from([208,207,17,224,161,177,26,225])),zip=bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4;
 if(/\.xls$/i.test(filename)?!ole:!zip)throw Error("Isi file bukan Excel asli sesuai ekstensi.");
 const book=XLSX.read(bytes,{type:"buffer",cellFormula:true,cellDates:false,sheetRows:MAX_ROWS+1});
 if(book.SheetNames.length!==1)throw Error("Gunakan laporan Salespersonwise dengan satu worksheet.");
 const ws=book.Sheets[book.SheetNames[0]],ref=ws["!fullref"]||ws["!ref"];if(!ref)throw Error("Worksheet kosong.");
 const range=XLSX.utils.decode_range(ref);if(range.e.r>=MAX_ROWS)throw Error("Laporan melebihi kapasitas 15.000 baris.");
 // Excel exports may format unused columns; inspect populated cells instead of formatted dimensions.
 for(const [k,c] of Object.entries(ws)){if(k.startsWith("!"))continue;const cell=c as XLSX.CellObject;if(cell.f||cell.t==="e")throw Error("File RAW mengandung formula atau error; gunakan hasil export SAP asli.");if(XLSX.utils.decode_cell(k).c>2&&str(cell.v)!=="")throw Error("Struktur berbeda: data hanya boleh di kolom A:C.");}
 const input=XLSX.utils.sheet_to_json<unknown[]>(ws,{header:1,raw:true,defval:null,blankrows:true,range:{s:{r:0,c:0},e:{r:range.e.r,c:2}}});
 const rows:Cell[][]=input.map(row=>[0,1,2].map(i=>{const x=row[i];if(x===null||x===undefined||x==="")return null;if(typeof x==="string"){if(x.length>500)throw Error("Isi sel terlalu panjang.");return x}if(numeric(x))return x;throw Error("Jenis sel tidak didukung.")}));
 while(rows.length&&rows[rows.length-1].every(x=>x===null))rows.pop();
 const date=iso(rows[0]?.[0]);if(!date||rows[0][1]!==null||rows[0][2]!==null)throw Error("Baris A1 harus berisi tanggal laporan DD-MM-YYYY.");
 let staff=0,products=0,transactions=0,grand:number|null=null,subtotal=0,hasStaff=false,hasProduct=false,groupTotal=0,groupTransactions=0,staffId="";
 const invoices=new Set<string>();
 for(let i=1;i<rows.length;i++){
  const [a,b,c]=rows[i],v=str(a),line=i+1;
  if(a===null&&b===null&&c===null)continue;
  if(/^Page\s*:\s*\d+\s+of\s+\d+\s*$/i.test(v)&&b===null&&c===null){continue}
  if(grand!==null)throw Error("Ada transaksi setelah Grand Total (baris "+line+").");
  if(/^\d{6,12}\s*\/\s*\S/.test(v)&&b===null&&c===null){if(hasStaff)throw Error("Subtotal staff belum lengkap sebelum baris "+line+".");hasStaff=true;hasProduct=false;staff++;groupTotal=0;groupTransactions=0;staffId=v.split("/")[0].trim();continue}
  if(/^Total\s+For\b/i.test(v)&&numeric(b)&&c===null){if(!hasStaff||!groupTransactions||!new RegExp("^Total\\s+For\\s+"+staffId+"\\s*/","i").test(v)||Math.abs(b-groupTotal)>1)throw Error("Subtotal staff tidak cocok pada baris "+line+".");subtotal+=b;hasStaff=false;hasProduct=false;continue}
  if(/^Grand\s+Total\s*:/i.test(v)&&numeric(b)&&c===null){if(hasStaff)throw Error("Subtotal staff terakhir belum lengkap.");grand=b;continue}
  if(hasStaff&&typeof a==="string"&&v&&typeof b==="string"&&str(b)&&c===null){hasProduct=true;products++;continue}
  if(hasStaff&&hasProduct&&numeric(a)&&/^[0-9]{5,20}$/.test(str(b))&&numeric(c)){rows[i][1]=str(b);transactions++;groupTransactions++;invoices.add(str(b));groupTotal+=c;continue}
  throw Error("Format Salespersonwise tidak dikenali pada baris "+line+".");
 }
 if(!staff||!products||!transactions||grand===null||Math.abs(grand-subtotal)>1)throw Error("Laporan tidak lengkap atau Grand Total tidak sesuai jumlah subtotal.");
 const pages=rows.map(r=>str(r[0]).match(/^Page\s*:\s*(\d+)\s+of\s+(\d+)\s*$/i)).filter(Boolean) as RegExpMatchArray[];
 if(!pages.length||Number(pages.at(-1)![1])!==Number(pages.at(-1)![2])||new Set(pages.map(p=>Number(p[1]))).size!==Number(pages.at(-1)![2]))throw Error("Halaman laporan tidak lengkap.");
 return {rows,date,staff,products,transactions,invoices:invoices.size,grand,filename:filename.replace(/[\r\n]/g," ").slice(0,180),fileHash:createHash("sha256").update(bytes).digest("hex")};
}
async function current(access:string){
 const metadata=await google(access,"?ranges="+encodeURIComponent("'"+TAB+"'!M1")+"&includeGridData=true&fields=sheets(properties(sheetId,title,gridProperties(rowCount,columnCount)),data(rowData(values(note)))");
 const sheet=metadata.sheets?.find((s:any)=>s.properties?.sheetId===SHEET_ID&&s.properties?.title===TAB);
 if(!sheet||sheet.properties.gridProperties.columnCount<15||sheet.properties.gridProperties.rowCount>MAX_ROWS)throw Error("Struktur sheet RAW SalesPerson berubah; upload dihentikan.");
 const n=Number(sheet.properties.gridProperties.rowCount),note=String(sheet.data?.[0]?.rowData?.[0]?.values?.[0]?.note||"");
 const d=await google(access,"/values/"+encodeURIComponent("'"+TAB+"'!M1:O"+n)+"?valueRenderOption=FORMULA");
 const rows:Cell[][]=Array.isArray(d.values)?d.values:[];
 if(rows.some(r=>r.some(c=>typeof c==="string"&&c.startsWith("="))))throw Error("Kolom tujuan M–O berisi formula. Replace diblokir.");
 let lastUpload:any=null;try{const parsed=JSON.parse(note);if(parsed?.kind==="qf01-saleswise-upload")lastUpload=parsed}catch{}
 return {n,rows,revision:sha({rows,n,note}),date:iso(rows[0]?.[0]),lastUpload};
}
export async function rawSalesRequest(req:any,res:any){
 try{
  if(req.method==="GET"){const access=await token(),old=await current(access);return res.status(200).json({date:old.date,rows:old.rows.length,lastUpload:old.lastUpload})}
  if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
  const body=req.body??{};
  if(!["preview","replace","backup"].includes(body.action))return res.status(400).json({error:"Tindakan tidak valid"});
  const access=await token(),old=await current(access);
  if(body.action==="backup")return res.status(200).json({rows:old.rows,date:old.date,revision:old.revision});
  const f=parseFile(body.filename,body.data);
  if(f.rows.length>old.n)throw Error("Baris laporan melebihi kapasitas sheet.");
  if(old.date&&f.date<old.date)throw Error("Tanggal laporan lebih lama dari RAW aktif; replace ditolak.");
  const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  if(f.date>today)throw Error("Tanggal laporan melebihi hari ini.");
  const revision=sha({old:old.revision,file:f.fileHash});
  if(body.action==="preview")return res.status(200).json({ok:true,revision,date:f.date,filename:f.filename,rows:f.rows.length,staff:f.staff,products:f.products,transactions:f.transactions,invoices:f.invoices,grand:f.grand,preview:f.rows.slice(0,20),currentDate:old.date,currentRows:old.rows.length,lastUpload:old.lastUpload});
  if(body.confirm!=="REPLACE RAW"||body.revision!==revision)return res.status(409).json({error:"Data RAW atau file berubah. Preview ulang sebelum konfirmasi."});
  // Single atomic batch: only M:O user-entered values and M1 upload note are changed.
  // Leaving rows after the incoming data blank removes old RAW tails without touching formulas A:L.
  const cells=f.rows.map(row=>({values:row.map(v=>v===null?{}:{userEnteredValue:typeof v==="number"?{numberValue:v}:{stringValue:v}})}));
  const stamp={kind:"qf01-saleswise-upload",at:new Date().toISOString(),filename:f.filename,date:f.date,rows:f.rows.length,transactions:f.transactions,grand:f.grand};
  await google(access,":batchUpdate",{requests:[{updateCells:{range:{sheetId:SHEET_ID,startRowIndex:0,endRowIndex:old.n,startColumnIndex:12,endColumnIndex:15},rows:cells,fields:"userEnteredValue"}},{updateCells:{start:{sheetId:SHEET_ID,rowIndex:0,columnIndex:12},rows:[{values:[{note:JSON.stringify(stamp)}]}],fields:"note"}}]});
  return res.status(200).json({ok:true,lastUpload:stamp});
 }catch(e){return res.status(400).json({error:e instanceof Error?e.message:"Gagal memproses Salespersonwise"})}
}
