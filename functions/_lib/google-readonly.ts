const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const READ_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";

type Env = Record<string, unknown>;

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

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function serviceAccount(env: Env): { client_email: string; private_key: string } {
  const raw = env.DIGIPLUS_DASHBOARD_READER_JSON;
  if (typeof raw !== "string" || !raw.trim()) throw new Error("SHEETS_READER_NOT_CONFIGURED");
  let parsed: any;
  try { parsed = parseServiceAccountJson(raw); }
  catch { throw new Error("SHEETS_READER_JSON_INVALID"); }
  if (!parsed || typeof parsed.client_email !== "string" || typeof parsed.private_key !== "string") {
    throw new Error("SHEETS_READER_JSON_INVALID");
  }
  return parsed;
}

async function accessToken(env: Env, scope = READ_SCOPE): Promise<string> {
  const account = serviceAccount(env);
  const match = account.private_key.trim().match(/^-----BEGIN PRIVATE KEY-----\s+([A-Za-z0-9+/=\s]+)-----END PRIVATE KEY-----$/);
  if (!match) throw new Error("SHEETS_READER_KEY_INVALID");
  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(atob(match[1].replace(/\s/g, "")), c => c.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const now = Math.floor(Date.now() / 1000);
  const assertionBody = encode({ alg: "RS256", typ: "JWT" }) + "." + encode({
    iss: account.client_email, scope, aud: OAUTH_TOKEN_URL, iat: now, exp: now + 300,
  });
  const signature = Buffer.from(await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(assertionBody),
  )).toString("base64url");
  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    signal: AbortSignal.timeout(9000),
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: assertionBody + "." + signature,
    }),
  });
  const result = await response.json().catch(() => null) as { access_token?: string } | null;
  if (!response.ok || typeof result?.access_token !== "string") {
    throw new Error("SHEETS_OAUTH_HTTP_" + response.status);
  }
  return result.access_token;
}

/** Create Google OAuth tokens with the Cloudflare-compatible Web Crypto signer. */
export async function googleSheetsAccessToken(env: Env, scope = READ_SCOPE): Promise<string> {
  if (!scope || scope.length > 300) throw new Error("SHEETS_SCOPE_INVALID");
  return accessToken(env, scope);
}

/** Restrict writes to the existing test copies or the two authorized Production workbooks. */
export async function googleSheetsWriteToken(env: Env, spreadsheetId: string, kind: "qf01" | "price"): Promise<string> {
  const previewId = kind === "qf01" ? "1TRo9Ve_2R_p8UN5dqS_EuHgbVuI9PNcQtnsWVqpzPqk" : "1ADzmCmLvLkNiG4gtRx10SxEwBqwcAppj3oKfxfbe1aQ";
  const previewBinding = kind === "qf01" ? env.DIGIPLUS_PREVIEW_TEST_QF01_ID : env.DIGIPLUS_PREVIEW_TEST_PRICE_ID;
  const productionId = kind === "qf01" ? "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM" : "14_E-3MB9Fly4nMO3Go2jnU4hev_FgtiMDn0QtLZvh5A";
  const isPreview = spreadsheetId === previewId && previewBinding === previewId;
  const isProduction = env.DIGIPLUS_PRODUCTION_ENABLED === "true" && spreadsheetId === productionId;
  if (!isPreview && !isProduction) throw new Error("Google Sheets write target is not allowed for this environment");
  return accessToken(env, "https://www.googleapis.com/auth/spreadsheets");
}

/** Read one or more ranges from an existing Google workbook. This helper only requests the readonly OAuth scope. */
export async function readGoogleSheetsBatch(
  env: Env, spreadsheetId: string, ranges: string[],
  valueRenderOption: "FORMATTED_VALUE" | "UNFORMATTED_VALUE" | "FORMULA" = "UNFORMATTED_VALUE",
): Promise<unknown[][][]> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(spreadsheetId) || !ranges.length || ranges.length > 10) {
    throw new Error("Sumber Google Sheets tidak valid.");
  }
  const token = await accessToken(env);
  const query = new URLSearchParams();
  for (const range of ranges) query.append("ranges", range);
  query.set("valueRenderOption", valueRenderOption);
  query.set("dateTimeRenderOption", "FORMATTED_STRING");
  const response = await fetch(
    "https://sheets.googleapis.com/v4/spreadsheets/" + spreadsheetId + "/values:batchGet?" + query,
    { headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(12000) },
  );
  const result = await response.json().catch(() => null) as { valueRanges?: { values?: unknown[][] }[] } | null;
  if (!response.ok || !Array.isArray(result?.valueRanges)) {
    throw new Error("SHEETS_API_HTTP_" + response.status);
  }
  return result.valueRanges.map(range => Array.isArray(range.values) ? range.values : []);
}

/** Write OAuth only for the fixed existing Preview price workbook. */
export async function previewPriceWriteToken(env: Env, spreadsheetId: string): Promise<string> {
  if (spreadsheetId !== "1ADzmCmLvLkNiG4gtRx10SxEwBqwcAppj3oKfxfbe1aQ" || env.DIGIPLUS_PREVIEW_TEST_PRICE_ID !== spreadsheetId) {
    throw new Error("Preview test workbook required");
  }
  return accessToken(env, "https://www.googleapis.com/auth/spreadsheets");
}

/** OAuth for the fixed QF01 test workbook; never use this for original QF01. */
export async function previewQf01Token(env: Env, spreadsheetId: string, write: boolean): Promise<string> {
  if (spreadsheetId !== "1TRo9Ve_2R_p8UN5dqS_EuHgbVuI9PNcQtnsWVqpzPqk" || env.DIGIPLUS_PREVIEW_TEST_QF01_ID !== spreadsheetId) {
    throw new Error("QF01 Preview test workbook required");
  }
  return accessToken(env, write ? "https://www.googleapis.com/auth/spreadsheets" : READ_SCOPE);
}
