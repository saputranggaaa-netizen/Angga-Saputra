type PreparedStatement = {
  bind(...values: (string | number)[]): PreparedStatement;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};

type PreviewDatabase = { prepare(sql: string): PreparedStatement };
type Identity = { id: string; role: "Admin" | "Staff" | "PIC" };

export async function previewTraffic(
  request: Request, database: PreviewDatabase, identity: Identity, allowCorrection: boolean,
): Promise<Response> {
  const respond = (body: object, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

  if (request.method === "GET") {
    const { results } = await database.prepare(
      "SELECT date, traffic, notes, createdBy FROM preview_traffic ORDER BY date",
    ).all();
    return respond({ rows: results });
  }
  if (request.method !== "POST") return respond({ error: "Metode tidak diizinkan." }, 405);
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return respond({ error: "Asal permintaan tidak diizinkan." }, 403);
  }

  const input = await request.json().catch(() => null) as
    { date?: unknown; traffic?: unknown; notes?: unknown } | null;
  const date = typeof input?.date === "string" ? input.date : "";
  const timestamp = Date.parse(date + "T12:00:00Z");
  const traffic = input?.traffic;
  const notes = typeof input?.notes === "string" ? input.notes.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(timestamp) ||
      new Date(timestamp).toISOString().slice(0, 10) !== date ||
      typeof traffic !== "number" || !Number.isSafeInteger(traffic) ||
      traffic < 0 || traffic > 100000 || notes.length > 500) {
    return respond({ error: "Input traffic tidak valid." }, 400);
  }

  const inserted = await database.prepare(
    "INSERT INTO preview_traffic (date, traffic, notes, createdBy, updatedBy) VALUES (?, ?, ?, ?, ?) ON CONFLICT(date) DO NOTHING",
  ).bind(date, traffic, notes, identity.id, identity.id).run();
  if (inserted.meta.changes === 1) return respond({ ok: true, updated: false }, 201);
  if (identity.role !== "Admin" || !allowCorrection) {
    return respond({ error: "Tanggal sudah diinput. Otorisasi admin diperlukan." }, 409);
  }

  await database.prepare(
    "UPDATE preview_traffic SET traffic = ?, notes = ?, updatedBy = ? WHERE date = ?",
  ).bind(traffic, notes, identity.id, date).run();
  return respond({ ok: true, updated: true });
}
