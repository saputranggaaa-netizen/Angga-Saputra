export type ScoreParts = Record<string, number | null>;
export type NirwanaActivity = { salesId?: unknown; date?: unknown; status?: unknown; features?: unknown; tryOn?: unknown };
export type SalesClassification = { lob?: unknown; subLob?: unknown; brand?: unknown; product?: unknown };

export function classifyDeviceCategory(item: SalesClassification): "apple" | "android" | "other" {
  const lob = String(item.lob ?? "").trim().toLowerCase();
  if (lob.includes("apple devices")) return "apple";
  if (lob.includes("android devices")) return "android";
  // A populated non-device LOB (e.g. Accessories/VAS) is authoritative.
  if (lob) return "other";
  // Unknown LOB cannot establish that a branded product is a device.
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


export function countValidAppleWatchTryOns(rows:NirwanaActivity[], salesId:string, period:string): number | null {
  let count = 0;
  for(const row of rows){
    if(String(row.salesId??"").trim()!==salesId || !String(row.date).startsWith(period+"-"))continue;
    if(!["FULL","PARTIAL"].includes(String(row.status).toUpperCase()))continue;
    // A demo checklist cannot establish whether a customer actually tried on a watch.
    if(typeof row.tryOn!=="boolean" && row.tryOn!==0 && row.tryOn!==1)return null;
    if(row.tryOn)count++;
  }
  return count;
}
