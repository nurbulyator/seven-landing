import assert from "node:assert/strict";
import test from "node:test";
import { catalogSolutions } from "../src/site/catalog-content.js";

test("keeps every source product and service in the new solutions catalogue", () => {
  assert.equal(catalogSolutions.length, 17);
  for (const slug of ["it-service-management", "vds-vps", "hardware-and-software", "sh300-qct", "smart-batyr", "cofs", "erp-budget", "rfid-control", "smartcommand", "osiris"]) {
    assert.ok(catalogSolutions.some((entry) => entry.slug === slug));
  }
});

test("every product of the old sevenhills.kz /products menu is in the «Продукты» section", async () => {
  const { productCategories, menuHrefs } = await import("../src/components/site/nav.ts");
  const { homeContent } = await import("../src/site/content/home.ts");
  const products = new Set(catalogSolutions.filter((entry) => productCategories.includes(entry.category)).map((entry) => entry.slug));
  // Меню «Продукты» старого сайта: /products/csg, enterprise_solutions, sbes, cofs, … osiris.
  for (const slug of ["computers-accessories", "sh300-qct", "sh300-qbt", "enterprise-sh", "smart-batyr", "cofs", "accounting-1c", "hr-1c", "fixed-assets-1c", "erp-budget", "hex-rays", "smartcommand", "rfid-control", "osiris"]) {
    assert.ok(products.has(slug), `${slug} is missing from «Продукты»`);
  }
  // Пункт в шапке: адрес в коде, подпись — в словаре CMS, на одной позиции.
  const at = menuHrefs.indexOf("/products");
  assert.ok(at >= 0);
  assert.equal(homeContent.header.nav.length, menuHrefs.length);
  assert.equal(homeContent.header.nav[at], "Продукты");
  // «Решения» слиты с «Продуктами» и направлениями: в меню их больше нет.
  assert.ok(!menuHrefs.includes("/solutions"));
  assert.ok(!homeContent.header.nav.includes("Решения"));
});
