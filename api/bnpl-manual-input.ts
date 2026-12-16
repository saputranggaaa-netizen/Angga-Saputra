import { resolveOperationsDb } from "../functions/_lib/operations-db";
import { googleSheetsWriteToken, previewQf01Token, readGoogleSheetsBatch } from "../functions/_lib/google-readonly";

const PREVIEW_QF01_ID = "1TRo9Ve_2R_p8UN5dqS_EuHgbVuI9PNcQtnsWVqpzPqk";
const PRODUCTION_QF01_ID = "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const PARTNERS = ["Kredivo", "Indodana", "HCI", "Laku 6", "Shopeepaylater", "Akulaku", "SF+"] as const;
const FIRST_ROW = 14;
const LAST_ROW = 1008;
const HEADER_ROW = 13;

const clean = (value: unknown) => String(value ?? "").trim();
const invoiceKey = (value: unknown) => clean(value).replace(/\.0$/, "");
const rupiahValue = (value: unknown) => {
  if (typeof value === "number") return Number.isSafeInteger(value) ? value : NaN;
  const raw = clean(value);
  if (!raw) return NaN;
  const parsed = Number(raw.replace(/[^0-9-]/g, ""));
  return Number.isSafeInteger(parsed) ? parsed : NaN;
};
const isBlank = (value: unknown) => value === undefined || value === null || clean(value) === "";
const json = (res: any, status: number, body: unknown) => res.status(status).json(body);

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  const env = (req.env || {}) as Record<string, unknown>;
  if (env.BNPL_MANUAL_INPUT !== "true") {
    return json(res, 503, { error: "Input manual BNPL sedang dalam Maintenance.", maintenance: true, feature: "BNPL_MANUAL_INPUT" });
  }
  const identity = req.identity;
  if (!identity || !/^[0-9]{4,20}$/.test(String(identity.id || "")) ||
      !["Admin", "PIC", "Staff"].includes(String(identity.role))) {
    return json(res, 401, { error: "Sesi staff diperlukan." });
  }
  if (req.method !== "GET" && req.method !== "POST") return json(res, 405, { error: "Metode tidak diizinkan." });

  const production = env.DIGIPLUS_PRODUCTION_ENABLED === "true";
  const spreadsheetId = production ? PRODUCTION_QF01_ID : PREVIEW_QF01_ID;
  // The sheet allocates a shared first empty row, so serialize all app writes per workbook.
  const db = resolveOperationsDb(env);
  let owner = "";
  let writePending = false;
  try {
    const [headerRows] = await readGoogleSheetsBatch(env, spreadsheetId, ["'BNPL'!G13:I13"], "FORMATTED_VALUE");
    const header = headerRows?.[0]?.map(clean) || [];
    if (!header[0]?.includes("No Invoice") || !header[1]?.includes("Nominal") || !header[2]?.includes("Tender Partner")) {
      return json(res, 503, { error: "Struktur tab BNPL tidak sesuai. Tidak ada data yang ditulis.", unavailable: true });
    }
    if (typeof db?.prepare !== "function") return json(res,503,{error:"Pengaman transaksi BNPL belum tersedia.",maintenance:true});
    if (req.method === "GET") {
      return json(res, 200, { available: true, tab: "BNPL", writeRange: "G:I", partners: PARTNERS });
    }

    const body = req.body || {};
    const invoice = invoiceKey(body.invoice);
    const amount = typeof body.amount === "number" ? body.amount : Number(clean(body.amount).replace(/[.,\s]/g, ""));
    const tender = clean(body.tender);
    if (!/^[A-Za-z0-9][A-Za-z0-9/_-]{3,39}$/.test(invoice)) {
      return json(res, 400, { error: "Nomor invoice tidak valid." });
    }
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return json(res, 400, { error: "Nominal transaksi harus berupa angka rupiah bulat di atas 0." });
    }
    if (!(PARTNERS as readonly string[]).includes(tender)) {
      return json(res, 400, { error: "Tender partner tidak sesuai pilihan yang tersedia." });
    }

    await db.prepare("CREATE TABLE IF NOT EXISTS bnpl_write_lock (slot INTEGER PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL)").run();
    const nonce = crypto.randomUUID();
    const acquired = await db.prepare("INSERT INTO bnpl_write_lock VALUES(1,?,unixepoch()+120) ON CONFLICT(slot) DO UPDATE SET owner=excluded.owner,expires=excluded.expires WHERE expires<=unixepoch()").bind(nonce).run();
    if (acquired.meta?.changes !== 1) return json(res,409,{error:"Transaksi BNPL lain sedang diproses. Muat ulang terlebih dahulu."});
    owner = nonce;
    const [tableResult, invoiceResult] = await Promise.all([
      readGoogleSheetsBatch(env, spreadsheetId, ["'BNPL'!F14:I1008"], "FORMULA"),
      readGoogleSheetsBatch(env, spreadsheetId, ["'DATABASE'!D1:I16352"], "UNFORMATTED_VALUE"),
    ]);
    const tableRows = tableResult?.[0] || [];
    const invoiceRows = invoiceResult?.[0] || [];
    const sourceTotals = new Map<string, number>();
    const invalidSourceInvoices = new Set<string>();
    for (const row of invoiceRows) {
      const sourceInvoice = invoiceKey(row?.[0]);
      if (!sourceInvoice) continue;
      const lineAmount = rupiahValue(row?.[5]);
      if (!Number.isSafeInteger(lineAmount) || lineAmount < 0) {
        invalidSourceInvoices.add(sourceInvoice);
        continue;
      }
      sourceTotals.set(sourceInvoice, (sourceTotals.get(sourceInvoice) || 0) + lineAmount);
    }
    if (!sourceTotals.has(invoice)) {
      return json(res, 422, { error: "Invoice belum ditemukan di DATABASE. Tidak ada data yang ditulis." });
    }
    const sourceTotal = sourceTotals.get(invoice) || 0;
    if (invalidSourceInvoices.has(invoice) || !Number.isSafeInteger(sourceTotal) || sourceTotal <= 0) {
      return json(res, 422, { error: "Nominal invoice di DATABASE belum valid. Tidak ada data yang ditulis." });
    }

    let targetRow = 0;
    let existingTenderTotal = 0;
    for (let i = 0; i < (tableRows || []).length; i++) {
      const row = tableRows[i] || [];
      const dateFormula = clean(row[0]);
      const existingInvoice = invoiceKey(row[1]);
      const existingTender = clean(row[3]);
      if (existingInvoice === invoice) {
        if (existingTender === tender) {
          return json(res, 409, { error: "Invoice dan tender sudah tercatat pada tab BNPL." });
        }
        const existingAmount = rupiahValue(row[2]);
        if (!Number.isSafeInteger(existingAmount) || existingAmount <= 0) {
          return json(res, 503, { error: "Nominal BNPL existing tidak dapat diverifikasi. Tidak ada data yang ditulis.", unavailable: true });
        }
        existingTenderTotal += existingAmount;
      }
      const rowIsEmpty = isBlank(row[1]) && isBlank(row[2]) && isBlank(row[3]);
      if (!targetRow && rowIsEmpty && dateFormula.startsWith("=")) targetRow = FIRST_ROW + i;
    }
    if (!Number.isSafeInteger(existingTenderTotal) || existingTenderTotal + amount > sourceTotal) {
      return json(res, 422, { error: "Total tender BNPL melebihi nominal invoice di DATABASE. Tidak ada data yang ditulis." });
    }
    if (!targetRow || targetRow > LAST_ROW) {
      return json(res, 503, { error: "Tidak ditemukan baris BNPL kosong dengan formula tanggal. Tidak ada data yang ditulis.", unavailable: true });
    }

    const token = production
      ? await googleSheetsWriteToken(env, spreadsheetId, "qf01")
      : await previewQf01Token(env, spreadsheetId, true);
    const range = "'BNPL'!G" + targetRow + ":I" + targetRow;
    const writeUrl = "https://sheets.googleapis.com/v4/spreadsheets/" + spreadsheetId +
      "/values/" + encodeURIComponent(range) + "?valueInputOption=RAW";
    const [check] = await readGoogleSheetsBatch(env, spreadsheetId, ["'BNPL'!F" + targetRow + ":I" + targetRow], "FORMULA");
    const candidate = check?.[0] || [];
    if (candidate[0] !== tableRows[targetRow-FIRST_ROW]?.[0] || ![1,2,3].every(i=>isBlank(candidate[i])))
      return json(res,409,{error:"Baris BNPL berubah. Muat ulang terlebih dahulu."});
    const stillOwned = await db.prepare("SELECT slot FROM bnpl_write_lock WHERE slot=1 AND owner=? AND expires>unixepoch()+20").bind(owner).first();
    if (!stillOwned) return json(res,409,{error:"Waktu transaksi habis. Periksa kembali tab BNPL."});
    writePending = true;
    const writeResponse = await fetch(writeUrl, {
      method: "PUT",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ values: [[invoice, amount, tender]] }),
      signal: AbortSignal.timeout(10000),
    });
    const writeResult = await writeResponse.json().catch(() => null);
    if (!writeResponse.ok) {
      return json(res, 503, { error: "Google Sheets menolak penyimpanan BNPL. Tidak ada percobaan ulang otomatis.", unavailable: true });
    }

    writePending = false;
    try {
      const [savedRows, dateRows] = await readGoogleSheetsBatch(
        env, spreadsheetId,
        ["'BNPL'!G" + targetRow + ":I" + targetRow, "'BNPL'!F" + targetRow + ":F" + targetRow],
        "FORMATTED_VALUE",
      );
      const saved = savedRows?.[0] || [];
      const date = clean(dateRows?.[0]?.[0]);
      if (invoiceKey(saved[0]) !== invoice || rupiahValue(saved[1]) !== amount || clean(saved[2]) !== tender) {
        return json(res, 202, { ok: true, persisted: true, verified: false, row: targetRow, message: "Data tersimpan; pembacaan ulang Sheet tertunda. Jangan kirim ulang invoice yang sama." });
      }
      return json(res, 201, { ok: true, persisted: true, verified: true, row: targetRow, invoice, amount, tender, date: date || null, updatedRange: writeResult?.updatedRange || range });
    } catch {
      return json(res, 202, { ok: true, persisted: true, verified: false, row: targetRow, message: "Data tersimpan; verifikasi ulang Sheet tertunda. Jangan kirim ulang invoice yang sama." });
    }
  } catch (error) {
    if (writePending) return json(res,503,{error:"Status penyimpanan belum pasti. Periksa tab BNPL sebelum mengirim ulang.",unavailable:true});
    return json(res, 503, { error: "Tab BNPL tidak dapat diakses. Data belum dinyatakan tersimpan.", unavailable: true });
  } finally {
    if (owner && !writePending) {
      try { await db.prepare("DELETE FROM bnpl_write_lock WHERE slot=1 AND owner=?").bind(owner).run(); }
      catch { /* The lease expires automatically. */ }
    }
  }
}
