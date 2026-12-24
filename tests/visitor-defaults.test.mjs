import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { en } from "../src/app/(intl)/ae/content/en.ts";
import { ru } from "../src/app/(intl)/ae/content/ru.ts";
import { ar } from "../src/app/(intl)/ae/content/ar.ts";
import { homeContent } from "../src/site/content/home.ts";
import { isWebAddress } from "../src/site/lib/site-contacts.ts";
import { themeScript } from "../src/site/lib/theme-script.ts";
import { collectLeaves } from "../src/site/sections/paths.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("a phone opens light, a larger screen follows the system, a choice wins", () => {
  const themeFor = ({ phone, dark, stored = null }) => {
    const document = { documentElement: { dataset: {} } };
    vm.runInNewContext(themeScript("theme"), {
      document,
      localStorage: { getItem: () => stored },
      matchMedia: (query) => ({ matches: query.includes("prefers-color-scheme") ? dark : phone }),
    });
    return document.documentElement.dataset.theme;
  };
  assert.equal(themeFor({ phone: true, dark: true }), "light");
  assert.equal(themeFor({ phone: true, dark: true, stored: "dark" }), "dark");
  assert.equal(themeFor({ phone: false, dark: true }), "dark");
  assert.equal(themeFor({ phone: false, dark: false }), "light");
});

test("each country site opens in its own language", async () => {
  const world = await read("src/components/v7/WorldV7.tsx");
  assert.match(world, /sectionPrefix\("ae"\)\}\/en`/);
  assert.match(world, /sectionPrefix\("cz"\)\}\/cs`/);
  assert.match(await read("src/app/(intl)/ae/page.tsx"), /aePath\("en"\)/);
  assert.match(await read("src/app/(intl)/cz/page.tsx"), /czPath\("cs"\)/);
});

test("the UAE partners are one list with addresses the CMS can change", () => {
  const names = en.pages.partners.vendors.map(([name]) => name);
  for (const name of ["Acer", "Lenovo", "IAI", "Hytera"]) assert.ok(names.includes(name), `${name} is missing`);
  for (const name of ["HID", "Dahua"]) assert.ok(!names.includes(name), `${name} is still listed`);
  for (const content of [en, ru, ar]) {
    assert.deepEqual(content.pages.partners.vendors.map(([name]) => name), names);
    for (const [name, text, site, proof] of content.pages.partners.vendors) {
      assert.ok(text, `${name} has no description`);
      assert.ok(isWebAddress(site), `${name}: ${site}`);
      assert.ok(proof === "" || isWebAddress(proof), `${name}: ${proof}`);
    }
  }
  const paths = collectLeaves(en).map((leaf) => leaf.path);
  assert.ok(paths.includes("pages.partners.vendors.0.2") && paths.includes("pages.partners.vendors.0.3"));
  for (const bad of ["http://acer.com", "javascript:alert(1)", "acer.com", "https://a b"]) assert.equal(isWebAddress(bad), false, bad);
});

test("the products above the globe are CMS copy", async () => {
  assert.ok(collectLeaves(homeContent).some((leaf) => leaf.path === "hero.products.0.name"));
  assert.equal(homeContent.hero.products[0].name, "ERP.Бюджет");
  assert.match(await read("src/components/v8/HeroGlobeV8.tsx"), /hero\.products\.filter/);
});

test("a direction page is CMS copy, with room to add to it", async () => {
  const paths = collectLeaves(homeContent).map((leaf) => leaf.path);
  for (const path of ["pages.security.lead", "pages.security.scope.5", "pages.security.more.text"]) assert.ok(paths.includes(path), path);
  assert.ok(homeContent.pages.security.scope.some((item) => item.includes("ОЦИБ")));
  assert.match(homeContent.pages.security.more.text, /ОЦИБ/);
  const view = await read("src/components/site/direction-page.tsx");
  assert.match(view, /scope\.filter\(\(item\) => item\.trim\(\)\)/);
});

test("a save in a country editor rebuilds its pages at once", async () => {
  // A layout is tagged by its file path, so the route group belongs in it.
  const registry = await read("src/site/sections/registry.ts");
  for (const section of ["ae", "cz"]) assert.ok(registry.includes(`revalidate: "/(intl)/${section}"`), section);
});
