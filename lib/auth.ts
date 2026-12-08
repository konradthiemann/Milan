// Web Crypto only (kein node:crypto): wird von middleware.ts im Edge-Runtime
// importiert. crypto.subtle gibt es dort und in Node 22.
//
// Zwei Cookies:
//  - milan_session: Kind-Login (Username + Passwort), 90 Tage
//  - milan_parent:  Eltern-Freischaltung (separates Passwort), 20 Minuten
// Beide sind `<scope>.<issuedAtMs>.<hmac>` signiert mit AUTH_SECRET.

export const SESSION_COOKIE = "milan_session";
export const PARENT_COOKIE = "milan_parent";
export const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;
export const PARENT_TTL_MS = 20 * 60 * 1000;

type Scope = "child" | "parent";

let signingKey: Promise<CryptoKey> | null = null;

function getSigningKey(): Promise<CryptoKey> {
  if (!signingKey) {
    const secret = process.env.AUTH_SECRET;
    if (!secret) throw new Error("AUTH_SECRET is not set");
    signingKey = crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );
  }
  return signingKey;
}

function toHex(buffer: ArrayBuffer | Uint8Array): string {
  return Array.from(buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]*$/i.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export async function createToken(scope: Scope, issuedAt: number = Date.now()): Promise<string> {
  const payload = `${scope}.${issuedAt}`;
  const key = await getSigningKey();
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return `${payload}.${toHex(sig)}`;
}

export async function verifyToken(
  token: string | null | undefined,
  scope: Scope,
  now: number = Date.now()
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== scope) return false;
  const sig = fromHex(parts[2]);
  if (!sig || sig.length === 0) return false;
  const key = await getSigningKey();
  const valid = await crypto.subtle.verify("HMAC", key, sig, new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!valid) return false;
  const issuedAt = Number(parts[1]);
  if (!Number.isFinite(issuedAt)) return false;
  const ttl = scope === "child" ? SESSION_TTL_MS : PARENT_TTL_MS;
  return now - issuedAt < ttl && issuedAt <= now + 60_000;
}

export function readCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const prefix = `${name}=`;
  const match = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : null;
}

// ---------------------------------------------------------------------------
// Passwort-Hashing: PBKDF2-SHA256 (Web Crypto, keine nativen Abhaengigkeiten —
// laeuft unveraendert auch spaeter in einer TWA-/Capacitor-Huelle serverseitig).

const PBKDF2_ITERATIONS = 210_000;

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
    "deriveBits"
  ]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, material, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string, iterations: number = PBKDF2_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, iterations);
  return `pbkdf2$${iterations}$${toHex(salt)}$${toHex(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, iter, saltHex, hashHex] = stored.split("$");
  const salt = fromHex(saltHex ?? "");
  const expected = fromHex(hashHex ?? "");
  const iterations = Number(iter);
  if (algo !== "pbkdf2" || !salt || !expected || !Number.isInteger(iterations) || iterations <= 0) return false;
  const actual = await pbkdf2(password, salt, iterations);
  return safeEqualBytes(actual, expected);
}

export function safeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}
