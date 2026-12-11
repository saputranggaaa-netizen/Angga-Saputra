import { previewNirwana } from "../../preview-storage/nirwana";
import { previewEngagement } from "../../preview-storage/engagement";
import { previewTraffic } from "../../preview-storage/traffic";
// Cloudflare Pages compatibility bridge. Existing API handlers remain unchanged.
import { readDashboardSheet } from "../_lib/dashboard-sheet";
import { adaptHandler } from "../_lib/vercel-adapter";
import h0 from "../../api/access-log";
import h1 from "../../api/admin-session";
import h2 from "../../api/customer-engagement";
import h3, { resolveDashboardIdentity } from "../../api/feedback";
import h4 from "../../api/nirwana";
import h5 from "../../api/price-catalog-sheet";
import h6 from "../../api/price-catalog-upload";
import h7 from "../../api/price-center";
import h8 from "../../api/price-list-documents";
import h9 from "../../api/product-catalog";
import h10 from "../../api/samsung-promos";
import h11 from "../../api/store-traffic";
const handlers: Record<string, (req:any,res:any)=>Promise<any>> = {
  "access-log": h0,
  "admin-session": h1,
  "customer-engagement": h2,
  "feedback": h3,
  "nirwana": h4,
  "price-catalog-sheet": h5,
  "price-catalog-upload": h6,
  "price-center": h7,
  "price-list-documents": h8,
  "product-catalog": h9,
  "samsung-promos": h10,
  "store-traffic": h11,
};
function rejected(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function resolvePreviewRequestIdentity(request: Request, env: Record<string, unknown>) {
  let directory: Record<string, unknown> = {};
  try {
    const value = JSON.parse(typeof env.STAFF_DIRECTORY_JSON === "string" ? env.STAFF_DIRECTORY_JSON : "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) directory = value;
  } catch {}
  const previewHost = new URL(request.url).hostname;
  if (previewHost !== "digiplusgrandindonesia.pages.dev" && previewHost.endsWith(".digiplusgrandindonesia.pages.dev")) {
    directory = {
      ...directory,
      "99000001": { name: "TEST STAFF", role: "Staff" },
      "99000002": { name: "TEST PIC", role: "PIC" },
      "99000003": { name: "TEST ADMIN", role: "Admin" },
    };
  }
  const configuredAdminId = typeof env.PREVIEW_ADMIN_SALES_ID === "string" ? env.PREVIEW_ADMIN_SALES_ID.trim() : "22008089";
  const syntheticAdmin = Object.entries(directory).find(([, value]) =>
    !!value && typeof value === "object" && !Array.isArray(value) && (value as Record<string, unknown>).role === "Admin"
  );
  const adminId = syntheticAdmin?.[0] || configuredAdminId;
  const readName = (value: unknown): string => {
    if (typeof value === "string") return value.trim();
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const name = (value as Record<string, unknown>).name;
      return typeof name === "string" ? name.trim() : "";
    }
    return "";
  };
  const cookie = request.headers.get("Cookie") ?? "";
  const sessionIdentity = resolveDashboardIdentity({ headers: { cookie } });
  if (sessionIdentity?.role === "Admin") {
    return { id: adminId, name: readName(directory[adminId]) || sessionIdentity.name, role: "Admin" as const };
  }
  if (sessionIdentity) return sessionIdentity;

  const id = (request.headers.get("x-sales-id") || "").trim();
  if (!/^\d{4,20}$/.test(id) || id === adminId) return null;
  const entry = directory[id];
  const name = readName(entry);
  if (!name) return null;
  const directoryRole = entry && typeof entry === "object" && !Array.isArray(entry)
    ? (entry as Record<string, unknown>).role
    : undefined;
  if (directoryRole === "Admin") return null;
  const picIds = String(env.FEEDBACK_PIC_IDS || "").split(/[\s,;]+/).filter(Boolean);
  return { id, name: name.slice(0, 120), role: directoryRole === "PIC" || picIds.includes(id) ? "PIC" as const : "Staff" as const };
}

async function handleApi(context: {request:Request; env:Record<string,unknown>; params:Record<string,string|string[]>}) {
  const {request,env,params}=context;
  const endpoint=params.endpoint;
  if(typeof endpoint!=="string" || (!["dashboard-sales", "dashboard-session", "preview-data"].includes(endpoint) && !Object.hasOwn(handlers,endpoint)))
    return Response.json({error:"API not found"},{status:404,headers:{"Cache-Control":"no-store"}});
  const url = new URL(request.url);
  // This isolated branch can serve only the fingerprinted synthetic workbook.
  // The outer Basic Auth middleware and per-user session checks still apply.
  const sheet = env.DIGIPLUS_DASHBOARD_SHEET_ID;
  if (!url.hostname.endsWith(".digiplusgrandindonesia.pages.dev") || typeof sheet !== "string") {
    return rejected(503, "Sumber data uji belum terpasang pada deployment Preview.");
  }
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sheet));
  const fingerprint = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
  if (fingerprint !== "f7ec279fe2277887233be2db8c5160cf38062a766cee41f3ddbeb484271aef08") {
    return rejected(503, "Sumber data deployment tidak cocok dengan spreadsheet uji.");
  }
  const { method } = request;
  const read = method === "GET" || method === "HEAD";
  if (!read && request.headers.get("Origin") !== url.origin) {
    return rejected(403, "Asal permintaan tidak diizinkan.");
  }

  // Only the plain session endpoint may run without a session. Its
  // query-driven operations access data and must pass the checks below.
  if (endpoint === "admin-session" && !url.search) {
    return adaptHandler(request, h1);
  }

  if (endpoint === "access-log" && method === "POST") {
    const body = await request.clone().json().catch(() => null) as { action?: unknown } | null;
    if (body?.action === "staff-profile") return adaptHandler(request, h0);
  }
  if (endpoint === "feedback" && method === "POST" && !url.search) {
    const body = await request.clone().json().catch(() => null) as { action?: unknown } | null;
    if (body?.action === "login" || body?.action === "logout") return adaptHandler(request, h3);
  }

  const identity = resolvePreviewRequestIdentity(request, env);
  if (!identity) return rejected(401, "Sesi staff diperlukan.");
  if (!identity) return rejected(401, "Sesi staff diperlukan.");
  if (endpoint === "dashboard-session") {
    if (method !== "GET") return rejected(405, "Metode tidak diizinkan.");
    return Response.json({ identity }, { headers: { "Cache-Control": "no-store" } });
  }
  if (endpoint === "dashboard-sales") {
    return readDashboardSheet(request, env, identity);
  }
  if (endpoint === "preview-data") {
    if (method !== "GET") return rejected(405, "Metode tidak diizinkan.");
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") return rejected(503, "Database Preview belum terhubung.");
    const collection = url.searchParams.get("collection");
    if (url.searchParams.size !== 1 || !["sales", "targets", "soh", "incentive", "access-log"].includes(collection || "")) return rejected(400, "Koleksi Preview tidak dikenal.");
    if (collection === "access-log" && identity.role !== "Admin") return rejected(403, "Access Log hanya untuk Admin.");
    const scoped = identity.role === "Staff" && collection !== "soh" && collection !== "access-log";
    const staffClause = scoped ? " WHERE salesId = ?" : "";
    const table = collection === "sales" ? "preview_sales" : collection === "targets" ? "preview_targets" : collection === "soh" ? "preview_soh" : collection === "incentive" ? "preview_incentive" : "preview_access_log";
    const sql = collection === "access-log" ? "SELECT * FROM preview_access_log ORDER BY createdAt DESC" : "SELECT * FROM " + table + staffClause + (collection === "soh" ? " ORDER BY product" : collection === "sales" ? " ORDER BY txnDate, id" : " ORDER BY id");
    const result = scoped ? await database.prepare(sql).bind(identity.id).all() : await database.prepare(sql).all();
    return Response.json({ rows: result.results }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (endpoint === "price-catalog-sheet") {
    if (method !== "GET") return rejected(405, "Metode tidak diizinkan.");
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") return rejected(503, "Database Preview belum terhubung.");
    const { results } = await database.prepare("SELECT sku, product, brand, stockQty, location, updatedAt FROM preview_soh ORDER BY product").all<any>();
    const products = results.map(row => ({ barcodes: [], stock: Number(row.stockQty), source: "Synthetic Preview", brand: row.brand, article: row.sku, name: row.product, category: row.brand, normal: null, installment12: null, installment24: null, repriced: null, price: null, promo: "", bundling: null, cashBundling: null, location: row.location, updatedAt: row.updatedAt }));
    return Response.json({ products, stockProducts: products, updatedAt: new Date().toISOString() }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (endpoint === "price-catalog-upload") {
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") return rejected(503, "Database Preview belum terhubung.");
    if (url.searchParams.get("inventory") !== "1") return Response.json({ history: [], warning: "Upload spreadsheet dinonaktifkan di Preview." }, { headers: { "Cache-Control": "private, no-store" } });
    if (method === "GET") {
      const { results } = await database.prepare("SELECT kind, article, value FROM preview_inventory_settings ORDER BY kind, article").all<any>();
      const mapping:Record<string,string>={}, incoming:Record<string,number>={};
      for (const row of results) if (row.kind === "mapping") mapping[row.article] = row.value; else incoming[row.article] = Number(row.value) || 0;
      return Response.json({ mapping, incoming }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (method !== "POST") return rejected(405, "Metode tidak diizinkan.");
    if (identity.role !== "Admin") return rejected(403, "Perubahan SOH hanya untuk Admin Preview.");
    const body = await request.json().catch(() => null) as { kind?: unknown; article?: unknown; value?: unknown } | null;
    if (!body || (body.kind !== "mapping" && body.kind !== "incoming") || typeof body.article !== "string" || !body.article.trim() || body.article.length > 120) return rejected(400, "Input inventory tidak valid.");
    if (body.value === null) {
      await database.prepare("DELETE FROM preview_inventory_settings WHERE kind = ? AND article = ?").bind(body.kind, body.article).run();
    } else {
      const value = body.kind === "incoming" ? Number(body.value) : String(body.value || "");
      if ((body.kind === "incoming" && (!Number.isSafeInteger(value) || Number(value) < 0)) || (body.kind === "mapping" && (!value || value.length > 120))) return rejected(400, "Nilai inventory tidak valid.");
      await database.prepare("INSERT INTO preview_inventory_settings (kind, article, value, updatedAt, updatedBy) VALUES (?, ?, ?, ?, ?) ON CONFLICT(kind, article) DO UPDATE SET value=excluded.value, updatedAt=excluded.updatedAt, updatedBy=excluded.updatedBy").bind(body.kind, body.article, String(value), new Date().toISOString(), identity.id).run();
    }
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }

  if (endpoint === "product-catalog") {
    if (method !== "GET") return rejected(403, "Upload katalog dinonaktifkan di Preview.");
    return Response.json({ files: [] }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (endpoint === "samsung-promos") {
    if (method !== "GET") return rejected(403, "Publikasi promo dinonaktifkan di Preview.");
    return Response.json({ promos: [] }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (endpoint === "access-log") {
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") return rejected(503, "Database Preview belum terhubung.");
    if (method === "GET") {
      if (identity.role !== "Admin") return rejected(403, "Access Log hanya untuk Admin.");
      const { results } = await database.prepare("SELECT * FROM preview_access_log ORDER BY createdAt DESC LIMIT 500").all();
      return Response.json({ rows: results }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (method !== "POST") return rejected(405, "Metode tidak diizinkan.");
    const body = await request.json().catch(() => null) as { salesId?: unknown; salesName?: unknown } | null;
    if (!body || body.salesId !== identity.id) return rejected(403, "Akun hanya dapat mencatat Access Log milik sendiri.");
    const id = crypto.randomUUID(), createdAt = new Date().toISOString();
    const device = (request.headers.get("User-Agent") || "unknown").slice(0, 250);
    await database.prepare("INSERT INTO preview_access_log (id, salesId, salesName, action, device, createdAt) VALUES (?, ?, ?, 'login', ?, ?)").bind(id, identity.id, identity.name, device, createdAt).run();
    return Response.json({ ok: true, id, createdAt }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }

  if (endpoint === "store-traffic" || endpoint === "customer-engagement" || endpoint === "nirwana") {
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") {
      return rejected(503, "Database operasional khusus Preview belum terhubung.");
    }
    // Admin identity is available only through the original signed session cookie.
    const allowCorrection = identity.role === "Admin";
    try {
      if (endpoint === "store-traffic") {
        return await previewTraffic(request, database, identity, allowCorrection);
      }
      const directory = typeof env.STAFF_DIRECTORY_JSON === "string"
        ? JSON.parse(env.STAFF_DIRECTORY_JSON) as Record<string, unknown>
        : {};
      const findStaff = (id: string) => {
        const record = directory && Object.hasOwn(directory, id) ? directory[id] : undefined;
        const name = typeof record === "string"
          ? record
          : record && typeof record === "object" && !Array.isArray(record)
            ? (record as Record<string, unknown>).name
            : undefined;
        return typeof name === "string" && name.trim() ? name.trim().slice(0, 120) : undefined;
      };
      if (endpoint === "nirwana") {
        return await previewNirwana(request, database, identity, findStaff);
      }
      return await previewEngagement(request, database, identity, findStaff, allowCorrection);
    } catch {
      return rejected(503, "Penyimpanan operasional Preview belum siap.");
    }
  }
  if (endpoint === "feedback") {
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") return rejected(503, "Database Preview belum terhubung.");
    const respond = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
    const publicIdentity = identity ? { salesId: identity.id, name: identity.name, role: identity.role, canDelete: identity.role === "Admin" || identity.role === "PIC" } : null;
    if (method === "GET") {
      const { results } = await database.prepare("SELECT id, salesId, salesName, text, createdAt, updatedAt FROM preview_feedback ORDER BY createdAt DESC").all<any>();
      return respond({ feedbacks: results.map(row => ({ ...row, initials: String(row.salesName || "Test").split(/\s+/).slice(0,2).map((part:string)=>part[0]||"").join("").toUpperCase(), canEdit: row.salesId === identity?.id, canDelete: identity?.role === "Admin" || identity?.role === "PIC" })), identity: publicIdentity });
    }
    if (!identity) return rejected(401, "Sesi staff diperlukan.");
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body) return respond({ error: "Input feedback tidak valid." }, 400);
    if (method === "POST") {
      const value = typeof body.text === "string" ? body.text.trim() : "";
      if (value.length < 5 || value.length > 1500) return respond({ error: "Feedback harus 5–1500 karakter." }, 400);
      const id = crypto.randomUUID(), createdAt = new Date().toISOString();
      await database.prepare("INSERT INTO preview_feedback (id, salesId, salesName, text, createdAt) VALUES (?, ?, ?, ?, ?)").bind(id, identity.id, identity.name, value, createdAt).run();
      return respond({ ok: true, feedback: { id, salesId: identity.id, salesName: identity.name, text: value, createdAt, updatedAt: "", canEdit: true, canDelete: identity.role !== "Staff" } }, 201);
    }
    if (method === "PATCH") {
      const id = typeof body.id === "string" ? body.id : "", value = typeof body.text === "string" ? body.text.trim() : "";
      if (!/^[a-f0-9-]{36}$/i.test(id) || value.length < 5 || value.length > 1500) return respond({ error: "Input feedback tidak valid." }, 400);
      const found = await database.prepare("SELECT salesId, updatedAt FROM preview_feedback WHERE id = ?").bind(id).all<any>();
      const row = found.results[0];
      if (!row) return respond({ error: "Feedback tidak ditemukan." }, 404);
      if (row.salesId !== identity.id) return respond({ error: "Anda hanya dapat mengedit feedback sendiri." }, 403);
      if (String(body.updatedAt || "") !== String(row.updatedAt || "")) return respond({ error: "Feedback berubah. Muat ulang sebelum mengedit." }, 409);
      const updatedAt = new Date().toISOString();
      await database.prepare("UPDATE preview_feedback SET text = ?, updatedAt = ? WHERE id = ? AND salesId = ?").bind(value, updatedAt, id, identity.id).run();
      return respond({ ok: true, feedback: { id, salesId: identity.id, salesName: identity.name, text: value, updatedAt, canEdit: true, canDelete: identity.role !== "Staff" } });
    }
    if (method === "DELETE") {
      if (identity.role !== "Admin" && identity.role !== "PIC") return respond({ error: "Hanya Admin atau PIC yang dapat menghapus feedback." }, 403);
      const id = typeof body.id === "string" ? body.id : "";
      if (!/^[a-f0-9-]{36}$/i.test(id)) return respond({ error: "ID feedback tidak valid." }, 400);
      const deleted = await database.prepare("DELETE FROM preview_feedback WHERE id = ?").bind(id).run();
      return deleted.meta.changes === 1 ? respond({ ok: true, id }) : respond({ error: "Feedback tidak ditemukan." }, 404);
    }
    return respond({ error: "Metode tidak diizinkan." }, 405);
  }

  // This branch is for isolated Cloudflare testing. Legacy endpoints may use live stores.
  return rejected(403, "Fitur ini belum tersedia di lingkungan uji.");
}


export async function onRequest(context: {request:Request; env:Record<string,unknown>; params:Record<string,string|string[]>}): Promise<Response> {
  try {
    return await handleApi(context);
  } catch (error) {
    const endpoint = typeof context.params.endpoint === "string" ? context.params.endpoint : "unknown";
    const detail = error instanceof Error ? error.message : String(error);
    console.error("Unhandled Preview API error", { endpoint, method: context.request.method, detail });
    return Response.json({ error: "Terjadi kesalahan pada API Preview.", code: "PREVIEW_API_INTERNAL_ERROR" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
