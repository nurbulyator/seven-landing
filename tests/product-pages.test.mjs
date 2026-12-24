import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";

import { catalogSolutions } from "../src/site/catalog-content.js";
import { legacyRedirects, legacySectionRedirects } from "../src/site/legacy-redirects.ts";
import { productPages } from "../src/site/product-pages.ts";

const root = new URL("../", import.meta.url);
const sharp = createRequire(import.meta.url)("sharp");
const publicFile = (path) => new URL(`public${path}`, root);

function imagesOf(page) {
  const images = page.cover ? [page.cover] : [];
  for (const block of page.blocks) {
    if (block.type === "text" && block.image) images.push(block.image);
    if (block.type === "lines") images.push(...block.models.map((item) => item.image));
    if (block.type === "specs" && block.image) images.push(block.image);
    if (block.type === "gallery") images.push(...block.images);
  }
  return images;
}

test("every product and service of the old sevenhills.kz has a full page in the catalogue", () => {
  for (const entry of catalogSolutions) {
    const page = productPages[entry.slug];
    assert.ok(page, `${entry.slug} has no product page`);
    assert.ok(page.blocks.length > 0, `${entry.slug} has no content blocks`);
  }
  for (const slug of Object.keys(productPages)) assert.ok(catalogSolutions.some((entry) => entry.slug === slug), `${slug} is not in the catalogue`);
});

test("the computers page keeps every product line, the SH300 pages their specs, servers their models", () => {
  const lines = (slug) => productPages[slug].blocks.filter((block) => block.type === "lines").flatMap((block) => block.models.map((item) => item.title));
  assert.deepEqual(lines("computers-accessories"), [
    "SEVEN HILLS серии SH50",
    "Моноблоки SEVEN HILLS серии SH50",
    "Компьютеры SEVEN HILLS серии SH30",
    "Ноутбуки SEVEN HILLS серии SH30",
    "Ноутбуки SEVEN HILLS серии SH50",
    "Ноутбуки SEVEN HILLS серии SH70",
  ]);
  assert.deepEqual(lines("enterprise-sh"), ["Серверы SEVEN HILLS серии SH640", "Серверы SEVEN HILLS серии SH740", "Система хранения SEVEN HILLS SH740 [ME5]", "SEVEN HILLS SH740 HCI"]);
  for (const slug of ["sh300-qbt", "sh300-qct"]) {
    const specs = productPages[slug].blocks.find((block) => block.type === "specs");
    assert.deepEqual(
      specs.rows.map((row) => row.label),
      ["Процессор и чипсет", "Оперативная память", "Накопитель", "Блок питания", "Порты ввода-вывода", "Безопасность", "Операционная система", "Комплектация", "Монитор"],
    );
  }
});

test("every product image and document is in public/ and images declare their real size", async () => {
  for (const [slug, page] of Object.entries(productPages)) {
    for (const image of imagesOf(page)) {
      assert.ok(image.alt.length > 10, `${slug}: ${image.src} needs a meaningful alt`);
      const meta = await sharp(publicFile(image.src).pathname).metadata();
      assert.deepEqual([meta.width, meta.height], [image.width, image.height], `${slug}: ${image.src} size`);
    }
    for (const doc of page.docs ?? []) await access(publicFile(doc.href));
  }
});

test("product files do not live under /products, where the old-site redirect would swallow them", () => {
  for (const page of Object.values(productPages)) {
    for (const path of [...imagesOf(page).map((image) => image.src), ...(page.docs ?? []).map((doc) => doc.href)]) {
      assert.ok(path.startsWith("/catalog/"), `${path} must be under /catalog/`);
    }
  }
});

test("old sevenhills.kz addresses lead to the matching new pages", () => {
  const catchAll = (source, path) => {
    const deep = source.match(/^(.*)\/:section\/:path\+$/);
    if (deep) return path.startsWith(`${deep[1]}/`) && path.slice(deep[1].length + 1).includes("/");
    const match = source.match(/^(.*)\/:path([*+])$/);
    if (!match) return false;
    return match[2] === "*" ? path === match[1] || path.startsWith(`${match[1]}/`) : path.startsWith(`${match[1]}/`);
  };
  const destination = (path) => legacyRedirects.find((rule) => rule.source === path || catchAll(rule.source, path))?.destination;
  const slugs = new Set(catalogSolutions.map((entry) => entry.slug));
  const expected = {
    "/products/csg": "/products/computers-accessories",
    "/products/csg/sh300-qbt1250": "/products/sh300-qbt",
    "/products/csg/sh300-qct1250": "/products/sh300-qct",
    "/products/csg/unknown": "/products",
    "/products/enterprise_solutions": "/products/enterprise-sh",
    "/products/sbes": "/products/smart-batyr",
    "/products/rfid_control": "/products/rfid-control",
    "/services/vds_vps": "/products/vds-vps",
    "/services/unknown": "/directions",
    "/solutions": "/products",
    "/o_kompanii": "/company",
    "/kontakty": "/contacts",
    "/vakansii": "/careers",
    "/news_/news": "/insights",
  };
  for (const [from, to] of Object.entries(expected)) assert.equal(destination(from), to, from);
  // /products и /products/<slug> — страницы нового сайта: правила старых адресов их не перехватывают,
  // в том числе старые адреса, совпавшие с новыми.
  assert.equal(destination("/products"), undefined);
  for (const slug of slugs) assert.equal(destination(`/products/${slug}`), undefined, `/products/${slug}`);
  for (const slug of ["cofs", "hex-rays", "smartcommand", "osiris"]) assert.ok(slugs.has(slug), slug);
  // Каталог «Решения» слит с «Продуктами»: адрес страницы сохраняется.
  assert.ok(legacyRedirects.some((rule) => rule.source === "/solutions/:slug" && rule.destination === "/products/:slug"));
  for (const rule of legacyRedirects) {
    assert.notEqual(rule.source, rule.destination, `${rule.source} redirects to itself`);
    const slug = rule.destination.match(/^\/products\/([^/:]+)$/)?.[1];
    if (slug) assert.ok(slugs.has(slug), `${rule.source} → unknown ${rule.destination}`);
  }
  // A specific address must come before the catch-all of its section, or it is never reached.
  const order = legacyRedirects.map((rule) => rule.source);
  assert.ok(order.indexOf("/products/csg/sh300-qct1250") < order.indexOf("/products/:section/:path+"));
  assert.ok(order.indexOf("/services/vds_vps") < order.indexOf("/services/:path*"));
});

test("addresses of the previous 7hills.ae and 7hills.cz lead to their new pages", async () => {
  const to = (section, path) => legacySectionRedirects[section].find((rule) => rule.source === path)?.destination;
  assert.equal(to("ae", "/page/about-us"), "/en/about-us");
  assert.equal(to("ae", "/page/our-partners"), "/en/our-partners");
  assert.equal(to("cz", "/products/:slug"), "/cs/products/:slug");
  for (const rule of legacySectionRedirects.ae) {
    if (rule.destination.endsWith(".pdf")) await access(new URL(`../public${rule.destination}`, import.meta.url));
    else assert.match(rule.destination, /^\/en(\/|$)/);
  }
});
