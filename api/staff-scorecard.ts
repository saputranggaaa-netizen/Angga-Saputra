import { resolveOperationsDb } from "../functions/_lib/operations-db";
import { randomUUID } from "node:crypto";

const DEFAULTS = {
  weights: { salesAchievement: 40, appleDevices: 15, androidDevices: 15, cx: 5, googleReview: 5, mapclub: 5, appleWatchTryOn: 5, workDiscipline: 10 },
  targets: { appleUnits: 30, androidUnits: 30, cxRate: 0.20, googleReviewRate: 0.10, mapclubRate: 0.20, appleWatchTryOnRate: 0.10 },
};
const TABLE = "preview_scorecard_settings";
const send = (res: any, status: number, data: any) => res.status(status).json(data);
const nextMonth = (period: string) => { const d = new Date(period + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + 1); return d.toISOString().slice(0, 10); };
function validSettings(s: any) {
  if (!s || typeof s !== "object" || !s.weights || !s.targets) return false;
  const weights = Object.keys(DEFAULTS.weights).map(k => s.weights[k]);
  const targets = Object.keys(DEFAULTS.targets).map(k => s.targets[k]);
  return weights.every(v => Number.isFinite(v) && v >= 0 && v <= 100) &&
    weights.reduce((a, b) => a + b, 0) === 100 &&
    targets.every(v => Number.isFinite(v) && v > 0 && v <= 10000) &&
    s.targets.cxRate <= 1 && s.targets.googleReviewRate <= 1 &&
    s.targets.mapclubRate <= 1 && s.targets.appleWatchTryOnRate <= 1;
}
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "private, no-store");
  const env = req.env || {};
  if (env.DIGIPLUS_PRODUCTION_ENABLED === "true") return send(res, 503, { error: "Staff Scorecard belum diaktifkan di Production.", maintenance: true });
  if (env.STAFF_SCORECARD !== "true") return send(res, 503, { error: "Staff Scorecard sedang Maintenance.", maintenance: true, feature: "STAFF_SCORECARD" });
  const db = resolveOperationsDb(env);
  if (!db || typeof db.prepare !== "function") return send(res, 503, { error: "Database Preview Scorecard belum tersedia.", maintenance: true });
  try {
    await db.prepare("CREATE TABLE IF NOT EXISTS " + TABLE + " (id TEXT PRIMARY KEY, settingsJson TEXT NOT NULL, updatedAt TEXT NOT NULL, updatedBy TEXT NOT NULL)").run();
    const identity = req.identity || null;
    if (req.method === "GET") {
      const period = new URL(req.url, "https://qf01.invalid").searchParams.get("period") || "";
      if (!/^\d{4}-\d{2}$/.test(period)) return send(res, 400, { error: "Periode harus YYYY-MM." });
      const from = period + "-01", to = nextMonth(period);
      const hasTryOn=(await db.prepare("PRAGMA table_info(preview_nirwana)").all()).results.some((f:any)=>f.name==="tryOn");
      const [sales, targets, engagement, nirwana, settingsRows] = await Promise.all([
        db.prepare("SELECT salesId,salesName,invoiceNo,brand,lob,subLob,product,qty,amount,txnDate FROM preview_sales WHERE txnDate>=? AND txnDate<? ORDER BY txnDate").bind(from, to).all(),
        db.prepare("SELECT salesId,targetAmount,targetQty FROM preview_targets WHERE period=?").bind(period).all(),
        db.prepare("SELECT salesId,salesName,category,qty,date FROM preview_engagement WHERE date>=? AND date<? AND status='Active'").bind(from, to).all(),
        db.prepare("SELECT salesId,salesName,date,features,status"+(hasTryOn?",tryOn":"")+" FROM preview_nirwana WHERE date>=? AND date<?").bind(from, to).all(),
        db.prepare("SELECT settingsJson,updatedAt FROM " + TABLE + " ORDER BY updatedAt DESC LIMIT 1").all(),
      ]);
      let blackbook: any[] = [], disciplineAvailable = false;
      if (env.BLACKBOOK==="true") try {
        await db.prepare("SELECT id FROM preview_blackbook LIMIT 0").all();
        const rows = await db.prepare("SELECT salesId,category,incidentDate,verified,penaltyPoints FROM preview_blackbook WHERE verified=1 AND resolutionStatus <> 'Cancelled' AND incidentDate>=? AND incidentDate<?").bind(from, to).all();
        blackbook = rows.results || [];
        disciplineAvailable = true;
      } catch {}
      const disciplineTotals: Record<string, number> = {};
      for (const row of blackbook) disciplineTotals[String(row.salesId)] = (disciplineTotals[String(row.salesId)] || 0) + Math.min(10, Number(row.penaltyPoints) || 0);
      let settings: any = DEFAULTS;
      const raw = settingsRows.results?.[0]?.settingsJson;
      if (raw) { try { const parsed = JSON.parse(String(raw)); if (validSettings(parsed)) settings = parsed; } catch {} }
      return send(res, 200, {
        period, settings, settingsUpdatedAt: settingsRows.results?.[0]?.updatedAt || null,
        sales: sales.results || [], targets: targets.results || [], engagement: engagement.results || [],
        nirwana: nirwana.results || [],
        sources: { sales: true, targets: true, engagement: true, nirwana: true, tryOn: hasTryOn, workDiscipline: disciplineAvailable, databaseClassification: true },
        disciplineTotals,
        readOnlySources: ["preview_sales", "preview_targets", "preview_engagement", "preview_nirwana"],
      });
    }
    if (req.method === "POST") {
      if (identity?.role !== "Admin") return send(res, 403, { error: "Scorecard Settings hanya dapat diedit Store Leader/Admin." });
      const body = req.body || {};
      if (body.action !== "save-settings" || !validSettings(body.settings)) return send(res, 400, { error: "Pengaturan tidak valid. Total bobot harus tepat 100%." });
      const id = randomUUID(), now = new Date().toISOString();
      await db.prepare("INSERT INTO " + TABLE + " (id,settingsJson,updatedAt,updatedBy) VALUES (?,?,?,?)").bind(id, JSON.stringify(body.settings), now, String(identity.id)).run();
      return send(res, 201, { ok: true, settings: body.settings, updatedAt: now });
    }
    return send(res, 405, { error: "Metode tidak diizinkan." });
  } catch (error) {
    console.error("Staff scorecard unavailable", error);
    return send(res, 503, { error: "Staff Scorecard sementara tidak tersedia.", unavailable: true });
  }
}
