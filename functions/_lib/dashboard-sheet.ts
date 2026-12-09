import { createSign } from "node:crypto";

const tokenUrl = "https://oauth2.googleapis.com/token";
const readScope = "https://www.googleapis.com/auth/spreadsheets.readonly";
const defaultTabs = {
  sales: { sheetId: 602901290, endColumnIndex: 22 },
  financing: { sheetId: 2697970, endColumnIndex: 7 },
  targets: { sheetId: 685849310, endColumnIndex: 23 },
  previousYear: { sheetId: 1473007559, endColumnIndex: 15 },
};
type Tab = keyof typeof defaultTabs;
type DashboardReader = { id: string; role: "Admin" | "Staff" | "PIC" };
const reportColumns = new Set([0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 14, 15, 17, 18, 19, 20, 21]);

export async function readDashboardSheet(request: Request, env: Record<string, unknown>, reader: DashboardReader): Promise<Response> {
  const headers = { "Cache-Control": "private, no-store" };
  const error = (message: string, status: number) => Response.json({ error: message }, { status, headers });
  if (request.method !== "GET") return error("Metode tidak diizinkan.", 405);

  const query = new URL(request.url).searchParams;
  const name = query.get("tab");
  if (!name || query.size !== 1 || !Object.hasOwn(defaultTabs, name)) {
    return error("Tab dashboard tidak diizinkan.", 400);
  }

  if (reader.role !== "Admin" && name !== "sales") {
    return error("Laporan ini memerlukan akses Store Leader.", 403);
  }

  const sheetId = env.DIGIPLUS_DASHBOARD_SHEET_ID;
  const credentials = env.DIGIPLUS_DASHBOARD_READER_JSON;
  if (typeof sheetId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(sheetId) || typeof credentials !== "string") {
    return error("Sumber data dashboard belum dikonfigurasi.", 503);
  }

  try {
    const tab = name as Tab;
    const overrides = typeof env.DIGIPLUS_DASHBOARD_TAB_IDS === "string"
      ? JSON.parse(env.DIGIPLUS_DASHBOARD_TAB_IDS) : {};
    const tabId: unknown = overrides[tab] ?? defaultTabs[tab].sheetId;
    const account = JSON.parse(credentials);
    if (!Number.isSafeInteger(tabId) || Number(tabId) < 0 ||
        typeof account?.client_email !== "string" || typeof account.private_key !== "string") {
      return error("Sumber data dashboard belum dikonfigurasi.", 503);
    }

    const now = Math.floor(Date.now() / 1000);
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const payload = encode({ alg: "RS256", typ: "JWT" }) + "." + encode({
      iss: account.client_email, scope: readScope, aud: tokenUrl, iat: now, exp: now + 300,
    });
    const signature = createSign("RSA-SHA256").update(payload).sign(account.private_key, "base64url");
    const tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: payload + "." + signature,
      }),
    });
    if (!tokenResponse.ok) return error("Sumber data dashboard tidak tersedia.", 502);
    const { access_token: token } = await tokenResponse.json() as { access_token?: string };
    if (!token) return error("Sumber data dashboard tidak tersedia.", 502);

    const google = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values:batchGetByDataFilter`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({
        dataFilters: [{ gridRange: { sheetId: tabId, endColumnIndex: defaultTabs[tab].endColumnIndex } }],
        majorDimension: "ROWS",
        valueRenderOption: "UNFORMATTED_VALUE",
        dateTimeRenderOption: "FORMATTED_STRING",
      }),
    });
    if (!google.ok) return error("Sumber data dashboard tidak tersedia.", 502);
    const result = await google.json() as { valueRanges?: { valueRange?: { values?: unknown[][] } }[] };
    const range = result.valueRanges?.[0]?.valueRange;
    if (!range) return error("Tab dashboard tidak tersedia.", 502);
    const rows = range.values ?? [];
    if (reader.role === "Admin") return Response.json({ rows }, { headers });

    // The signed staff ID is authoritative. Never infer ownership from names.
    const ownedRows = rows.filter(row => Array.isArray(row) && String(row[1] ?? "").trim() === reader.id)
      .map(row => row.map((cell, index) => reportColumns.has(index) ? cell : null));
    return Response.json({ rows: ownedRows }, { headers });
  } catch {
    return error("Sumber data dashboard tidak tersedia.", 502);
  }
}
