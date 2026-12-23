import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { promisify } from "node:util";
import { basePath } from "../site-origin.ts";

// promisify picks the 3-argument overload, so the cost-parameter form is typed here.
const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
) => Promise<Buffer>;

export const SESSION_COOKIE = process.env.NODE_ENV === "production" && !basePath ? "__Host-sh_session" : "sh_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;
const HASH_PREFIX = "scrypt";
// ":" separates the fields, not "$": dotenv expands $NAME inside .env values,
// which would silently corrupt the hash before it ever reaches this code.
const HASH_SEPARATOR = ":";

export type SessionPayload = { email: string; exp: number; sid: string };

function base64url(input: Buffer): string {
  return input.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(input: string): Buffer {
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function equal(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

function sessionSecret(): Buffer {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters. Generate one with: node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\"");
  }
  return Buffer.from(secret, "utf8");
}

/** A separate signing context invalidates all cookies from the pre-MFA version. */
function signingKey(): Buffer {
  return createHmac("sha256", sessionSecret()).update("seven-hills/cms-session/v2").digest();
}

export function sessionHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Editors allowed into the CMS, lower-cased. Empty list means nobody. */
export function allowedEditors(): string[] {
  return String(process.env.CMS_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/** `scrypt:N:r:p:salt:hash`, numbers decimal and both blobs base64url. */
export async function hashPassword(password: string): Promise<string> {
  const cost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
  const salt = randomBytes(16);
  const derived = await scrypt(password.normalize("NFKC"), salt, 64, cost);
  return [HASH_PREFIX, cost.N, cost.r, cost.p, base64url(salt), base64url(derived)].join(HASH_SEPARATOR);
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.trim().split(HASH_SEPARATOR);
  if (parts.length !== 6 || parts[0] !== HASH_PREFIX) return false;
  const [, rawN, rawR, rawP, rawSalt, rawHash] = parts;
  const cost = { N: Number(rawN), r: Number(rawR), p: Number(rawP), maxmem: 64 * 1024 * 1024 };
  if (!Number.isInteger(cost.N) || !Number.isInteger(cost.r) || !Number.isInteger(cost.p)) return false;
  if (cost.N !== 32768 || cost.r !== 8 || cost.p !== 3 || !/^[\w-]{22}$/.test(rawSalt) || !/^[\w-]{86}$/.test(rawHash)) return false;
  const expected = fromBase64url(rawHash);
  const derived = await scrypt(password.normalize("NFKC"), fromBase64url(rawSalt), expected.length, cost);
  return equal(derived, expected);
}

export function createSessionToken(email: string): { value: string; maxAge: number } {
  const payload: SessionPayload = { sid: randomBytes(32).toString("base64url"), email: email.toLowerCase(), exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS };
  const body = base64url(Buffer.from(JSON.stringify(payload), "utf8"));
  const signature = base64url(createHmac("sha256", signingKey()).update(body).digest());
  return { value: `${body}.${signature}`, maxAge: SESSION_TTL_SECONDS };
}

/**
 * Returns the session only when the signature matches, it has not expired, and
 * the email is still on the allowlist — so removing an editor from
 * CMS_ADMIN_EMAILS revokes their existing cookie immediately.
 */
export function readSessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !/^[\w-]+\.[\w-]{43}$/.test(token)) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  let expected: Buffer;
  try {
    expected = createHmac("sha256", signingKey()).update(body).digest();
  } catch {
    return null;
  }
  if (!equal(fromBase64url(signature), expected)) return null;

  let payload: SessionPayload;
  try {
    payload = JSON.parse(fromBase64url(body).toString("utf8")) as SessionPayload;
  } catch {
    return null;
  }
  if (!payload || typeof payload.email !== "string" || !Number.isSafeInteger(payload.exp) || typeof payload.sid !== "string" || !/^[\w-]{43}$/.test(payload.sid)) return null;
  if (payload.exp * 1000 <= Date.now()) return null;
  if (!allowedEditors().includes(payload.email.toLowerCase())) return null;

  return payload;
}

export function sessionCookieOptions(maxAge: number) {
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    // On a shared domain (demo.sevenhills.kz/site) the cookie stays with this
    // site instead of reaching every other system under the domain.
    path: basePath || "/",
    maxAge,
  };
}
