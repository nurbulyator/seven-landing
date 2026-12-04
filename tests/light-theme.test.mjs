import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (file) => readFile(new URL(file, root), "utf8");

test("both logo plates ship, so neither theme shows a black box", async () => {
  // One cut of the logo per theme: the light one carries dark lettering.
  await access(new URL("public/seven-hills-logo.png", root));
  await access(new URL("public/seven-hills-logo-light.png", root));

  const theme = await read("src/site/components/theme.tsx");
  assert.match(theme, /seven-hills-logo\.png/);
  assert.match(theme, /seven-hills-logo-light\.png/);
});

test("neither logo carries a background of its own", async () => {
  // The dark logo used to ship as opaque RGB with its near-black plate baked
  // in, which showed as a rectangle on every surface that is not exactly that
  // colour — the CMS sidebar, the panel, the header over a photograph.
  const { readFile } = await import("node:fs/promises");
  for (const file of ["public/seven-hills-logo.png", "public/seven-hills-logo-light.png"]) {
    const png = await readFile(new URL(file, root));
    assert.equal(png.subarray(0, 8).toString("latin1"), "\x89PNG\r\n\x1a\n", `${file} is not a PNG`);
    // IHDR: width, height, bit depth, colour type. 6 is RGBA, 4 is grey+alpha.
    const colourType = png[25];
    assert.ok([4, 6].includes(colourType), `${file} has colour type ${colourType}, which carries no alpha`);
  }
});

test("logo visibility rules outrank the base .brand img rule", async () => {
  const styles = await read("src/app/(classic)/styles/globals.css");
  // `.brand img { display:block }` is specificity (0,1,1); a bare
  // `.brand__plate--light` selector loses to it and both logos show at once.
  assert.match(styles, /\.brand img\.brand__plate--light\s*\{[^}]*display:\s*none/);
  assert.match(styles, /html\[data-theme="light"\]\s+\.brand img\.brand__plate--dark\s*\{[^}]*display:\s*none/);
  assert.match(styles, /html\[data-theme="light"\]\s+\.brand img\.brand__plate--light\s*\{[^}]*display:\s*block/);
});

test("the theme lives on <html> so every page inherits it", async () => {
  const layout = await read("src/app/(classic)/layout.tsx");
  assert.match(layout, /ThemeScript/);
  assert.match(layout, /data-theme="dark"/);

  const theme = await read("src/site/components/theme.tsx");
  // Applied before paint, otherwise a light-theme visitor gets a dark flash.
  assert.match(theme, /documentElement\.dataset\.theme/);

  const styles = await read("src/app/(classic)/styles/globals.css");
  // Subpages, the CMS and sign-in have no <main data-theme> of their own.
  assert.doesNotMatch(styles, /main\[data-theme="light"\]\s+\./);
});

test("subpages and sign-in can switch the theme too", async () => {
  const shell = await read("src/site/components/subpage-shell.tsx");
  assert.match(shell, /BrandMark/);
  assert.doesNotMatch(shell, /seven-hills-logo\.png/);

  // The toggle moved into SubpageNav alongside the mobile burger.
  const nav = await read("src/site/components/subpage-nav.tsx");
  assert.match(nav, /ThemeToggle/);
  assert.match(shell, /<SubpageNav \/>/);

  // Sign-in and the CMS access notices share one frame that carries the toggle;
  // they belong to the CMS, so it switches the CMS theme.
  const signin = await read("src/app/(classic)/signin/page.tsx");
  assert.match(signin, /<CmsNotice>/);
  const notice = await read("src/site/components/cms-notice.tsx");
  assert.match(notice, /<ThemeToggle cms \/>/);
  assert.match(notice, /<CmsThemeScope \/>/);
});

test("the light theme restates every dark surface, not just the tokens", async () => {
  const styles = await read("src/app/(classic)/styles/globals.css");
  for (const selector of [
    ".site-header", ".hero-scrim", ".trust-strip", ".solution-card", ".solution-shade",
    ".signal-panel", ".cases", ".case-shade", ".cta-section", "footer", ".contact-panel",
    ".subpage-hero", ".catalog-card",
  ]) {
    const pattern = new RegExp(`html\\[data-theme="light"\\][^{]*${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
    assert.match(styles, pattern, `light theme does not restate ${selector}`);
  }
});

test("the CMS restates its colour tokens for the dark theme", async () => {
  // The CMS is light first and coloured through tokens only, so the dark theme
  // must restate every one of them rather than individual components.
  const cms = await read("src/app/(classic)/admin/cms.css");
  const block = (selector) => cms.match(new RegExp(`(?:^|\\n)${selector} \\{([^}]*)\\}`))?.[1] ?? "";
  const light = block("\\.cms-shell,\\n\\.cms-layer");
  const dark = block('html\\[data-theme="dark"\\] \\.cms-shell,\\nhtml\\[data-theme="dark"\\] \\.cms-layer');
  const tokens = [...light.matchAll(/(--cms-[a-z0-9-]+):\s*(?:#|rgba|0 )/g)].map((m) => m[1]);
  assert.ok(tokens.length > 20, "light tokens found");
  for (const token of tokens) assert.match(dark, new RegExp(`${token}:`), `dark theme does not restate ${token}`);
  // Both shells load it; the public site does not.
  for (const shell of ["src/app/(classic)/admin/admin-experience.tsx", "src/app/(classic)/admin/section-editor.tsx"]) {
    assert.match(await read(shell), /import "\.\/cms\.css";/);
  }
  assert.doesNotMatch(await read("src/app/(classic)/styles/globals.css"), /\.cms-(shell|sidebar|dialog|panel|table)\b/);
});

test("the CMS opens light and keeps its theme apart from the site's", async () => {
  const theme = await read("src/site/components/theme.tsx");
  assert.match(theme, /CMS_THEME_KEY = "seven-hills-cms-theme"/);
  // Decided before paint: the CMS defaults to light, the site keeps dark.
  assert.match(theme, /\(c\?"light":"dark"\)/);
  // The sign-in screen in front of the panels wears the CMS theme too; previews do not.
  const pattern = new RegExp(JSON.parse(theme.match(/CMS_PATH_PATTERN = ("[^"]+")/)[1]));
  for (const path of ["/admin", "/ae/admin", "/cz/admin/", "/signin"]) assert.match(path, pattern);
  for (const path of ["/", "/admin/preview", "/ae/admin/preview", "/request"]) assert.doesNotMatch(path, pattern);
  const cms = await read("src/app/(classic)/admin/cms-theme.tsx");
  assert.match(cms, /setTheme\(next, CMS_THEME_KEY\)/);
  assert.doesNotMatch(cms, /setItem\(THEME_KEY/, "switching the CMS theme must not change the site's");
});

test("both themes use balanced editorial photography without unrelated clips", async () => {
  await access(new URL("public/images/editorial/hero-kz-office.webp", root));
  const content = await read("src/site/site-content.ts");
  assert.match(content, /heroLight/);
  assert.match(content, /editorial\/hero-kz-office\.webp/);
  assert.doesNotMatch(content, /video:/);
});

test("cyan darkens on white so accent text stays legible", async () => {
  const styles = await read("src/app/(classic)/styles/globals.css");
  // #46bbc4 on white is ~2:1; the light theme needs a darker brand cyan.
  assert.match(styles, /html\[data-theme="light"\] main \{[\s\S]*?--cyan:\s*#148d97/);
  // The dark CTA pins the outline stroke to white; light has to override it.
  assert.match(styles, /html\[data-theme="light"\] \.cta-section h2 em\s*\{[^}]*-webkit-text-stroke-color/);
});

test("every service and case photograph remains available in the light theme", async () => {
  const content = await read("src/site/site-content.ts");
  for (const name of ["automation", "web-product", "ai-data", "security", "infrastructure", "supply", "case-automation", "case-ai", "case-infrastructure"]) {
    await access(new URL(`public/images/editorial/${name}.webp`, root));
    assert.ok(content.includes(`light: "/images/editorial/${name}.webp"`));
  }
});

test("service cards retain crisp photographs when a neighbour is hovered", async () => {
  const styles = await read("src/app/(classic)/styles/globals.css");
  assert.match(styles, /\.solution-plate\s*\{[^}]*overflow:\s*hidden/);
  assert.match(styles, /\[data-focus-pull\]:hover \.solution-card \.solution-image\{[^}]*filter:none!important/);
  // Daylight cards use a contained, rounded photo and drop the white fade.
  assert.match(styles, /html\[data-theme="light"\] \.solution-plate\s*\{[^}]*border-radius:\s*16px/);
  assert.match(styles, /html\[data-theme="light"\] \.solution-shade\s*\{[^}]*display:\s*none/);
});

test("every solution card hovers the same way", async () => {
  const styles = await read("src/app/(classic)/styles/globals.css");

  // The staggered layout was cancelled by `[data-reveal].is-visible`, which left
  // `nth-child(2)/(5):hover { translateY(29px) }` pushing the middle card down
  // by 29px while its neighbours did not move at all.
  assert.doesNotMatch(styles, /\.solution-card:nth-child\((?:2|5)\)/);

  // The lift needs more weight than `[data-reveal].is-visible { transform:none }`,
  // which sits lower in the file at equal specificity.
  assert.match(styles, /\.solutions-grid \.solution-card:hover\s*\{[^}]*transform:\s*translateY\(-8px\)/);
  assert.match(styles, /\.solution-card:hover\s*\{[^}]*z-index:\s*2/);
});
