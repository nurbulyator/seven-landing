import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { catalogSolutions } from "../src/site/catalog-content.js";
import { partners } from "../src/site/site-content.ts";

const root = new URL("../", import.meta.url);
const source = (path) => readFile(new URL(path, root), "utf8");

test("keeps the official company facts and full contact routes visible", async () => {
  const [company, contacts, support] = await Promise.all([
    source("src/app/(site)/company/page.tsx"),
    source("src/app/(site)/contacts/page.tsx"),
    source("src/app/(site)/support/page.tsx"),
  ]);

  assert.match(company, /value: "2005", text: "С этого года/);
  assert.match(company, /value: "150\+"/);
  assert.match(company, /value: "20", text: "Регионов/);
  assert.match(company, /ISO 9001/);
  assert.match(contacts, /287-862/);
  assert.match(contacts, /287-863/);
  assert.match(contacts, /Seven Hills Prague/);
  // The support address comes from the CMS settings, with the official one as
  // the default (see tests/site-contacts.test.mjs).
  assert.match(support, /<EmailLink[^>]*\bsupport\b/);
  assert.match(await source("src/site/lib/site-contacts.ts"), /supportEmail: "support@7hills\.kz"/);
  assert.match(support, /250\+/);
});

test("exposes the complete vendor ecosystem without overloading the homepage", () => {
  for (const vendor of ["1С", "CISCO", "DELL", "KASPERSKY", "FORTINET", "VMWARE", "NEC", "ORACLE", "APC", "CITRIX", "HUAWEI", "IBM", "RED HAT", "MICROSOFT", "NETAPP", "JUNIPER", "MICRO FOCUS", "TREND MICRO"]) {
    assert.ok(partners.includes(vendor), `Missing partner ${vendor}`);
  }
});

test("gives the three official services enough structured detail for their pages", () => {
  for (const slug of ["it-service-management", "vds-vps", "hardware-and-software"]) {
    const entry = catalogSolutions.find((item) => item.slug === slug);
    assert.ok(entry, `Missing ${slug}`);
    assert.ok(entry.points.length >= 5, `${slug} needs a complete capability list`);
    assert.ok(entry.sections?.length >= 2, `${slug} needs readable detail sections`);
  }
});

test("keeps all three editorial feeds and career content CMS-ready", async () => {
  const [insights, careers] = await Promise.all([
    source("src/site/insight-rubrics.ts"),
    source("src/app/(site)/careers/page.tsx"),
  ]);
  assert.match(insights, /Новости компании/);
  assert.match(insights, /Изменения версий/);
  assert.match(insights, /Изменения законодательства/);
  // «Карьера» — без списка вакансий, только приглашение связаться
  assert.doesNotMatch(careers, /publishedListing\("career"\)/, "the careers page lists no vacancies");
  assert.match(careers, /<EmailLink/, "the careers page invites candidates to write");
});

test("the content seed fills the site without overwriting the editors' work", async () => {
  const { readFile } = await import("node:fs/promises");
  const { normaliseSlug } = await import("../src/site/lib/entry-slug.ts");
  const { solutions } = await import("../src/site/site-content.ts");
  const { catalogSolutions } = await import("../src/site/catalog-content.js");
  const seed = await readFile(new URL("../src/db/seed/content.sql", import.meta.url), "utf8");
  // One transaction; existing rows and settings are left as they are.
  assert.match(seed, /^BEGIN;$/m);
  assert.match(seed, /^COMMIT;$/m);
  assert.match(seed, /ON CONFLICT \(collection, slug\) DO NOTHING;/);
  assert.match(seed, /ON CONFLICT \(key\) DO NOTHING;/);
  const rows = [...seed.matchAll(/^\('(direction|solution|insight|career)', '([^']+)',/gm)].map((match) => ({ collection: match[1], slug: match[2] }));
  for (const collection of ["direction", "solution", "insight", "career"]) assert.ok(rows.some((row) => row.collection === collection), `${collection} is filled`);
  for (const { collection, slug } of rows) assert.equal(normaliseSlug(slug), slug, `${collection}/${slug} is an address the CMS would keep`);
  // The lists show the built-in cards and the CMS ones side by side, so a seeded slug must not repeat a built-in one.
  const builtIn = { direction: new Set(solutions.map((item) => item.slug)), solution: new Set(catalogSolutions.map((item) => item.slug)) };
  for (const { collection, slug } of rows) assert.ok(!builtIn[collection]?.has(slug), `${collection}/${slug} duplicates a built-in card`);
});

test("the home hero keeps the mist backdrop and no ribbon, without the temporary switcher", async () => {
  const { readFile, access } = await import("node:fs/promises");
  const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
  const hero = await read("src/components/v8/HeroV8.tsx");
  assert.match(hero, /className="hero-backdrop"/);
  assert.doesNotMatch(hero, /HeroVariantSwitch/);
  await assert.rejects(access(new URL("../src/components/home/heroVariant.ts", import.meta.url)), "the temporary variants are gone");
  const styles = await read("src/app/globals.css");
  assert.doesNotMatch(styles, /data-hero-bg/);
  assert.match(styles, /\.hero-backdrop \{[^}]*rgb\(0 187 196 \/ 0\.28\)/);
  assert.match(await read("src/components/v8/PageGLV8.tsx"), /<PageGL ribbon=\{ribbonRouteV8\} ribbonHidden>/);
  assert.match(await read("src/components/v8/HeroGlobeV8.tsx"), /const SHOW_BAND = false;/);
  // the reel is helped to the middle of the screen once the visitor stops scrolling near it
  assert.match(await read("src/components/v6/ReelV6.tsx"), /useCenterOnRest\(boxRef\)/);
  assert.match(await read("src/components/v6/useCenterOnRest.ts"), /prefers-reduced-motion: reduce/);
});

test("the home reel plays the current film, both formats shipped with their posters", async () => {
  const { readFile, stat } = await import("node:fs/promises");
  const reel = await readFile(new URL("../src/components/v6/ReelV6.tsx", import.meta.url), "utf8");
  const name = reel.match(/const name = `([a-z0-9-]+)\$\{portrait \? "-vertical" : ""\}`;/)?.[1];
  assert.ok(name, "the reel names its film");
  for (const file of [`${name}.mp4`, `${name}.jpg`, `${name}-vertical.mp4`, `${name}-vertical.jpg`]) {
    assert.ok((await stat(new URL(`../public/v8/media/${file}`, import.meta.url))).size > 0, file);
  }
  // the film sources are kept in the repository, the build output is not
  assert.match(await readFile(new URL("../video/film/export.sh", import.meta.url), "utf8"), new RegExp(`public/v8/media/${name}`));
});
