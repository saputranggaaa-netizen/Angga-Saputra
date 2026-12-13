export function canManageBlackbook(role: unknown): boolean {
  return role === "Admin";
}
