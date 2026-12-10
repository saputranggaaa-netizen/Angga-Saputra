const tokenUrl = "https://oauth2.googleapis.com/token";
const readScope = "https://www.googleapis.com/auth/spreadsheets.readonly";
const defaultTabs = {
  sales: { sheetId: 492297312, endColumnIndex: 22 },
  financing: { sheetId: 1290839389, endColumnIndex: 7 },
  targets: { sheetId: 1810257634, endColumnIndex: 23 },
  previousYear: { sheetId: 338768680, endColumnIndex: 15 },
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

  // The isolated Preview host is already pinned to this synthetic workbook.
  const tab = defaultTabs[name as Tab];
  let account: { client_email?: unknown; private_key?: unknown } | null;
  try {
    const parsed = JSON.parse(credentials.trim());
    account = typeof parsed === "string" ? JSON.parse(parsed.trim()) : parsed;
  } catch {
    return error("Secret akun layanan Google bukan JSON yang valid.", 503);
  }
  if (typeof account?.client_email !== "string" || typeof account.private_key !== "string") {
    return error("Secret akun layanan Google tidak memuat client_email dan private_key.", 503);
  }

  let stage = "format kunci RSA";
  try {
    const match = account.private_key.trim().match(/^-----BEGIN PRIVATE KEY-----\s+([A-Za-z0-9+/=\s]+)-----END PRIVATE KEY-----$/);
    if (!match) return error("Format kunci akun layanan Google tidak valid.", 503);
    const key = await crypto.subtle.importKey(
      "pkcs8",
      Uint8Array.from(atob(match[1].replace(/\s/g, "")), byte => byte.charCodeAt(0)),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const now = Math.floor(Date.now() / 1000);
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const payload = encode({ alg: "RS256", typ: "JWT" }) + "." + encode({
      iss: account.client_email, scope: readScope, aud: tokenUrl, iat: now, exp: now + 300,
    });
    const signature = Buffer.from(await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(payload),
    )).toString("base64url");
    stage = "permintaan token Google";
    const tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: payload + "." + signature,
      }),
    });
    if (!tokenResponse.ok) {
      const result = await tokenResponse.json().catch(() => null) as { error?: string } | null;
      if (result?.error === "invalid_grant") return error("Google menolak kunci akun layanan (invalid_grant).", 502);
      if (result?.error === "unauthorized_client") return error("Google menolak akses akun layanan (unauthorized_client).", 502);
      return error("Permintaan token Google gagal (" + tokenResponse.status + ").", 502);
    }
    const { access_token: token } = await tokenResponse.json() as { access_token?: string };
    if (!token) return error("Google tidak mengembalikan token akses.", 502);
    stage = "pembacaan Google Sheets";

    const spreadsheetUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}`;
    const googleHeaders = { Authorization: "Bearer " + token };
    const metadata = await fetch(spreadsheetUrl + "?fields=sheets(properties(sheetId,title))", {
      headers: googleHeaders,
    });
    let google = metadata;
    if (metadata.ok) {
      const workbook = await metadata.json() as { sheets?: { properties?: { sheetId: number; title: string } }[] };
      const title = workbook.sheets?.find(sheet => sheet.properties?.sheetId === tab.sheetId)?.properties?.title;
      if (!title) return error("Tab dashboard tidak tersedia.", 502);

      const range = `'${title.replace(/'/g, "''")}'!A:${String.fromCharCode(64 + tab.endColumnIndex)}`;
      const params = new URLSearchParams({
        majorDimension: "ROWS",
        valueRenderOption: "UNFORMATTED_VALUE",
        dateTimeRenderOption: "FORMATTED_STRING",
      });
      google = await fetch(`${spreadsheetUrl}/values/${encodeURIComponent(range)}?${params}`, {
        headers: googleHeaders,
      });
    }
    if (!google.ok) {
      const result = await google.json().catch(() => null) as { error?: { details?: { reason?: string }[] } } | null;
      if (result?.error?.details?.some(item => item.reason === "SERVICE_DISABLED")) {
        return error("Google Sheets API belum aktif pada project akun layanan.", 502);
      }
      if (google.status === 403 || google.status === 404) {
        return error("Google Sheets menolak akses spreadsheet uji (" + google.status + ").", 502);
      }
      return error("Permintaan Google Sheets gagal (" + google.status + ").", 502);
    }
    const result = await google.json() as { values?: unknown[][] };
    const rows = result.values ?? [];
    if (reader.role === "Admin") return Response.json({ rows }, { headers });

    // The signed staff ID is authoritative. Never infer ownership from names.
    const ownedRows = rows.filter(row => Array.isArray(row) && String(row[1] ?? "").trim() === reader.id)
      .map(row => row.map((cell, index) => reportColumns.has(index) ? cell : null));
    return Response.json({ rows: ownedRows }, { headers });
  } catch {
    return error("Gagal pada tahap " + stage + ".", 502);
  }
}

