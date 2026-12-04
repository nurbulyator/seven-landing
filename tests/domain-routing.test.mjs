import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { routeByDomain } from "../src/site/lib/domain-routing.ts";
import { ownOrigin } from "../src/site/site-origin.ts";

const shared = { main: "https://7hills.kz", sections: { ae: null, cz: null } };
const own = { main: "https://7hills.kz", sections: { ae: "https://7hills.ae", cz: "https://7hills.cz" } };
const go = (config, host, pathname, search = "") => routeByDomain({ host, pathname, search }, config);

test("with no domains of their own, the sections stay under /ae and /cz", () => {
  for (const path of ["/", "/ae/en/faq", "/cz/cs/products/foxy", "/admin", "/ae/admin"]) {
    assert.deepEqual(go(shared, "7hills.kz", path), { kind: "pass" });
  }
});

test("a section's domain serves its pages without the prefix", () => {
  assert.deepEqual(go(own, "7hills.ae", "/"), { kind: "rewrite", path: "/ae" });
  assert.deepEqual(go(own, "7hills.ae", "/en/faq"), { kind: "rewrite", path: "/ae/en/faq" });
  assert.deepEqual(go(own, "7hills.cz", "/cs/products/foxy"), { kind: "rewrite", path: "/cz/cs/products/foxy" });
  // Each domain answers for its own robots.txt and sitemap.
  assert.deepEqual(go(own, "7hills.cz", "/robots.txt"), { kind: "rewrite", path: "/cz/robots.txt" });
  assert.deepEqual(go(own, "7hills.ae", "/sitemap.xml"), { kind: "rewrite", path: "/ae/sitemap.xml" });
  // www, letter case and a port are the same site.
  assert.deepEqual(go(own, "WWW.7hills.ae:443", "/ru"), { kind: "rewrite", path: "/ae/ru" });
});

test("old prefixed addresses move to the section's domain for good", () => {
  assert.deepEqual(go(own, "7hills.kz", "/ae/en/faq", "?q=1"), { kind: "redirect", url: "https://7hills.ae/en/faq?q=1", permanent: true });
  assert.deepEqual(go(own, "7hills.kz", "/cz"), { kind: "redirect", url: "https://7hills.cz/", permanent: true });
  assert.deepEqual(go(own, "7hills.ae", "/ae/ar/about-us"), { kind: "redirect", url: "https://7hills.ae/ar/about-us", permanent: true });
  // /aero is not the UAE section.
  assert.deepEqual(go(own, "7hills.kz", "/aero"), { kind: "pass" });
});

test("the CMS of every site stays on the main domain", () => {
  // Its editors and previews are not redirected away…
  assert.deepEqual(go(own, "7hills.kz", "/ae/admin"), { kind: "pass" });
  assert.deepEqual(go(own, "7hills.kz", "/cz/admin/preview", "?page=home"), { kind: "pass" });
  // …and the editor's address on a section domain leads there.
  assert.deepEqual(go(own, "7hills.ae", "/admin"), { kind: "redirect", url: "https://7hills.kz/ae/admin", permanent: false });
  assert.deepEqual(go(own, "7hills.cz", "/cz/admin/preview", "?page=home"), { kind: "redirect", url: "https://7hills.kz/cz/admin/preview?page=home", permanent: false });
  assert.deepEqual(go(own, "7hills.ae", "/signin"), { kind: "redirect", url: "https://7hills.kz/signin", permanent: false });
});

test("a domain may be written with or without the scheme", () => {
  assert.equal(ownOrigin("7hills.ae"), "https://7hills.ae");
  assert.equal(ownOrigin(" https://7hills.cz/ "), "https://7hills.cz");
  assert.equal(ownOrigin(""), null);
  assert.equal(ownOrigin(undefined), null);
});

test("the proxy leaves files and the API alone, but not robots.txt and the sitemap", async () => {
  const proxy = await readFile(new URL("../src/proxy.ts", import.meta.url), "utf8");
  assert.ok(proxy.includes("(?!api/|_next/|"), "the API and Next's files are skipped");
  assert.match(proxy, /"\/robots\.txt"/);
  assert.match(proxy, /"\/sitemap\.xml"/);
  // The section links are built from the same origins.
  for (const file of ["../src/app/(classic)/ae/content/types.ts", "../src/app/(classic)/cz/content/types.ts"]) {
    assert.match(await readFile(new URL(file, import.meta.url), "utf8"), /sectionPrefix\("(ae|cz)"\)/);
  }
});
