import { readGoogleSheetsBatch } from "../functions/_lib/google-readonly";
import { buildStaffScorecard, type ScorecardSourceRows } from "../src/lib/staffScorecardSource";

const SHEET_ID = "1v_QCLTDKORjVnByrzo9qRiivdU8CGO99nJri9jBETWM";
const send = (res: any, status: number, data: any) => res.status(status).json(data);
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET") return send(res, 405, { error: "Metode tidak diizinkan." });
  if (req.env?.DIGIPLUS_PRODUCTION_ENABLED !== "true" || req.env?.STAFF_SCORECARD !== "true") {
    return send(res, 503, { error: "Staff 360° sedang Maintenance.", maintenance: true });
  }
  const identity = req.identity || null;
  if (!identity || !["Admin", "PIC", "Staff"].includes(identity.role)) return send(res, 401, { error: "Sesi staff diperlukan." });
  const period = new URL(req.url, "https://qf01.invalid").searchParams.get("period") || "";
  if (!/^\d{4}-\d{2}$/.test(period)) return send(res, 400, { error: "Periode harus YYYY-MM." });
  try {
    const ranges = [
      "'DATABASE'!A:X",
      "'Daily Target Staff Time Gone'!A:Z",
      "'CUSTOMER ENGAGEMENT'!A:J",
      "'NIRWANA_TRACKING'!A:K",
    ];
    const [sales, targets, engagement, nirwana] = await readGoogleSheetsBatch(req.env || {}, SHEET_ID, ranges);
    const result = buildStaffScorecard({ sales, targets, engagement, nirwana } satisfies ScorecardSourceRows, period);
    // Staff can review only their own record. Store leaders can review the complete QF01 team.
    if (identity.role === "Staff") {
      result.staff = result.staff.filter(row => row.salesId === String(identity.id));
    }
    return send(res, 200, { ...result, viewer: { role: identity.role, salesId: identity.id } });
  } catch (error) {
    console.error("Staff 360 source unavailable", error);
    return send(res, 503, { error: "Sumber Staff 360° QF01 sementara tidak tersedia.", unavailable: true });
  }
}
