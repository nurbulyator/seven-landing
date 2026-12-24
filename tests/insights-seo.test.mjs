import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { formatPublished, parseCmsTimestamp } from "../src/site/lib/cms-dates.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("a publication date reads as a date, in Kazakhstan time", () => {
  assert.equal(formatPublished("2026-11-06 08:00:00"), "6 ноября 2026");
  // 21:00 UTC is already the next day in Astana.
  assert.equal(formatPublished("2026-11-06 21:00:00"), "7 ноября 2026");
  assert.equal(formatPublished("не дата"), "");
  assert.equal(parseCmsTimestamp("2026-11-06 08:00:00")?.toISOString(), "2026-11-06T08:00:00.000Z");
  assert.equal(parseCmsTimestamp(null), null);
});

test("a CMS publication has a page of its own, and the feed links to it", async () => {
  const feed = await read("src/app/(site)/insights/page.tsx");
  // Rendered on the server, so the publications are in the HTML.
  assert.doesNotMatch(feed, /^"use client"/);
  assert.match(feed, /<InsightsFeed entries=/);
  assert.match(await read("src/app/(site)/insights/insights-feed.tsx"), /href=\{`\/insights\/\$\{entry\.slug\}`\}/);
  // Nothing published: the page says so instead of showing cards that open nothing.
  assert.match(feed, /Публикаций пока нет/);

  const article = await read("src/app/(site)/insights/[slug]/page.tsx");
  assert.match(article, /publishedEntry\("insight", slug\)/);
  assert.match(article, /if \(!entry\) notFound\(\)/, "a draft or an unknown address must be a real 404");
  assert.match(article, /<EntryText body=\{entry\.body\}/);
  assert.match(article, /export async function generateMetadata/);

  // A database error is an error, not a cached 404, and the feed reads no text.
  const reader = await read("src/site/cms-content.ts");
  assert.match(reader, /console\.error\(`cms: cannot read \$\{collection\}\/\$\{slug\}`, error\);\s*throw error;/);
  assert.match(feed, /await publishedListing\("insight"\)/);

  // Changing an entry drops its page, the list it is on, and the sitemap —
  // both spellings of a Cyrillic address.
  const content = await read("src/site/cms-content.ts");
  assert.match(content, /insight: "\/insights"/);
  const route = await read("src/app/api/admin/content/route.ts");
  assert.match(route, /const list = entryListPath\(collection\)/);
  assert.match(route, /new Set\(\[path, encodeURI\(path\)\]\)/);
  assert.match(route, /revalidatePath\("\/sitemap\.xml"\)/);
});

test("a publication keeps its rubric, and only a rubric we know", async () => {
  const { insightRubrics, isInsightRubric } = await import("../src/site/insight-rubrics.ts");
  for (const key of Object.keys(insightRubrics)) assert.ok(isInsightRubric(key));
  for (const value of ["constructor", "", "news", null, 1]) assert.equal(isInsightRubric(value), false);
  assert.match(await read("src/app/(classic)/admin/materials.tsx"), /insightRubrics/, "the editor picks the rubric in the CMS");
});

test("the main text of a CMS material is shown, as plain paragraphs", async () => {
  const text = await read("src/site/components/entry-text.tsx");
  assert.match(text, /split\(\/\\n\\s\*\\n\/\)/, "a blank line separates paragraphs");
  assert.doesNotMatch(text, /dangerouslySetInnerHTML/, "an editor's text is never rendered as markup");
  for (const page of ["src/app/(site)/directions/[slug]/page.tsx"]) {
    const source = await read(page);
    assert.match(source, /body=\{entry\.body\}/, `${page} drops the CMS text`);
    // A body that holds only a card picture leaves no empty band behind.
    const view = await read("src/components/site/direction-page.tsx");
    assert.match(view, /\{entryParagraphs\(body\)\.length > 0 && \(/);
    assert.match(view, /<EntryText body=\{body\} className=\{proseClass\} \/>/);
  }
});

test("a Cyrillic slug reaches its material", async () => {
  // Next hands the segment over percent-encoded; the database keeps it as written.
  const { routeSlug, normaliseSlug } = await import("../src/site/lib/entry-slug.ts");
  const slug = normaliseSlug("Проверка кириллицы");
  assert.equal(slug, "проверка-кириллицы");
  assert.equal(routeSlug(encodeURIComponent(slug)), slug);
  assert.equal(routeSlug("automation"), "automation");
  assert.equal(routeSlug("%E0%A4%A"), "%E0%A4%A", "a malformed escape must not throw");
  for (const page of ["src/app/(site)/directions/[slug]/page.tsx", "src/app/(site)/products/[slug]/page.tsx", "src/app/(site)/insights/[slug]/page.tsx"]) {
    const source = await read(page);
    assert.equal((source.match(/const slug = routeSlug\(\(await params\)\.slug\);/g) ?? []).length, 2, `${page} reads the slug raw`);
    assert.doesNotMatch(source, /const \{ slug \} = await params/);
  }
});

test("every page of the Kazakhstan site has its own title, description and canonical address", async () => {
  const helper = await read("src/site/lib/page-metadata.ts");
  assert.match(helper, /alternates: \{ canonical: href \}/);
  // Encoded like the sitemap, so a Cyrillic canonical is the address search engines see.
  assert.match(helper, /const href = encodeURI\(path\);/);
  assert.match(helper, /images: \[image\]/, "Open Graph must keep the image");

  // Server pages export their own; the lists of directions, solutions and
  // vacancies are rendered on the server now, CMS entries included.
  for (const name of ["company", "contacts", "partnership", "support", "privacy", "insights", "directions", "products", "careers", "request"]) {
    assert.match(await read(`src/app/(site)/${name}/page.tsx`), new RegExp(`pageMetadata\\(\\{\\s*path: "/${name}"`), `/${name} has no metadata`);
    assert.doesNotMatch(await read(`src/app/(site)/${name}/page.tsx`), /^"use client"/, `/${name} must render on the server`);
  }
  for (const page of ["src/app/(site)/directions/[slug]/page.tsx", "src/app/(site)/products/[slug]/page.tsx"]) {
    assert.match(await read(page), /export async function generateMetadata/);
  }
  assert.match(await read("src/app/(site)/page.tsx"), /canonical: "\/"/);
});

test("the sitemap lists what the editors published", async () => {
  const sitemap = await read("src/app/sitemap.ts");
  // Only what a sitemap needs — no entry text — and alongside the Czech catalogue.
  for (const collection of ["direction", "insight"]) assert.match(sitemap, new RegExp(`publishedListing\\("${collection}", SITEMAP_LIMIT\\)`));
  // «Решения» из CMS своих страниц не имеют: каталог — «Продукты» из кода.
  assert.doesNotMatch(sitemap, /publishedListing\("solution"/);
  assert.doesNotMatch(sitemap, /"\/solutions/);
  // The Czech catalogue is read in the same Promise.all — unless the section has its own domain and sitemap.
  assert.match(sitemap, /Promise\.all\(\[\s*sectionOrigins\.cz \? \[\] : czSitemap\(\)/);
  assert.match(await read("src/site/sections/sitemaps.ts"), /await getLiveProductSlugs\(\)/);
  assert.match(sitemap, /parseCmsTimestamp\(entry\.publishedAt\)/);
  assert.match(sitemap, /encodeURI\(path\)/, "a Cyrillic slug must be percent-encoded");
  assert.match(sitemap, /shipped\.has\(path\)/, "a built-in page must not be listed twice");
});

test("the CMS sidebar holds the notifications by the logo and the editor's menu at the bottom", async () => {
  // One sidebar for both panels.
  const shell = await read("src/app/(classic)/admin/shell.tsx");
  assert.match(shell, /<div className="cms-sidebar__tools">\s*\{attention && \(\s*<button ref=\{bell\}/, "the bell stands beside the logo");
  // It opens the notifications over the whole sidebar, not a popover under it.
  assert.match(shell, /\{notificationsOpen && <NotificationsPanel /);
  assert.match(shell, /window\.addEventListener\("keydown", onKey, true\)/, "Escape closes the panel, not the drawer under it");
  assert.match(shell, /<button type="button" className="cms-user"[^\n]*aria-expanded=\{open\}/, "the editor's row opens the profile menu");
  assert.match(shell, /<CmsThemeToggle withLabel \/>\s*<SignOutButton withLabel \/>/, "sign-out comes last in the menu");
  // The top bar keeps the title, the search and the page's action only.
  const topbar = shell.slice(shell.indexOf("export function Topbar"), shell.indexOf("export type PaletteItem"));
  assert.doesNotMatch(topbar, /Bell|cms-avatar|description/);
  assert.doesNotMatch(shell, /cms-nav-label|cms-collapse|useSidebarCollapsed/);
  for (const panel of ["src/app/(classic)/admin/admin-experience.tsx", "src/app/(classic)/admin/section-editor.tsx"]) {
    const source = await read(panel);
    assert.match(source, /<Sidebar\b[\s\S]{0,600}?attention=\{attention\}/, `${panel} hands its notifications to the sidebar`);
    assert.doesNotMatch(source, /is-collapsed|description=\{/);
  }
  const css = await read("src/app/(classic)/admin/cms.css");
  assert.match(css, /\.cms-sidebar \.cms-profile \.cms-popover__panel \{[^}]*bottom: calc\(100% \+ 8px\)/, "the profile menu opens upwards");
  assert.match(css, /\.cms-notifications \{\s*position: absolute; inset: 0;/, "the notifications cover the sidebar");
  assert.match(css, /\.cms-dialog-actions \{[^}]*position: sticky/);
  assert.match(await read("src/app/(classic)/admin/materials.tsx"), /<footer className="cms-dialog-actions">/);
  assert.match(await read("next.config.ts"), /devIndicators: \{ position: "bottom-right" \}/);
});

test("a change to a section's layout never writes back a failed read", async () => {
  const storage = await read("src/site/sections/catalogue.ts");
  assert.match(storage, /export async function readCatalogueForUpdate/);
  const route = await read("src/app/api/admin/sections/catalogue/route.ts");
  assert.doesNotMatch(route, /\breadCatalogue\(/, "the write endpoint must not use the fail-soft reader");
  assert.equal((route.match(/const catalogue = await storedCatalogue\(section\);\s*if \(catalogue instanceof Response\) return catalogue;/g) ?? []).length, 2);
});

test("an old stored value does not block saving the other settings", async () => {
  const route = await read("src/app/api/admin/settings/route.ts");
  assert.match(route, /updates\.filter\(\(\[key, value\]\) => before\.get\(key\) !== value\)/);
});

test("the device rule is decided once, before the first paint", async () => {
  const layout = await read("src/app/(classic)/layout.tsx");
  assert.match(layout, /<head><style dangerouslySetInnerHTML=\{\{ __html: fontFaceCss \}\} \/><ThemeScript nonce=\{nonce\} \/><EnvironmentScript nonce=\{nonce\} \/><\/head>/);

  // The pre-paint script, run as a browser would: the same rule as the scene.
  const { environmentScript, isWeakDevice } = await import("../src/site/lib/device.ts");
  const run = ({ reduced = false, nav = { hardwareConcurrency: 8, deviceMemory: 8 } } = {}) => {
    const dataset = {};
    new Function("document", "navigator", "matchMedia", environmentScript())({ documentElement: { dataset } }, nav, () => ({ matches: reduced }));
    return dataset;
  };
  assert.deepEqual(run(), { js: "" }, "a capable device with scripts gets the scene");
  assert.deepEqual(run({ reduced: true }), { js: "", noScene: "" });
  // A lite device also gets the lite mode before paint, so its CSS loops never start.
  assert.deepEqual(run({ nav: { hardwareConcurrency: 2 } }), { js: "", motion: "reduced", noScene: "" }, "weak hardware is marked before paint too");
  assert.deepEqual(run({ nav: { connection: { saveData: true }, hardwareConcurrency: 8 } }), { js: "", motion: "reduced", noScene: "" });
  assert.deepEqual(run({ nav: { connection: { effectiveType: "3g" }, hardwareConcurrency: 8, deviceMemory: 8 } }), { js: "", motion: "reduced", noScene: "" }, "three.js is not downloaded over 3G");
  assert.equal(isWeakDevice({ deviceMemory: 4 }), true);
  assert.equal(isWeakDevice({ deviceMemory: 8, hardwareConcurrency: 8 }), false);
  // One rule: nobody keeps a copy of it.
  for (const file of ["src/site/components/cinematic.tsx"]) {
    assert.doesNotMatch(await read(file), /hardwareConcurrency/, `${file} has its own copy of the device rule`);
  }
});

test("a deploy refreshes the pages and the sitemap from the CMS", async () => {
  const route = await read("src/app/api/revalidate/route.ts");
  assert.match(route, /timingSafeEqual/);
  assert.match(route, /if \(token\.length < 32\) return null;/, "off without a real token");
  assert.match(route, /revalidatePath\("\/", "layout"\);\s*revalidatePath\("\/sitemap\.xml"\);/);
  assert.match(await read("src/app/sitemap.ts"), /export const revalidate = 300;/);
  // The token lives in the server's .env only; the deploy script reads it there.
  const deploy = await read("scripts/deploy.sh");
  assert.match(deploy, /token="\$\(env_value REVALIDATE_TOKEN\)"/);
  assert.match(deploy, /curl -fsS -X POST -H @- "\$app_url\/api\/revalidate"/);
  assert.match(await read(".github/workflows/release.yml"), /bash scripts\/deploy\.sh/);
  assert.match(await read(".env.example"), /^REVALIDATE_TOKEN=/m);
});

test("smaller review fixes stay fixed", async () => {
  // Own keys only.
  assert.match(await read("src/site/sections/registry.ts"), /return Object\.hasOwn\(sectionRegistry, value\);/);
  // One list of picture formats for the route and both panels.
  const { IMAGE_ACCEPT, isImageType } = await import("../src/site/lib/media-types.ts");
  assert.equal(IMAGE_ACCEPT, "image/jpeg,image/png,image/webp,image/avif");
  // An SVG can run a script on the site's domain and breaks next/image on the pages.
  assert.ok(!isImageType("image/svg+xml"));
  assert.ok(isImageType("image/webp") && !isImageType("image/gif") && !isImageType("constructor"));
  for (const file of ["src/app/(classic)/admin/admin-experience.tsx", "src/app/(classic)/admin/section-editor.tsx", "src/app/api/admin/media/route.ts"]) {
    assert.doesNotMatch(await read(file), /"image\/jpeg/, `${file} keeps its own list of formats`);
  }
  // Keys of editable lists do not come from editable text.
  assert.match(await read("src/components/v7/NumbersV7.tsx"), /key=\{i\}/);
  assert.match(await read("src/components/v3/sections/FactsV3.tsx"), /<li key=\{i\}/);
  assert.match(await read("src/components/v7/DirectionsShowcase.tsx"), /key=\{c\.id\}/);
  // An entry with a picture is never folded into a run of single fields.
  const editor = await read("src/app/(classic)/admin/section-editor.tsx");
  assert.match(editor, /if \(key && fields\.length === 1 && !withPictures\.has\(key\)\)/);
  // One address rule, imported.
  const notifier = await read("src/site/lib/request-notifications.ts");
  assert.match(notifier, /import \{ isEmailAddress \} from "\.\/site-contacts\.ts";/);
  assert.doesNotMatch(notifier, /const isEmail =/);
});
