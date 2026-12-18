const tokenUrl = "https://oauth2.googleapis.com/token";
const readScope = "https://www.googleapis.com/auth/spreadsheets.readonly";
// Read-only QF01 source tabs. These IDs are pinned to the existing workbook.
const PREVIEW_QF01_SHEET_ID = "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const defaultTabs = {
  sales: { sheetId: 602901290, endColumnIndex: 24 },       // DATABASE A:X
  financing: { sheetId: 2697970, endColumnIndex: 7 },      // BNPL DATABASE A:G
  targets: { sheetId: 685849310, endColumnIndex: 25 },     // Pembagian target A:Y
  previousYear: { sheetId: 1473007559, endColumnIndex: 15 }, // breakdwon MSR A:O (LFL source)
};
type Tab = keyof typeof defaultTabs;
type DashboardReader = { id: string; role: "Admin" | "Staff" | "PIC" };
const reportColumns = new Set([0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 14, 15, 17, 18, 19, 20, 21]);

export async function readDashboardSheet(request: Request, env: Record<string, unknown>, reader: DashboardReader): Promise<Response> {
  function escapeLiteralNewlinesInsideJsonStrings(raw: string): string {
  let output = "", inString = false, escaped = false;
  for (const char of raw) {
    if (!inString) {
      output += char;
      if (char === '"') inString = true;
      continue;
    }
    if (escaped) {
      output += char;
      escaped = false;
      continue;
    }
    if (char === "\\") {
      output += char;
      escaped = true;
    } else if (char === '"') {
      output += char;
      inString = false;
    } else if (char === "\n") {
      output += "\\n";
    } else if (char === "\r") {
      output += "\\r";
    } else {
      output += char;
    }
  }
  return output;
}
function parseServiceAccountJson(raw: string): any {
  const parseOne = (value: string) => {
    const normalized = value.trim().replace(/^\\uFEFF/, "");
    try { return JSON.parse(normalized); }
    catch { return JSON.parse(escapeLiteralNewlinesInsideJsonStrings(normalized)); }
  };
  const parsed = parseOne(raw);
  return typeof parsed === "string" ? parseOne(parsed) : parsed;
}

const headers = { "Cache-Control": "private, no-store" };
  const error = (message: string, status: number) => Response.json({ error: message }, { status, headers });
  if (request.method !== "GET") return error("Metode tidak diizinkan.", 405);

  const query = new URL(request.url).searchParams;
  const name = query.get("tab");
  if (!name || query.size !== 1 || !Object.hasOwn(defaultTabs, name)) {
    return error("Tab dashboard tidak diizinkan.", 400);
  }

  // The original Vercel client loads targets, financing, and LFL for every authenticated role. Only sales rows are scoped below.

  if (reader.id.startsWith("990000") && name !== "previousYear") {
    const database = env.DIGIPLUS_PREVIEW_DB as { prepare(sql: string): { bind(...values: unknown[]): { all<T>(): Promise<{ results: T[] }> }; all<T>(): Promise<{ results: T[] }> } } | undefined;
    if (!database || typeof database.prepare !== "function") return error("Database akun uji Preview belum terhubung.", 503);
    try {
      if (name === "sales") {
        const statement = reader.role === "Admin"
          ? database.prepare("SELECT * FROM preview_sales ORDER BY txnDate, id")
          : database.prepare("SELECT * FROM preview_sales WHERE salesId = ? ORDER BY txnDate, id").bind(reader.id);
        const { results } = await statement.all<any>();
        const incentives = await database.prepare("SELECT salesId, salesAmount, incentiveAmount FROM preview_incentive").all<any>();
        const incentiveById = new Map(incentives.results.map(row => [String(row.salesId), Number(row.incentiveAmount) || 0]));
        const amountById = new Map(incentives.results.map(row => [String(row.salesId), Number(row.salesAmount) || 0]));
        const monthNames = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
        const rows = results.map((row:any, index:number) => {
          const values:any[] = Array(22).fill(null);
          const date = String(row.txnDate);
          const month = monthNames[Number(date.slice(5,7))-1] + date.slice(0,4);
          values[0]=date; values[1]=row.salesId; values[2]=row.salesName; values[3]=row.invoiceNo; values[4]=row.id;
          values[5]=row.product; values[7]=Number(row.qty)||0; values[8]=Number(row.amount)||0; values[9]=row.subLob;
          values[10]=row.brand; values[11]=row.lob==="Apple Devices"||row.lob==="Android Devices"?"DEVICES":row.lob.toUpperCase();
          values[12]=month; values[14]="W2"; values[15]=row.brand;
          const total=amountById.get(String(row.salesId))||0, incentive=incentiveById.get(String(row.salesId))||0;
          values[17]=Math.round(incentive*(Number(row.amount)||0)/Math.max(total,1));
          return values;
        });
        return Response.json({rows},{headers});
      }
      if (name === "financing") {
        const { results } = await database.prepare("SELECT txnDate, invoiceNo, amount, paymentType, product, qty FROM preview_sales WHERE paymentType != 'Cash' ORDER BY txnDate, id").all<any>();
        const monthNames = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
        return Response.json({rows:results.map(row=>[row.txnDate,row.invoiceNo,row.amount,row.paymentType,row.product,row.qty,monthNames[Number(String(row.txnDate).slice(5,7))-1]+String(row.txnDate).slice(0,4)])},{headers});
      }
      if (name === "targets") {
        const { results } = await database.prepare("SELECT * FROM preview_targets WHERE period = '2026-12' AND salesId != 'STORE' ORDER BY salesId").all<any>();
        const header:any[] = Array(23).fill(null);
        header[1]="Bulan"; header[2]="Nama Staff"; header[4]="Total Target MTD"; header[5]="iPhone"; header[9]="Total Target Apple Devices"; header[10]="Samsung"; header[11]="OPPO"; header[16]="Total Target Android Devices"; header[17]="Accessories"; header[22]="Total Target VAS";
        const value=(row:any)=>{const cells:any[]=Array(23).fill(null);cells[1]="Desember2026";cells[2]=row.salesId==="99000001"?"TEST STAFF":"TEST PIC";cells[4]=Number(row.targetAmount)||0; if(row.salesId==="99000001"){cells[5]=12000000;cells[9]=12000000;cells[10]=5000000;cells[16]=5000000;cells[17]=3000000;}else{cells[5]=3000000;cells[9]=3000000;cells[11]=5000000;cells[16]=5000000;cells[17]=2000000;}return cells;};
        const targetRows=results.filter((row:any)=>reader.role==="Admin"||String(row.salesId)===reader.id).map(row=>value(row));
        return Response.json({rows:[header,...targetRows]},{headers});
      }
      return Response.json({rows:[]},{headers});
    } catch {
      return error("Gagal membaca data sintetis Preview.", 503);
    }
  }

  // The isolated Preview host reads the existing QF01 workbook using the
  // read-only Google service account. All writes remain routed to Preview D1.
  const sheetId = PREVIEW_QF01_SHEET_ID;
  const credentials = env.DIGIPLUS_DASHBOARD_READER_JSON;
  if (typeof credentials !== "string") {
    return error("Sumber data dashboard belum dikonfigurasi.", 503);
  }
  const tab = defaultTabs[name as Tab];
  let account: { client_email?: unknown; private_key?: unknown } | null;
  try {
    account = parseServiceAccountJson(credentials);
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

      const columnName = (index: number) => {
        let value = index;
        let result = "";
        while (value > 0) {
          const remainder = (value - 1) % 26;
          result = String.fromCharCode(65 + remainder) + result;
          value = Math.floor((value - 1) / 26);
        }
        return result;
      };
      const range = `'${title.replace(/'/g, "''")}'!A:${columnName(tab.endColumnIndex)}`;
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
        return error("Google Sheets menolak akses workbook QF01 (" + google.status + ").", 502);
      }
      return error("Permintaan Google Sheets gagal (" + google.status + ").", 502);
    }
    const result = await google.json() as { values?: unknown[][] };
    const rows = result.values ?? [];
    if (name === "financing") {
      // Manual entries live in BNPL!F:I; keep the read-only performance feed
      // in sync without writing back to either source sheet.
      const workbookResponse = await fetch(spreadsheetUrl + "?fields=sheets(properties(sheetId,title))", {
        headers: googleHeaders,
      });
      if (!workbookResponse.ok) return error("Tidak dapat membaca struktur tab BNPL.", 502);
      const workbook = await workbookResponse.json() as { sheets?: { properties?: { sheetId: number; title: string } }[] };
      const manualTitle = workbook.sheets?.find(sheet => sheet.properties?.title === "BNPL")?.properties?.title;
      if (!manualTitle) return error("Tab input BNPL tidak tersedia.", 502);
      const manualRange = "'" + manualTitle.replace(/'/g, "''") + "'!F:I";
      const manualParams = new URLSearchParams({
        majorDimension: "ROWS",
        valueRenderOption: "UNFORMATTED_VALUE",
        dateTimeRenderOption: "FORMATTED_STRING",
      });
      const manualResponse = await fetch(`${spreadsheetUrl}/values/${encodeURIComponent(manualRange)}?${manualParams}`, {
        headers: googleHeaders,
      });
      if (!manualResponse.ok) return error("Tidak dapat membaca input BNPL untuk Performance (" + manualResponse.status + ").", 502);
      const manualResult = await manualResponse.json() as { values?: unknown[][] };
      const invoiceKey = (value: unknown) => String(value ?? "").replace(/[^0-9A-Za-z]/g, "").toUpperCase();
      const existingInvoices = new Set(rows.slice(1).map(row => invoiceKey(row?.[1])).filter(Boolean));
      const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
      for (const sourceRow of (manualResult.values ?? []).slice(1)) {
        const [dateValue, invoiceValue, amountValue, tenderValue] = sourceRow;
        const invoice = String(invoiceValue ?? "").trim();
        const key = invoiceKey(invoice);
        const amount = typeof amountValue === "number" ? amountValue : Number(String(amountValue ?? "").replace(/[^0-9]/g, ""));
        const tender = String(tenderValue ?? "").trim();
        if (!key || !amount || !tender || existingInvoices.has(key)) continue;
        const rawDate = String(dateValue ?? "").trim();
        const parts = rawDate.replace(/\//g, "-").split("-").map(Number);
        const year = parts[0] > 999 ? parts[0] : parts[2];
        const month = parts[0] > 999 ? parts[1] : parts[1];
        if (!year || month < 1 || month > 12) continue;
        rows.push([rawDate, invoice, amount, tender, "", 1, monthNames[month - 1] + " " + year]);
        existingInvoices.add(key);
      }
    }
    if (reader.role === "Admin" || name !== "sales") return Response.json({ rows }, { headers });

    // Vercel's original client reads the full store sales sheet for every
    // authenticated role so store metrics, rankings, Whiteboard, and staff
    // comparisons use the same complete dataset. Keep the Preview API session
    // protected and return only the columns consumed by the dashboard.
    const reportRows = rows.map(row => Array.isArray(row)
      ? row.map((cell, index) => reportColumns.has(index) ? cell : null)
      : row);
    return Response.json({ rows: reportRows }, { headers });
  } catch {
    return error("Gagal pada tahap " + stage + ".", 502);
  }
}

