export function parseMaster(rows: unknown[][], admin: string, pics: string[]) {
  const clean = (v: unknown) => String(v ?? "").trim().replace(/\s+/g, " ");
  if (rows[0]?.slice(0,3).map(clean).join("|").toLowerCase() !== "nik|staff name|position")
    throw new Error("SHEETS_DIRECTORY_HEADER");
  const directory: Record<string, {name:string;role:"Staff"|"PIC"}> = {};
  const seen = new Set<string>();
  for (const row of rows.slice(1)) {
    const [raw,name,position] = [row[0],row[1],row[2]].map(clean);
    if (!raw && !name && !position) continue;
    const id = raw.replace(/\.0$/, "");
    if (!/^[0-9]{4,20}$/.test(id)) break;
    if (seen.has(id)) { delete directory[id]; continue; }
    seen.add(id);
    if (id === admin || !name || !position || /^(?:total|subtotal|grand total)\b/i.test(name) ||
        /\b(?:non[\s-]?aktif|inactive|resign(?:ed)?|tidak aktif|terminated|disabled|keluar)\b/i.test(position)) continue;
    directory[id] = {name:name.slice(0,120),role:pics.includes(id) ? "PIC" : "Staff"};
  }
  if (!Object.keys(directory).length) throw new Error("SHEETS_DIRECTORY_EMPTY");
  return directory;
}
