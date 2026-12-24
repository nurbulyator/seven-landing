import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { homeContent, homePictureIds } from "../src/site/content/home.ts";
import { blockTitle, fieldLabel, groupTitle } from "../src/app/(classic)/admin/field-labels.ts";
import { applyOverrides, collectLeaves, diffAgainstDefaults, placeOf } from "../src/site/sections/paths.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the homepage copy is a dictionary the CMS can address", () => {
  const paths = collectLeaves(homeContent).map((leaf) => leaf.path);
  for (const path of ["hero.lead", "hero.heading.1", "about.metrics.2.value", "directions.cards.0.title", "directions.cards.0.alt", "trust.facts.1.text", "countries.sites.2.text", "contact.successTitle", "footer.tagline.0"]) {
    assert.ok(paths.includes(path), `${path} is not editable`);
  }
  // Every block of the registry is a branch of the dictionary, and back.
  const blocks = Object.keys(homeContent).filter((key) => key !== "pictures");
  assert.deepEqual(blocks, ["header", "hero", "reel", "about", "directions", "trust", "countries", "cta", "contact", "footer", "pages"]);
  // An override reaches the text; one that repeats the default is not stored.
  const edited = applyOverrides(homeContent, { "hero.lead": "Новый текст" });
  assert.equal(edited.hero.lead, "Новый текст");
  assert.equal(homeContent.hero.lead.startsWith("Проектируем"), true, "the dictionary itself must not change");
  assert.deepEqual(diffAgainstDefaults(homeContent, { "hero.lead": homeContent.hero.lead, "hero.eyebrow": "Иначе" }), { "hero.eyebrow": "Иначе" });
  assert.equal(homePictureIds.direction(0), "direction-1");
});

test("the homepage reads as blocks with named entries", () => {
  const place = (path, prefix) => placeOf(homeContent, path, prefix, undefined);
  assert.deepEqual(place("directions.cards.2.title", "directions"), { block: "directions", blockIndex: -1, group: "directions.cards.2", groupIndex: 2 });
  assert.deepEqual(place("trust.facts.0.value", "trust"), { block: "trust", blockIndex: -1, group: "trust.facts.0", groupIndex: 0 });
  assert.equal(blockTitle({ key: "reel", index: -1, label: "", page: "home" }), "Промо-ролик");
  assert.equal(blockTitle({ key: "trust", index: -1, label: "", page: "home" }), "Почему нам доверяют");
  assert.equal(blockTitle({ key: "countries", index: -1, label: "", page: "home" }), "Международное присутствие");
  assert.equal(groupTitle({ key: "directions.cards.2", index: 2, label: "AI" }), "Направление 3 — AI");
  assert.equal(groupTitle({ key: "trust.facts.1", index: 1, label: "250+" }), "Факт 2 — 250+");
  assert.equal(fieldLabel({ path: "hero.heading.1", block: "hero", group: "", prefix: "hero" }), "Заголовок, строка 2");
  assert.equal(fieldLabel({ path: "directions.cards.0.alt", block: "directions", group: "directions.cards.0", prefix: "directions" }), "Описание фото для незрячих");
  assert.equal(fieldLabel({ path: "header.nav.0", block: "header", group: "", prefix: "header" }), "Пункт меню 1");
});

test("the homepage renders the CMS copy, and keeps working without it", async () => {
  const page = await read("src/app/(site)/page.tsx");
  assert.match(page, /getLiveHomeContent\(\)/);
  assert.match(page, /<HomeContentProvider content=\{content\}>\s*<HomeView \/>/);
  // Every page gets only the blocks its header, call to action, form and footer read.
  const layout = await read("src/app/(site)/layout.tsx");
  assert.match(layout, /content=\{\{ header: content\.header, cta: content\.cta, contact: content\.contact, footer: content\.footer \}\}/);
  const live = await read("src/site/content/live.ts");
  assert.match(live, /readOverrides\("kz", "ru"\)/);
  assert.match(live, /applyOverrides\(homeContent, overrides\)/);
  assert.match(live, /pictures: layout\.pictures/);
  // Without a provider the sections read the words that ship with the code.
  assert.match(await read("src/components/home/HomeContent.tsx"), /createContext<HomeContent>\(homeContent\)/);

  // The visible copy moved out of the markup of the sections.
  const sections = {
    "src/components/v8/HeroV8.tsx": ["Инфраструктура,", "Обсудить задачу"],
    "src/components/v7/NumbersV7.tsx": ["Seven Hills of Kazakhstan – системный"],
    "src/components/v7/DirectionsV7.tsx": ["Наши направления"],
    "src/components/v3/sections/FactsV3.tsx": ["Почему нам доверяют"],
    "src/components/v7/WorldV7.tsx": ["Три страны"],
    "src/components/v7/ContactV7.tsx": ["Рабочая встреча"],
    "src/components/site/SiteFooter.tsx": ["Цифровые системы."],
  };
  for (const [file, phrases] of Object.entries(sections)) {
    // comments may name a block; the markup may not hold its words
    const source = (await read(file)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.match(source, /useHomeContent\(\)/, `${file} does not read the CMS copy`);
    for (const phrase of phrases) assert.ok(!source.includes(phrase), `«${phrase}» is still hard-coded in ${file}`);
  }
});

test("the Kazakhstan CMS edits its homepage with the section editor", async () => {
  const registry = await read("src/site/sections/registry.ts");
  assert.match(registry, /kz: \{\s*label: "Главная Казахстана"/);
  assert.match(registry, /pictures: kzPictures/);
  // The header and footer copy is on every page, so a save rebuilds them all.
  assert.match(registry, /revalidate: "\/",\s*revalidateType: "layout"/);
  for (const route of ["src/app/api/admin/sections/route.ts", "src/app/api/admin/sections/catalogue/route.ts"]) {
    assert.match(await read(route), /revalidatePath\(entry\.revalidate, entry\.revalidateType\)/);
  }
  // The six direction photographs can be replaced from the CMS.
  assert.match(registry, /fallback: `\/v7\/directions\/\$\{name\}\.webp`/);
  const photos = registry.match(/const directionPhotos = \[([^\]]*)\]/)?.[1] ?? "";
  assert.equal(photos.split(",").filter((name) => name.trim()).length, 6);

  const admin = await read("src/app/(classic)/admin/admin-experience.tsx");
  assert.match(admin, /const HOME = "Главная страница";/);
  assert.match(admin, /<SectionAdminShell embedded section="kz"/);
  // Kept mounted once opened, so a draft survives a look at another section.
  assert.match(admin, /<div className="cms-content__fill" hidden=\{active !== "home"\}>/);
  assert.match(admin, /const pageEditors = new Set<SectionId>\(\["home", "products"\]\);/);
  assert.match(admin, /className=\{`cms-shell\$\{pageEditors\.has\(active\) \? " is-fit" : ""\}`\}/);
  assert.match(await read("src/app/(classic)/admin/cms.css"), /\.cms-shell\.is-fit \{ height: 100dvh; overflow: hidden; \}/);
  assert.match(await read("src/app/(classic)/admin/section-editor.css"), /\.section-editor__page \{[^}]*overflow-y: auto/);
  // Beside the blocks, the page renders the unsaved draft, for editors only —
  // the same HomeView as the site, with the landing's own styles.
  assert.match(admin, /previewSrc="\/admin\/preview\?page=\{page\}"/);
  const preview = await read("src/app/(site)/admin/preview/page.tsx");
  assert.match(preview, /if \(!access\.allowed\) notFound\(\);/);
  const frame = await read("src/app/(site)/admin/preview/home-preview.tsx");
  assert.match(frame, /usePreviewDraft\(initial, render, blockSelectors\)/);
  assert.match(frame, /<HomeView \/>/);
  for (const selector of ['"#top"', '"#about"', '"#directions"', '"#trust"', '"#world"', '"#contact"']) assert.ok(frame.includes(selector), `preview cannot focus ${selector}`);
  const hook = await read("src/app/(site)/admin/preview/use-preview.tsx");
  assert.match(hook, /event\.origin !== window\.location\.origin \|\| event\.source !== window\.parent/);
  // A draft is for reading: its forms must never send a real request.
  assert.match(hook, /document\.addEventListener\("submit", onSubmit, true\)/);

  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  assert.match(editor, /if \(embedded\) return <div className="section-editor--embedded">\{editorBody\}\{editorOverlays\}<\/div>;/);
  assert.match(editor, /const multiline = \(field: Field\) => field\.original\.includes\("\\n"\);/);
});

test("the UAE and Czech editors preview their pages too", async () => {
  // One markup per page: the site and the preview render the same view.
  for (const [section, pages] of [["ae", ["about-us", "products", "platforms", "services", "our-partners", "faq", "request"]], ["cz", ["about", "products", "contact"]]]) {
    for (const page of pages) {
      const source = await read(`src/app/(intl)/${section}/[lang]/${page}/page.tsx`);
      assert.match(source, new RegExp(`from "\\.\\./\\.\\./views"`), `${section}/${page} renders its own copy of the markup`);
      assert.match(source, /content=\{(await getLiveContent\(lang\)|content)\}/);
    }
    const route = await read(`src/app/(intl)/${section}/admin/preview/page.tsx`);
    assert.match(route, /if \(!access\.allowed\) notFound\(\);/, `${section} preview must be for editors only`);
    assert.match(route, /Object\.hasOwn\(\w+Views, page\)/, `${section} preview must only render a page it knows`);
    assert.match(await read(`src/app/(intl)/${section}/admin/preview/${section}-preview.tsx`), /usePreviewDraft\(initial, render, sectionChromeSelectors\)/);
  }
  assert.match(await read("src/app/(intl)/cz/[lang]/products/[slug]/page.tsx"), /<CzProduct locale=\{lang\} content=\{content\} product=\{product\} \/>/);
  // Every page of the registry has a view to preview it with.
  const registry = await read("src/site/sections/registry.ts");
  for (const [section, views] of [["ae", "src/app/(intl)/ae/views.tsx"], ["cz", "src/app/(intl)/cz/views.tsx"]]) {
    const block = registry.match(new RegExp(`const ${section}Pages[\\s\\S]*?\\n\\];`))?.[0] ?? "";
    const ids = [...block.matchAll(/id: "([^"]+)"/g)].map((match) => match[1]);
    assert.ok(ids.length > 3, `${section} pages found`);
    const map = await read(views);
    for (const id of ids) assert.match(map, new RegExp(`(^|\\s|")${id}"?: `, "m"), `${section} page ${id} has no view`);
  }
  const panel = await read("src/site/sections/admin-page.tsx");
  assert.match(panel, /previewSrc=\{`\/\$\{section\}\/admin\/preview\?page=\{page\}&locale=\{locale\}`\}/);
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  assert.match(editor, /previewSrc\.replace\("\{page\}"/);
  // Search and the bell, as in the Kazakhstan CMS.
  assert.match(editor, /<CommandPalette groups=\{palette\}/);
  assert.match(editor, /attention=\{attention\}/);
});
