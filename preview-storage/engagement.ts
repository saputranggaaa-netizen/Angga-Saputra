type Statement = {
  bind(...values: (string | number)[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};
type Database = { prepare(sql: string): Statement };
type Identity = { id: string; name: string; role: "Admin" | "Staff" | "PIC" };
type StaffLookup = (id: string) => string | undefined;

export async function previewEngagement(
  request: Request, database: Database, caller: Identity, findStaff: StaffLookup, allowDeletion: boolean,
): Promise<Response> {
  const respond = (value: object, status = 200) =>
    Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });

  if (request.method === "GET") {
    const { results } = await database.prepare(
      "SELECT * FROM preview_engagement WHERE status = 'Active' ORDER BY createdAt DESC, id",
    ).all();
    return respond({ rows: results });
  }
  if (request.method !== "POST" && request.method !== "DELETE") {
    return respond({ error: "Metode tidak diizinkan." }, 405);
  }
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return respond({ error: "Asal permintaan tidak diizinkan." }, 403);
  }

  const parsed: unknown = await request.json().catch(() => null);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return respond({ error: "Input aktivitas tidak valid." }, 400);
  }
  const input = parsed as Record<string, unknown>;
  if (request.method === "DELETE") {
    if (caller.role !== "Admin" || !allowDeletion) {
      return respond({ error: "Otorisasi admin diperlukan." }, 403);
    }
    if (typeof input.id !== "string" || !/^[a-f0-9-]{36}$/.test(input.id)) {
      return respond({ error: "ID aktivitas tidak valid." }, 400);
    }
    const result = await database.prepare(
      "UPDATE preview_engagement SET status = 'Deleted', updatedAt = ? WHERE id = ? AND status = 'Active'",
    ).bind(new Date().toISOString(), input.id).run();
    return result.meta.changes === 1
      ? respond({ ok: true })
      : respond({ error: "Aktivitas tidak ditemukan." }, 404);
  }

  const date = typeof input.date === "string" ? input.date : "";
  const timestamp = Date.parse(date + "T12:00:00Z");
  const salesId = typeof input.salesId === "string" ? input.salesId.trim() : "";
  const category = input.category;
  const qty = input.qty;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(timestamp) ||
      new Date(timestamp).toISOString().slice(0, 10) !== date ||
      !/^[A-Za-z0-9][A-Za-z0-9._@-]{0,119}$/.test(salesId) ||
      (category !== "CX" && category !== "New Member" && category !== "Google Review") ||
      typeof qty !== "number" || !Number.isSafeInteger(qty) || qty < 1 || qty > 10000) {
    return respond({ error: "Input aktivitas tidak valid." }, 400);
  }
  if (caller.role === "Staff" && salesId !== caller.id) {
    return respond({ error: "Staff hanya dapat mencatat aktivitas sendiri." }, 403);
  }
  const salesName = salesId === caller.id ? caller.name : findStaff(salesId);
  if (!salesName) return respond({ error: "Sales ID tidak ditemukan pada direktori uji." }, 400);

  const row = {
    id: crypto.randomUUID(), date, salesId, salesName, category, qty, enteredBy: caller.id,
    createdAt: new Date().toISOString(), status: "Active",
  };
  await database.prepare(
    "INSERT INTO preview_engagement (id, date, salesId, salesName, category, qty, enteredBy, createdAt, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(row.id, row.date, row.salesId, row.salesName, row.category, row.qty, row.enteredBy, row.createdAt, row.status).run();
  return respond({ row }, 201);
}
