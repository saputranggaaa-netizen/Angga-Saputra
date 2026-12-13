export type ScoreParts = Record<string, number | null>;
export type NirwanaActivity = { salesId?: unknown; date?: unknown; status?: unknown; features?: unknown };
export type SalesClassification = { lob?: unknown; subLob?: unknown; brand?: unknown; product?: unknown };

export function classifyDeviceCategory(item: SalesClassification): "apple" | "android" | "other" {
  const lob = String(item.lob ?? "").trim().toLowerCase();
  if (lob.includes("apple devices")) return "apple";
  if (lob.includes("android devices")) return "android";
  // A populated non-device LOB (e.g. Accessories/VAS) is authoritative.
  if (lob) return "other";
  const identity = [item.brand, item.subLob, item.product].map(x => String(x ?? "")).join(" ").toLowerCase();
  if (/apple|iphone|ipad|macbook|apple watch/.test(identity)) return "apple";
  if (/samsung|oppo|xiaomi|redmi|huawei|motorola|infinix|android/.test(identity)) return "android";
  return "other";
}

export function weightsTotal100(weights: Record<string, number>): boolean {
  const values = Object.values(weights);
  return values.length > 0 && values.every(value => Number.isFinite(value) && value >= 0 && value <= 100)
    && values.reduce((sum, value) => sum + value, 0) === 100;
}

export function scoreAchievement(actual: number, target: number, weight: number): number | null {
  if (![actual, target, weight].every(Number.isFinite) || target <= 0 || weight < 0) return null;
  return Math.min(1, Math.max(0, actual / target)) * weight;
}

export function scoreAttachment(activityCount: number, uniqueInvoiceCount: number, targetRate: number, weight: number) {
  if (![activityCount, uniqueInvoiceCount, targetRate, weight].every(Number.isFinite) ||
      uniqueInvoiceCount <= 0 || targetRate <= 0 || weight < 0) return { rate: null, score: null };
  const rate = Math.max(0, activityCount) / uniqueInvoiceCount;
  return { rate, score: Math.min(1, rate / targetRate) * weight };
}

export function scoreUnits(units: number, targetUnits: number, weight: number): number | null {
  return scoreAchievement(units, targetUnits, weight);
}

export function scoreWorkDiscipline(verifiedPenaltyPoints: number, weight: number, sourceAvailable: boolean): number | null {
  if (!sourceAvailable || !Number.isFinite(verifiedPenaltyPoints) || !Number.isFinite(weight) || weight < 0) return null;
  return Math.max(0, weight - Math.min(10, Math.max(0, verifiedPenaltyPoints)));
}

export function finalScore(parts: ScoreParts): number | null {
  const values = Object.values(parts);
  if (!values.length || values.some(value => value === null || !Number.isFinite(value))) return null;
  return Math.min(100, Math.max(0, values.reduce((sum, value) => sum + (value || 0), 0)));
}

function parseFeatures(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return null;
  try { return JSON.parse(value); } catch { return null; }
}

/** Existing Nirwana UI defines one valid submitted customer demo as at least one checked feature and FULL/PARTIAL status. Count forms, not feature flags. */
export function countValidAppleWatchTryOns(rows: NirwanaActivity[], salesId: string, period: string): number {
  if (!/^\d{4}-\d{2}$/.test(period)) return 0;
  return rows.filter(row => {
    const id = String(row.salesId ?? "").trim();
    const date = String(row.date ?? "").trim();
    const status = String(row.status ?? "").trim().toUpperCase();
    const features = parseFeatures(row.features);
    return id === salesId && date.startsWith(period + "-") &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) && (status === "FULL" || status === "PARTIAL") &&
      Array.isArray(features) && features.some(feature => feature === true);
  }).length;
}
