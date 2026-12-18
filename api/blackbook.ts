import { resolveOperationsDb } from "../functions/_lib/operations-db";
import { randomUUID } from "node:crypto";
import { canManageBlackbook } from "../src/lib/blackbookPolicy";

const send = (res: any, status: number, data: any) => res.status(status).json(data);

const penalties: Record<string, number> = { Minor: 2, Moderate: 5, Major: 10 };
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "private, no-store");
  const env = req.env || {};
  if (env.BLACKBOOK !== "true") return send(res, 503, { error: "Blackbook sedang Maintenance.", maintenance: true, feature: "BLACKBOOK" });
  const db = resolveOperationsDb(env), identity = req.identity || null;
  if (!db || typeof db.prepare !== "function") return send(res, 503, { error: "Database Preview Blackbook belum tersedia.", maintenance: true });
  if (!canManageBlackbook(identity?.role)) return send(res, 403, { error: "Blackbook hanya dapat dilihat Store Leader/Admin." });
  try {
    await Promise.all([
      db.prepare("SELECT id,salesId,salesName,category,incidentDate,description,evidence,clarification,coaching,resolutionStatus,verified,penaltyPoints,createdAt,createdBy,updatedAt,updatedBy FROM preview_blackbook LIMIT 0").all(),
      db.prepare("SELECT id,blackbookId,action,details,actorId,actorName,createdAt FROM preview_blackbook_audit LIMIT 0").all(),
    ]);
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
    const verify = body.action === "verify", remove = body.action === "delete";
    if (!verify && !remove && body.action !== "update") return send(res,400,{error:"Aksi tidak dikenal."});
    if ((!remove && current.resolutionStatus==="Cancelled") || current.updatedAt!==body.updatedAt ||
        (verify && (current.verified || current.resolutionStatus==="Draft"))) {
      return send(res,409,{error:"Status berubah. Muat ulang catatan."});
    }
    if (remove) {
      const deletion = db.prepare("DELETE FROM preview_blackbook WHERE id=? AND updatedAt=?").bind(id,current.updatedAt);
      const log = db.prepare("INSERT INTO preview_blackbook_audit (id,blackbookId,action,details,actorId,actorName,createdAt) SELECT ?,?,?,?,?,?,? WHERE changes()=1")
        .bind(randomUUID(),id,"deleted","{}",String(identity.id),String(identity.name),now);
      const [result] = await db.batch([deletion,log]);
      if (!result.meta.changes) return send(res,409,{error:"Catatan berubah. Muat ulang sebelum menghapus."});
      return send(res,200,{ok:true,deleted:true});
    }
    const status = verify ? "Verified" : String(body.resolutionStatus || current.resolutionStatus);
    const allowed = current.verified ? ["Verified","Resolved","Cancelled"] : ["Draft","Pending Verification","Cancelled"];
    if (!verify && !allowed.includes(status)) return send(res,400,{error:"Status tidak valid."});
    const salesId=String(body.salesId??current.salesId).trim(), salesName=String(body.salesName??current.salesName).trim();
    const category=String(body.category??current.category), incidentDate=String(body.incidentDate??current.incidentDate);
    const description=String(body.description??current.description).trim();
    if (!/^\d{4,20}$/.test(salesId)||!salesName||!Object.hasOwn(penalties,category)||! /^\d{4}-\d{2}-\d{2}$/.test(incidentDate)||description.length<5||description.length>1200)
      return send(res,400,{error:"Data catatan belum lengkap atau tidak valid."});
    const verified = status!=="Cancelled" && (verify || !!current.verified);
    const points = verified ? penalties[category] : 0;
    const evidence=String(body.evidence??current.evidence).slice(0,1000);
    const clarification=String(body.clarification??current.clarification).slice(0,1000);
    const coaching=String(body.coaching??current.coaching).slice(0,1000);
    const update=db.prepare("UPDATE preview_blackbook SET salesId=?,salesName=?,category=?,incidentDate=?,description=?,verified=?,penaltyPoints=?,evidence=?,clarification=?,coaching=?,resolutionStatus=?,updatedAt=?,updatedBy=? WHERE id=? AND updatedAt=?")
      .bind(salesId,salesName,category,incidentDate,description,Number(verified),points,evidence,clarification,coaching,status,now,String(identity.id),id,current.updatedAt);
    const log=db.prepare("INSERT INTO preview_blackbook_audit (id,blackbookId,action,details,actorId,actorName,createdAt) SELECT ?,?,?,?,?,?,? WHERE changes()=1")
      .bind(randomUUID(),id,verify?"verified":"updated",JSON.stringify({points,status,previous:current.resolutionStatus,category,incidentDate}),String(identity.id),String(identity.name),now);
    const [result]=await db.batch([update,log]);
    if (!result.meta.changes) return send(res,409,{error:"Muat ulang sebelum mengedit."});
    return send(res,200,{ok:true,verified,penaltyPoints:points});
  } catch (error) {
    console.error("Blackbook unavailable", error);
    return send(res,503,{error:"Blackbook sementara tidak tersedia.",unavailable:true});
  }
}