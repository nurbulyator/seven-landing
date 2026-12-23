import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { Secret, TOTP } from "otpauth";

const period = 30;

function encryptionKey() {
  const key = process.env.CMS_TOTP_KEY?.trim() ?? "";
  if (!/^[0-9a-f]{64}$/i.test(key) || key === process.env.SESSION_SECRET?.trim()) {
    throw new Error("CMS_TOTP_KEY must be a separate 32-byte hex key");
  }
  return Buffer.from(key, "hex");
}

export function authenticator(email: string, secret = new Secret({ size: 20 })) {
  return new TOTP({ issuer: "Seven Hills CMS", label: email, secret, algorithm: "SHA1", digits: 6, period });
}

/** Store the seed authenticated against the editor's identity. Keep the key outside Postgres. */
export function encryptSeed(email: string, secret: Secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(email));
  const encrypted = Buffer.concat([cipher.update(secret.bytes), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}

export function decryptSeed(email: string, value: string) {
  const bytes = Buffer.from(value, "base64url");
  if (bytes.length !== 48) throw new Error("Invalid MFA record");
  const cipher = createDecipheriv("aes-256-gcm", encryptionKey(), bytes.subarray(0, 12));
  cipher.setAAD(Buffer.from(email));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Secret.fromHex(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString("hex"));
}

/** Compare with the adjacent time steps for clock skew. The DB consumes the matched step atomically. */
export function matchedStep(otp: TOTP, code: string, timestamp = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const delta = otp.validate({ token: code, timestamp, window: 1 });
  return delta === null ? null : Math.floor(timestamp / (period * 1000)) + delta;
}
