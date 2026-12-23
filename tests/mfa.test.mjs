import assert from "node:assert/strict";
import test from "node:test";
import { Secret } from "otpauth";
import { authenticator, decryptSeed, encryptSeed, matchedStep } from "../src/site/lib/mfa.ts";

const email = "test@example.org";

test("RFC 6238 SHA1 vectors with 6 digits, a one-step tolerance and leading zeroes", () => {
  const otp = authenticator(email, Secret.fromUTF8("12345678901234567890"));
  for (const [second, code] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"]]) {
    const step = Math.floor(second / 30);
    for (const skew of [-30, 0, 30]) assert.equal(matchedStep(otp, code, (second + skew) * 1000), step);
    assert.equal(matchedStep(otp, code, (second + 60) * 1000), null);
  }
  for (const token of ["", "81804", " 81804", "0x1234", "1234567"]) assert.equal(matchedStep(otp, token), null);
});

test("encrypted seeds bind to one editor and fail closed on corrupted data, missing or reused keys", () => {
  const original = process.env.CMS_TOTP_KEY;
  const session = process.env.SESSION_SECRET;
  const secret = authenticator(email).secret;
  try {
    process.env.CMS_TOTP_KEY = "a1".repeat(32);
    const encrypted = encryptSeed(email, secret);
    assert.notEqual(encrypted, encryptSeed(email, secret));
    assert.equal(decryptSeed(email, encrypted).base32, secret.base32);
    assert.throws(() => decryptSeed("second@example.org", encrypted));
    const bytes = Buffer.from(encrypted, "base64url");
    bytes[30] ^= 1;
    assert.throws(() => decryptSeed(email, bytes.toString("base64url")));
    process.env.CMS_TOTP_KEY = "b2".repeat(32);
    assert.throws(() => decryptSeed(email, encrypted));
    process.env.SESSION_SECRET = process.env.CMS_TOTP_KEY;
    assert.throws(() => encryptSeed(email, secret));
    delete process.env.CMS_TOTP_KEY;
    assert.throws(() => encryptSeed(email, secret));
  } finally {
    if (session === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = session;
    if (original === undefined) delete process.env.CMS_TOTP_KEY;
    else process.env.CMS_TOTP_KEY = original;
  }
});
