import storeTraffic from "../api/store-traffic";
import nirwana from "../api/nirwana";
import accessLog from "../api/access-log";
import customerEngagement from "../api/customer-engagement";
import adminSession from "../api/admin-session";
import feedback from "../api/feedback";
import samsungPromos from "../api/samsung-promos";
import priceCatalogSheet from "../api/price-catalog-sheet";
import priceCatalogUpload from "../api/price-catalog-upload";
import priceCenter from "../api/price-center";
import priceListDocuments from "../api/price-list-documents";
import productCatalog from "../api/product-catalog";

type VercelRequest = {
  method: string;
  headers: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
  rawRequest: Request;
};
type VercelHandler = (req: VercelRequest, res: any) => unknown;

const handlers: Record<string, VercelHandler> = {
  "/api/store-traffic": storeTraffic as VercelHandler,
  "/api/nirwana": nirwana as VercelHandler,
  "/api/access-log": accessLog as VercelHandler,
  "/api/customer-engagement": customerEngagement as VercelHandler,
  "/api/admin-session": adminSession as VercelHandler,
  "/api/feedback": feedback as VercelHandler,
  "/api/samsung-promos": samsungPromos as VercelHandler,
  "/api/price-catalog-sheet": priceCatalogSheet as VercelHandler,
  "/api/price-catalog-upload": priceCatalogUpload as VercelHandler,
  "/api/price-center": priceCenter as VercelHandler,
  "/api/price-list-documents": priceListDocuments as VercelHandler,
  "/api/product-catalog": productCatalog as VercelHandler,
};

async function routeApi(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const handler = handlers[url.pathname];
  if (!handler) return Response.json({ error: "Endpoint tidak ditemukan" }, { status: 404 });

  let body: unknown;
  if (request.method !== "GET" && request.method !== "HEAD") {
    const text = await request.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return Response.json({ error: "Format request tidak valid" }, { status: 400 });
      }
    }
  }

  const headers = Object.fromEntries(
    [...request.headers.entries()].map(([key, value]) => [key.toLowerCase(), value]),
  );
  const query = Object.fromEntries(url.searchParams.entries());
  const req: VercelRequest = {
    method: request.method,
    headers,
    query,
    body,
    rawRequest: request,
  };

  const responseHeaders = new Headers({ "Cache-Control": "no-store" });
  let statusCode = 200;
  let response: Response | undefined;
  const res = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    setHeader(name: string, value: string | string[]) {
      responseHeaders.set(name, Array.isArray(value) ? value.join(", ") : value);
      return this;
    },
    json(value: unknown) {
      responseHeaders.set("Content-Type", "application/json; charset=utf-8");
      response = new Response(JSON.stringify(value), { status: statusCode, headers: responseHeaders });
      return response;
    },
    send(value: BodyInit | null) {
      response = new Response(value, { status: statusCode, headers: responseHeaders });
      return response;
    },
    end(value?: BodyInit | null) {
      response = new Response(value ?? null, { status: statusCode, headers: responseHeaders });
      return response;
    },
  };

  try {
    await handler(req, res);
    return response ?? new Response(null, { status: statusCode, headers: responseHeaders });
  } catch (error) {
    console.error("Digiplus API error", url.pathname, error);
    return Response.json({ error: "Terjadi kesalahan pada layanan" }, { status: 500 });
  }
}

export default {
  async fetch(request: Request, env: { ASSETS: { fetch(request: Request): Promise<Response> } }): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return routeApi(request);
    return env.ASSETS.fetch(request);
  },
};
