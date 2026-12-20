import { buildAccessories, type AccessorySale } from "./accessoriesIntelligence";
export type ScorecardSourceRows = { sales: unknown[][]; targets: unknown[][]; engagement: unknown[][]; nirwana: unknown[][] };
type Row = Record<string, any>;
const norm = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
function headerIndex(headers: unknown[], aliases: string[], fallback = -1) {
  const wanted = new Set(aliases.map(norm));
  const found = headers.findIndex(value => wanted.has(norm(value)));
  return found >= 0 ? found : fallback;
}
function value(row: unknown[], index: number): unknown { return index >= 0 ? row[index] : undefined; }
function amount(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const clean = String(value ?? "").replace(/[^0-9,.-]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
  const parsed = Number(clean); return Number.isFinite(parsed) ? parsed : 0;
}
function ratio(value: unknown): number | null {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? (value > 1 ? value / 100 : value) : null;
  const text = String(value).trim();
  const parsed = Number(text.replace(/%/g, "").replace(",", ".").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? (text.includes("%") || parsed > 1 ? parsed / 100 : parsed) : null;
}
export function isoSheetDate(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(Date.UTC(1899, 11, 30) + value * 86400000);
    return date.toISOString().slice(0, 10);
  }
  const text = String(value ?? "").trim();
  let match = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) return match[1] + "-" + match[2].padStart(2, "0") + "-" + match[3].padStart(2, "0");
  match = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (match) return match[3] + "-" + match[2].padStart(2, "0") + "-" + match[1].padStart(2, "0");
  return null;
}
export function sheetMonthPeriod(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(Date.UTC(1899, 11, 30) + value * 86400000);
    return date.toISOString().slice(0, 7);
  }
  const text = String(value ?? "").trim().toLowerCase();
  const yearMonth = text.match(/^(\d{4})[-/](\d{1,2})$/);
  if (yearMonth && Number(yearMonth[2]) >= 1 && Number(yearMonth[2]) <= 12) return yearMonth[1] + "-" + yearMonth[2].padStart(2, "0");
  const date = isoSheetDate(value);
  if (date) return date.slice(0, 7);
  const compact = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const months: Record<string, string> = {
    januari: "01", january: "01", jan: "01",
    februari: "02", february: "02", feb: "02",
    maret: "03", march: "03", mar: "03",
    april: "04", apr: "04",
    mei: "05", may: "05",
    juni: "06", june: "06", jun: "06",
    juli: "07", july: "07", jul: "07",
    agustus: "08", august: "08", agu: "08", aug: "08",
    september: "09", sep: "09",
    oktober: "10", october: "10", okt: "10", oct: "10",
    november: "11", nov: "11",
    desember: "12", december: "12", des: "12", dec: "12",
  };
  const monthYear = compact.match(/([a-z]+)\s+(\d{4})/);
  if (monthYear && months[monthYear[1]]) return monthYear[2] + "-" + months[monthYear[1]];
  const numeric = compact.match(/^(\d{1,2})[/-](\d{4})$/);
  if (numeric && Number(numeric[1]) >= 1 && Number(numeric[1]) <= 12) return numeric[2] + "-" + numeric[1].padStart(2, "0");
  return null;
}
function isApple(brand: string) { return /^(apple|iphone|ipad|macbook|watch|airpods)$/.test(brand.toLowerCase()); }
function isAndroid(brand: string) { return /^(samsung|oppo|xiaomi|huawei|motorola|infinix)$/.test(brand.toLowerCase()); }
function deviceLob(group: unknown, productType: unknown, brand: unknown): string {
  const g = String(group ?? "").trim(), p = String(productType ?? "").trim(), b = String(brand ?? "").trim();
  const combined = (g + " " + p).toLowerCase();
  if (/apple devices|apple device/.test(combined)) return "Apple Devices";
  if (/android devices|android device/.test(combined)) return "Android Devices";
  if (/accessor|\bvas\b/.test(combined)) return g || p;
  if (/\bdevices?\b/.test(combined)) return isApple(b) ? "Apple Devices" : isAndroid(b) ? "Android Devices" : g || p;
  return g || p;
}
function dateInPeriod(value: unknown, period: string) {
  const date = isoSheetDate(value); return date?.startsWith(period + "-") ? date : null;
}
export function buildStaffScorecard(rows: ScorecardSourceRows, period: string) {
  if (!/^\d{4}-\d{2}$/.test(period)) throw new Error("Invalid scorecard period");
  const salesRows = Array.isArray(rows.sales) ? rows.sales : [];
  const salesHeaders = salesRows[0] || [];
  const si = {
    date: headerIndex(salesHeaders, ["Date"], 0), id: headerIndex(salesHeaders, ["Sales ID", "SalesId"], 1),
    name: headerIndex(salesHeaders, ["Sales Name", "SalesName"], 2), invoice: headerIndex(salesHeaders, ["Invoice", "Invoice No", "No Invoice"], 3),
    qty: headerIndex(salesHeaders, ["Qty", "Quantity"], 7), amount: headerIndex(salesHeaders, ["Amount", "Sales Amount"], 8),
    productType: headerIndex(salesHeaders, ["Product Type"], 9), brand: headerIndex(salesHeaders, ["Brand Name", "Brand"], 10),
    group: headerIndex(salesHeaders, ["Group Category", "LOB"], 11),
  };
  const nameById = new Map<string, string>();
  const staff = new Map<string, Row>();
  const accessoryRows:AccessorySale[]=[];
  for (const row of salesRows.slice(1)) {
    const id = String(value(row, si.id) ?? "").trim(), name = String(value(row, si.name) ?? "").trim();
    if (!/^\d{4,20}$/.test(id) || !name) continue;
    nameById.set(id, name);
    const date = dateInPeriod(value(row, si.date), period); if (!date) continue;
    const person = staff.get(id) || { salesId: id, salesName: name, amount: 0, appleUnits: 0, androidUnits: 0, invoices: new Set<string>() };
    person.amount += amount(value(row, si.amount));
    const invoice = String(value(row, si.invoice) ?? "").trim(); if (invoice) person.invoices.add(invoice);
    const qty = amount(value(row, si.qty));
    accessoryRows.push({salesId:id,salesName:name,invoice,qty,amount:amount(value(row,si.amount)),groupCategory:String(value(row,si.group)??""),productType:String(value(row,si.productType)??""),brand:String(value(row,si.brand)??"")});
    const lob = deviceLob(value(row, si.group), value(row, si.productType), value(row, si.brand));
    if (lob === "Apple Devices") person.appleUnits += qty;
    if (lob === "Android Devices") person.androidUnits += qty;
    staff.set(id, person);
  }
  const targetRows = Array.isArray(rows.targets) ? rows.targets : [];
  // Range Pembagian target!B:G: Bulan, NIK, Nama Staff, (unused), Bobot target, Total Target MTD.
  const targetHeaderIndex = targetRows.findIndex(row =>
    norm(value(row, 0)) === "bulan" &&
    norm(value(row, 1)) === "nik" &&
    norm(value(row, 5)).includes("totaltargetmtd")
  );
  const targetById = new Map<string, number>(), targetWeightById = new Map<string, number | null>();
  if (targetHeaderIndex >= 0) {
    for (const row of targetRows.slice(targetHeaderIndex + 1)) {
      const rowPeriod = sheetMonthPeriod(value(row, 0));
      const id = String(value(row, 1) ?? "").trim();
      if (rowPeriod !== period || !/^\d{4,20}$/.test(id)) continue;
      const name = String(value(row, 2) ?? "").trim();
      targetById.set(id, amount(value(row, 5)));
      targetWeightById.set(id, ratio(value(row, 4)));
      if (!staff.has(id)) {
        staff.set(id, { salesId: id, salesName: nameById.get(id) || name, amount: 0, appleUnits: 0, androidUnits: 0, invoices: new Set<string>() });
      }
    }
  }
  const activities = new Map<string, { cx: number; googleReview: number; newMember: number }>();
  const engagementRows = Array.isArray(rows.engagement) ? rows.engagement : [], eh = engagementRows[0] || [];
  const ei = { date: headerIndex(eh, ["Activity Date", "Date"], 1), id: headerIndex(eh, ["Sales ID", "SalesId"], 2), category: headerIndex(eh, ["Category"], 4), qty: headerIndex(eh, ["Qty", "Quantity"], 5), status: headerIndex(eh, ["Status"], 8) };
  for (const row of engagementRows.slice(1)) {
    if (!dateInPeriod(value(row, ei.date), period)) continue;
    const status = norm(value(row, ei.status)); if (status && !["active", "approved", "complete", "completed"].includes(status)) continue;
    const id = String(value(row, ei.id) ?? "").trim(), cat = norm(value(row, ei.category)); if (!/^\d{4,20}$/.test(id)) continue;
    const item = activities.get(id) || { cx: 0, googleReview: 0, newMember: 0 }, qty = amount(value(row, ei.qty));
    if (cat.includes("cx") || cat.includes("customerengagement")) item.cx += qty;
    if (cat.includes("googlereview") || cat.includes("review")) item.googleReview += qty;
    if (cat.includes("newmember") || cat.includes("mapclub")) item.newMember += qty;
    activities.set(id, item);
  }
  const nirwanaRows = Array.isArray(rows.nirwana) ? rows.nirwana : [], nh = nirwanaRows[0] || [];
  const ni = { date: headerIndex(nh, ["Date"], 0), id: headerIndex(nh, ["Sales ID", "SalesId"], 1), status: headerIndex(nh, ["Demo Status", "Status"], 8), tryOn: headerIndex(nh, ["Try On", "Apple Watch Try On"], -1) };
  const nirwana = nirwanaRows.slice(1).filter(row => !!dateInPeriod(value(row, ni.date), period)).map(row => ({
    salesId: String(value(row, ni.id) ?? "").trim(), date: isoSheetDate(value(row, ni.date)), status: String(value(row, ni.status) ?? ""), tryOn: ni.tryOn >= 0 ? value(row, ni.tryOn) : null,
  }));
  const accessoriesById=new Map(buildAccessories(accessoryRows).map(x=>[x.salesId,x]));
  const result = [...staff.values()].map(person => {
    const activity = activities.get(person.salesId) || { cx: 0, googleReview: 0, newMember: 0 };
    return { salesId: person.salesId, salesName: person.salesName, amount: person.amount, appleUnits: person.appleUnits, androidUnits: person.androidUnits, uniqueInvoices: person.invoices.size, targetAmount: targetById.get(person.salesId) ?? null, targetWeight: targetWeightById.get(person.salesId) ?? null, accessories:accessoriesById.get(person.salesId)??null, activities: activity, attachmentCount: activity.cx + activity.googleReview + activity.newMember, attachmentRate: person.invoices.size ? (activity.cx + activity.googleReview + activity.newMember) / person.invoices.size : null };
  }).sort((a, b) => (b.attachmentRate ?? -1) - (a.attachmentRate ?? -1));
  return { period, staff: result, nirwana, sources: { sales: true, targets: targetHeaderIndex >= 0, engagement: true, nirwana: true, appleWatchTryOn: ni.tryOn >= 0 }, targetPeriod: period };
}
