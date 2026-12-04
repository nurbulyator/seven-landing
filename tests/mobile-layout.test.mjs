import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (file) => readFile(new URL(file, root), "utf8");

test("subpages keep a way to navigate on a phone", async () => {
  // `.subpage-header nav` collapses below 800px and the support and request
  // links are hidden too, so without a burger the header held only the logo
  // and the theme switch — a dead end on every subpage.
  const nav = await read("src/site/components/subpage-nav.tsx");
  assert.match(nav, /menu-toggle/);
  assert.match(nav, /aria-expanded/);
  assert.match(nav, /nav-open/);

  const shell = await read("src/site/components/subpage-shell.tsx");
  assert.match(shell, /<SubpageNav \/>/);

  // The actions hidden from the header must reappear inside the open menu.
  assert.match(nav, /nav-only-mobile[^>]*href="\/support"/);
  assert.match(nav, /nav-only-mobile[^>]*href="\/request"/);
  const styles = await read("src/app/(classic)/styles/globals.css");
  assert.match(styles, /\.site-header nav\.nav-open \.nav-only-mobile\s*\{[^}]*display:\s*block/);
});

test("the side-by-side case layout stays on wide screens", async () => {
  const styles = await read("src/app/(classic)/styles/globals.css");
  // Left as a global light-theme rule, it squeezed the case copy into 52% of a
  // 390px screen.
  const split = /@media \(min-width:1000px\) \{[\s\S]*?html\[data-theme="light"\] \.case-media \{[^}]*inset: 0 0 0 46%/;
  assert.match(styles, split);
  assert.doesNotMatch(styles, /^html\[data-theme="light"\] \.case-media \{[^}]*46%/m);
});

test("mobile tap targets and label sizes are lifted", async () => {
  const styles = await read("src/app/(classic)/styles/globals.css");
  const mobile = styles.slice(styles.indexOf("--- mobile refinements"));
  // The burger and theme switch were 27x15 and 24x16 hit areas.
  assert.match(mobile, /\.menu-toggle \{[^}]*padding: 15px 9px/);
  assert.match(mobile, /\.theme-toggle \{[^}]*min-height: 44px/);
  assert.match(mobile, /\.text-link, \.case-link \{[^}]*min-height: 44px/);
  // Minimum readable text is 16px across the site, including on a phone.
  assert.match(mobile, /\.tag-row span \{[^}]*font-size:\s*16px/);
  // The fixed cinema HUD would otherwise cover the last strip of the page.
  assert.match(mobile, /\.footer-bottom \{[^}]*padding-bottom/);
});
