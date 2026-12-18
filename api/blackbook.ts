import { resolveOperationsDb } from "../functions/_lib/operations-db";
import { randomUUID } from "node:crypto";
import { canManageBlackbook } from "../src/lib/blackbookPolicy";

const send = (res: any, status: number, data: any) => res.status(status).json(data);
const schema = [
  "CREATE TABLE IF NOT EXISTS preview_blackbook (id TEXT PRIMARY KEY, salesId TEXT NOT NULL, salesName TEXT NOT NULL, category TEXT NOT NULL, incidentDate TEXT NOT NULL, description TEXT NOT NULL, evidence TEXT NOT NULL DEFAULT '', clarification TEXT NOT NULL DEFAULT '', coaching TEXT NOT NULL DEFAULT '', resolutionStatus TEXT NOT NULL DEFAULT 'Open', verified INTEGER NOT NULL DEFAULT 0, penaltyPoints INTEGER NOT NULL DEFAULT 0, createdAt TEXT NOT NULL, createdBy TEXT NOT NULL, updatedAt TEXT NOT NULL, updatedBy TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS preview_blackbook_audit (id TEXT PRIMARY KEY, blackbookId TEXT NOT NULL, action TEXT NOT NULL, details TEXT NOT NULL, actorId TEXT NOT NULL, actorName TEXT NOT NULL, createdAt TEXT NOT NULL)"
];
const penalties: Record<string, number> = { Minor: 2, Moderate: 5, Major: 10 };
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "private, no-store");
  const env = req.env || {};
  if (env.BLACKBOOK !== "true") return send(res, 503, { error: "Blackbook sedang Maintenance.", maintenance: true, feature: "BLACKBOOK" });
  const db = resolveOperationsDb(env), identity = req.identity || null;
  if (!db || typeof db.prepare !== "function") return send(res, 503, { error: "Database operasional Blackbook belum tersedia.", maintenance: true });
  if (!canManageBlackbook(identity?.role)) return send(res, 403, { error: "Blackbook hanya dapat dilihat Store Leader/Admin." });
  try {
    await db.prepare("SELECT id FROM preview_blackbook LIMIT 0").all();
    await db.prepare("SELECT id FROM preview_blackbook_audit LIMIT 0").all();
    if (req.method === "GET") {
      const url = new URL(req.url, "https://qf01.invalid"), salesId = url.searchParams.get("salesId");
      const rows = await db.prepare("SELECT b.*, (SELECT actorId FROM preview_blackbook_audit WHERE blackbookId=b.id AND action='verified' ORDER BY createdAt DESC LIMIT 1) AS verifiedBy, (SELECT MAX(createdAt) FROM preview_blackbook_audit WHERE blackbookId=b.id AND action='verified') AS verifiedAt FROM preview_blackbook b" + (salesId ? " WHERE salesId=?" : "") + " ORDER BY incidentDate DESC, createdAt DESC").bind(...(salesId ? [salesId] : [])).all();
      const audit = await db.prepare("SELECT * FROM preview_blackbook_audit ORDER BY createdAt DESC LIMIT 200").all();
      return send(res, 200, { entries: rows.results || [], audit: audit.results || [] });
    }
    if (req.method !== "POST") return send(res, 405, { error: "Metode tidak diizinkan." });
    if (!canManageBlackbook(identity?.role)) return send(res, 403, { error: "Blackbook hanya dapat dikelola Store Leader/Admin." });
    const body = req.body || {}, now = new Date().toISOString();
    const audit = (id: string, action: string, data: any) => db.prepare("INSERT INTO preview_blackbook_audit (id,blackbookId,action,details,actorId,actorName,createdAt) VALUES (?,?,?,?,?,?,?)").bind(randomUUID(), id, action, JSON.stringify(data), String(identity.id), String(identity.name), now);
    if (body.action === "create") {
      const salesId = String(body.salesId || "").trim(), salesName = String(body.salesName || "").trim(), category = String(body.category || ""), incidentDate = String(body.incidentDate || ""), description = String(body.description || "").trim();
      if (!/^\d{4,20}$/.test(salesId) || !salesName || !Object.hasOwn(penalties, category) || !/^\d{4}-\d{2}-\d{2}$/.test(incidentDate) || description.length < 5 || description.length > 1200) return send(res, 400, { error: "Catatan Blackbook belum lengkap atau tidak valid." });
      const id = randomUUID();
      const insert=db.prepare("INSERT INTO preview_blackbook (id,salesId,salesName,category,incidentDate,description,evidence,clarification,coaching,resolutionStatus,verified,penaltyPoints,createdAt,createdBy,updatedAt,updatedBy) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,salesId,salesName,category,incidentDate,description,String(body.evidence||"").slice(0,1000),String(body.clarification||"").slice(0,1000),String(body.coaching||"").slice(0,1000),body.resolutionStatus==="Draft"?"Draft":"Pending Verification",0,0,now,String(identity.id),now,String(identity.id));
      await db.batch([insert,audit(id,"created",{category,incidentDate,description})]);
      return send(res,201,{ok:true,id,verified:false,penaltyPoints:0});
    }
    const id = String(body.id || "").trim();
    if (!/^[a-f0-9-]{36}$/i.test(id)) return send(res,400,{error:"ID Blackbook tidak valid."});
    const found = await db.prepare("SELECT * FROM preview_blackbook WHERE id=?").bind(id).all();
    const current = found.results?.[0] as any;
    if (!current) return send(res,404,{error:"Catatan tidak ditemukan."});
    const verify = body.action === "verify";
    if (!verify && body.action !== "update") return send(res,400,{error:"Aksi tidak dikenal."});
    if (current.resolutionStatus==="Cancelled" || current.updatedAt!==body.updatedAt ||
        (verify && (current.verified || current.resolutionStatus==="Draft"))) {
      return send(res,409,{error:"Status berubah. Muat ulang catatan."});
    }
    const status = verify ? "Verified" : String(body.resolutionStatus || current.resolutionStatus);
    const allowed = current.verified ? ["Verified","Resolved","Cancelled"] : ["Draft","Pending Verification","Cancelled"];
    if (!verify && !allowed.includes(status)) return send(res,400,{error:"Status tidak valid."});
    const verified = status!=="Cancelled" && (verify || !!current.verified);
    const points = verified ? penalties[current.category] : 0;
    const evidence=String(body.evidence??current.evidence).slice(0,1000);
    const clarification=String(body.clarification??current.clarification).slice(0,1000);
    const coaching=String(body.coaching??current.coaching).slice(0,1000);
    const update=db.prepare("UPDATE preview_blackbook SET verified=?,penaltyPoints=?,evidence=?,clarification=?,coaching=?,resolutionStatus=?,updatedAt=?,updatedBy=? WHERE id=? AND updatedAt=?")
      .bind(Number(verified),points,evidence,clarification,coaching,status,now,String(identity.id),id,current.updatedAt);
    const log=db.prepare("INSERT INTO preview_blackbook_audit (id,blackbookId,action,details,actorId,actorName,createdAt) SELECT ?,?,?,?,?,?,? WHERE changes()=1")
      .bind(randomUUID(),id,verify?"verified":"updated",JSON.stringify({points,status,previous:current.resolutionStatus,evidence,clarification,coaching}),String(identity.id),String(identity.name),now);
    const [result]=await db.batch([update,log]);
    if (!result.meta.changes) return send(res,409,{error:"Muat ulang sebelum mengedit."});
    return send(res,200,{ok:true,verified,penaltyPoints:points});
  } catch (error) {
    console.error("Blackbook unavailable", error);
    return send(res,503,{error:"Blackbook sementara tidak tersedia.",unavailable:true});
  }
}