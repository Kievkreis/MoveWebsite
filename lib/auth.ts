// Studio-only access. Two secrets live in the Vercel project's environment variables:
//   SITE_PASSWORD  the password people type on /login
//   MCP_KEY        the key an agent connector sends, as ?key=… on the MCP address or as a Bearer token
// With neither set (local development), everything stays open.

export const COOKIE = "ms_session";
export const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

// The cookie holds an HMAC of a fixed label keyed by the password, so changing the password logs everyone out.
export async function sessionToken(password: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode("moveset-session-v1")));
}

// Compare without returning early, so timing does not leak how much of a guess was right.
export function same(a: string, b: string) {
  const x = enc.encode(a), y = enc.encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
