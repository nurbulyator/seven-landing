import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import { sectionMetadata } from "../src/site/components/section/metadata.ts";
import { breadcrumbs, faqPage, kazakhstanOrganization } from "../src/site/lib/structured-data.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("UAE and Czech pages carry their own social card, x-default and og:locale", () => {
  const meta = sectionMetadata({
    title: "FAQ — 7Hills Trading",
    description: "Answers",
    url: "https://7hills.ae/en/faq",
    localeTag: "en-AE",
    languages: { "en-AE": "https://7hills.ae/en/faq", ru: "https://7hills.ae/ru/faq", "ar-AE": "https://7hills.ae/ar/faq" },
    defaultUrl: "https://7hills.ae/en/faq",
    siteName: "7Hills Trading",
    image: "https://7hills.ae/og-ae.jpg",
  });
  assert.equal(meta.alternates.languages["x-default"], "https://7hills.ae/en/faq");
  assert.equal(meta.openGraph.locale, "en_AE");
  assert.deepEqual(meta.openGraph.alternateLocale, ["ru_RU", "ar_AE"]);
  assert.equal(meta.openGraph.images[0].url, "https://7hills.ae/og-ae.jpg");
  assert.equal(meta.openGraph.siteName, "7Hills Trading");
  // Restated, so the Kazakhstan site's Russian card is not inherited.
  assert.equal(meta.twitter.title, "FAQ — 7Hills Trading");
});

test("structured data describes the company and the page's place", () => {
  const org = kazakhstanOrganization("https://7hills.kz", { email: "info@7hills.kz", phone: "+7 (7172) 573-573", supportEmail: "support@7hills.kz", address: "Астана, проспект Мәнгілік Ел, 20/1", privacyUrl: "/privacy" });
  assert.equal(org["@type"], "Organization");
  assert.equal(org.telephone, "+77172573573");
  assert.deepEqual(org.address, { "@type": "PostalAddress", streetAddress: "проспект Мәнгілік Ел, 20/1", addressLocality: "Астана", addressCountry: "KZ" });
  const crumbs = breadcrumbs([{ name: "Главная", url: "https://7hills.kz" }, { name: "Новости", url: "https://7hills.kz/insights" }]);
  assert.deepEqual(crumbs.itemListElement.map((item) => item.position), [1, 2]);
  assert.equal(faqPage([{ question: "Q?", answer: "A." }]).mainEntity[0].acceptedAnswer.text, "A.");
});

test("JSON-LD cannot close its script element early", async () => {
  assert.match(await read("src/site/components/json-ld.tsx"), /\.replace\(\/<\/g, "\\\\u003c"\)/);
});

test("the site has a favicon, a manifest and a theme colour", async () => {
  await access(new URL("../src/app/favicon.ico", import.meta.url));
  await access(new URL("../src/app/manifest.ts", import.meta.url));
  for (const card of ["public/og-ae.jpg", "public/og-cz.jpg"]) await access(new URL(`../${card}`, import.meta.url));
  assert.match(await read("src/app/(classic)/layout.tsx"), /export const viewport: Viewport = \{\s*themeColor:/);
});

test("the section's own language reaches <html>", async () => {
  for (const section of ["ae", "cz"]) {
    assert.match(await read(`src/app/(classic)/${section}/[lang]/layout.tsx`), /<DocumentLanguage lang=\{localeTags\[lang\]\} dir=\{localeDir\(lang\)\} \/>/);
    // `/ae` and `/cz` only send to the source language, permanently.
    assert.match(await read(`src/app/(classic)/${section}/page.tsx`), /permanentRedirect\(/);
  }
});

test("software GPUs are recognised as unsuitable", async () => {
  // The software renderers a GPU-less browser falls back to are caught.
  const { UNSUITABLE_GPU: pattern } = await import("../src/site/lib/device.ts");
  for (const gpu of ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)", "llvmpipe (LLVM 15.0.7, 256 bits)", "Mali-T720", "Adreno (TM) 306"]) assert.match(gpu, pattern);
  for (const gpu of ["ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)", "Apple GPU", "Adreno (TM) 740", "Mali-G78"]) assert.doesNotMatch(gpu, pattern);
});

test("below-the-fold images load lazily and the scroll handler stays off <html>", async () => {
  for (const file of ["src/site/components/visual-art.tsx", "src/site/components/rich-art.tsx", "src/components/v7/DirectionsShowcase.tsx", "src/components/site/page-kit.tsx", "src/app/(classic)/ae/site-experience.tsx"]) {
    assert.doesNotMatch(await read(file), /loading=(\{[^}]*)?"eager"/, `${file} forces an image to load early`);
  }
  const kinetic = await read("src/site/components/kinetic-hero.tsx");
  assert.doesNotMatch(kinetic, /root\.style\.setProperty/, "a value on <html> restyles the whole document every frame");
  assert.match(await read("src/site/fonts.ts"), /src: url\("\$\{fontUrl\(face\)\}"\) format\("woff2"\)/);
  assert.doesNotMatch(await read("src/app/(classic)/styles/globals.css"), /@font-face/, "a stylesheet cannot follow the basePath");
});
