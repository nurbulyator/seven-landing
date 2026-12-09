import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (file) => readFile(new URL(file, root), "utf8");

// The module reads NEXT_PUBLIC_SITE_URL once, when it loads; a query string
// gives each case a fresh copy of it.
async function load(siteUrl, key) {
  const saved = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = siteUrl;
  try {
    return await import(`../src/site/site-origin.ts?${key}`);
  } finally {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = saved;
  }
}

test("a site at the root of its domain has no base path and keeps every address", async () => {
  const { basePath, siteOrigin, withBasePath } = await load(undefined, "root");
  assert.equal(siteOrigin, "https://sevenhills.kz");
  assert.equal(basePath, "");
  for (const url of ["/", "/api/requests", "/fonts/Commissioner-Regular.woff2"]) assert.equal(withBasePath(url), url);
});

test("a site under a path of a shared domain prefixes its own addresses only", async () => {
  const { basePath, siteOrigin, withBasePath } = await load("https://demo.sevenhills.kz:8443/site/", "demo");
  assert.equal(siteOrigin, "https://demo.sevenhills.kz:8443/site");
  assert.equal(basePath, "/site");

  assert.equal(withBasePath("/api/media/12"), "/site/api/media/12");
  assert.equal(withBasePath("/sitemap.xml"), "/site/sitemap.xml", "a path that only starts with the same letters is not the site's");
  assert.equal(withBasePath("/"), "/site", "the home page is not answered with a redirect");
  assert.equal(withBasePath("/?from=cms"), "/site?from=cms");
  // Already prefixed, or not this app's: as is, so it is safe on any href.
  for (const url of ["/site", "/site/contacts", "https://7hills.ae/en", "//cdn.example/x.js", "#contacts", "mailto:info@7hills.kz", "tel:+77172000000", ""]) {
    assert.equal(withBasePath(url), url);
  }
});

test("the base path comes from the public address and reaches next.config", async () => {
  assert.match(await read("next.config.ts"), /basePath: basePath \|\| undefined/);
  assert.match(await read("src/site/site-origin.ts"), /export const basePath = new URL\(siteOrigin\)\.pathname/);
});

test("addresses Next does not prefix by itself go through withBasePath", async () => {
  // fetch: the CMS client and every public form.
  assert.match(await read("src/app/(classic)/admin/api.ts"), /fetch\(withBasePath\(url\)/);
  for (const file of ["src/components/site/RequestDialog.tsx", "src/components/v7/WorldV7.tsx", "src/components/v7/tourParticles.ts", "src/components/v8/HeroGlobeV8.tsx", "src/app/(site)/request/page.tsx", "src/site/components/section/request-form.tsx", "src/site/components/section/chrome.tsx", "src/app/(classic)/signin/sign-in-form.tsx", "src/app/(classic)/admin/sign-out-button.tsx"]) {
    const source = await read(file);
    assert.doesNotMatch(source, /fetch\(\s*["`]\//, `${file} fetches a root path without the base path`);
  }
  // Pictures, including CMS media stored as /api/media/<id>.
  for (const file of ["src/site/components/theme.tsx", "src/site/components/visual-art.tsx", "src/site/components/rich-art.tsx", "src/app/(classic)/admin/media.tsx"]) {
    assert.doesNotMatch(await read(file), /<(Image|img)\b[^>]*\bsrc=(\{(?!withBasePath\()|"\/)/, `${file} has an image source without the base path`);
  }
  // Plain <a> links: the team sites from «Три страны» opened outside /site on the stand.
  assert.match(await read("src/components/v7/WorldV7.tsx"), /href=\{withBasePath\(site\.href\)\}/);
  // Fonts and the session cookie.
  assert.match(await read("src/app/(classic)/layout.tsx"), /preload\(fontUrl\(face\)/);
  assert.match(await read("src/site/lib/auth.ts"), /path: basePath \|\| "\/"/);
});

test("a test stand is closed to search engines, the real site is not", async () => {
  const { indexingAllowedFor, indexingAllowed } = await load("https://demo.sevenhills.kz:8443/site", "noindex");
  assert.equal(indexingAllowed, false);
  for (const origin of ["https://demo.sevenhills.kz:8443/site", "http://localhost:3000", "https://staging.7hills.kz", "https://dev-site.sevenhills.kz", "https://preview.7hills.cz"]) {
    assert.equal(indexingAllowedFor(origin), false, origin);
  }
  for (const origin of ["https://sevenhills.kz", "https://www.sevenhills.kz", "https://7hills.ae", "https://developers.sevenhills.kz"]) {
    assert.equal(indexingAllowedFor(origin), true, origin);
  }
  for (const layout of ["src/app/(site)/layout.tsx", "src/app/(classic)/layout.tsx", "src/app/(intl)/layout.tsx"]) {
    assert.match(await read(layout), /robots: indexingAllowed \? undefined : \{ index: false, follow: false \}/, layout);
  }
});
