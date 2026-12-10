type Account = { name: string; role: "Staff" | "PIC" | "Admin"; salt: string; hash: string };
type Env = { PREVIEW_TEST_ACCOUNTS_JSON?: string; PREVIEW_TEST_SESSION_SECRET?: string };
type Identity = { id: string; name: string; role: "Staff" | "PIC" | "Admin" };

const cookieName = "digiplus_preview_test_session";
const enc = new TextEncoder();
function b64url(bytes: Uint8Array) {
  let value = ""; for (const byte of bytes) value += String.fromCharCode(byte);
  return btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromB64url(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  return Uint8Array.from(atob(padded), char => char.charCodeAt(0));
}
function accounts(env: Env): Record<string, Account> {
  try {
    const value = JSON.parse(env.PREVIEW_TEST_ACCOUNTS_JSON || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return value;
  } catch { return {}; }
}
function equal(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function signature(secret: string, payload: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payload))));
}
async function derive(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromB64url(salt), iterations: 100000 }, key, 256);
  return new Uint8Array(bits);
}
export async function authenticatePreviewTest(env: Env, id: string, password: string) {
  const record = accounts(env)[id];
  const secret = env.PREVIEW_TEST_SESSION_SECRET || "";
  if (!record || !secret || secret.length < 32 || password.length < 8) {
    await derive(password || "invalid-preview-login", record?.salt || "AAAAAAAAAAAAAAAAAAAAAA");
    return null;
  }
  const actual = await derive(password, record.salt);
  let expected: Uint8Array;
  try { expected = fromB64url(record.hash); } catch { return null; }
  if (!equal(actual, expected)) return null;
  return { id, name: record.name, role: record.role } satisfies Identity;
}
export async function issuePreviewTestCookie(env: Env, id: string) {
  const record = accounts(env)[id];
  const secret = env.PREVIEW_TEST_SESSION_SECRET || "";
  if (!record || !secret || secret.length < 32) throw new Error("Preview test auth is not configured.");
  const payload = b64url(enc.encode(JSON.stringify({ id, exp: Date.now() + 8 * 60 * 60 * 1000 })));
  const value = payload + "." + await signature(secret, payload);
  return cookieName + "=" + value + "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800";
}
export async function resolvePreviewTestIdentity(request: Request, env: Env): Promise<Identity | null> {
  const secret = env.PREVIEW_TEST_SESSION_SECRET || "";
  if (!secret || secret.length < 32) return null;
  const raw = (request.headers.get("Cookie") || "").split(";").map(part => part.trim())
    .find(part => part.startsWith(cookieName + "="))?.slice(cookieName.length + 1) || "";
  const [payload, supplied, ...extra] = raw.split(".");
  if (!payload || !supplied || extra.length) return null;
  let expected: Uint8Array;
  try { expected = fromB64url(await signature(secret, payload)); if (!equal(enc.encode(supplied), enc.encode(b64url(expected)))) return null; }
  catch { return null; }
  try {
    const session = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
    const record = accounts(env)[session.id];
    if (!record || typeof session.exp !== "number" || session.exp <= Date.now()) return null;
    return { id: session.id, name: record.name, role: record.role };
  } catch { return null; }
}
export function clearPreviewTestCookie() {
  return cookieName + "=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0";
}
