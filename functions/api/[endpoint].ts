import { previewNirwana } from "../../preview-storage/nirwana";
import { previewEngagement } from "../../preview-storage/engagement";
import { createHash, timingSafeEqual } from "node:crypto";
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

export async function onRequest(context: {request:Request; env:Record<string,unknown>; params:Record<string,string|string[]>}) {
  const {request,env,params}=context;
  const endpoint=params.endpoint;
  if(typeof endpoint!=="string" || (!["dashboard-sales", "dashboard-session"].includes(endpoint) && !Object.hasOwn(handlers,endpoint)))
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

  // Feedback verifies personal staff credentials without contacting Sheets.
  if (endpoint === "feedback" && method === "POST" && !url.search) {
    let action: unknown;
    try {
      const body = await request.clone().json() as { action?: unknown } | null;
      action = body?.action;
    } catch {
      return rejected(400, "JSON tidak valid.");
    }
    if (action === "login" || action === "logout") {
      return adaptHandler(request, h3);
    }
  }

  const identity = resolveDashboardIdentity({ headers: { cookie: request.headers.get("Cookie") ?? "" } });
  if (!identity) return rejected(401, "Sesi staff diperlukan.");
  if (endpoint === "dashboard-session") {
    if (method !== "GET") return rejected(405, "Metode tidak diizinkan.");
    return Response.json({ identity }, { headers: { "Cache-Control": "no-store" } });
  }
  if (endpoint === "dashboard-sales") {
    return readDashboardSheet(request, env, identity);
  }
  if (endpoint === "store-traffic" || endpoint === "customer-engagement" || endpoint === "nirwana") {
    const database = env.DIGIPLUS_PREVIEW_DB as Parameters<typeof previewTraffic>[1] | undefined;
    if (typeof database?.prepare !== "function") {
      return rejected(503, "Database operasional khusus Preview belum terhubung.");
    }
    const expected = env.ADMIN_ACCESS_LOG_PASSWORD;
    const provided = request.headers.get("x-admin-access-password");
    const digest = (value: string) => createHash("sha256").update(value).digest();
    const allowCorrection = identity.role === "Admin" && typeof expected === "string" &&
      expected.length > 0 && !!provided && timingSafeEqual(digest(provided), digest(expected));
    try {
      if (endpoint === "store-traffic") {
        return await previewTraffic(request, database, identity, allowCorrection);
      }
      const directory = typeof env.STAFF_DIRECTORY_JSON === "string"
        ? JSON.parse(env.STAFF_DIRECTORY_JSON) as Record<string, unknown>
        : {};
      const findStaff = (id: string) => {
        const name = directory && Object.hasOwn(directory, id) ? directory[id] : undefined;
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
  // This branch is for isolated Cloudflare testing. Legacy endpoints may use live stores.
  return rejected(403, "Fitur ini belum tersedia di lingkungan uji.");
}
