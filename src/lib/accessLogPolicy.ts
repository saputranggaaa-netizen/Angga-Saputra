export function canReadAccessLog(role: unknown): boolean { return role === "Admin"; }
export function canSubmitAccessLogEvent(identityId: unknown, submittedId: unknown): boolean {
  return typeof identityId === "string" && (!submittedId || String(submittedId).trim() === identityId);
}
