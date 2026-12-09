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
  // Explicit opt-in: existing endpoints use the real store's Sheets and other services.
  // Protect the preview with Cloudflare Access before enabling.
  if(env.DIGIPLUS_API_ENABLED!=="true")
    return Response.json({error:"Cloudflare API belum dikonfigurasi. Hubungi admin."},{status:503,headers:{"Cache-Control":"no-store"}});
  const url = new URL(request.url);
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
    return identity.role === "Admin"
      ? readDashboardSheet(request, env)
      : rejected(403, "Akses Store Leader diperlukan.");
  }
  if (identity.role === "Admin" || endpoint === "feedback") {
    return adaptHandler(request, handlers[endpoint]);
  }

  // These legacy handlers have not been scoped to individual staff yet.
  return rejected(403, "Akses Store Leader diperlukan.");
}
