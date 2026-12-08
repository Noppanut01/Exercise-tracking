/**
 * Single-person sign-in. The only secret is APP_PASSWORD (set in Netlify's environment
 * variables). A session is a signed cookie: "<expiry>.<HMAC(expiry)>", keyed from the
 * password, so changing the password signs every device out. Web Crypto only, so it runs
 * in middleware (edge) and in route handlers.
 *
 * No APP_PASSWORD (local dev) = sign-in is off.
 */
export const SESSION_COOKIE = "wl_session";
export const SESSION_DAYS = 30;

const enc = new TextEncoder();

export const authEnabled = () => !!process.env.APP_PASSWORD;

function b64url(buf: ArrayBuffer): string {
  let s = "";
  for (const byte of new Uint8Array(buf)) s += String.fromCharCode(byte);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmacKey(): Promise<CryptoKey> {
  const secret = await crypto.subtle.digest("SHA-256", enc.encode(`workout-logger-session-v1:${process.env.APP_PASSWORD ?? ""}`));
  return crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

async function sign(text: string): Promise<string> {
  return b64url(await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(text)));
}

/** Compare two strings without stopping at the first difference. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken(): Promise<string> {
  const exp = String(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return `${exp}.${await sign(exp)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [exp, mac] = token.split(".");
  if (!exp || !mac || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return sameText(mac, await sign(exp));
}

/** Check a typed password by comparing HMACs, so the time taken doesn't depend on how much matches. */
export async function passwordMatches(given: string): Promise<boolean> {
  const real = process.env.APP_PASSWORD;
  if (!real) return false;
  const [a, b] = await Promise.all([sign(`pw:${given}`), sign(`pw:${real}`)]);
  return sameText(a, b);
}

export function sessionCookie(token: string, maxAgeSeconds = SESSION_DAYS * 24 * 60 * 60): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}
