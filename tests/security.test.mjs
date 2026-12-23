import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { siteOrigin } from "../src/site/site-origin.ts";
import { readEditorJson, readForm, readJsonObject, rejectForeignWrite } from "../src/site/lib/request-security.ts";
import { cleanImage } from "../src/site/lib/upload.ts";
import { verifyPassword } from "../src/site/lib/auth.ts";

const { origin, host } = new URL(siteOrigin);
function write(headers = {}, body = "{}") {
  return new Request(origin, { method: "POST", headers: { origin, host, "content-type": "application/json", ...headers }, body });
}

test("CMS writes require the exact configured origin and host", async () => {
  assert.equal(rejectForeignWrite(write()), null);
  for (const headers of [
    { origin: "null" }, { origin: "https://other.example" }, { host: "other.example" },
    { "sec-fetch-site": "same-site" }, { "sec-fetch-site": "cross-site" },
  ]) {
    assert.equal((await readEditorJson(write(headers))).status, 403);
  }
  const missing = write();
  missing.headers.delete("origin");
  assert.equal(rejectForeignWrite(missing).status, 403);
});

test("size limits apply before parsing, even for streams without a length", async () => {
  assert.equal((await readJsonObject(write({ "content-length": "5000" }), 20)).status, 413);
  assert.equal((await readJsonObject(write({}, '"1234567890"'), 10)).status, 413);
  assert.equal((await readForm(write({ "content-type": "application/x-www-form-urlencoded" }, "p=123"), 4)).status, 413);
  assert.equal((await readEditorJson(write({ "content-type": "application/json-other" }))).status, 415);
  for (const body of ["null", "[]", "false", "{"]) assert.equal((await readEditorJson(write({}, body))).status, 400);
  assert.deepEqual(await readEditorJson(write({ "content-type": "application/json; charset=utf-8" })), {});
});

test("malformed password hashes fail closed", async () => {
  assert.equal(await verifyPassword("test", "scrypt:16384:8:1:AA:"), false);
});

test("uploads require matching format, name and decoded content and strip trailing bytes", async () => {
  const image = sharp({ create: { width: 4, height: 4, channels: 3, background: "red" } });
  const marker = Buffer.from("never-publish-this-trailer");
  for (const type of ["jpeg", "png", "avif", "webp"]) {
    const data = await image.clone().toFormat(type).toBuffer();
    const result = await cleanImage(new File([data, marker], "pic." + type, { type: "image/" + type }));
    assert.ok(result, type);
    assert.equal(result.includes(marker), false);
    assert.equal((await sharp(result).metadata()).width, 4);
  }
  const png = await image.png().toBuffer();
  for (const [body, name] of [[png, "pic.html"], ["<svg/>", "pic.png"], [png.subarray(0, 12), "pic.png"]]) {
    assert.equal(await cleanImage(new File([body], name, { type: "image/png" })), null);
  }
  assert.equal(await cleanImage(new File([png], "pic.jpg", { type: "image/jpeg" })), null);
});
