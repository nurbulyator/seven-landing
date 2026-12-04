import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { arrange, isMediaUrl } from "../src/site/sections/catalogue-layout.ts";
import { applyOverrides, collectLeaves, diffAgainstDefaults, placeOf } from "../src/site/sections/paths.ts";
import { blockTitle, fieldLabel, groupTitle } from "../src/app/(classic)/admin/field-labels.ts";
import { isValidSlug, slugify } from "../src/site/sections/slug.ts";
import { freeColumns, fullWidthFields } from "../src/app/(classic)/admin/grid.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

const dictionary = {
  hero: { lead: "Ekosystém" },
  products: [
    { slug: "btag", name: "bTag", keyFeatures: ["Baterie", "Mapa"] },
    { slug: "foxy", name: "FOXY", keyFeatures: ["Provoz"] },
  ],
};

test("editable paths hold on to the entry, not to its position", () => {
  const paths = collectLeaves(dictionary).map((leaf) => leaf.path);
  assert.ok(paths.includes("products.btag.name"), "a product is addressed by its slug");
  assert.ok(paths.includes("products.foxy.keyFeatures.0"), "positions still address a plain list of strings");
  assert.ok(!paths.some((path) => /products\.\d/.test(path)), "no product is addressed by its index");
  // The slug is the identity of the entry and its address on the site.
  assert.ok(!paths.some((path) => path.endsWith(".slug")), "the slug is not editable copy");
});

test("an override survives the card above it being removed", () => {
  const overrides = { "products.foxy.name": "FOXY Pro" };
  const reordered = { ...dictionary, products: [dictionary.products[1]] };
  assert.equal(applyOverrides(reordered, overrides).products[0].name, "FOXY Pro");
  assert.equal(applyOverrides(dictionary, overrides).products[1].name, "FOXY Pro");
});

test("overrides written before slugs were used still apply", () => {
  // Positions remain a valid way in, so an older row keeps working until the
  // next save rewrites it.
  assert.equal(applyOverrides(dictionary, { "products.0.name": "bTag II" }).products[0].name, "bTag II");
});

test("only paths the dictionary actually has are stored", () => {
  const values = { "products.btag.name": "bTag II", "products.ghost.name": "—", "hero.lead": "Ekosystém" };
  assert.deepEqual(diffAgainstDefaults(dictionary, values), { "products.btag.name": "bTag II" });
});

test("the catalogue layout hides, reorders and adds entries", () => {
  const shipped = dictionary.products;
  const slugOf = (item) => item.slug;
  const seed = (entry) => ({ slug: entry.slug, name: entry.name, keyFeatures: [] });

  const untouched = arrange(shipped, { order: [], hidden: [], custom: [] }, slugOf, seed);
  assert.deepEqual(untouched.map(slugOf), ["btag", "foxy"], "an empty layout leaves the repository alone");

  const layout = { order: ["foxy", "altair"], hidden: ["btag"], custom: [{ slug: "altair", name: "ALTAIR", features: 3, cases: 3 }] };
  assert.deepEqual(arrange(shipped, layout, slugOf, seed).map(slugOf), ["foxy", "altair"]);

  // A product added to the repository later still reaches the site on its own.
  const withNewcomer = [...shipped, { slug: "osiris", name: "OSIRIS", keyFeatures: [] }];
  assert.deepEqual(arrange(withNewcomer, layout, slugOf, seed).map(slugOf), ["foxy", "altair", "osiris"]);
});

test("a product created in the CMS arrives as empty fields to fill", async () => {
  // `seedProduct` itself pulls in the Czech dictionary, so its shape is read
  // from the source; what it produces is exercised through `arrange` above.
  const source = await read("src/app/(intl)/cz/content/catalogue.ts");
  assert.match(source, /keyFeatures: lines\(entry\.lines\.keyFeatures \?\? 3\)/);
  assert.match(source, /useCases: lines\(entry\.lines\.useCases \?\? 3\)/);
  assert.match(source, /name: entry\.name/);
  assert.match(source, /shortTitle: "",/, "everything but the name starts empty");

  // Empty fields still have to be editable — that is the point of seeding them.
  const seeded = { slug: "altair", name: "ALTAIR", shortTitle: "", keyFeatures: ["", ""] };
  const paths = collectLeaves({ products: [seeded] }).map((leaf) => leaf.path);
  assert.ok(paths.includes("products.altair.shortTitle"));
  assert.ok(paths.includes("products.altair.keyFeatures.1"));
});

test("addresses for new entries are safe to put in a URL", () => {
  assert.equal(slugify("ALTAIR Analytics"), "altair-analytics");
  assert.equal(slugify("Тепловизор X2"), "teplovizor-x2");
  assert.ok(isValidSlug("altair-analytics"));
  for (const bad of ["", "-altair", "2altair", "altair--x", "altair-", "ALTAIR", "al tair"]) {
    assert.ok(!isValidSlug(bad), `${bad} must be rejected`);
  }
});

test("saving in the editor does not take the section off the air", async () => {
  // The editor revalidates when it saves. A section whose parameters are frozen
  // has nothing to re-render with afterwards and answers 404 until the next
  // build, so neither country section may freeze them.
  for (const file of ["src/app/(intl)/cz/[lang]/layout.tsx", "src/app/(intl)/ae/[lang]/layout.tsx"]) {
    const source = await read(file);
    assert.match(source, /export const dynamicParams = true/, `${file} must render on demand`);
    assert.match(source, /notFound\(\)/, `${file} still has to reject unknown languages`);
  }
  const product = await read("src/app/(intl)/cz/[lang]/products/[slug]/page.tsx");
  assert.match(product, /export const dynamicParams = true/);
});

test("the editor can add, order and remove catalogue cards", async () => {
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  for (const action of ["add", "remove", "restore", "move", "bullets"]) {
    assert.match(editor, new RegExp(`action: "${action}"`), `the editor has no ${action} control`);
  }
  assert.match(editor, /api\/admin\/sections\/catalogue/);
  // Structural changes keep whatever text is still being typed.
  assert.match(editor, /load\(locale, true\)/);

  const route = await read("src/app/api/admin/sections/catalogue/route.ts");
  assert.match(route, /getCmsAccess/, "the endpoint must be behind the CMS login");
  assert.match(route, /revalidatePath\("\/sitemap\.xml"\)/, "a new address has to reach the sitemap");
  assert.match(route, /Такой адрес уже занят/);
});

test("the panel shows the catalogue the way the site shows it", async () => {
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  // The grid and the card are the site's own classes, so the panel and the page
  // cannot drift apart in layout.
  assert.match(editor, /className="catalog-grid section-editor__grid"/);
  assert.match(editor, /className="catalog-card section-editor__card"/);
  // What a card prints is named by the section, not guessed from the shape.
  assert.match(editor, /collection\.card\.eyebrow/);
  assert.match(editor, /collection\.card\.title/);
  assert.match(editor, /collection\.card\.text/);

  const registry = await read("src/site/sections/registry.ts");
  assert.match(registry, /card: \{ eyebrow: "shortTitle", title: "name", text: "shortDescription" \}/);
});

test("creating and editing a card happen in a dialog", async () => {
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  // Both dialogs are the panel's one Dialog, which owns the backdrop, the
  // focus, Escape and the scroll lock. Blocks of a page open in place.
  const dialogs = editor.match(/<Dialog\b/g) ?? [];
  assert.equal(dialogs.length, 2, "one dialog to create a card, one to edit it");
  assert.match(editor, /<CloseButton /);
  const ui = await read("src/app/(classic)/admin/ui.tsx");
  assert.match(ui, /role="dialog" aria-modal="true"/);
  assert.match(ui, /className="cms-dialog-backdrop"/);
  // Escape closes them.
  assert.match(ui, /event\.key === "Escape"/);

  const styles = await read("src/app/(classic)/admin/section-editor.css");
  assert.match(styles, /\.section-editor__dialog--card \.cms-dialog__panel \{[^}]*width: min\(960px/);
  // Head and actions stay put while the fields scroll, so Save is always in sight.
  assert.match(styles, /\.section-editor__dialog--card form \{[^}]*grid-template-rows: auto minmax\(0, 1fr\) auto/);
  assert.match(styles, /\.section-editor__dialog-body \{[^}]*overflow-y: auto/);
  assert.match(editor, /className="section-editor__dialog-body"/);
  // Every CMS button takes the shell's one control height (see the toolbar below).
  const cms = await read("src/app/(classic)/admin/cms.css");
  assert.match(cms, /--cms-control: 40px/);
  assert.match(cms, /html main\.cms-shell \.btn,\nhtml \.cms-layer \.btn \{[^}]*height: var\(--cms-control\)/);
  // Short fields sit two to a row; only a field with a box of its own takes the
  // full width, which is what keeps the dialog short enough to fit a screen.
  assert.match(styles, /\.section-editor__dialog-fields \{[^}]*grid-template-columns: 1fr 1fr/);
  assert.match(styles, /\.section-editor__dialog-fields label\.is-wide \{ grid-column: 1 \/ -1/);
  // The width comes from the block's layout, not from the field on its own.
  assert.match(editor, /wide \? " is-wide" : ""/);
  assert.match(editor, /widthsOf\(editingBlock\.fields\)/);

  // The toolbar controls share one height instead of the 48px site button.
  assert.match(styles, /\.section-editor__locales \{[^}]*height: var\(--cms-control\)/);
});

test("a card carries a picture, and only one we serve ourselves", async () => {
  assert.ok(isMediaUrl("/api/media/7"));
  for (const bad of ["", "/api/media/0", "/api/media/x", "https://example.com/a.png", "javascript:alert(1)", "/api/media/7/../../etc"]) {
    assert.ok(!isMediaUrl(bad), `${bad} must be rejected`);
  }

  // The picture belongs to the entry, not to the language.
  const layout = await read("src/site/sections/catalogue-layout.ts");
  assert.match(layout, /images: Readonly<Record<string, string>>/);

  // And it is structure, so it must never appear among the editable texts.
  const paths = await read("src/site/sections/paths.ts");
  assert.match(paths, /frozenSegments = new Set\(\["slug", "image", "href", "src", "type", "kind"\]\)/);
  const withImage = collectLeaves({ products: [{ slug: "altair", name: "ALTAIR", image: "/api/media/7" }] }).map((leaf) => leaf.path);
  assert.deepEqual(withImage, ["products.altair.name"]);
});

test("the panel uploads pictures and the site shows them", async () => {
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  // Upload goes through the CMS media store, then the catalogue points at it.
  assert.match(editor, /await uploadMedia\(file, alt\)/);
  assert.match(await read("src/app/(classic)/admin/api.ts"), /api<\{ id: number; url: string \}>\("\/api\/admin\/media", \{ method: "POST", body: form \}/);
  assert.match(editor, /action: "image"/);
  assert.match(editor, /type="file"/);
  // A card with no picture of its own shows the one the site would use.
  assert.match(editor, /item\.image/);
  const registry = await read("src/site/sections/registry.ts");
  assert.match(registry, /fallbackImage: \(index\) => productVisual\(index\)\.src/);

  const route = await read("src/app/api/admin/sections/catalogue/route.ts");
  assert.match(route, /isMediaUrl\(url\)/, "an arbitrary address must not reach an src");

  // The card shows the editor's picture, otherwise the site's own photograph.
  assert.match(await read("src/app/(intl)/cz/components/product-card.tsx"), /<Photo visual=\{productVisual\(index\)\} src=\{product\.image\}/);
  assert.match(await read("src/site/components/section/ui.tsx"), /const file = src \?\? visual\?\.src;/);
});

test("the add tile fills the rest of the last row", async () => {
  // Twelve cards fill the last row exactly, so the tile starts a row of its own
  // and takes all three columns; thirteen leave two free, fourteen leave one.
  assert.equal(freeColumns(12), 3);
  assert.equal(freeColumns(13), 2);
  assert.equal(freeColumns(14), 1);
  assert.equal(freeColumns(15), 3);
  assert.equal(freeColumns(0), 3);
  assert.equal(freeColumns(1), 2);

  const css = await read("src/app/(classic)/admin/section-editor.css");
  assert.match(css, /\.section-editor__new-card--2 \{[^}]*grid-column: span 2/);
  assert.match(css, /\.section-editor__new-card--3 \{[^}]*grid-column: span 3/);
  // One column on narrow screens, where a span would spill out of the grid.
  assert.match(css, /@media \(max-width: 900px\) \{[^@]*\.section-editor__new-card--2, \.section-editor__new-card--3 \{ grid-column: auto/);
});

test("the ambient layer leaves editor controls free of pointer tracking", async () => {
  const cinematic = await read("src/site/components/cinematic.tsx");
  assert.doesNotMatch(cinematic, /LOCK_SELECTOR|pointermove|mousemove|cine-focus/);
});

test("the form pairs fields without splitting what belongs together", () => {
  const line = (path) => ({ path, long: false });
  const box = (path) => ({ path, long: true });

  // The contacts page: a lone eyebrow, a two-part heading, a lead, a list.
  assert.deepEqual(
    fullWidthFields([
      line("pages.contact.eyebrow"),
      line("pages.contact.title.0"),
      line("pages.contact.title.1"),
      box("pages.contact.lead"),
      line("pages.contact.helpfulTitle"),
      line("pages.contact.helpful.0"),
      line("pages.contact.helpful.1"),
      line("pages.contact.helpful.2"),
    ]),
    // eyebrow alone (the heading may not be split to fill its row), the two
    // halves of the heading paired, the lead on its own row, the list paired
    // with its odd last line taking the width.
    [true, false, false, true, true, false, false, true],
  );

  // Two fields that are each on their own share a row.
  assert.deepEqual(fullWidthFields([line("a.name"), line("a.shortTitle")]), [false, false]);
  // A list is never broken up to fill a row left open by the field before it.
  assert.deepEqual(
    fullWidthFields([line("a.title"), line("a.list.0"), line("a.list.1")]),
    [true, false, false],
  );
});

test("a field keeps its shape in every language", async () => {
  // The shape used to follow the text on screen, so switching language moved
  // the fields around: the Czech lead needs a box, the English one does not.
  const route = await read("src/app/api/admin/sections/route.ts");
  assert.match(route, /async function longestByPath/);
  assert.match(route, /entry\.locales\.map\(\(locale\) => entry\.defaults\(locale\)\)/);
  assert.match(route, /longest: longest\.get\(leaf\.path\)/);

  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  assert.match(editor, /field\.longest > BOX_THRESHOLD/);
  assert.match(editor, /field\.longest > ROW_THRESHOLD/);
  assert.doesNotMatch(editor, /original\.length > 90/, "the text on screen must not decide the shape");
});

test("the UAE products grid is editable too", async () => {
  const { en } = await import("../src/app/(intl)/ae/content/en.ts");
  const { ru } = await import("../src/app/(intl)/ae/content/ru.ts");
  const { ar } = await import("../src/app/(intl)/ae/content/ar.ts");

  // The cards are identified by slug, and that identity is language-neutral:
  // a card exists in English, Russian and Arabic at once or in none of them.
  const slugs = (dictionary) => dictionary.products.offers.map((offer) => offer.slug);
  assert.deepEqual(slugs(en), ["system-integration", "security", "technical-support"]);
  assert.deepEqual(slugs(ru), slugs(en));
  assert.deepEqual(slugs(ar), slugs(en));
  // The number on a card is its position, so removing one leaves no gap.
  for (const dictionary of [en, ru, ar]) {
    for (const offer of dictionary.products.offers) assert.ok(!("id" in offer), "a card must not carry its own number");
  }

  const registry = await read("src/site/sections/registry.ts");
  assert.match(registry, /page: "home",\s*\n\s*prefix: "products\.offers"/);
  assert.match(registry, /withOffers\(aeContent/);

  const live = await read("src/app/(intl)/ae/content/live.ts");
  assert.match(live, /readCatalogue\("ae"\)/, "the section has to read its own layout row");

  // Four cards on a grid whose library holds three photographs.
  const index = await read("src/app/(intl)/ae/content/index.ts");
  assert.match(index, /offerVisuals\[index % offerVisuals\.length\]/);
});

test("a page shows its cards where the page shows them", async () => {
  // The grid used to jump to the top of the workspace; on the UAE homepage the
  // cards sit after the opening screen, and the editor now follows the page.
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  assert.match(editor, /const runs = useMemo/);
  assert.match(editor, /if \(!placed\) \{ result\.push\(\{ kind: "grid" \}\); placed = true; \}/);
  assert.match(editor, /if \(collection && !placed\) result\.push\(\{ kind: "grid" \}\)/);
});

test("an unknown language is a 404, not a crash", async () => {
  // The `[lang]` segments render on demand, so an address like /cz/xx reaches
  // the page. The layout calls notFound(), but the page renders beside it and
  // would throw on a missing dictionary first — Next answers that with a 500.
  for (const file of ["src/app/(intl)/cz/content/live.ts", "src/app/(intl)/ae/content/live.ts"]) {
    const source = await read(file);
    assert.match(source, /import \{ notFound \} from "next\/navigation"/, `${file} must be able to answer 404`);
    assert.match(source, /if \(!\(locales as readonly string\[\]\)\.includes\(locale\)\) notFound\(\)/, `${file} must reject a language it does not publish`);
    assert.match(source, /export async function getLiveContent[\s\S]{0,120}?requireLocale\(locale\)/, `${file} must check before it builds the dictionary`);
  }
});

test("a page is edited block by block, as the Kazakhstan CMS edits materials", async () => {
  const { ru } = await import("../src/app/(intl)/ae/content/ru.ts");
  const place = (path, prefix, catalogue) => placeOf(ru, path, prefix, catalogue);

  // A part of the homepage is one block; its entries are groups inside it, not
  // blocks of their own.
  assert.deepEqual(place("approach.pillars.2.1", "approach"), { block: "approach", blockIndex: -1, group: "approach.pillars.2", groupIndex: 2 });
  assert.deepEqual(place("indicators.vendors.value", "indicators"), { block: "indicators", blockIndex: -1, group: "indicators.vendors", groupIndex: -1 });
  assert.deepEqual(place("hero.lead", "hero"), { block: "hero", blockIndex: -1, group: "", groupIndex: -1 });
  // A catalogue card stays a block: it opens in the card dialog.
  assert.deepEqual(place("products.offers.security.title", "products", "products.offers"), { block: "products.offers.security", blockIndex: 1, group: "", groupIndex: -1 });

  // An inner page splits into its parts: the heading, each section, the panels.
  assert.equal(place("pages.products.lead", "pages.products").block, "pages.products");
  assert.deepEqual(place("pages.products.blocks.1.title.0", "pages.products"), { block: "pages.products.blocks.1", blockIndex: 1, group: "", groupIndex: -1 });
  assert.equal(place("pages.products.nextStep.action", "pages.products").block, "pages.products.nextStep");
  assert.deepEqual(place("pages.faq.items.1.question", "pages.faq"), { block: "pages.faq.items", blockIndex: -1, group: "pages.faq.items.1", groupIndex: 1 });
  // A caption goes with the list it heads, not with the page heading.
  assert.equal(place("pages.faq.questionsTitle", "pages.faq").block, "pages.faq.items");
  assert.equal(place("pages.request.helpfulTitle", "pages.request").block, "pages.request.helpful");

  // Named the way the page names them.
  assert.equal(blockTitle({ key: "pages.faq.items", index: -1, label: "", page: "faq" }), "Вопросы и ответы");
  assert.equal(blockTitle({ key: "pages.products.blocks.1", index: 1, label: "Безопасность", page: "products" }), "Раздел 2 — Безопасность");
  assert.equal(blockTitle({ key: "company", index: -1, label: "", page: "home" }), "Блок о компании");
  assert.equal(groupTitle({ key: "approach.pillars.2", index: 2, label: "Удовлетворённость сотрудников" }), "Принцип 3 — Удовлетворённость сотрудников");
  assert.equal(groupTitle({ key: "approach.panel", index: -1, label: "" }), "Врезка");
  assert.equal(fieldLabel({ path: "approach.pillars.2.1", block: "approach", group: "approach.pillars.2", prefix: "approach" }), "Заголовок");
  assert.equal(fieldLabel({ path: "pages.partners.vendors.0.1", block: "pages.partners.vendors", group: "pages.partners.vendors.0", prefix: "pages.partners" }), "Описание");
  assert.equal(fieldLabel({ path: "pages.request.helpfulTitle", block: "pages.request.helpful", group: "", prefix: "pages.request" }), "Заголовок «что полезно указать»");

  // The workspace is a list of the page's blocks, not a column of fields: a row
  // opens into its form in place, one at a time, and says whether it is open.
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  assert.match(editor, /className="section-editor__rows"/);
  assert.match(editor, /aria-expanded=\{open\} aria-controls=\{`block-\$\{block\.key\}`\} onClick=\{\(\) => toggleBlock\(block\.key\)\}/);
  assert.match(editor, /setOpenBlock\(\(current\) => \(current === key \? null : key\)\)/);
  assert.doesNotMatch(editor, /<details/);
});

test("the texts every page shares are laid out by place, as the Kazakhstan homepage is", async () => {
  const { arrangedPlace, aeCommonBlocks, czCommonBlocks } = await import("../src/site/sections/page-blocks.ts");
  const sections = [
    { blocks: aeCommonBlocks, branches: ["meta", "site", "nav", "ui", "legal", "footerTagline", "contact"], dictionaries: ["en", "ru", "ar"].map((code) => `../src/app/(intl)/ae/content/${code}.ts`) },
    { blocks: czCommonBlocks, branches: ["meta", "company", "nav", "ui", "footerTagline", "contact"], dictionaries: ["cs", "ru", "en"].map((code) => `../src/app/(intl)/cz/content/${code}.ts`) },
  ];
  for (const { blocks, branches, dictionaries } of sections) {
    // From the top of the page to the bottom, then what no visitor sees on it.
    assert.deepEqual(blocks.map((block) => block.id), ["header", "footer", "contact", "captions", "meta"]);
    for (const file of dictionaries) {
      const dictionary = Object.values(await import(file))[0];
      const shared = collectLeaves(dictionary).filter((leaf) => branches.includes(leaf.path.split(".")[0]));
      // No caption is left over in a «misc» block of its branch.
      for (const leaf of shared) assert.ok(arrangedPlace(blocks, leaf.path), `${file}: ${leaf.path} has no block`);
    }
  }

  const place = (path) => arrangedPlace(aeCommonBlocks, path)?.block;
  // A caption goes where the page prints it, not with the rest of its branch.
  assert.equal(place("nav.faq.label"), "header");
  assert.equal(place("ui.sendRequest"), "header");
  assert.equal(place("ui.contacts"), "footer");
  assert.equal(place("legal.0.label"), "footer");
  assert.equal(place("ui.closeForm"), "contact");
  assert.equal(place("contact.successTitle.1"), "contact");
  assert.equal(place("ui.openPlatform"), "captions");
  // And in the order the block shows it: the menu before the header's captions.
  assert.ok(arrangedPlace(aeCommonBlocks, "nav.faq.label").rank < arrangedPlace(aeCommonBlocks, "ui.language").rank);
  assert.equal(blockTitle({ key: "header", index: -1, label: "", page: "common" }), "Шапка и меню");
  assert.equal(blockTitle({ key: "captions", index: -1, label: "", page: "common" }), "Подписи на страницах");
  assert.equal(fieldLabel({ path: "footerTagline.1", block: "footer", group: "", prefix: "footerTagline" }), "Подпись в подвале, строка 2");

  // The editor receives the blocks in that order, and the pages in the order of the menu.
  const route = await read("src/app/api/admin/sections/route.ts");
  assert.match(route, /arrangedPlace\(match\.page\.blocks, leaf\.path\)/);
  assert.match(route, /a\.page - b\.page \|\| a\.rank - b\.rank \|\| a\.position - b\.position/);
  const registry = await read("src/site/sections/registry.ts");
  assert.match(registry, /blocks: aeCommonBlocks/);
  assert.match(registry, /blocks: czCommonBlocks/);
  const order = (name) => [...registry.slice(registry.indexOf(`const ${name}`)).split("];")[0].matchAll(/id: "([a-z-]+)"/g)].map((match) => match[1]);
  assert.deepEqual(order("aePages"), ["home", "products", "platforms", "services", "our-partners", "about-us", "faq", "request", "common"]);
  assert.deepEqual(order("czPages"), ["home", "about", "products", "catalogue", "contact", "common"]);
});

test("a block that shows a picture takes one from the panel", async () => {
  // The places are declared per section, next to the pages, with the picture
  // the site ships, so the panel can show what is on the page now.
  const registry = await read("src/site/sections/registry.ts");
  assert.match(registry, /id: "hero", page: "home", block: "hero"/);
  assert.match(registry, /pictures: aePictures/);
  assert.match(registry, /pictures: czPictures/);

  // Stored in the section's language-neutral layout row, and only as media we
  // serve ourselves — the value ends up in an `src`.
  const layout = await read("src/site/sections/catalogue-layout.ts");
  assert.match(layout, /pictures: Readonly<Record<string, string>>/);
  const storage = await read("src/site/sections/catalogue.ts");
  assert.match(storage, /pictures: mediaMap\(raw\.pictures\)/);
  const route = await read("src/app/api/admin/sections/catalogue/route.ts");
  assert.match(route, /if \(input\.action === "picture"\) return changePicture/);
  assert.match(route, /entry\.pictures\.some\(\(picture\) => picture\.id === id\)/, "only a declared place may take a picture");
  assert.match(route, /if \(url && !isMediaUrl\(url\)\)/);
  // A change to the cards keeps the pictures of the blocks.
  assert.match(route, /writeCatalogue\(section, \{ \.\.\.next, pictures: catalogue\.pictures \}/);

  // The block form uploads through the media store and points the place at it.
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  assert.match(editor, /action: "picture", picture: picture\.id, url/);
  assert.match(editor, /picturesOf\(block\.key, ""\)/);

  // The pages show the editor's picture where there is one.
  const ae = await read("src/app/(intl)/ae/site-experience.tsx");
  for (const usage of [/picture=\{pictures\.hero\}/, /src=\{pictures\["approach-panel"\]\}/, /src=\{pictures\.company\}/, /src=\{pictures\[aePlatformPicture\(activeTake\)\]\}/]) assert.match(ae, usage);
  const cz = await read("src/app/(intl)/cz/components/experience.tsx");
  for (const usage of [/picture=\{pictures\.hero\}/, /src=\{pictures\.about\}/]) assert.match(cz, usage);
  for (const file of ["src/app/(intl)/ae/content/live.ts", "src/app/(intl)/cz/content/live.ts"]) {
    assert.match(await read(file), /pictures: catalogue\.pictures/);
  }
});

test("a link's address is not editable copy", async () => {
  const { en } = await import("../src/app/(intl)/ae/content/en.ts");
  const paths = collectLeaves(en).map((leaf) => leaf.path);
  assert.ok(paths.some((path) => path.startsWith("legal.0.label")), "the link's label stays editable");
  assert.ok(!paths.some((path) => path.endsWith(".href")), "an href must not be offered as text");
  // A stored override of an address, from before, is ignored too.
  const edited = applyOverrides(en, { "legal.0.href": "https://example.com" });
  assert.equal(edited.legal[0].href, en.legal[0].href);
});
