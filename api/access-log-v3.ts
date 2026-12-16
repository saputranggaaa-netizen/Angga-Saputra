import { resolveOperationsDb } from "../functions/_lib/operations-db";
const TABLE = "preview_access_log_v3";
const validEvent = new Set(["login-success", "login-failure", "page-open", "heartbeat", "session-end"]);
const clean = (value: unknown, max = 120) => String(value ?? "").trim().slice(0, max);

function classifyDevice(userAgent: string) {
  const mobile = /iphone|ipad|ipod|android|mobile/i.test(userAgent);
  const browser = /Edg\//.test(userAgent) ? "Edge"
    : /(Firefox|FxiOS)\//.test(userAgent) ? "Firefox"
    : /(Chrome|CriOS)\//.test(userAgent) ? "Chrome"
    : /Safari\//.test(userAgent) ? "Safari"
    : "Other";
  return { deviceType: mobile ? "Mobile" : "Desktop", browser };
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  const env = req.env || {};
  if (env.DIGIPLUS_PRODUCTION_ENABLED === "true") {
    return res.status(503).json({ error: "Access Log V3 belum dikonfigurasi untuk Production.", maintenance: true });
  }
  if (env.ACCESS_LOG_V3 !== "true") {
    return res.status(503).json({ error: "Access Log V3 sedang Maintenance.", maintenance: true, feature: "ACCESS_LOG_V3" });
  }
  const db = resolveOperationsDb(env);
  if (!db || typeof db.prepare !== "function") {
    return res.status(503).json({ error: "Penyimpanan Access Log V3 belum tersedia.", maintenance: true });
  }
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "Metode tidak diizinkan." });

  try {
    await db.prepare(`CREATE TABLE IF NOT EXISTS ${TABLE} (
      id TEXT PRIMARY KEY,
      salesId TEXT NOT NULL,
      salesName TEXT,
      event TEXT NOT NULL,
      deviceId TEXT NOT NULL,
      deviceType TEXT NOT NULL,
      browser TEXT NOT NULL,
      page TEXT,
      createdAt TEXT NOT NULL
    )`).run();

    if (req.method === "GET") {
      if (req.identity?.role !== "Admin") return res.status(403).json({ error: "Access Log hanya untuk Admin." });
      const query = new URL(req.url, "https://qf01.invalid").searchParams;
      const where: string[] = [];
      const values: unknown[] = [];
      const from = query.get("from") || "";
      const to = query.get("to") || "";
      const account = query.get("account") || "";
      const device = query.get("device") || "";
      const activity = query.get("activity") || "";
      const validDate = (day: string) => !day || (/^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day);
      if (!validDate(from) || !validDate(to) || (from && to && from > to) ||
          (account && !/^(?:\d{4,20}|UNKNOWN)$/.test(account)) ||
          (device && !/^[a-f0-9-]{36}$/i.test(device)) || (activity && !validEvent.has(activity))) {
        return res.status(400).json({error:"Periksa tanggal, akun, Device ID, dan aktivitas."});
      }
      if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) { where.push("createdAt >= ?"); values.push(new Date(from + "T00:00:00+07:00").toISOString()); }
      if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
        const next = new Date(to + "T00:00:00+07:00");
        if (Number.isFinite(next.valueOf())) { next.setUTCDate(next.getUTCDate() + 1); where.push("createdAt < ?"); values.push(next.toISOString()); }
      }
      if (account) { where.push("salesId = ?"); values.push(account.slice(0, 20)); }
      if (device) { where.push("deviceId = ?"); values.push(device.slice(0, 80)); }
      if (activity && validEvent.has(activity)) { where.push("event = ?"); values.push(activity); }
      const sql = "SELECT id, salesId, salesName, event, deviceId, deviceType, browser, page, createdAt FROM " + TABLE +
        (where.length ? " WHERE " + where.join(" AND ") : "") + " ORDER BY createdAt DESC LIMIT 1500";
      const rankingSql = `SELECT salesId, MAX(salesName) AS salesName,
        SUM(event='login-success') AS logins,
        MAX(CASE WHEN event='login-success' THEN createdAt END) AS lastLogin,
        MAX(createdAt) AS lastActivity,
        COUNT(DISTINCT CASE WHEN event='heartbeat' THEN substr(createdAt,1,16) END) AS activeMinutes
        FROM ${TABLE} WHERE event!='login-failure'${where.length ? " AND "+where.join(" AND ") : ""}
        GROUP BY salesId ORDER BY activeMinutes DESC, logins DESC, lastActivity DESC`;
      const [result, grouped, active, ranking] = await Promise.all([
        db.prepare(sql).bind(...values).all(),
        db.prepare("SELECT event, COUNT(*) AS count FROM " + TABLE + (where.length ? " WHERE " + where.join(" AND ") : "") + " GROUP BY event").bind(...values).all(),
        db.prepare("SELECT COUNT(DISTINCT current.salesId) AS count FROM " + TABLE + " current WHERE current.event IN ('login-success', 'heartbeat', 'page-open') AND current.createdAt >= ? AND NOT EXISTS (SELECT 1 FROM " + TABLE + " ended WHERE ended.deviceId = current.deviceId AND ended.salesId = current.salesId AND ended.event = 'session-end' AND ended.createdAt >= current.createdAt)").bind(new Date(Date.now() - 15 * 60 * 1000).toISOString()).all(),
        db.prepare(rankingSql).bind(...values).all(),
      ]);
      const counts = Object.fromEntries((grouped.results || []).map((item: any) => [String(item.event), Number(item.count) || 0]));
      return res.status(200).json({
        rows: result.results || [], ranking: ranking.results || [],
        stats: { loginSuccess: counts["login-success"] || 0, loginFailure: counts["login-failure"] || 0, pageOpens: counts["page-open"] || 0, activeAccounts: Number((active.results?.[0] as any)?.count) || 0 },
        truncated: (result.results || []).length >= 1500,
        readAt: new Date().toISOString(), timeZone: "Asia/Jakarta",
      });
    }

    const body = req.body || {};
    const event = clean(body.event, 32);
    if (!validEvent.has(event)) return res.status(400).json({ error: "Aktivitas tidak dikenal." });
    const isFailure = event === "login-failure";
    const identity = req.identity;
    if (!isFailure && !identity) return res.status(401).json({ error: "Sesi Staff diperlukan." });

    const salesId = isFailure
      ? (/^\d{4,20}$/.test(clean(body.salesId, 20)) ? clean(body.salesId, 20) : "UNKNOWN")
      : String(identity.id);
    if (!isFailure && body.salesId && String(body.salesId) !== salesId) {
      return res.status(403).json({ error: "Aktivitas hanya dapat dicatat untuk akun yang sedang login." });
    }
    const userAgent = clean(req.headers?.["user-agent"], 500);
    const { deviceType, browser } = classifyDevice(userAgent);
    const deviceId = clean(body.deviceId, 80);
    if (!/^[a-f0-9-]{36}$/i.test(deviceId)) return res.status(400).json({ error: "Device ID tidak valid." });
    const page = event === "page-open" && /^[a-z0-9_-]{1,60}$/i.test(clean(body.page, 60)) ? clean(body.page, 60) : null;
    if (event === "page-open" && !page) return res.status(400).json({ error: "Kode halaman tidak valid." });

    const createdAt = new Date().toISOString();
    const id = crypto.randomUUID();
    await db.prepare(
      "INSERT INTO " + TABLE + " (id, salesId, salesName, event, deviceId, deviceType, browser, page, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, salesId, isFailure ? null : clean(identity.name), event, deviceId, deviceType, browser, page, createdAt).run();
    return res.status(202).json({ ok: true });
  } catch (error) {
    console.error("Access Log V3 unavailable");
    return res.status(503).json({ error: "Access Log V3 sementara tidak tersedia.", unavailable: true });
  }
}
