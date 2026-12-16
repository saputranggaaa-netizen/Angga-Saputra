// Select only the explicitly configured environment, never a fallback binding.
export function resolveOperationsDb(env: Record<string, unknown>): any {
  const mode = env.DIGIPLUS_PRODUCTION_ENABLED;
  if (mode !== "true" && mode !== "false") return null;
  const production = mode === "true";
  const db = production ? env.DIGIPLUS_OPERATIONS_DB : env.DIGIPLUS_PREVIEW_DB;
  const other = production ? env.DIGIPLUS_PREVIEW_DB : env.DIGIPLUS_OPERATIONS_DB;
  if (!db || db === other || typeof (db as any).prepare !== "function") return null;
  return db;
}
