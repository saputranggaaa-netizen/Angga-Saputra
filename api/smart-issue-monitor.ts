import { randomUUID } from "node:crypto";

const MODULES = ["app","customer-engagement","feedback","nirwana","bnpl-manual-input"] as const;
const TABLES = [
  "CREATE TABLE IF NOT EXISTS system_error_events (id TEXT PRIMARY KEY, incidentId TEXT NOT NULL, module TEXT NOT NULL, code TEXT NOT NULL, severity TEXT NOT NULL, httpStatus INTEGER, actorHash TEXT NOT NULL, createdAt TEXT NOT NULL, localDay TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS system_error_events_day_module ON system_error_events(localDay,module)",
  "CREATE INDEX IF NOT EXISTS system_error_events_incident ON system_error_events(incidentId,createdAt)",
  "CREATE TABLE IF NOT EXISTS system_incidents (id TEXT PRIMARY KEY, module TEXT NOT NULL, code TEXT NOT NULL, severity TEXT NOT NULL, status TEXT NOT NULL, firstSeen TEXT NOT NULL, lastSeen TEXT NOT NULL, occurrenceCount INTEGER NOT NULL, lastActorHash TEXT NOT NULL, updatedAt TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS system_issue_history (id TEXT PRIMARY KEY, incidentId TEXT NOT NULL, action TEXT NOT NULL, details TEXT NOT NULL, actorId TEXT NOT NULL, actorName TEXT NOT NULL, createdAt TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS admin_notifications (id TEXT PRIMARY KEY, incidentId TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL)"
];
const send=(res:any,status:number,data:any)=>res.status(status).json(data);
const localDay=(date:Date)=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
async function hash(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("")}
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","private, no-store");
 const env=req.env||{}, identity=req.identity||null;
 if(env.DIGIPLUS_PRODUCTION_ENABLED==="true"||env.SMART_ISSUE_MONITOR!=="true")return send(res,503,{error:"Smart Issue Monitor sedang Maintenance.",maintenance:true,feature:"SMART_ISSUE_MONITOR"});
 const db=env.DIGIPLUS_PREVIEW_DB;
 if(!db||typeof db.prepare!=="function")return send(res,503,{error:"D1 Preview untuk Issue Monitor belum tersedia.",maintenance:true});
 try{
  for(const sql of TABLES)await db.prepare(sql).run();
  if(req.method==="POST"){
   const body=req.body||{},now=new Date(),at=now.toISOString();
   if(body.action==="report"){
    if(!identity)return send(res,401,{error:"Sesi staff diperlukan."});
    const module=String(body.module||""),code=String(body.code||""),status=Number(body.httpStatus||0);
    if(!MODULES.includes(module as any)||!/^[A-Z0-9_]{3,60}$/.test(code)||!Number.isInteger(status)||status<0||status>599)return send(res,400,{error:"Issue diagnostic tidak valid."});
    const fingerprint=await hash(module+"|"+code),actorHash=await hash(String(identity.id));
    const existing=await db.prepare("SELECT id,status,occurrenceCount,firstSeen FROM system_incidents WHERE id=?").bind(fingerprint).all();
    const row=existing.results?.[0] as any;
    const eventId=randomUUID();
    if(row){
     await db.prepare("UPDATE system_incidents SET lastSeen=?,occurrenceCount=occurrenceCount+1,lastActorHash=?,updatedAt=?,status=CASE WHEN status='Resolved' THEN 'New' ELSE status END WHERE id=?").bind(at,actorHash,at,fingerprint).run();
    }else{
     await db.prepare("INSERT INTO system_incidents (id,module,code,severity,status,firstSeen,lastSeen,occurrenceCount,lastActorHash,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?)").bind(fingerprint,module,code,"error","New",at,at,1,actorHash,at).run();
     await db.prepare("INSERT INTO system_issue_history (id,incidentId,action,details,actorId,actorName,createdAt) VALUES (?,?,?,?,?,?,?)").bind(randomUUID(),fingerprint,"created","Sanitized automatic error event",String(identity.id),String(identity.name).slice(0,100),at).run();
     await db.prepare("INSERT INTO admin_notifications (id,incidentId,title,body,status,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?)").bind(randomUUID(),fingerprint,"Issue baru: "+module,"Kode "+code+" · HTTP "+status,"Unread",at,at).run();
    }
    await db.prepare("INSERT INTO system_error_events (id,incidentId,module,code,severity,httpStatus,actorHash,createdAt,localDay) VALUES (?,?,?,?,?,?,?,?,?)").bind(eventId,fingerprint,module,code,"error",status,actorHash,at,localDay(now)).run();
    return send(res,202,{ok:true,grouped:!!row});
   }
   if(identity?.role!=="Admin")return send(res,403,{error:"Issue Inbox hanya dapat dikelola Store Leader/Admin."});
   const id=String(body.id||"");
   if(body.action==="set-status"){
    if(!/^[a-f0-9]{64}$/.test(id)||!["New","Investigating","Resolved"].includes(String(body.status)))return send(res,400,{error:"Status incident tidak valid."});
    const changed=await db.prepare("UPDATE system_incidents SET status=?,updatedAt=? WHERE id=?").bind(String(body.status),at,id).run();
    if(!changed.meta?.changes)return send(res,404,{error:"Incident tidak ditemukan."});
    await db.prepare("INSERT INTO system_issue_history (id,incidentId,action,details,actorId,actorName,createdAt) VALUES (?,?,?,?,?,?,?)").bind(randomUUID(),id,"status-changed",String(body.status),String(identity.id),String(identity.name).slice(0,100),at).run();
    await db.prepare("INSERT INTO admin_notifications (id,incidentId,title,body,status,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?)").bind(randomUUID(),id,"Status Issue diperbarui",String(body.status),"Unread",at,at).run();
    return send(res,200,{ok:true});
   }
   if(body.action==="ack-notification"){
    const notificationId=String(body.notificationId||"");
    if(!/^[a-f0-9-]{36}$/i.test(notificationId))return send(res,400,{error:"Notifikasi tidak valid."});
    const changed=await db.prepare("UPDATE admin_notifications SET status='Read',updatedAt=? WHERE id=?").bind(at,notificationId).run();
    return send(res,200,{ok:true,changed:Number(changed.meta?.changes)||0});
   }
   return send(res,400,{error:"Aksi Issue Monitor tidak dikenal."});
  }
  if(req.method!=="GET")return send(res,405,{error:"Metode tidak diizinkan."});
  if(identity?.role!=="Admin")return send(res,403,{error:"Issue Inbox hanya dapat diakses Store Leader/Admin."});
  const url=new URL(req.url,"https://qf01.invalid"),module=url.searchParams.get("module")||"",status=url.searchParams.get("status")||"",day=url.searchParams.get("day")||localDay(new Date()),actorHash=url.searchParams.get("actorHash")||"";
  const where:string[]=[],params:any[]=[];
  if(module&&MODULES.includes(module as any)){where.push("module=?");params.push(module)}
  if(status&&["New","Investigating","Resolved"].includes(status)){where.push("status=?");params.push(status)}if(/^[a-f0-9]{64}$/.test(actorHash)){where.push("lastActorHash=?");params.push(actorHash)}
  const incidents=await db.prepare("SELECT * FROM system_incidents"+(where.length?" WHERE "+where.join(" AND "):"")+" ORDER BY CASE status WHEN 'New' THEN 0 WHEN 'Investigating' THEN 1 ELSE 2 END,lastSeen DESC LIMIT 200").bind(...params).all();
  const daily=await db.prepare("SELECT module,COUNT(*) AS events,COUNT(DISTINCT incidentId) AS incidents FROM system_error_events WHERE localDay=? GROUP BY module ORDER BY events DESC").bind(/^\d{4}-\d{2}-\d{2}$/.test(day)?day:localDay(new Date())).all();
  const notifications=await db.prepare("SELECT * FROM admin_notifications ORDER BY createdAt DESC LIMIT 100").all();
  const history=await db.prepare("SELECT * FROM system_issue_history ORDER BY createdAt DESC LIMIT 200").all();
  return send(res,200,{incidents:incidents.results||[],dailySummary:daily.results||[],notifications:notifications.results||[],history:history.results||[],day});
 }catch(error){console.error("Smart Issue Monitor unavailable",error);return send(res,503,{error:"Issue Monitor sementara tidak tersedia.",unavailable:true})}
}
