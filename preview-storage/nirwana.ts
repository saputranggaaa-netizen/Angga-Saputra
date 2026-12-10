type Statement = {
  bind(...values: string[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { last_row_id: number } }>;
};
type Database = { prepare(sql: string): Statement };
type Identity = { id: string; name: string; role: "Admin" | "Staff" | "PIC" };

export async function previewNirwana(
  request: Request, database: Database, caller: Identity, findStaff: (id: string) => string | undefined,
): Promise<Response> {
  const respond = (body: object, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

  if (request.method === "GET") {
    const { results } = await database.prepare(
      "SELECT id, date, salesId, salesName, features, status, notes, createdAt FROM preview_nirwana ORDER BY date DESC, id DESC",
    ).all<{ features: string }>();
    return respond({ rows: results.map(row => ({ ...row, features: JSON.parse(row.features) })) });
  }
  if (request.method !== "POST") return respond({ error: "Metode tidak diizinkan." }, 405);
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return respond({ error: "Asal permintaan tidak diizinkan." }, 403);
  }
  const input = await request.json().catch(() => null) as
    { date?: unknown; salesId?: unknown; features?: unknown; notes?: unknown } | null;
  const date = typeof input?.date === "string" ? input.date : "";
  const timestamp = Date.parse(date + "T12:00:00Z");
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
  const salesId = typeof input?.salesId === "string" ? input.salesId.trim() : "";
  const notes = typeof input?.notes === "string" ? input.notes.trim() : "";
  const features = input?.features;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(timestamp) ||
      new Date(timestamp).toISOString().slice(0, 10) !== date || date > today ||
      !/^\d{4,20}$/.test(salesId) || !Array.isArray(features) || features.length !== 5 ||
      !features.every(feature => typeof feature === "boolean") || !features.some(Boolean) ||
      notes.length > 500) {
    return respond({ error: "Pilih tanggal, staff, dan minimal satu fitur demo." }, 400);
  }
  if (caller.role === "Staff" && caller.id !== salesId) {
    return respond({ error: "Staff hanya dapat mencatat demo sendiri." }, 403);
  }
  const salesName = caller.id === salesId ? caller.name : findStaff(salesId);
  if (!salesName) return respond({ error: "Sales ID tidak ditemukan pada direktori uji." }, 400);

  const status = features.every(Boolean) ? "FULL" : "PARTIAL";
  await database.prepare(
    "INSERT INTO preview_nirwana (date, salesId, salesName, features, status, notes, createdAt, createdBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(date, salesId, salesName, JSON.stringify(features), status, notes, new Date().toISOString(), caller.id).run();
  return respond({ ok: true, status }, 201);
}
