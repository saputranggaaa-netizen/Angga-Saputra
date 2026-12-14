export function isCloudflarePagesHost(hostname: string): boolean {
  return hostname === "digiplusgrandindonesia.pages.dev" ||
    hostname.endsWith(".digiplusgrandindonesia.pages.dev");
}
