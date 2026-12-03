import {createSign,randomUUID,timingSafeEqual} from "node:crypto";
const spreadsheet="1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const tab="'CUSTOMER ENGAGEMENT'";
const clean=(s:any)=>String(s??"").trim().slice(0,120);
const normalizeCategory=(s:unknown):string|undefined=>{
 const key=String(s??"").normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g,"").trim().toLowerCase().replace(/[\s_-]+/g," ");
 if(key==="cx")return "CX";
 if(["new member","anggota baru","member baru"].includes(key))return "New Member";
 if(["google review","ulasan google","review google"].includes(key))return "Google Review";
 return undefined;
};
const pending=new Map<string,{fingerprint:string;work:Promise<any>}>();
const safe=(a:any,b:any)=>{const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length===y.length&&timingSafeEqual(x,y)};
const b64=(v:any)=>Buffer.from(typeof v==="string"?v:JSON.stringify(v)).toString("base64url");
let cached:{token:string,until:number}|null=null;
async function token(){
 if(cached&&Date.now()<cached.until)return cached.token;
 const raw=process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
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
async function sheets(method:string,range:string,body?:any,extra=""){
 const auth=await token();
 const url="https://sheets.googleapis.com/v4/spreadsheets/"+spreadsheet+"/values/"+encodeURIComponent(range)+(method==="POST"?":append":"")+extra;
 const r=await fetch(url,{method,headers:{Authorization:"Bearer "+auth,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 const rawResponse=await r.text();let d:any;try{d=JSON.parse(rawResponse)}catch{throw Error("Google Sheets API mengembalikan HTML/non-JSON (HTTP "+r.status+", content-type "+(r.headers.get("content-type")||"unknown")+").")}if(!r.ok)throw Error("Google Sheets API "+r.status+": "+(d.error?.message||"request failed"));return d;
}
async function allRows(){
 const d=await sheets("GET",tab+"!A1:J");
 return (d.values||[]).slice(1).filter((v:any[])=>v[0]).map((v:any[])=>({id:v[0],date:v[1],salesId:v[2],salesName:v[3],category:v[4],qty:Number(v[5])||0,enteredBy:v[6],createdAt:v[7],status:v[8]||"Active",updatedAt:v[9]}));
}
async function reviewIntelligence(req:any,res:any){
const dateKey=(d:Date)=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
const valid=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
const shift=(s:string,n:number)=>{const d=new Date(s+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const stars:Record<string,number>={ONE:1,TWO:2,THREE:3,FOUR:4,FIVE:5};
const link="https://maps.app.goo.gl/zBEj14YabJhqQiuH6?g_st=ic";
async function json(url:string,init:RequestInit={}){
 const r=await fetch(url,{...init,signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error("Google API HTTP "+r.status);
 return await r.json();
}

 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(405).json({error:"Method not allowed"});
 const from=String(req.query?.from||""),to=String(req.query?.to||""),today=dateKey(new Date());
 if(!valid(from)||!valid(to)||from>to||to>today||Date.parse(to)-Date.parse(from)>365*86400000)return res.status(400).json({error:"Invalid review period"});
 const days=Math.round((Date.parse(to)-Date.parse(from))/86400000)+1,prevFrom=shift(from,-days),prevTo=shift(from,-1);
 const common={from,to,prevFrom,prevTo,mapUrl:link,checkedAt:new Date().toISOString()};
 const {GBP_CLIENT_ID,GBP_CLIENT_SECRET,GBP_REFRESH_TOKEN,GBP_ACCOUNT_ID,GBP_LOCATION_ID,GOOGLE_PLACES_API_KEY,GOOGLE_REVIEW_PLACE_ID}=process.env;
 try{
  if(GBP_CLIENT_ID&&GBP_CLIENT_SECRET&&GBP_REFRESH_TOKEN&&GBP_ACCOUNT_ID&&GBP_LOCATION_ID){
   if(!/^\d+$/.test(GBP_ACCOUNT_ID)||!/^\d+$/.test(GBP_LOCATION_ID))return res.status(503).json({error:"Invalid Business Profile location configuration"});
   const auth=await json("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:GBP_CLIENT_ID,client_secret:GBP_CLIENT_SECRET,refresh_token:GBP_REFRESH_TOKEN,grant_type:"refresh_token"})});
   if(!auth.access_token)throw Error("Google authorization unavailable");
   const byDay:Record<string,{count:number;sum:number;low1:number;low2:number;unreplied:number}>={};
   const distribution=[0,0,0,0,0];const seen=new Set<string>();let pageToken="",rating:number|null=null,total:number|null=null,complete=false;
   const deadline=Date.now()+18000;
   for(let i=0;i<40;i++){
    if(Date.now()>deadline)break;
    const qs=new URLSearchParams({pageSize:"50",orderBy:"updateTime desc"});if(pageToken)qs.set("pageToken",pageToken);
    const data=await json("https://mybusiness.googleapis.com/v4/accounts/"+GBP_ACCOUNT_ID+"/locations/"+GBP_LOCATION_ID+"/reviews?"+qs,{headers:{Authorization:"Bearer "+auth.access_token}});
    if(typeof data.averageRating==="number")rating=data.averageRating;
    if(typeof data.totalReviewCount==="number")total=data.totalReviewCount;
    for(const review of data.reviews||[]){
     const id=String(review.reviewId||review.name||"");if(!id||seen.has(id))continue;seen.add(id);
     const n=stars[review.starRating];if(!n)continue;distribution[n-1]++;
     const dt=new Date(review.createTime);if(!Number.isFinite(dt.getTime()))continue;
     const day=dateKey(dt);if(day<prevFrom||day>to)continue;
     const x=byDay[day]||(byDay[day]={count:0,sum:0,low1:0,low2:0,unreplied:0});x.count++;x.sum+=n;
     if(n===1)x.low1++;if(n===2)x.low2++;if(n<=2&&!review.reviewReply?.comment)x.unreplied++;
    }
    pageToken=String(data.nextPageToken||"");if(!pageToken){complete=true;break;}
   }
   if(total!==null&&seen.size!==total)complete=false;
   return res.status(200).json({...common,mode:"business_profile",rating,total,complete,byDay:complete?byDay:null,distribution:complete?distribution:null,scanned:seen.size});
  }
  if(GOOGLE_PLACES_API_KEY&&GOOGLE_REVIEW_PLACE_ID){
   const d=await json("https://places.googleapis.com/v1/places/"+encodeURIComponent(GOOGLE_REVIEW_PLACE_ID),{headers:{"X-Goog-Api-Key":GOOGLE_PLACES_API_KEY,"X-Goog-FieldMask":"rating,userRatingCount"}});
   return res.status(200).json({...common,mode:"places",rating:typeof d.rating==="number"?d.rating:null,total:typeof d.userRatingCount==="number"?d.userRatingCount:null,complete:false});
  }
  return res.status(200).json({...common,mode:"not_configured",rating:null,total:null,complete:false});
 }catch(e){console.error("Review Intelligence:",e instanceof Error?e.message:"unknown");return res.status(503).json({error:"Koneksi Google belum berhasil. Periksa konfigurasi, izin dan kuota API."});}
}

export default async function handler(req:any,res:any){
 if(req.method==="GET"&&req.query?.view==="google-reviews"){try{return await reviewIntelligence(req,res)}catch(e){console.error("Review route failed",e);return res.status(503).json({error:"Google Review sync unavailable"});}}
 res.setHeader("Cache-Control","no-store");
 try{
  if(req.method==="GET")return res.status(200).json({rows:(await allRows()).filter((r:any)=>r.status!=="Deleted").sort((a:any,b:any)=>String(b.createdAt).localeCompare(String(a.createdAt)))});
  if(req.method==="POST"){
   const {date,salesId,salesName,category,qty,enteredBy,requestId}=req.body||{};
   const canonicalCategory=normalizeCategory(category);
   const normalizedDate=clean(date), normalizedSalesId=clean(salesId), normalizedEnteredBy=clean(enteredBy), normalizedName=clean(salesName);
   const validId=(v:string)=>/^[A-Za-z0-9][A-Za-z0-9._@-]{0,119}$/.test(v);
   // Staff identifiers may be alphanumeric in the source sheet; do not require only digits.
   if(!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate))return res.status(400).json({error:"Tanggal aktivitas tidak valid"});
   if(!validId(normalizedSalesId))return res.status(400).json({error:"Sales ID staf tidak valid"});
   if(!normalizedName)return res.status(400).json({error:"Nama staf tidak ditemukan. Muat ulang data staf."});
   if(!canonicalCategory)return res.status(400).json({error:"Kategori aktivitas tidak valid. Pilih CX, New Member / Anggota Baru, atau Google Review / Ulasan Google."});
   if(!Number.isSafeInteger(qty)||qty<1||qty>10000)return res.status(400).json({error:"Jumlah harus berupa angka 1–10.000"});
   if(!validId(normalizedEnteredBy))return res.status(400).json({error:"ID pengguna login tidak valid. Silakan login ulang."});
   const requestKey=requestId==null?randomUUID():String(requestId).toLowerCase();
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestKey))return res.status(400).json({error:"ID pengiriman tidak valid"});
   const row={id:requestKey,date:normalizedDate,salesId:normalizedSalesId,salesName:normalizedName,category:canonicalCategory,qty,enteredBy:normalizedEnteredBy,createdAt:new Date().toISOString(),status:"Active"};
   const fingerprint=(v:any)=>JSON.stringify([String(v.date),String(v.salesId),String(v.salesName),v.category,Number(v.qty),String(v.enteredBy)]);
   const key=fingerprint(row),existing=pending.get(requestKey);
   if(existing&&existing.fingerprint!==key)return res.status(409).json({error:"ID pengiriman sudah digunakan untuk isian lain"});
   if(existing){const result=await existing.work;return res.status(result.status).json(result.body);}
   const work=(async()=>{
    if(requestId!=null){
     const previous=(await allRows()).find(v=>v.id===requestKey);
     if(previous){
      if(previous.status==="Deleted"||fingerprint(previous)!==key)return {status:409,body:{error:"ID pengiriman sudah digunakan. Muat ulang formulir."}};
      return {status:200,body:{row:previous,replayed:true}};
     }
    }
    await sheets("POST",tab+"!A:J",{values:[[row.id,row.date,row.salesId,row.salesName,row.category,row.qty,row.enteredBy,row.createdAt,row.status,""]]},"?valueInputOption=RAW&insertDataOption=INSERT_ROWS");
    return {status:201,body:{row}};
   })();
   pending.set(requestKey,{fingerprint:key,work});
   try{const result=await work;return res.status(result.status).json(result.body);}
   finally{pending.delete(requestKey);}
  }
  if(req.method==="DELETE"){
   if(!process.env.ADMIN_ACCESS_LOG_PASSWORD||!safe(req.headers["x-admin-access-password"],process.env.ADMIN_ACCESS_LOG_PASSWORD))return res.status(403).json({error:"Admin authorization required"});
   const id=clean(req.body?.id);if(!/^[a-f0-9-]{36}$/.test(id))return res.status(400).json({error:"Invalid ID"});
   const d=await sheets("GET",tab+"!A1:J");const idx=(d.values||[]).findIndex((v:any[])=>v[0]===id);
   if(idx<1)return res.status(404).json({error:"Aktivitas tidak ditemukan"});
   await sheets("PUT",tab+"!I"+(idx+1)+":J"+(idx+1),{values:[["Deleted",new Date().toISOString()]]},"?valueInputOption=RAW");
   return res.status(200).json({ok:true});
  }
  return res.status(405).json({error:"Method not allowed"});
 }catch(e){console.error("Engagement Sheets error",e);return res.status(503).json({error:e instanceof Error?e.message:"Gagal mengakses Google Sheets"});}
}
