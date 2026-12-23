import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";
import { clearHits, clientKey, overLimit, recordHit, resetThrottle, throttleSize } from "../src/site/lib/throttle.ts";

const root = new URL("../", import.meta.url);
const read = (file) => readFile(new URL(file, root), "utf8");

test("the public origin has one source of truth", async () => {
  // sitemap.ts carried its own hardcoded domain, so a deploy on any other host
  // published a sitemap pointing at sevenhills.kz.
  for (const file of ["src/app/sitemap.ts", "src/app/robots.ts", "src/app/(classic)/layout.tsx"]) {
    const source = await read(file);
    assert.match(source, /siteOrigin/, `${file} does not use the shared origin`);
    assert.doesNotMatch(source, /"https:\/\/sevenhills\.kz"/, `${file} hardcodes the domain`);
  }
  assert.match(await read("src/site/site-origin.ts"), /NEXT_PUBLIC_SITE_URL/);
});

test("the social card exists at the size the metadata promises", async () => {
  const file = new URL("public/og.jpg", root);
  await access(file);
  const { size } = await stat(file);
  // The old 1731x909 PNG weighed 1.4 MB and was declared as 1536x1024.
  assert.ok(size < 300_000, `og.jpg is ${size} bytes; crawlers skip heavy cards`);

  const layout = await read("src/app/(classic)/layout.tsx");
  assert.match(layout, /og\.jpg`, width: 1200, height: 630/);
  assert.doesNotMatch(layout, /og\.png/);
});

test("both icon sizes ship, so the tab is not a blank page glyph", async () => {
  await access(new URL("src/app/icon.png", root));
  await access(new URL("src/app/apple-icon.png", root));
});

test("the health endpoint fails the release when the database is unreachable", async () => {
  const source = await read("src/app/api/health/route.ts");
  assert.match(source, /status: ok \? 200 : 503/);
  assert.match(source, /cache-control": "no-store/);
  // Missing media storage breaks CMS uploads only; it must not roll back.
  assert.doesNotMatch(source, /mediaStorageConfigured/);
  assert.doesNotMatch(await read("src/app/robots.ts"), /admin|signin|auth|health/);
});

test("both write endpoints are throttled", async () => {
  for (const file of ["src/app/api/auth/route.ts", "src/app/api/requests/route.ts"]) {
    const source = await read(file);
    assert.match(source, /overLimit\(SCOPE/, `${file} is not throttled`);
    assert.match(source, /status: 429/, `${file} does not answer 429`);
  }
});

test("the throttle counts, expires and clears per scope", () => {
  resetThrottle();
  for (let i = 0; i < 3; i += 1) recordHit("signin", "10.0.0.1", 60_000);
  assert.equal(overLimit("signin", "10.0.0.1", 3), true);
  // Scopes are separate: form spam must not lock an editor out of the CMS.
  assert.equal(overLimit("requests", "10.0.0.1", 3), false);
  assert.equal(overLimit("signin", "10.0.0.2", 3), false);

  clearHits("signin", "10.0.0.1");
  assert.equal(overLimit("signin", "10.0.0.1", 3), false);

  recordHit("signin", "10.0.0.3", -1); // already expired
  assert.equal(overLimit("signin", "10.0.0.3", 1), false);
});

test("a rotating X-Forwarded-For cannot grow the throttle map without bound", () => {
  resetThrottle();
  for (let i = 0; i < 12_000; i += 1) recordHit("requests", `10.1.${i >> 8}.${i & 255}`, 60_000);
  assert.ok(throttleSize() <= 10_000, `throttle map grew to ${throttleSize()} entries`);
  // The cap evicts the oldest keys, so the first attacker address is gone.
  assert.equal(overLimit("requests", "10.1.0.0", 1), false);
});

test("the caller key comes from the proxy header, not the socket", () => {
  const request = new Request("https://example.test", { headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" } });
  assert.equal(clientKey(request), "203.0.113.7");
  assert.equal(clientKey(new Request("https://example.test")), "unknown");
});

test("a dependency outage does not turn media into a 500", async () => {
  const source = await read("src/app/api/media/[id]/route.ts");

  // Both the row lookup and the object fetch used to throw straight out of the
  // handler. Next answered 500, and because this route backs an <img> the only
  // visible symptom was a broken image.
  assert.equal((source.match(/try \{/g) ?? []).length, 2, "both dependency calls must be guarded");
  assert.match(source, /catch \(error\) \{\s*console\.error\(`media \$\{id\}: database unavailable`/);
  assert.match(source, /catch \(error\) \{\s*console\.error\(`media \$\{id\}: object storage unavailable`/);

  // 503 for "the storage is down", 404 for "there is no such asset" — the
  // distinction every other route in the app already makes.
  assert.match(source, /status: 503/);
  assert.match(source, /"retry-after": "30"/);
  // Neither error may be cached, or a CDN pins a hole where the image was.
  const errorResponses = source.match(/status: (?:404|503)[\s\S]{0,120}?\}/g) ?? [];
  assert.equal(errorResponses.length, 2);
  for (const response of errorResponses) {
    assert.match(response, /cache-control": "no-store/, response);
  }
  // The success path still caches.
  assert.match(source, /"cache-control": "public, max-age=3600/);
});

test("review fixes on the public and auth endpoints stay fixed", async () => {
  // A sign-in attempt is counted before the slow password check, so requests
  // sent at once cannot all slip under the limit.
  const auth = await read("src/app/api/auth/route.ts");
  assert.ok(auth.indexOf("recordHit(SCOPE, key, WINDOW_MS)") < auth.indexOf("await verifyPassword("), "the attempt must be counted before verifying");
  // Only JSON: another site cannot post a plain-text request from a visitor's browser.
  const requests = await read("src/app/api/requests/route.ts");
  assert.match(requests, /mediaType\(request\) !== "application\/json"\) \{\s*return Response\.json\([^)]*\{ status: 415 \}/);
  // An SVG stored before uploads stopped taking them is served sandboxed.
  const media = await read("src/app/api/media/[id]/route.ts");
  assert.match(media, /content-security-policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox"/);
  // A taken address is 409; a database failure is not reported as one.
  const content = await read("src/app/api/admin/content/route.ts");
  assert.match(content, /code === "23505"/);
  assert.match(content, /status: 503/);
  // Two changes to one section's layout do not quietly undo each other.
  const catalogue = await read("src/site/sections/catalogue.ts");
  assert.match(catalogue, /WHERE key = \? AND value = \?/);
  assert.match(catalogue, /ON CONFLICT\(key\) DO NOTHING RETURNING key/);
  assert.match(await read("src/app/api/admin/sections/catalogue/route.ts"), /error instanceof CatalogueConflict\) return fail\([^)]*409\)/);
  // Both request dialogs keep the keyboard inside and give the focus back:
  // the landing's is a native modal <dialog>, the AE/CZ one has its own trap.
  assert.match(await read("src/components/site/RequestDialog.tsx"), /<dialog\b/);
  assert.match(await read("src/components/v7/ContactV7.tsx"), /dialogRef\.current\?\.showModal\(\)/);
  assert.match(await read("src/site/components/section/chrome.tsx"), /useModalFocus\(open, close, panelRef\)/);
  assert.match(await read("src/site/components/section/chrome.tsx"), /className="contact-backdrop" onClick=\{close\} aria-label=\{actions\.closeForm\} tabIndex=\{-1\}/);
});
