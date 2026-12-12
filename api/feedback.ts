import {createSign,randomUUID,timingSafeEqual,createHmac,scryptSync} from "node:crypto";

const spreadsheet="1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const spreadsheetFor=(env:any)=>typeof env?.DIGIPLUS_PREVIEW_TEST_QF01_ID==="string"?env.DIGIPLUS_PREVIEW_TEST_QF01_ID:spreadsheet;
const tab="'FEEDBACK TIM'";
const clean=(s:any)=>String(s??"").trim().slice(0,120);
const safe=(a:any,b:any)=>{const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length===y.length&&timingSafeEqual(x,y)};
const b64=(v:any)=>Buffer.from(typeof v==="string"?v:JSON.stringify(v)).toString("base64url");
let cached:{token:string,until:number}|null=null;
async function token(env?:any){
 if(cached&&Date.now()<cached.until)return cached.token;
 const raw=env?.DIGIPLUS_DASHBOARD_READER_JSON||process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
 if(!raw)throw Error("GOOGLE_SERVICE_ACCOUNT_JSON belum dikonfigurasi");
 const account=JSON.parse(raw);
 if(!account.client_email||!account.private_key)throw Error("Service account tidak valid");
 const now=Math.floor(Date.now()/1000);
 const jwt=b64({alg:"RS256",typ:"JWT"})+"."+b64({iss:account.client_email,scope:"https://www.googleapis.com/auth/spreadsheets",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600});
 const signer=createSign("RSA-SHA256");signer.update(jwt);signer.end();
 const assertion=jwt+"."+signer.sign(account.private_key).toString("base64url");
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
 const rawResponse=await r.text();let d:any;try{d=JSON.parse(rawResponse)}catch{throw Error("Google OAuth mengembalikan HTML/non-JSON (HTTP "+r.status+", content-type "+(r.headers.get("content-type")||"unknown")+"). Periksa konfigurasi akses Google OAuth di Vercel.")}if(!r.ok)throw Error("Google OAuth HTTP "+r.status+": "+(d.error_description||d.error||"authentication failed"));
 cached={token:d.access_token,until:Date.now()+Math.max(60,d.expires_in-120)*1000};return cached.token;
}
async function sheets(method:string,range:string,body?:any,extra="",env?:any){
 const auth=await token(env);
 const url="https://sheets.googleapis.com/v4/spreadsheets/"+spreadsheetFor(env)+"/values/"+encodeURIComponent(range)+(method==="POST"?":append":"")+extra;
 const r=await fetch(url,{method,headers:{Authorization:"Bearer "+auth,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 const rawResponse=await r.text();let d:any;try{d=JSON.parse(rawResponse)}catch{throw Error("Google Sheets API mengembalikan HTML/non-JSON (HTTP "+r.status+", content-type "+(r.headers.get("content-type")||"unknown")+").")}if(!r.ok)throw Error("Google Sheets API "+r.status+": "+(d.error?.message||"request failed"));return d;
}


const ADMIN_ID=process.env.PREVIEW_ADMIN_SALES_ID||"22008089";
const COOKIE="digiplus_feedback_session";
const configValue=(req:any,name:string):string=>typeof req?.env?.[name]==="string"?req.env[name]:(process.env[name]||"");
const secret=(req?:any)=>configValue(req,"ADMIN_SESSION_SECRET")||configValue(req,"PRICE_LIST_UPLOAD_ADMIN_KEY");
// Keep this serverless handler self-contained for Node ESM runtime.
function validSession(req:any){
 const k=secret(req);if(k.length<20)return false;
 const raw=String(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("digiplus_admin_session="))?.slice("digiplus_admin_session=".length)||"";
 const [payload,sig,...extra]=raw.split(".");
 if(!payload||!sig||extra.length||!safe(sig,createHmac("sha256",k).update(payload).digest("base64url")))return false;
 try{const p=JSON.parse(Buffer.from(payload,"base64url").toString());return p.role==="store-leader"&&typeof p.exp==="number"&&p.exp>Date.now()}catch{return false}
}
const cookie=(value:string,maxAge:number)=>COOKIE+"="+value+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age="+maxAge;
const config=()=>{try{return JSON.parse(process.env.FEEDBACK_STAFF_CREDENTIALS_JSON||"{}")}catch{return {}}};
const directory=()=>{try{return JSON.parse(process.env.STAFF_DIRECTORY_JSON||"{}")}catch{return {}}};
const lookup=(obj:any,id:string)=>Object.prototype.hasOwnProperty.call(obj,id)?obj[id]:undefined;
const picIds=()=>String(process.env.FEEDBACK_PIC_IDS||"").split(/[\s,;]+/).filter(x=>/^\d{4,20}$/.test(x)&&x!==ADMIN_ID);
function staffRecord(id:string){const c=lookup(config(),id);const n=lookup(directory(),id);return c&&typeof c.hash==="string"&&typeof c.salt==="string"&&typeof n==="string"&&n.trim()?{hash:c.hash,salt:c.salt,name:clean(n)}:null}
function role(id:string){return picIds().includes(id)?"PIC":"Staff"}
function signed(id:string){const k=secret();if(k.length<20)throw Error("Sesi feedback belum dikonfigurasi");const payload=b64({kind:"feedback-v1",id,exp:Date.now()+8*3600000});return payload+"."+createHmac("sha256",k).update(payload).digest("base64url")}
export function resolveDashboardIdentity(req:any): { id: string; name: string; role: "Admin" | "PIC" | "Staff" } | null {
 if(validSession(req))return {id:ADMIN_ID,name:clean(lookup(directory(),ADMIN_ID))||"Store Leader",role:"Admin"};
 const raw=String(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1)||"";
 const [p,s,...extra]=raw.split(".");if(!p||!s||extra.length||secret().length<20)return null;
 if(!safe(s,createHmac("sha256",secret()).update(p).digest("base64url")))return null;
 try{const d=JSON.parse(Buffer.from(p,"base64url").toString());if(d.kind!=="feedback-v1"||d.exp<=Date.now()||d.id===ADMIN_ID||!/^\d{4,20}$/.test(d.id))return null;const c=staffRecord(d.id);if(!c)return null;return {id:d.id,name:c.name,role:role(d.id)}}catch{return null}
}
const publicIdentity=(u:any)=>u?{salesId:u.id,name:u.name,role:u.role,canDelete:u.role==="Admin"||u.role==="PIC"}:null;
const cleanText=(x:any)=>typeof x==="string"&&x.trim().length>=5&&x.trim().length<=1500?x.trim():"";
const rowId=(x:any)=>typeof x==="string"&&/^[a-f0-9-]{36}$/i.test(x)?x:"";
async function rawRows(env?:any){
 const d=await sheets("GET",tab+"!A1:H",undefined,"",env);
 const rows=d.values||[];
 if(rows[0]?.join("|")!=="ID|Sales ID|Sales Name|Sentiment|Feedback|Created At|Status|Updated At")throw Error("Struktur FEEDBACK TIM berubah.");
 return rows;
}
function output(v:any[],u:any){
 const createdAt=String(v[5]||""),updatedAt=String(v[7]||"");
 return {id:String(v[0]),salesName:clean(v[2])||"Staff",initials:(clean(v[2])||"Staff").split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase(),text:String(v[4]||""),createdAt,updatedAt,canEdit:!!u&&String(v[1]).trim()===u.id,canDelete:!!u&&["Admin","PIC"].includes(u.role)};
}
async function locate(id:string,env?:any){
 const rows=await rawRows(env),matches=rows.map((v:any[],i:number)=>v[0]===id?i:-1).filter((i:number)=>i>0);
 if(matches.length!==1)return null;
 return {index:matches[0]+1,row:rows[matches[0]]};
}
async function verifyLocation(index:number,id:string,env?:any){
 const v=await sheets("GET",tab+"!A"+index+":A"+index,undefined,"",env);
 if(v.values?.[0]?.[0]!==id)throw Error("Posisi feedback berubah. Muat ulang.");
}
async function batchWrite(data:any[],env?:any){
 const auth=await token(env);const r=await fetch("https://sheets.googleapis.com/v4/spreadsheets/"+spreadsheetFor(env)+"/values:batchUpdate",{method:"POST",headers:{Authorization:"Bearer "+auth,"Content-Type":"application/json"},body:JSON.stringify({valueInputOption:"RAW",data})});
 if(!r.ok)throw Error("Google Sheets batch update gagal");
}
async function clearRecord(index:number,env?:any){
 const auth=await token(env),range=tab+"!A"+index+":H"+index;
 const r=await fetch("https://sheets.googleapis.com/v4/spreadsheets/"+spreadsheetFor(env)+"/values/"+encodeURIComponent(range)+":clear",{method:"POST",headers:{Authorization:"Bearer "+auth,"Content-Type":"application/json"},body:"{}"});
 if(!r.ok)throw Error("Google Sheets clear feedback gagal");
}
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 try{
  const b=req.body||{};
  if(req.method==="POST"&&b.action==="logout"){res.setHeader("Set-Cookie",cookie("",0));return res.status(200).json({ok:true})}
  if(req.method==="POST"&&b.action==="login"){
   const id=String(b.salesId||"").trim(),password=String(b.password||"");
   if(id===ADMIN_ID||!/^\d{4,20}$/.test(id)||password.length<8||password.length>128)return res.status(401).json({error:"Kredensial feedback tidak sesuai."});
   const c=staffRecord(id);
   // Use a dummy hash on unknown accounts to avoid obvious timing differences.
   const expected=c?.hash||"0".repeat(64),salt=c?.salt||"0".repeat(32);
   const actual=scryptSync(password,salt,32).toString("hex");
   if(!c||!safe(actual,expected))return res.status(401).json({error:"Kredensial pribadi feedback belum aktif atau tidak sesuai. Hubungi Store Leader."});
   res.setHeader("Set-Cookie",cookie(signed(id),8*3600));
   return res.status(200).json({ok:true,identity:publicIdentity({id,name:c.name,role:role(id)})});
  }
  const u=resolveDashboardIdentity(req);
  if(req.method==="GET"){
   const rows=await rawRows(req.env);
   const list=rows.slice(1).filter((r:any[])=>r[0]&&r[6]!=="Deleted").sort((a:any[],b:any[])=>String(b[5]).localeCompare(String(a[5])));
   return res.status(200).json({feedbacks:list.map((r:any[])=>output(r,u)),identity:publicIdentity(u)});
  }
  if(!["POST","PATCH","DELETE"].includes(req.method))return res.status(405).json({error:"Method not allowed"});
  if(!u)return res.status(403).json({error:"Verifikasi akun feedback diperlukan."});
  if(req.method==="POST"){
   const text=cleanText(b.text);if(!text)return res.status(400).json({error:"Feedback harus 5–1500 karakter."});
   const row=[randomUUID(),u.id,u.name,"",text,new Date().toISOString(),"Active",""];
   await sheets("POST",tab+"!A:H",{values:[row]},"?valueInputOption=RAW&insertDataOption=INSERT_ROWS");
   return res.status(201).json({ok:true,feedback:output(row,u)});
  }
  const id=rowId(b.id);if(!id)return res.status(400).json({error:"ID tidak valid"});
  if(req.method==="DELETE"&&!["Admin","PIC"].includes(u.role))return res.status(403).json({error:"Hanya Admin atau PIC yang terverifikasi dapat menghapus feedback."});
  const item=await locate(id,req.env);if(!item||item.row[6]==="Deleted")return res.status(404).json({error:"Feedback tidak ditemukan."});
  const {index,row}=item;
  if(req.method==="PATCH"){
   if(String(row[1]).trim()!==u.id)return res.status(403).json({error:"Anda hanya dapat mengedit feedback sendiri."});
   const text=cleanText(b.text);if(!text)return res.status(400).json({error:"Feedback harus 5–1500 karakter."});
   if(String(b.updatedAt||"")!==String(row[7]||""))return res.status(409).json({error:"Feedback telah berubah. Refresh sebelum mengedit."});
   await verifyLocation(index,id,req.env);
   const now=new Date().toISOString();
   await batchWrite([{range:tab+"!E"+index+":E"+index,values:[[text]]},{range:tab+"!H"+index+":H"+index,values:[[now]]}],req.env);
   row[4]=text;row[7]=now;
   return res.status(200).json({ok:true,feedback:output(row,u)});
  }
  if(b.confirm!=="DELETE PERMANENT")return res.status(400).json({error:"Konfirmasi hapus permanen diperlukan."});
  await verifyLocation(index,id);
  // Clear the complete record without shifting other rows; historical Sheet revisions are not touched.
  await clearRecord(index,req.env);
  return res.status(200).json({ok:true,id});
 }catch(e){console.error("Feedback Sheets error",e);return res.status(503).json({error:"Gagal mengakses penyimpanan feedback. Refresh status sebelum mengulangi perubahan."});}
}
