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
export default async function handler(req:any,res:any){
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
