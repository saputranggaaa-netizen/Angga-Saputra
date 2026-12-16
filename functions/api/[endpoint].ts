import { parseMaster } from "../../src/lib/masterDirectory";
import { timingSafeEqual } from "node:crypto";
import { previewNirwana } from "../../preview-storage/nirwana";
import { previewEngagement } from "../../preview-storage/engagement";
import { previewTraffic } from "../../preview-storage/traffic";
// Cloudflare Pages compatibility bridge. Existing API handlers remain unchanged.
import { readDashboardSheet } from "../_lib/dashboard-sheet";
import { adaptHandler } from "../_lib/vercel-adapter";
import { readGoogleSheetsBatch } from "../_lib/google-readonly";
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
import h12 from "../../api/bnpl-manual-input";
import h13 from "../../api/access-log-v3";
import h14 from "../../api/staff-scorecard";
import h15 from "../../api/blackbook";
import h16 from "../../api/smart-issue-monitor";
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
  "bnpl-manual-input": h12,
  "access-log-v3": h13,
  "staff-scorecard": h14,
  "blackbook": h15,
  "smart-issue-monitor": h16,
};

const SERVER_FEATURE_FLAGS = [
  "BNPL_MANUAL_INPUT", "TEAM_FEEDBACK_V2", "ACCESS_LOG_V3",
  "STAFF_SCORECARD", "BLACKBOOK", "SMART_SPEC_CARD", "SMART_ISSUE_MONITOR",
] as const;
function serverFeatureFlags(env: Record<string, unknown>) {
  return Object.fromEntries(SERVER_FEATURE_FLAGS.map((name) => [name, env[name] === "true"]));
}
function rejected(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

const PREVIEW_DIRECTORY_MAX_AGE_MS = 24 * 60 * 60 * 1000;
function readPreviewDirectory(env: Record<string, unknown>): Record<string, unknown> {
  try {
    const raw = typeof env.STAFF_DIRECTORY_JSON === "string" ? env.STAFF_DIRECTORY_JSON : "";
    const snapshot = JSON.parse(raw) as Record<string, unknown>;
    if (!snapshot || Array.isArray(snapshot) || snapshot.version !== 1 ||
        typeof snapshot.generatedAt !== "string" || typeof snapshot.expiresAt !== "string" ||
        !snapshot.entries || typeof snapshot.entries !== "object" || Array.isArray(snapshot.entries)) return {};
    const generatedAt = Date.parse(snapshot.generatedAt), expiresAt = Date.parse(snapshot.expiresAt);
    const now = Date.now();
    if (!Number.isFinite(generatedAt) || !Number.isFinite(expiresAt) ||
        generatedAt > now + 5 * 60_000 || expiresAt <= now ||
        expiresAt <= generatedAt || expiresAt - generatedAt > PREVIEW_DIRECTORY_MAX_AGE_MS) return {};
    const revoked = new Set(Array.isArray(snapshot.revokedIds)
      ? snapshot.revokedIds.filter((id): id is string => typeof id === "string") : []);
    const directory: Record<string, unknown> = {};
    for (const [id, value] of Object.entries(snapshot.entries as Record<string, unknown>)) {
      if (!/^[0-9]{4,20}$/.test(id) || revoked.has(id) || !value ||
          typeof value !== "object" || Array.isArray(value)) continue;
      const entry = value as Record<string, unknown>;
      const name = typeof entry.name === "string" ? entry.name.trim() : "";
      if (!name || (entry.role !== "Staff" && entry.role !== "PIC")) continue;
      directory[id] = { name: name.slice(0, 120), role: entry.role };
    }
    return directory;
  } catch { return {}; }
}
function previewAdminId(_directory: Record<string, unknown>, env: Record<string, unknown>): string {
  const configured = typeof env.PREVIEW_ADMIN_SALES_ID === "string" ? env.PREVIEW_ADMIN_SALES_ID.trim() : "";
  return configured || "22008089";
}
function previewStaffName(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const name = (value as Record<string, unknown>).name;
    return typeof name === "string" ? name.trim() : "";
  }
  return "";
}

const QF01_PREVIEW_DIRECTORY_SOURCE = "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
async function readActivePreviewDirectory(env: Record<string, unknown>): Promise<Record<string, unknown>> {
  const [rows] = await readGoogleSheetsBatch(env, QF01_PREVIEW_DIRECTORY_SOURCE, ["'Master'!V23:X"], "FORMATTED_VALUE");
  return parseMaster(rows, previewAdminId({}, env), String(env.FEEDBACK_PIC_IDS || "").split(/[ ,;]+/).filter(Boolean));
}
function previewStaffRole(id: string, entry: unknown, env: Record<string, unknown>): "Staff" | "PIC" | null {
  const role = entry && typeof entry === "object" && !Array.isArray(entry)
    ? (entry as Record<string, unknown>).role : undefined;
  if (role === "Admin") return null;
  const picIds = String(env.FEEDBACK_PIC_IDS || "").split(/[ ,;]+/).filter(Boolean);
  return role === "PIC" || picIds.includes(id) ? "PIC" : "Staff";
}
function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
function base64UrlDecode(value: string): Uint8Array | null {
  try {
    const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
    const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
    return Uint8Array.from(binary, char => char.charCodeAt(0));
  } catch { return null; }
}
async function hmacSignature(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return base64UrlEncode(new Uint8Array(signature));
}
function previewStaffSessionSecret(env: Record<string, unknown>): string {
  const secret = typeof env.DIGIPLUS_PREVIEW_STAFF_SESSION_SECRET === "string"
    ? env.DIGIPLUS_PREVIEW_STAFF_SESSION_SECRET : "";
  return secret.length >= 32 ? secret : "";
}
async function verifyStaffSession(request: Request, env: Record<string, unknown>, directory: Record<string, unknown>, adminId: string) {
  const secret = previewStaffSessionSecret(env);
  if (secret.length < 20) return null;
  const cookieHeader = request.headers.get("Cookie") ?? "";
  const raw = cookieHeader.split(";").map(x => x.trim()).find(x => x.startsWith("digiplus_preview_staff_session="))?.slice("digiplus_preview_staff_session=".length) || "";
  const [payload, signature, ...extra] = raw.split(".");
  if (!payload || !signature || extra.length) return null;
  const sig = base64UrlDecode(signature);
  if (!sig) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("HMAC", key, Uint8Array.from(sig).buffer as ArrayBuffer, new TextEncoder().encode(payload))) return null;
  try {
    const bytes = base64UrlDecode(payload);
    if (!bytes) return null;
    const session = JSON.parse(new TextDecoder().decode(bytes));
    const id = typeof session.id === "string" ? session.id : "";
    if (session.kind !== "preview-staff-v1" || typeof session.exp !== "number" || session.exp <= Date.now() || !/^[0-9]{4,20}$/.test(id) || id === adminId) return null;
    const entry = directory[id];
    const name = previewStaffName(entry);
    const role = previewStaffRole(id, entry, env);
    return name && role ? { id, name: name.slice(0, 120), role } : null;
  } catch { return null; }
}
async function resolvePreviewRequestIdentity(request: Request, env: Record<string, unknown>) {
  const configuredDirectory = readPreviewDirectory(env);
  const adminId = previewAdminId(configuredDirectory, env);
  const cookie = request.headers.get("Cookie") ?? "";
  const sessionIdentity = resolveDashboardIdentity({ headers: { cookie }, env });
  if (sessionIdentity?.role === "Admin") {
    return { id: adminId, name: previewStaffName(configuredDirectory[adminId]) || sessionIdentity.name, role: "Admin" as const };
  }
  if (sessionIdentity) return sessionIdentity;
  const directory = await readActivePreviewDirectory(env);
  return verifyStaffSession(request, env, directory, adminId);
}
async function verifyPreviewStaffPassword(password: string, verifier: string): Promise<boolean> {
  const [version, roundsText, saltText, hashText, ...extra] = verifier.split("$");
  const rounds = Number(roundsText);
  if (version !== "v1" || rounds !== 100000 || extra.length || !saltText || !hashText) return false;
  const salt = base64UrlDecode(saltText), expected = base64UrlDecode(hashText);
  if (!salt || salt.length !== 16 || !expected || expected.length !== 32) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: Uint8Array.from(salt).buffer as ArrayBuffer, iterations: rounds, hash: "SHA-256" }, key, 256);
  const actual = new Uint8Array(bits);
  let mismatch = actual.length ^ expected.length;
  for (let i = 0; i < Math.min(actual.length, expected.length); i++) mismatch |= actual[i] ^ expected[i];
  return mismatch === 0;
}
async function issuePreviewStaffSession(id: string, env: Record<string, unknown>): Promise<string> {
  const secret = previewStaffSessionSecret(env);
  if (secret.length < 32) throw new Error("Kunci tanda tangan sesi Staff Preview belum dikonfigurasi.");
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ kind: "preview-staff-v1", id, exp: Date.now() + 8 * 60 * 60 * 1000 })));
  return payload + "." + await hmacSignature(payload, secret);
}
function validFeedbackHeader(rows: unknown[][] | null | undefined): boolean {
  const expected = ["ID", "Sales ID", "Sales Name", "Sentiment", "Feedback", "Created At", "Status", "Updated At"];
  return expected.every((name, index) => String(rows?.[0]?.[index] ?? "").trim() === name);
}

async function handleApi(context: {request:Request; env:Record<string,unknown>; params:Record<string,string|string[]>}) {
  const {request,env,params}=context;
  const endpoint=params.endpoint;
  if(typeof endpoint!=="string" || (!["dashboard-sales", "dashboard-session", "preview-data", "feature-flags", "access-log-v3", "staff-scorecard", "blackbook", "smart-issue-monitor"].includes(endpoint) && !Object.hasOwn(handlers,endpoint)))
    return Response.json({error:"API not found"},{status:404,headers:{"Cache-Control":"no-store"}});
  const url = new URL(request.url);
  const isProduction = url.hostname === "digiplusgrandindonesia.pages.dev";
  if (!isProduction && !url.hostname.endsWith(".digiplusgrandindonesia.pages.dev")) {
    return rejected(503, "API hostname tidak diizinkan.");
  }
  const isolatedPreviewEnv: Record<string, unknown> = { ...env, DIGIPLUS_PRODUCTION_ENABLED: "false", DIGIPLUS_OPERATIONS_DB: undefined, DIGIPLUS_PREVIEW_TEST_QF01_ID: "1TRo9Ve_2R_p8UN5dqS_EuHgbVuI9PNcQtnsWVqpzPqk", DIGIPLUS_PREVIEW_TEST_PRICE_ID: "1ADzmCmLvLkNiG4gtRx10SxEwBqwcAppj3oKfxfbe1aQ" };
  const runtimeEnv: Record<string, unknown> = isProduction ? { ...env, DIGIPLUS_PRODUCTION_ENABLED: "true", DIGIPLUS_PREVIEW_DB: undefined } : isolatedPreviewEnv;
  if (!isProduction) {
    for (const flag of ["BNPL_MANUAL_INPUT", "TEAM_FEEDBACK_V2", "ACCESS_LOG_V3", "STAFF_SCORECARD", "BLACKBOOK", "SMART_ISSUE_MONITOR", "SMART_SPEC_CARD"]) {
      if (runtimeEnv[flag] !== "true" && runtimeEnv[flag] !== "false") runtimeEnv[flag] = "true";
    }
  }
  if (endpoint === "access-log-v3" && runtimeEnv.ACCESS_LOG_V3 !== "true") {
    return Response.json({ error: "Access Log V3 sedang Maintenance.", maintenance: true, feature: "ACCESS_LOG_V3" }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
  if (endpoint === "feedback" && runtimeEnv.TEAM_FEEDBACK_V2 !== "true") {
    return Response.json({ error: "Feedback Tim sementara dalam Maintenance.", maintenance: true, feature: "TEAM_FEEDBACK_V2" }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
  const { method } = request;
  const read = method === "GET" || method === "HEAD";
  if (!read && request.headers.get("Origin") !== url.origin) {
    return rejected(403, "Asal permintaan tidak diizinkan.");
  }

  // Only the plain session endpoint may run without a session. Its
  // query-driven operations access data and must pass the checks below.
  if (endpoint === "admin-session" && !url.search) {
    return adaptHandler(request, h1, runtimeEnv);
  }

  if (endpoint === "access-log" && method === "POST") {
    const body = await request.clone().json().catch(() => null) as { action?: unknown; salesId?: unknown } | null;
    if (body?.action === "staff-profile") {
      if (isProduction) {
        const identity = await resolvePreviewRequestIdentity(request, runtimeEnv);
        if (!identity || String(body.salesId || "").trim() !== identity.id) return rejected(401, "Sesi Staff diperlukan.");
        return Response.json({ name: identity.name }, { headers: { "Cache-Control": "no-store" } });
      }
      return adaptHandler(request, h0, runtimeEnv);
    }
  }
  if (endpoint === "feedback" && method === "POST" && !url.search) {
    const body = await request.clone().json().catch(() => null) as { action?: unknown } | null;
    if (body?.action === "login" || body?.action === "logout") return adaptHandler(request, h3, runtimeEnv);
  }

  if (endpoint === "dashboard-session" && method === "POST" && !url.search) {
    const body = await request.clone().json().catch(() => null) as { salesId?: unknown; password?: unknown } | null;
    const id = typeof body?.salesId === "string" ? body.salesId.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const verifier = typeof env.DIGIPLUS_STAFF_GENERAL_PASSWORD_VERIFIER === "string" ? env.DIGIPLUS_STAFF_GENERAL_PASSWORD_VERIFIER : "";
    if (!verifier) return rejected(503, "Autentikasi Staff Preview belum dikonfigurasi.");
    let directory: Record<string, unknown>;
    try { directory = await readActivePreviewDirectory(env); }
    catch (error) {
      const message = error instanceof Error ? error.message : "";
      const code = /^SHEETS_(?:OAUTH|API)_HTTP_[0-9]{3}$/.test(message) ||
        /^SHEETS_(?:READER|DIRECTORY)_[A-Z_]+$/.test(message) ? message : "SHEETS_READ_FAILED";
      return Response.json(
        { error: "Direktori staff QF01 tidak dapat dibaca.", code },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    const adminId = previewAdminId(readPreviewDirectory(env), env);
    const entry = directory[id];
    const name = previewStaffName(entry);
    const role = previewStaffRole(id, entry, env);
    const passwordValid = password.length >= 8 && password.length <= 128 && await verifyPreviewStaffPassword(password, verifier);
    if (!/^[0-9]{4,20}$/.test(id) || id === adminId || !name || !role || !passwordValid) return rejected(401, "Sales ID atau kata sandi tidak sesuai.");
    const session = await issuePreviewStaffSession(id, env);
    const setCookie = "digiplus_preview_staff_session=" + session + "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800";
    return Response.json({ identity: { id, name: name.slice(0, 120), role } }, { headers: { "Cache-Control": "no-store", "Set-Cookie": setCookie } });
  }
  if (endpoint === "dashboard-session" && method === "DELETE" && !url.search) {
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store", "Set-Cookie": "digiplus_preview_staff_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0" } });
  }
  if (endpoint === "access-log-v3" && method === "POST" && !isProduction) {
    const eventBody = await request.clone().json().catch(() => null) as { event?: unknown } | null;
    if (eventBody?.event === "login-failure") return adaptHandler(request, h13, runtimeEnv);
  }
  const identity = await resolvePreviewRequestIdentity(request, runtimeEnv);
  const unauthenticatedFailureEvent = !identity && endpoint === "access-log-v3" && method === "POST" && !isProduction;
  if (!identity && !unauthenticatedFailureEvent) return rejected(401, "Sesi staff diperlukan.");
  if (isProduction && !identity) return rejected(401, "Sesi staff diperlukan.");

  if (endpoint === "feature-flags") {
    if (method !== "GET") return rejected(405, "Metode tidak diizinkan.");
    return Response.json({ features: serverFeatureFlags(runtimeEnv) }, { headers: { "Cache-Control": "private, no-store" } });
  }
  if (endpoint === "access-log-v3" && !isProduction) return adaptHandler(request, h13, runtimeEnv, identity || undefined);
  if (endpoint === "smart-issue-monitor" && !isProduction) {
    if (runtimeEnv.SMART_ISSUE_MONITOR !== "true") return Response.json({ error: "Smart Issue Monitor sedang Maintenance.", maintenance: true, feature: "SMART_ISSUE_MONITOR" }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
    return adaptHandler(request, h16, runtimeEnv, identity || undefined);
  }
  if ((endpoint === "staff-scorecard" || endpoint === "blackbook") && !isProduction) {
    const flag = endpoint === "staff-scorecard" ? "STAFF_SCORECARD" : "BLACKBOOK";
    if (runtimeEnv[flag] !== "true") return Response.json({ error: "Fitur sedang Maintenance.", maintenance: true, feature: flag }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
    return adaptHandler(request, endpoint === "staff-scorecard" ? h14 : h15, runtimeEnv, identity || undefined);
  }

  if (endpoint === "bnpl-manual-input" && runtimeEnv.BNPL_MANUAL_INPUT !== "true") {
    return Response.json({ error: "Input manual BNPL sedang dalam Maintenance.", maintenance: true, feature: "BNPL_MANUAL_INPUT" }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }

  if (isProduction) {
    if (endpoint === "dashboard-session") {
      if (method !== "GET") return rejected(405, "Metode tidak diizinkan.");
      return Response.json({ identity }, { headers: { "Cache-Control": "no-store" } });
    }
    if (endpoint === "dashboard-sales") return readDashboardSheet(request, runtimeEnv, identity);
    if (endpoint === "preview-data") return rejected(404, "API not found");
    if (endpoint === "admin-session" && url.searchParams.get("rawSales") === "1" && identity.role !== "Admin") return rejected(403, "RAW Sales dan Product Master hanya untuk Admin.");
    if (endpoint === "price-catalog-upload" && method !== "GET" && identity.role !== "Admin") return rejected(403, "Upload hanya untuk Admin.");
    if (endpoint === "samsung-promos" && method !== "GET" && identity.role !== "Admin") return rejected(403, "Upload hanya untuk Admin.");
    if (method === "POST" && identity.role !== "Admin") {
      const body = await request.clone().json().catch(() => null) as { salesId?: unknown } | null;
      if (["access-log", "store-traffic", "customer-engagement", "nirwana"].includes(endpoint) &&
          body?.salesId !== undefined && String(body.salesId).trim() !== identity.id) {
        return rejected(403, "Akun hanya dapat mengirim aktivitas miliknya sendiri.");
      }
    }
    if (!Object.hasOwn(handlers, endpoint)) return rejected(404, "API not found");
    return adaptHandler(request, handlers[endpoint], runtimeEnv, identity);
  }
  // Mutations run through the original validators/handlers, with fixed test-copy IDs.
  if (endpoint === "admin-session" && url.searchParams.get("rawSales") === "1") {
    if (identity.role !== "Admin") return rejected(403, "RAW Sales dan Product Master hanya untuk Admin Preview.");
    return adaptHandler(request, h1, runtimeEnv);
  }
  if (endpoint === "bnpl-manual-input") return adaptHandler(request, h12, runtimeEnv, identity);
  if (endpoint === "access-log") return adaptHandler(request, h0, runtimeEnv);
  if (endpoint === "price-catalog-upload" && url.searchParams.get("inventory") !== "1" && method !== "GET") {
    if (identity.role !== "Admin") return rejected(403, "Upload hanya untuk Admin Preview.");
    return adaptHandler(request, h6, runtimeEnv);
  }
  if (endpoint === "samsung-promos" && method !== "GET") {
    if (identity.role !== "Admin") return rejected(403, "Upload hanya untuk Admin Preview.");
    return adaptHandler(request, h10, runtimeEnv);
  }

  if (endpoint === "dashboard-session") {
    if (method !== "GET") return rejected(405, "Metode tidak diizinkan.");
    return Response.json({ identity }, { headers: { "Cache-Control": "no-store" } });
  }
  if (endpoint === "dashboard-sales") {
    return readDashboardSheet(request, runtimeEnv, identity);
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

  if (endpoint === "admin-session" && url.searchParams.get("accessoriesScan") === "1") {
    if (method !== "GET") return rejected(405, "Read-only endpoint");
    const [rows] = await readGoogleSheetsBatch(env, "14_E-3MB9Fly4nMO3Go2jnU4hev_FgtiMDn0QtLZvh5A", ["'Stock Position Report'!A1:J"]);
    const reportDate = String(rows[0]?.[4] || "").trim();
    const products = rows.slice(2).filter(row => String(row[2] || "").trim().toUpperCase() === "ACCESSORIES").map(row => {
      const raw = String(row[4] || "");
      const split = raw.indexOf(" / ");
      const article = split >= 0 ? raw.slice(0, split).trim() : raw.trim();
      const name = split >= 0 ? raw.slice(split + 3).trim() : raw;
      const barcode = String(row[5] ?? "").trim();
      const price = Number(String(row[6] ?? "0").replace(/,/g, ""));
      const qty = Number(String(row[7] ?? "0").replace(/,/g, ""));
      return {brand:String(row[0]||""),category:String(row[2]||""),subcategory:String(row[3]||""),article,name,barcode,price:Number.isFinite(price)?price:0,qty:Number.isFinite(qty)?qty:0,demo:/\bDEMO\b/i.test(name)||/\bDEMO\b/i.test(String(row[2]||""))};
    }).filter(p => p.barcode && p.article);
    return Response.json({ products, reportDate, syncedAt: new Date().toISOString(), source: "Stock Position Report", readOnly: true }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (endpoint === "price-catalog-sheet") {
    if (method !== "GET") return rejected(405, "Metode tidak diizinkan.");
    const workbookId = "14_E-3MB9Fly4nMO3Go2jnU4hev_FgtiMDn0QtLZvh5A";
    const testWorkbookId = "1ADzmCmLvLkNiG4gtRx10SxEwBqwcAppj3oKfxfbe1aQ";
    const ranges = ["'Apple'!A1:N", "'Android'!A1:L", "'Stock Position Report'!A1:J", "'Stock on Hand'!A1:F"];
    const [apple, android, stockRows, stockOnHandRows] = await readGoogleSheetsBatch(env, workbookId, ranges);
    const [testApple, testAndroid, testStockRows, testStockOnHandRows] = await readGoogleSheetsBatch(env, testWorkbookId, ranges);
    // Use test-copy tables after a Preview upload; until then, keep the original read-only catalog visible.
    const appleData = (testApple || []).length > 5 ? testApple : apple;
    const androidData = (testAndroid || []).length > 4 ? testAndroid : android;
    const inventoryRows = (testStockRows || []).length > 2 ? testStockRows : stockRows;
    const sohRows = (testStockOnHandRows || []).length > 1 ? testStockOnHandRows : stockOnHandRows;
    const str = (value: unknown) => String(value ?? "").trim();
    const amount = (value: unknown) => {
      const text = str(value).replace(/[^\d.,]/g, "");
      if (!text) return null;
      const parsed = Number(text.replace(/[.,](?=\d{3}(?:[.,]|$))/g, "").replace(",", "."));
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    };
    const stockProducts = new Map<string, any>();
    const stockByArticle = new Map<string, number>();
    for (const row of (inventoryRows || []).slice(2)) {
      const description = str(row[4]);
      const match = description.match(/^\s*([^\s]+)\s+\/\s+/);
      const article = match?.[1]?.trim().toUpperCase() || "";
      const qtyText = str(row[7]).replace(/,/g, "").trim();
      if (!qtyText) continue;
      const qty = Number(qtyText);
      if (!article || !Number.isFinite(qty)) continue;
      const brand = str(row[0]), category = str(row[2]).toUpperCase(), subtype = str(row[3]);
      const name = description.replace(/^\s*[^\s]+\s+\/\s+/, "").trim();
      if (category !== "DEVICES" || /\b(DEMO|DUMMY|DISPLAY|MOCKUP|SAMPLE|NFS)\b/i.test(name)) continue;
      stockByArticle.set(article, (stockByArticle.get(article) || 0) + qty);
      const previous = stockProducts.get(article);
      const barcode = str(row[5]).replace(/\s+/g, "");
      const barcodes = [...new Set([...(previous?.barcodes || []), ...(/^\d{8,14}$/.test(barcode) ? [barcode] : [])])];
      stockProducts.set(article, {
        source: "Stock", brand: brand || "Unknown", article, name, category: subtype || "Devices",
        stock: (previous?.stock || 0) + qty, barcodes, normal: null, price: null,
        installment12: null, installment24: null, promo: "", bundling: null, cashBundling: null,
        updated: "Google Sheets · Stock Position Report",
      });
    }
    const stockOnHandByArticle = new Map<string, number>();
    for (const row of (sohRows || []).slice(1)) {
      const article = str(row[3]).toUpperCase();
      const quantity = Number(String(row[5] ?? "").replace(/,/g, "").trim());
      if (article && Number.isFinite(quantity)) stockOnHandByArticle.set(article, quantity);
    }
    const stock = (article: string) => stockOnHandByArticle.has(article.toUpperCase())
      ? stockOnHandByArticle.get(article.toUpperCase())
      : stockByArticle.has(article.toUpperCase()) ? stockByArticle.get(article.toUpperCase()) : null;
    const products: any[] = [];
    for (const [source, rows] of [["Apple", appleData], ["Android", androidData]] as const) {
      let series = "";
      for (const row of rows.slice(source === "Apple" ? 5 : 4)) {
        const article = str(row[1]), name = str(row[2]);
        if (!article || !name || !/[A-Z]/i.test(article) || !/^[A-Z0-9][A-Z0-9/_-]*$/i.test(article)) {
          if (source === "Android" && article && !name) series = article;
          continue;
        }
        const category = str(row[3]), brand = source === "Apple" ? "Apple" : str(row[0]) || "Android";
        products.push({
          source, brand, article, name, stock: stock(article), category: source === "Apple" ? category : series || category,
          normal: amount(row[source === "Apple" ? 5 : 4]), price: amount(row[6]), installment12: null,
          installment24: null, promo: "", bundling: null, cashBundling: null, updated: "Google Sheets · " + source,
        });
      }
    }
    return Response.json({
      products, stockProducts: [...stockProducts.values()], sourceId: workbookId, readOnly: true,
    }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (endpoint === "price-catalog-upload") {
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") return rejected(503, "Database Preview belum terhubung.");
    if (url.searchParams.get("inventory") !== "1") {
      const [historyRows] = await readGoogleSheetsBatch(env, "14_E-3MB9Fly4nMO3Go2jnU4hev_FgtiMDn0QtLZvh5A", ["'UPLOAD_HISTORY'!A1:F"]);
      const history = (historyRows || []).slice(1).filter((row: any[]) => row[0]).map((row: any[]) => ({ at: row[0], category: row[1], filename: row[2], rows: Number(row[3]) || 0, status: row[4], source: row[5] })).reverse().slice(0, 100);
      return Response.json({ history, readOnlySource: true }, { headers: { "Cache-Control": "private, no-store" } });
    }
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
      if ((body.kind === "incoming" && (!Number.isSafeInteger(value) || Number(value) < 0)) || (body.kind === "mapping" && (!value || String(value).length > 120))) return rejected(400, "Nilai inventory tidak valid.");
      await database.prepare("INSERT INTO preview_inventory_settings (kind, article, value, updatedAt, updatedBy) VALUES (?, ?, ?, ?, ?) ON CONFLICT(kind, article) DO UPDATE SET value=excluded.value, updatedAt=excluded.updatedAt, updatedBy=excluded.updatedBy").bind(body.kind, body.article, String(value), new Date().toISOString(), identity.id).run();
    }
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }

  if (endpoint === "product-catalog") {
    if (method !== "GET") return rejected(403, "Upload katalog dinonaktifkan di Preview.");
    return Response.json({ files: [] }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (endpoint === "samsung-promos") {
    if (method !== "GET") return rejected(405, "Publikasi promo hanya dapat dilakukan pada penyimpanan uji.");
    const [testRows] = await readGoogleSheetsBatch(env, "1ADzmCmLvLkNiG4gtRx10SxEwBqwcAppj3oKfxfbe1aQ", ["'Samsung Promo Aktif'!A1:J"]);
    const [sourceRows] = testRows.length > 1 ? [testRows] : await readGoogleSheetsBatch(env, "14_E-3MB9Fly4nMO3Go2jnU4hev_FgtiMDn0QtLZvh5A", ["'Samsung Promo Aktif'!A1:J"]);
    const rows = sourceRows;
    return Response.json({
      promos: (rows || []).slice(1).map((row: any[]) => ({
        article: row[0] || "", description: row[1] || "", kind: row[2] || "", name: row[3] || "",
        period: row[4] || "", mechanism: row[5] || "", combination: row[6] || "", source: row[7] || "",
        benefit: Number(row[8]) > 0 ? Number(row[8]) : null, benefitCode: row[9] || "",
      })),
      readOnly: true,
    }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (endpoint === "access-log") {
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") return rejected(503, "Database Preview belum terhubung.");
    if (method === "GET") {
      if (identity.role !== "Admin") return rejected(403, "Access Log hanya untuk Admin.");
      const [sourceRows, activitySourceRows] = await readGoogleSheetsBatch(env, "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM", [
        "'STAFF ACCESS LOG'!A1:G", "'STAFF ACTIVITY'!A1:G",
      ]);
      const { results } = await database.prepare("SELECT * FROM preview_access_log ORDER BY createdAt DESC LIMIT 500").all<any>();
      const accessHeader = ["Timestamp", "Tanggal", "Waktu WIB", "Sales ID", "Nama Sales", "Lokasi", "Status Lokasi"];
      const activityHeader = ["Timestamp", "Session ID", "Sales ID", "Nama Sales", "Event", "Active Seconds", "Tab Status"];
      const originalRows = (sourceRows || []).slice(1).filter((row: unknown[]) => row[0]).slice(-1000);
      const testRows = (results || []).map((row: any) => {
        const date = new Date(String(row.createdAt || ""));
        const day = Number.isNaN(date.valueOf()) ? "" : new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Jakarta" }).format(date);
        const time = Number.isNaN(date.valueOf()) ? "" : new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "Asia/Jakarta" }).format(date).replace(/\./g, ":");
        return [row.createdAt, day, time, row.salesId, row.salesName, "Preview", row.action];
      });
      return Response.json({
        rows: [accessHeader, ...originalRows, ...testRows],
        activityRows: [activityHeader, ...(activitySourceRows || []).slice(1).filter((row: unknown[]) => row[0]).slice(-3000)],
        readOnlySource: true,
      }, { headers: { "Cache-Control": "private, no-store" } });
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
    const suppliedPassword = request.headers.get("x-admin-access-password") || "";
    const expectedPassword = typeof env.ADMIN_ACCESS_LOG_PASSWORD === "string" ? env.ADMIN_ACCESS_LOG_PASSWORD : "";
    const actualBytes = Buffer.from(suppliedPassword), expectedBytes = Buffer.from(expectedPassword);
    const allowCorrection = identity.role === "Admin" && expectedPassword.length >= 12 && actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
    try {
      if (endpoint === "store-traffic") {
        const [sourceRows] = await readGoogleSheetsBatch(env, "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM", ["'STORE_TRAFFIC'!A1:G"]);
        if (method === "POST" && !allowCorrection) {
          const input = await request.clone().json().catch(() => null) as { date?: unknown } | null;
          if (input && typeof input.date === "string" && (sourceRows || []).slice(1).some(row => String(row[0] || "") === input.date)) {
            return rejected(409, "Tanggal sudah diinput. Otorisasi admin diperlukan.");
          }
        }
        const testResponse = await previewTraffic(request, database, identity, allowCorrection);
        if (method !== "GET" || !testResponse.ok) return testResponse;
        const testBody = await testResponse.json() as { rows?: any[] };
        const byDate = new Map<string, any>();
        for (const row of (sourceRows || []).slice(1)) {
          const date = String(row[0] || "");
          if (/^\d{4}-\d{2}-\d{2}$/.test(date)) byDate.set(date, { date, traffic: Number(row[2]) || 0, notes: String(row[3] || ""), createdBy: String(row[5] || ""), source: "QF01" });
        }
        for (const row of testBody.rows || []) byDate.set(String(row.date), { ...row, source: "Preview test" });
        return Response.json({ ...testBody, rows: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)), readOnlySource: true }, { headers: { "Cache-Control": "private, no-store" } });
      }
      const directory = method === "GET" ? {} : await readActivePreviewDirectory(env);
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
        const testResponse = await previewNirwana(request, database as unknown as Parameters<typeof previewNirwana>[1], identity, findStaff);
        if (method !== "GET" || !testResponse.ok) return testResponse;
        const [sourceRows] = await readGoogleSheetsBatch(env, "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM", ["'NIRWANA_TRACKING'!A1:N"]);
        const testBody = await testResponse.json() as { rows?: any[] };
        const original = (sourceRows || []).slice(1).map((row: any[], index: number) => ({
          id: index + 2, date: String(row[0] || ""), salesId: String(row[1] || ""), salesName: String(row[2] || ""),
          features: [3, 4, 5, 6, 7].map((column) => String(row[column] || "").toUpperCase() === "TRUE"),
          status: String(row[8] || ""), notes: String(row[9] || ""), createdAt: String(row[10] || ""), readOnly: true,
        })).filter((row: any) => /^\d{4}-\d{2}-\d{2}$/.test(row.date));
        return Response.json({ ...testBody, rows: [...(testBody.rows || []), ...original], readOnlySource: true }, { headers: { "Cache-Control": "private, no-store" } });
      }
      const testResponse = await previewEngagement(request, database, identity, findStaff, allowCorrection);
      if (method !== "GET" || !testResponse.ok) return testResponse;
      const [sourceRows] = await readGoogleSheetsBatch(env, "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM", ["'CUSTOMER ENGAGEMENT'!A1:J"]);
      const testBody = await testResponse.json() as { rows?: any[] };
      const original = (sourceRows || []).slice(1).filter((row: any[]) => row[0] && row[8] !== "Deleted").map((row: any[]) => ({
        id: String(row[0]), date: String(row[1] || ""), salesId: String(row[2] || ""), salesName: String(row[3] || ""),
        category: String(row[4] || ""), qty: Number(row[5]) || 0, enteredBy: String(row[6] || ""),
        createdAt: String(row[7] || ""), status: String(row[8] || "Active"), updatedAt: String(row[9] || ""), readOnly: true,
      }));
      return Response.json({ ...testBody, rows: [...(testBody.rows || []), ...original], readOnlySource: true }, { headers: { "Cache-Control": "private, no-store" } });
    } catch {
      return rejected(503, "Penyimpanan operasional Preview belum siap.");
    }
  }
  if (endpoint === "feedback") {
    const diagnostics = method === "GET" && url.searchParams.get("diagnostics") === "1";
    if (diagnostics && identity?.role !== "Admin") return rejected(403, "Diagnostik khusus Admin.");
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") return rejected(503, "Database Preview belum terhubung.");
    const respond = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
    const publicIdentity = identity ? { salesId: identity.id, name: identity.name, role: identity.role, canDelete: identity.role === "Admin" || identity.role === "PIC" } : null;
    if (method === "GET") {
      if (diagnostics) {
        const headers = { "Cache-Control": "private, no-store" };
        try {
          const [rows] = await readGoogleSheetsBatch(env, QF01_PREVIEW_DIRECTORY_SOURCE, ["'FEEDBACK TIM'!A1:H"], "FORMATTED_VALUE");
          const headerValid = validFeedbackHeader(rows);
          return Response.json({
            scope: "spreadsheets.readonly", read: true, write: "NOT TESTED", headerValid,
            active: headerValid ? rows.slice(1).filter(row => row[0] && row[6] !== "Deleted").length : null,
          }, { headers, status: headerValid ? 200 : 503 });
        } catch (e) {
          const code = e instanceof Error && /^SHEETS_[A-Z_]+(?:_[0-9]{3})?$/.test(e.message) ? e.message : "SHEETS_READ_FAILED";
          return Response.json({ read: false, write: "NOT TESTED", code }, { headers, status: 503 });
        }
      }
      await database.prepare("CREATE TABLE IF NOT EXISTS preview_feedback_reactions (feedbackId TEXT NOT NULL, salesId TEXT NOT NULL, reaction TEXT NOT NULL, updatedAt TEXT NOT NULL, PRIMARY KEY(feedbackId, salesId))").run();
      const [sourceResult, localRows, reactionRows] = await Promise.all([
        readGoogleSheetsBatch(env, "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM", ["'FEEDBACK TIM'!A1:H"], "FORMATTED_VALUE")
          .then(([rows]) => ({ ok: true as const, rows }))
          .catch(error => ({ ok: false as const, code: error instanceof Error && /^SHEETS_[A-Z_]+(?:_[0-9]{3})?$/.test(error.message) ? error.message : "SHEETS_READ_FAILED" })),
        database.prepare("SELECT id, salesId, salesName, text, createdAt, updatedAt FROM preview_feedback ORDER BY createdAt DESC").all<any>(),
        database.prepare("SELECT feedbackId, salesId, reaction FROM preview_feedback_reactions").all<any>(),
      ]);
      const sourceRows = sourceResult.ok ? sourceResult.rows : null;
      const reactionMap = new Map<string, { love: number; thumbs_up: number; fire: number; myReaction: string | null }>();
      for (const row of reactionRows.results || []) {
        const value = reactionMap.get(row.feedbackId) || { love: 0, thumbs_up: 0, fire: 0, myReaction: null };
        if (Object.hasOwn(value, row.reaction)) value[row.reaction as "love" | "thumbs_up" | "fire"]++;
        if (row.salesId === identity?.id) value.myReaction = row.reaction;
        reactionMap.set(row.feedbackId, value);
      }
      const withReactions = (row: any) => {
        const { myReaction, ...reactions } = reactionMap.get(String(row.id)) || { love: 0, thumbs_up: 0, fire: 0, myReaction: null };
        return { ...row, reactions, myReaction };
      };
      const testFeedbacks = (localRows.results || []).map((row: any) => withReactions({ ...row, initials: String(row.salesName || "Test").split(/\s+/).slice(0,2).map((part:string)=>part[0]||"").join("").toUpperCase(), canEdit: row.salesId === identity?.id, canDelete: identity?.role === "Admin" || identity?.role === "PIC", source: "Preview test" }));
      const sourceHeaderMatches = validFeedbackHeader(sourceRows);
      const sourceAvailable = sourceResult.ok && sourceHeaderMatches;
      const sourceError = sourceAvailable ? null : ("code" in sourceResult ? sourceResult.code : "SHEETS_HEADER_MISMATCH");
      const originalFeedbacks = sourceAvailable ? (sourceRows || []).slice(1).filter((row: any[]) => row[0] && row[6] !== "Deleted").map((row: any[]) => {
        const name = String(row[2] || "Staff").trim() || "Staff";
        return withReactions({ id: String(row[0]), salesId: String(row[1] || ""), salesName: name, initials: name.split(/\s+/).slice(0,2).map((part:string)=>part[0]||"").join("").toUpperCase(), text: String(row[4] || ""), createdAt: String(row[5] || ""), updatedAt: String(row[7] || ""), canEdit: false, canDelete: false, source: "QF01" });
      }) : [];
      return respond({ feedbacks: [...testFeedbacks, ...originalFeedbacks].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))), identity: publicIdentity, readOnlySource: true, sourceStatus: sourceAvailable ? "available" : "unavailable", sourceError: identity?.role === "Admin" ? sourceError : undefined, sourceFeedbackCount: sourceAvailable ? originalFeedbacks.length : null });
    }
    if (!identity) return rejected(401, "Sesi staff diperlukan.");
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body) return respond({ error: "Input feedback tidak valid." }, 400);
    if (method === "POST" && body.action === "react") {
      const feedbackId = typeof body.feedbackId === "string" ? body.feedbackId.trim().slice(0, 120) : "";
      const requested = body.reaction;
      if (!feedbackId || !["love", "thumbs_up", "fire"].includes(String(requested))) return respond({ error: "Reaction tidak valid." }, 400);
      const testTarget = await database.prepare("SELECT id FROM preview_feedback WHERE id = ?").bind(feedbackId).all<any>();
      if (!testTarget.results?.length) {
        let sourceIds: unknown[][] = [];
        try { [sourceIds] = await readGoogleSheetsBatch(env, "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM", ["'FEEDBACK TIM'!A2:A"]); }
        catch { return respond({ error: "Sumber Feedback Google Sheets tidak tersedia.", sourceStatus: "unavailable" }, 503); }
        if (!(sourceIds || []).some((row: any[]) => String(row[0] || "") === feedbackId)) return respond({ error: "Feedback tidak ditemukan." }, 404);
      }
      const existing = await database.prepare("SELECT reaction FROM preview_feedback_reactions WHERE feedbackId = ? AND salesId = ?").bind(feedbackId, identity.id).all<any>();
      const current = existing.results?.[0]?.reaction;
      const next = current === requested ? null : String(requested);
      if (next) {
        await database.prepare("INSERT INTO preview_feedback_reactions (feedbackId, salesId, reaction, updatedAt) VALUES (?, ?, ?, ?) ON CONFLICT(feedbackId, salesId) DO UPDATE SET reaction = excluded.reaction, updatedAt = excluded.updatedAt").bind(feedbackId, identity.id, next, new Date().toISOString()).run();
      } else {
        await database.prepare("DELETE FROM preview_feedback_reactions WHERE feedbackId = ? AND salesId = ?").bind(feedbackId, identity.id).run();
      }
      const countsResult = await database.prepare("SELECT reaction, COUNT(*) AS count FROM preview_feedback_reactions WHERE feedbackId = ? GROUP BY reaction").bind(feedbackId).all<any>();
      const counts = { love: 0, thumbs_up: 0, fire: 0 };
      for (const row of countsResult.results || []) if (Object.hasOwn(counts, row.reaction)) counts[row.reaction as keyof typeof counts] = Number(row.count) || 0;
      return respond({ ok: true, reaction: next, reactions: counts });
    }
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
    console.error("Unhandled Digiplus API error", { endpoint, method: context.request.method, detail });
    return Response.json({ error: "Terjadi kesalahan pada API Digiplus.", code: "DIGIPLUS_API_INTERNAL_ERROR" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
