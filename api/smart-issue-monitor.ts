import { resolveOperationsDb } from "../functions/_lib/operations-db";
import { randomUUID } from "node:crypto";

const MODULES = ["app","customer-engagement","feedback","nirwana","bnpl-manual-input"] as const;
const TABLES = [
  "CREATE TABLE IF NOT EXISTS system_issue_diagnostics (incidentId TEXT PRIMARY KEY, role TEXT, browser TEXT, device TEXT, httpStatus INTEGER)",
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
 const db = resolveOperationsDb(env);
 if(!db||typeof db.prepare!=="function")return send(res,503,{error:"D1 Preview untuk Issue Monitor belum tersedia.",maintenance:true});
 try{
  if(!identity)return send(res,401,{error:"Sesi staff diperlukan."});
  if(identity.role!=="Admin" && !(req.method==="POST" && req.body?.action==="report"))return send(res,403,{error:"Akses Admin diperlukan."});
  await db.batch(TABLES.map(sql=>db.prepare(sql)));
  if(req.method==="POST"){
   const body=req.body||{},now=new Date(),at=now.toISOString();
   if(body.action==="report"){
    if(!identity)return send(res,401,{error:"Sesi staff diperlukan."});
    const module=String(body.module||""),code=String(body.code||""),status=Number(body.httpStatus||0);
    if(!MODULES.includes(module as any)||!["READ_FAILED","WRITE_FAILED","UNHANDLED_ERROR","UNHANDLED_REJECTION","CLIENT_ERROR","SHEETS_UNAVAILABLE"].includes(code)||!Number.isInteger(status)||status<0||status>599)return send(res,400,{error:"Issue diagnostic tidak valid."});
    const fingerprint=await hash(module+"|"+code),actorHash=await hash(String(identity.id));
    const rate=await db.prepare("SELECT COUNT(*) AS n FROM system_error_events WHERE actorHash=? AND createdAt>=?").bind(actorHash,new Date(+now-60000).toISOString()).first();
    if(rate.n>=12)return send(res,429,{error:"Batas laporan tercapai."});
    const ua=String(req.headers?.["user-agent"]||"").slice(0,500);
    const device=/iphone|ipad|android|mobile/i.test(ua)?"Mobile":"Desktop";
    const browser=/Edg/.test(ua)?"Edge":/Firefox|FxiOS/.test(ua)?"Firefox":/Chrome|CriOS/.test(ua)?"Chrome":/Safari/.test(ua)?"Safari":"Other";
    const severity=status>=500?"Critical":code==="WRITE_FAILED"?"High":code==="CLIENT_ERROR"?"Low":"Medium";
    const role=["Staff","PIC","Admin"].includes(identity.role)?identity.role:"Unknown";
    const write=await db.batch([
      db.prepare("INSERT INTO system_issue_history SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM system_incidents WHERE id=? AND status!='Resolved')")
       .bind(randomUUID(),fingerprint,"opened",code,actorHash,role,at,fingerprint),
      db.prepare("INSERT INTO admin_notifications SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM system_incidents WHERE id=? AND status!='Resolved')")
       .bind(randomUUID(),fingerprint,"Issue · "+module,code,"Unread",at,at,fingerprint),
      db.prepare(`INSERT INTO system_incidents(id,module,code,severity,status,firstSeen,lastSeen,occurrenceCount,lastActorHash,updatedAt)
       VALUES(?,?,?,?,'Open',?,?,1,?,?) ON CONFLICT(id) DO UPDATE SET
       status=CASE WHEN status IN ('Resolved','New') THEN 'Open' ELSE status END,
       severity=excluded.severity,lastSeen=excluded.lastSeen,occurrenceCount=occurrenceCount+1,
       lastActorHash=excluded.lastActorHash,updatedAt=excluded.updatedAt`)
       .bind(fingerprint,module,code,severity,at,at,actorHash,at),
      db.prepare("INSERT INTO system_error_events (id,incidentId,module,code,severity,httpStatus,actorHash,createdAt,localDay) VALUES (?,?,?,?,?,?,?,?,?)")
       .bind(randomUUID(),fingerprint,module,code,severity,status,actorHash,at,localDay(now)),
      db.prepare("INSERT INTO system_issue_diagnostics(incidentId,role,browser,device,httpStatus) VALUES(?,?,?,?,?) ON CONFLICT(incidentId) DO UPDATE SET role=excluded.role,browser=excluded.browser,device=excluded.device,httpStatus=excluded.httpStatus")
       .bind(fingerprint,role,browser,device,status)
    ]);
    return send(res,202,{ok:true,grouped:write[0].meta.changes===0});
   }
   if(identity?.role!=="Admin")return send(res,403,{error:"Issue Inbox hanya dapat dikelola Store Leader/Admin."});
   const id=String(body.id||"");
   if(body.action==="set-status"){
    if(!/^[a-f0-9]{64}$/.test(id)||!["Open","Investigating","Resolved","Ignored"].includes(String(body.status)))return send(res,400,{error:"Status incident tidak valid."});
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
  if(status&&["Open","Investigating","Resolved","Ignored"].includes(status)){where.push("CASE WHEN status='New' THEN 'Open' ELSE status END=?");params.push(status)}if(/^[a-f0-9]{64}$/.test(actorHash)){where.push("lastActorHash=?");params.push(actorHash)}
  const incidents=await db.prepare("SELECT i.*,d.role,d.device,d.browser,d.httpStatus FROM system_incidents i LEFT JOIN system_issue_diagnostics d ON i.id=d.incidentId"+(where.length?" WHERE "+where.join(" AND "):"")+" ORDER BY CASE status WHEN 'Open' THEN 0 WHEN 'New' THEN 0 WHEN 'Investigating' THEN 1 ELSE 2 END,lastSeen DESC LIMIT 200").bind(...params).all();
  const daily=await db.prepare("SELECT module,COUNT(*) AS events,COUNT(DISTINCT incidentId) AS incidents FROM system_error_events WHERE localDay=? GROUP BY module ORDER BY events DESC").bind(/^\d{4}-\d{2}-\d{2}$/.test(day)?day:localDay(new Date())).all();
  const notifications=await db.prepare("SELECT * FROM admin_notifications ORDER BY createdAt DESC LIMIT 100").all();
  const history=await db.prepare("SELECT * FROM system_issue_history ORDER BY createdAt DESC LIMIT 200").all();
  let failedLogins:number|null=null;
  if(env.ACCESS_LOG_V3==="true" && /^\d{4}-\d\d-\d\d$/.test(day)){
    try{
      const start=new Date(day+"T00:00:00+07:00");
      failedLogins=(await db.prepare("SELECT COUNT(*) AS n FROM preview_access_log_v3 WHERE event='login-failure' AND createdAt>=? AND createdAt<?").bind(start.toISOString(),new Date(+start+86400000).toISOString()).first()).n;
    }catch{/* Access log can be independently unavailable. */}
  }
  return send(res,200,{failedLogins,readAt:new Date().toISOString(),incidents:incidents.results||[],dailySummary:daily.results||[],notifications:notifications.results||[],history:history.results||[],day});
 }catch(error){console.error("Smart Issue Monitor unavailable");return send(res,503,{error:"Issue Monitor sementara tidak tersedia.",unavailable:true})}
}
