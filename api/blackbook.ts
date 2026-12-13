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
  if (env.DIGIPLUS_PRODUCTION_ENABLED === "true" || env.BLACKBOOK !== "true") return send(res, 503, { error: "Blackbook sedang Maintenance.", maintenance: true, feature: "BLACKBOOK" });
  const db = env.DIGIPLUS_PREVIEW_DB, identity = req.identity || null;
  if (!db || typeof db.prepare !== "function") return send(res, 503, { error: "Database Preview Blackbook belum tersedia.", maintenance: true });
  if (req.method === "GET" && !canManageBlackbook(identity?.role)) return send(res, 403, { error: "Blackbook hanya dapat dilihat Store Leader/Admin." });
  try {
    for (const sql of schema) await db.prepare(sql).run();
    if (req.method === "GET") {
      const url = new URL(req.url, "https://qf01.invalid"), salesId = url.searchParams.get("salesId");
      const rows = await db.prepare("SELECT * FROM preview_blackbook" + (salesId ? " WHERE salesId=?" : "") + " ORDER BY incidentDate DESC, createdAt DESC").bind(...(salesId ? [salesId] : [])).all();
      const audit = await db.prepare("SELECT * FROM preview_blackbook_audit ORDER BY createdAt DESC LIMIT 200").all();
      return send(res, 200, { entries: rows.results || [], audit: audit.results || [] });
    }
    if (req.method !== "POST") return send(res, 405, { error: "Metode tidak diizinkan." });
    if (!canManageBlackbook(identity?.role)) return send(res, 403, { error: "Blackbook hanya dapat dikelola Store Leader/Admin." });
    const body = req.body || {}, now = new Date().toISOString();
    const audit = async (id: string, action: string, data: any) => db.prepare("INSERT INTO preview_blackbook_audit (id,blackbookId,action,details,actorId,actorName,createdAt) VALUES (?,?,?,?,?,?,?)").bind(randomUUID(), id, action, JSON.stringify(data), String(identity.id), String(identity.name), now).run();
    if (body.action === "create") {
      const salesId = String(body.salesId || "").trim(), salesName = String(body.salesName || "").trim(), category = String(body.category || ""), incidentDate = String(body.incidentDate || ""), description = String(body.description || "").trim();
      if (!/^\d{4,20}$/.test(salesId) || !salesName || !Object.hasOwn(penalties, category) || !/^\d{4}-\d{2}-\d{2}$/.test(incidentDate) || description.length < 5 || description.length > 1200) return send(res, 400, { error: "Catatan Blackbook belum lengkap atau tidak valid." });
      const id = randomUUID();
      await db.prepare("INSERT INTO preview_blackbook (id,salesId,salesName,category,incidentDate,description,evidence,clarification,coaching,resolutionStatus,verified,penaltyPoints,createdAt,createdBy,updatedAt,updatedBy) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,salesId,salesName,category,incidentDate,description,String(body.evidence||"").slice(0,1000),String(body.clarification||"").slice(0,1000),String(body.coaching||"").slice(0,1000),"Open",0,0,now,String(identity.id),now,String(identity.id)).run();
      await audit(id,"created",{category,incidentDate});
      return send(res,201,{ok:true,id,verified:false,penaltyPoints:0});
    }
    const id = String(body.id || "").trim();
    if (!/^[a-f0-9-]{36}$/i.test(id)) return send(res,400,{error:"ID Blackbook tidak valid."});
    const found = await db.prepare("SELECT * FROM preview_blackbook WHERE id=?").bind(id).all();
    const current = found.results?.[0] as any;
    if (!current) return send(res,404,{error:"Catatan tidak ditemukan."});
    if (body.action === "verify") {
      const points = penalties[String(current.category)] || 0, status = String(body.resolutionStatus || current.resolutionStatus);
      if (!["Open","Coaching","Resolved"].includes(status)) return send(res,400,{error:"Status resolusi tidak valid."});
      await db.prepare("UPDATE preview_blackbook SET verified=1, penaltyPoints=?, clarification=?, coaching=?, resolutionStatus=?, updatedAt=?, updatedBy=? WHERE id=?").bind(points,String(body.clarification||current.clarification).slice(0,1000),String(body.coaching||current.coaching).slice(0,1000),status,now,String(identity.id),id).run();
      await audit(id,"verified",{points,resolutionStatus:status});
      return send(res,200,{ok:true,verified:true,penaltyPoints:points});
    }
    if (body.action === "update") {
      const status = String(body.resolutionStatus || current.resolutionStatus);
      if (!["Open","Coaching","Resolved"].includes(status)) return send(res,400,{error:"Status resolusi tidak valid."});
      await db.prepare("UPDATE preview_blackbook SET evidence=?, clarification=?, coaching=?, resolutionStatus=?, updatedAt=?, updatedBy=? WHERE id=?").bind(String(body.evidence??current.evidence).slice(0,1000),String(body.clarification??current.clarification).slice(0,1000),String(body.coaching??current.coaching).slice(0,1000),status,now,String(identity.id),id).run();
      await audit(id,"updated",{resolutionStatus:status});
      return send(res,200,{ok:true});
    }
    return send(res,400,{error:"Aksi Blackbook tidak dikenal."});
  } catch (error) {
    console.error("Blackbook unavailable", error);
    return send(res,503,{error:"Blackbook sementara tidak tersedia.",unavailable:true});
  }
}