import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import {
  allowedEditors,
  createSessionToken,
  hashPassword,
  readSessionToken,
  verifyPassword,
} from "../src/site/lib/auth.ts";

const SECRET = "test-session-secret-at-least-32-characters-long";
const signingKey = () => createHmac("sha256", SECRET).update("seven-hills/cms-session/v2").digest();
const sid = "x".repeat(43);

function withEnv(values, run) {
  const previous = { ...process.env };
  Object.assign(process.env, values);
  try {
    return run();
  } finally {
    for (const key of Object.keys(values)) delete process.env[key];
    Object.assign(process.env, previous);
  }
}

test("accepts the right password and rejects everything else", async () => {
  const stored = await hashPassword("правильный-пароль-редактора");
  assert.equal(await verifyPassword("правильный-пароль-редактора", stored), true);
  assert.equal(await verifyPassword("правильный-пароль-редактор", stored), false);
  assert.equal(await verifyPassword("", stored), false);
  assert.equal(await verifyPassword("правильный-пароль-редактора ", stored), false);
});

test("password hash carries no $ so dotenv cannot corrupt it", async () => {
  // `$` in a .env value is expanded as a variable reference, which silently
  // truncated the hash and made every correct password fail.
  const stored = await hashPassword("пароль-для-проверки-формата");
  assert.doesNotMatch(stored, /\$/);
  assert.equal(stored.split(":").length, 6);
  assert.match(stored, /^scrypt:\d+:\d+:\d+:[\w-]+:[\w-]+$/);
});

test("rejects malformed or unknown hash formats", async () => {
  for (const stored of ["", "scrypt", "scrypt:1:2:3", "bcrypt:16384:8:1:aa:bb", "scrypt:x:8:1:aa:bb"]) {
    assert.equal(await verifyPassword("anything", stored), false, stored);
  }
});

test("a signed session round-trips for an allowlisted editor", () => {
  withEnv({ SESSION_SECRET: SECRET, CMS_ADMIN_EMAILS: "editor@7hills.kz" }, () => {
    const token = createSessionToken("editor@7hills.kz");
    const session = readSessionToken(token.value);
    assert.equal(session?.email, "editor@7hills.kz");
    assert.ok(token.maxAge > 0);
  });
});

test("a tampered payload or signature is refused", () => {
  withEnv({ SESSION_SECRET: SECRET, CMS_ADMIN_EMAILS: "editor@7hills.kz,boss@7hills.kz" }, () => {
    const { value } = createSessionToken("editor@7hills.kz");
    const [body, signature] = value.split(".");

    assert.equal(readSessionToken(`${body}.deadbeef`), null, "forged signature");
    const otherBody = Buffer.from(JSON.stringify({ email: "boss@7hills.kz", exp: 9999999999 }), "utf8")
      .toString("base64url");
    assert.equal(readSessionToken(`${otherBody}.${signature}`), null, "swapped payload");
    assert.equal(readSessionToken(body), null, "signature missing");
    assert.equal(readSessionToken(undefined), null, "no cookie");
  });
});

test("a session signed with another secret is refused", () => {
  const token = withEnv({ SESSION_SECRET: SECRET, CMS_ADMIN_EMAILS: "editor@7hills.kz" }, () =>
    createSessionToken("editor@7hills.kz").value);
  withEnv({ SESSION_SECRET: "a-completely-different-secret-value-32ch", CMS_ADMIN_EMAILS: "editor@7hills.kz" }, () => {
    assert.equal(readSessionToken(token), null);
  });
});

test("each session is unique and old password-only cookies cannot grant access", () => {
  withEnv({ SESSION_SECRET: SECRET, CMS_ADMIN_EMAILS: "editor@7hills.kz" }, () => {
    const first = createSessionToken("editor@7hills.kz");
    const second = createSessionToken("editor@7hills.kz");
    assert.notEqual(first.value, second.value);
    const body = Buffer.from(JSON.stringify({ email: "editor@7hills.kz", exp: 9999999999 })).toString("base64url");
    const legacy = createHmac("sha256", SECRET + "\0old").update(body).digest("base64url");
    assert.equal(readSessionToken(`${body}.${legacy}`), null);
    const missingId = createHmac("sha256", signingKey()).update(body).digest("base64url");
    assert.equal(readSessionToken(`${body}.${missingId}`), null);
  });
});

test("removing an editor from the allowlist revokes their live session", () => {
  const token = withEnv({ SESSION_SECRET: SECRET, CMS_ADMIN_EMAILS: "editor@7hills.kz" }, () =>
    createSessionToken("editor@7hills.kz").value);
  withEnv({ SESSION_SECRET: SECRET, CMS_ADMIN_EMAILS: "someone-else@7hills.kz" }, () => {
    assert.equal(readSessionToken(token), null);
  });
  withEnv({ SESSION_SECRET: SECRET, CMS_ADMIN_EMAILS: "" }, () => {
    assert.equal(readSessionToken(token), null);
  });
});

test("an expired session is refused even when correctly signed", () => {
  withEnv({ SESSION_SECRET: SECRET, CMS_ADMIN_EMAILS: "editor@7hills.kz" }, () => {
    const body = Buffer.from(JSON.stringify({ email: "editor@7hills.kz", exp: 1, sid }), "utf8").toString("base64url");
    const signature = createHmac("sha256", signingKey()).update(body).digest("base64url");
    // Signature is genuine, so only the expiry can reject this token.
    assert.equal(readSessionToken(`${body}.${signature}`), null);

    const future = Buffer.from(JSON.stringify({ email: "editor@7hills.kz", sid, exp: Math.floor(Date.now() / 1000) + 60 }), "utf8").toString("base64url");
    const futureSignature = createHmac("sha256", signingKey()).update(future).digest("base64url");
    assert.equal(readSessionToken(`${future}.${futureSignature}`)?.email, "editor@7hills.kz");
  });
});

test("a short or missing session secret is a hard failure, not an open door", () => {
  withEnv({ SESSION_SECRET: "too-short", CMS_ADMIN_EMAILS: "editor@7hills.kz" }, () => {
    assert.throws(() => createSessionToken("editor@7hills.kz"), /SESSION_SECRET/);
    // Verification must fail closed rather than throw into the request handler.
    assert.equal(readSessionToken("anything.anything"), null);
  });
});

test("the editor allowlist is parsed and normalised", () => {
  withEnv({ CMS_ADMIN_EMAILS: " Editor@7Hills.KZ , boss@7hills.kz ,, " }, () => {
    assert.deepEqual(allowedEditors(), ["editor@7hills.kz", "boss@7hills.kz"]);
  });
  withEnv({ CMS_ADMIN_EMAILS: "" }, () => {
    assert.deepEqual(allowedEditors(), []);
  });
});

test("CMS access reads a signed cookie, never a request header", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../src/site/cms-access.ts", import.meta.url), "utf8");
  const code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");

  // The old implementation trusted a proxy-injected header, which any client
  // can send once the app is self-hosted.
  assert.doesNotMatch(code, /oai-authenticated-user-email/);
  assert.doesNotMatch(code, /\bheaders\s*\(/);
  assert.doesNotMatch(code, /DEV_CMS_BYPASS/);

  assert.match(code, /cookies\s*\(/);
  assert.match(code, /readSessionToken/);
});
