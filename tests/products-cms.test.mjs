import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

import { blockTitle, fieldLabel, groupTitle } from "../src/app/(classic)/admin/field-labels.ts";
import { catalogSolutions } from "../src/site/catalog-content.js";
import { productCardImage, productPictureIds, productPictureSpots, productsContent, productWithPictures } from "../src/site/content/products.ts";
import { isValidSlug } from "../src/site/sections/slug.ts";
import { applyOverrides, blockName, collectLeaves, diffAgainstDefaults, placeOf } from "../src/site/sections/paths.ts";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const pageOf = (path) => path.split(".").slice(0, 2).join(".");

test("every catalogue product is a page of the CMS section, prefilled from the code", () => {
  assert.deepEqual(Object.keys(productsContent.pages), catalogSolutions.map((entry) => entry.slug));
  for (const entry of catalogSolutions) {
    const page = productsContent.pages[entry.slug];
    assert.equal(page.title, entry.title);
    assert.equal(page.lead, entry.lead);
    assert.deepEqual(page.points, entry.points);
    assert.ok(page.blocks.length > 0, `${entry.slug} has no sections`);
    // A title on every section keeps each one a block of its own in the editor.
    for (const block of page.blocks) assert.equal(typeof block.title, "string", `${entry.slug}: a ${block.type} section has no title`);
  }
  const paths = collectLeaves(productsContent).map((leaf) => leaf.path);
  for (const path of [
    "pages.enterprise-sh.title",
    "pages.enterprise-sh.blocks.1.models.0.paragraphs.0",
    "pages.sh300-qbt.blocks.0.rows.4.parts.0.values.1",
    "pages.cofs.contacts.channels.1.text",
    "pages.computers-accessories.docs.0.label",
    "pages.smartcommand.copyright",
    "pages.computers-accessories.cover.alt",
  ]) {
    assert.ok(paths.includes(path), `${path} is not editable`);
  }
});

test("addresses, files and kinds of blocks stay in the code", () => {
  const leaves = collectLeaves(productsContent);
  for (const leaf of leaves) assert.doesNotMatch(leaf.path, /\.(src|href|type|kind|slug)$/, `${leaf.path} must not be editable`);
  const edited = applyOverrides(productsContent, {
    "pages.enterprise-sh.blocks.1.type": "gallery",
    "pages.enterprise-sh.cover.src": "/evil.webp",
    "pages.enterprise-sh.docs.0.href": "https://example.com",
    "pages.enterprise-sh.lead": "Новая подводка",
  });
  assert.equal(edited.pages["enterprise-sh"].blocks[1].type, "lines");
  assert.equal(edited.pages["enterprise-sh"].cover.src, productsContent.pages["enterprise-sh"].cover.src);
  assert.equal(edited.pages["enterprise-sh"].docs[0].href, productsContent.pages["enterprise-sh"].docs[0].href);
  assert.equal(edited.pages["enterprise-sh"].lead, "Новая подводка");
  assert.notEqual(productsContent.pages["enterprise-sh"].lead, "Новая подводка", "the dictionary itself must not change");
  assert.deepEqual(diffAgainstDefaults(productsContent, { "pages.cofs.title": productsContent.pages.cofs.title, "pages.cofs.lead": "Иначе", "pages.cofs.cover.src": "/x.webp" }), { "pages.cofs.lead": "Иначе" });
});

test("the editor names every block, entry and field of a product page in Russian", () => {
  const latin = /[a-z]{2,}/;
  for (const leaf of collectLeaves(productsContent)) {
    const prefix = pageOf(leaf.path);
    const place = placeOf(productsContent, leaf.path, prefix, undefined);
    const block = blockTitle({ key: place.block, index: place.blockIndex, label: place.blockIndex < 0 ? "" : blockName(productsContent, place.block), page: prefix.split(".")[1] });
    const label = fieldLabel({ path: leaf.path, block: place.block, group: place.group, prefix });
    assert.doesNotMatch(block.replace(/ — .*$/, ""), latin, `${leaf.path}: block «${block}»`);
    assert.doesNotMatch(label, latin, `${leaf.path}: field «${label}»`);
    if (place.group) {
      const group = groupTitle({ key: place.group, index: place.groupIndex, label: place.groupIndex < 0 ? "" : blockName(productsContent, place.group) });
      assert.doesNotMatch(group.replace(/ — .*$/, ""), latin, `${leaf.path}: entry «${group}»`);
    }
  }
  // Each section of the page is a block of its own, and its models are entries of it.
  const place = placeOf(productsContent, "pages.enterprise-sh.blocks.1.models.2.title", "pages.enterprise-sh", undefined);
  assert.deepEqual(place, { block: "pages.enterprise-sh.blocks.1", blockIndex: 1, group: "pages.enterprise-sh.blocks.1.models.2", groupIndex: 2 });
  assert.equal(blockTitle({ key: "pages.enterprise-sh", index: -1, label: "", page: "enterprise-sh" }), "Заголовок, подводка и ключевые возможности");
  assert.equal(groupTitle({ key: place.group, index: 2, label: "Система хранения" }), "Модель 3 — Система хранения");
  assert.equal(fieldLabel({ path: "pages.enterprise-sh.blocks.1.models.0.paragraphs.1", block: place.block, group: "pages.enterprise-sh.blocks.1.models.0", prefix: "pages.enterprise-sh" }), "Текст, абзац 2");
});

test("every picture of a product page can be replaced, and the replacement reaches the page and its card", async () => {
  const spots = productPictureSpots();
  const ids = spots.map((spot) => spot.id);
  assert.equal(new Set(ids).size, ids.length, "picture ids must be unique");
  for (const spot of spots) {
    assert.ok(isValidSlug(spot.id), `${spot.id} is not a valid picture key`);
    await access(new URL(`public${spot.image.src}`, root));
    assert.ok(collectLeaves(productsContent).some((leaf) => leaf.path.startsWith(`${spot.group ?? spot.block}.`)), `${spot.id}: its block has no fields to sit beside`);
  }
  const images = Object.values(productsContent.pages).flatMap((page) => [
    ...(page.cover ? [page.cover] : []),
    ...page.blocks.flatMap((block) => (block.type === "lines" ? block.models.map((model) => model.image) : block.type === "gallery" ? block.images : "image" in block && block.image ? [block.image] : [])),
  ]);
  assert.equal(spots.length, images.length, "a picture of the pages has no place in the CMS");

  const slug = "enterprise-sh";
  const page = productsContent.pages[slug];
  const swapped = productWithPictures(slug, page, { [productPictureIds.cover(slug)]: "/api/media/7", [productPictureIds.model(slug, 1, 3)]: "/api/media/8" });
  assert.equal(swapped.cover.src, "/api/media/7");
  assert.equal(swapped.cover.kind, "photo");
  assert.equal(productCardImage(swapped).src, "/api/media/7");
  assert.equal(swapped.blocks[1].models[3].image.src, "/api/media/8");
  assert.equal(swapped.blocks[1].models[0].image.src, page.blocks[1].models[0].image.src);
  assert.equal(productWithPictures(slug, page, {}), page);
  // A logo or a screenshot never becomes the photo of a catalogue card.
  assert.equal(productCardImage(productsContent.pages["hex-rays"]), undefined);
});

test("the site reads the product pages from the CMS, and the CMS edits them with a preview", async () => {
  const live = await read("src/site/content/live.ts");
  assert.match(live, /readOverrides\("products", "ru"\)/);
  assert.match(live, /readCatalogue\("products"\)/);
  assert.match(await read("src/app/(site)/products/[slug]/page.tsx"), /await getLiveProduct\(slug\)/);
  assert.match(await read("src/app/(site)/products/page.tsx"), /shippedCatalogEntries\(\)/);
  assert.match(await read("src/app/(site)/products/catalog-entries.ts"), /getLiveProducts\(\)/);
  assert.match(await read("src/app/(site)/directions/[slug]/page.tsx"), /relatedProducts\(direction\.label\)/);
  assert.match(await read("src/site/content/related-products.ts"), /getLiveProducts\(\)/);

  const registry = await read("src/site/sections/registry.ts");
  assert.match(registry, /products: \{\s*label: "Продукты и услуги"/);
  assert.match(registry, /prefixes: \[`pages\.\$\{slug\}`\]/);
  const admin = await read("src/app/(classic)/admin/admin-experience.tsx");
  assert.match(admin, /<SectionAdminShell embedded section="products"/);
  assert.match(admin, /previewSrc="\/admin\/preview\/products\?page=\{page\}"/);
  assert.match(admin, /hidden=\{active !== "products"\}/);
  // A section, not a site: the settings list only the three domains.
  assert.match(await read("src/app/(classic)/admin/page.tsx"), /\.filter\(\(\[id\]\) => id !== "products"\)/);
  // Several pages in one embedded editor: a page select in its toolbar.
  assert.match(await read("src/app/(classic)/admin/section-editor.tsx"), /const pageSelect = embedded && pageOptions\.length > 1/);

  const preview = await read("src/app/(site)/admin/preview/products/page.tsx");
  assert.match(preview, /if \(!access\.allowed\) notFound\(\);/);
  const frame = await read("src/app/(site)/admin/preview/products/product-preview.tsx");
  assert.match(frame, /usePreviewDraft\(initial, render, selectors\)/);
  assert.match(frame, /<ProductPageView /);
  assert.match(await read("src/app/(site)/products/[slug]/page.tsx"), /<ProductPageView /);
});
