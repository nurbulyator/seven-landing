import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (file) => readFile(new URL(file, root), "utf8");

test("ambient photography pauses outside the viewport and in background tabs", async () => {
  const controller = await read("src/site/components/cinematic.tsx");
  const styles = await read("src/app/(classic)/styles/globals.css");
  assert.match(controller, /IntersectionObserver/);
  assert.match(controller, /classList\.toggle\("ambient-visible", entry\.isIntersecting\)/);
  assert.match(controller, /visibilitychange/);
  assert.match(controller, /document\.hidden/);
  assert.match(styles, /animation-play-state:paused/);
  assert.match(styles, /html\[data-page-hidden="true"\][^{]*\{animation-play-state:paused!important/);
});

test("motion stays restrained while service cards remain static", async () => {
  const styles = await read("src/app/(classic)/styles/globals.css");
  const frames = styles.match(/@keyframes editorial-breathe\{[^\n]+/)?.[0] ?? "";
  const scales = [...frames.matchAll(/scale\(([\d.]+)\)/g)].map((m) => Number(m[1]));
  assert.ok(scales.length >= 2);
  assert.ok(Math.min(...scales) > 1);
  assert.ok(Math.max(...scales) <= 1.07);
  assert.match(styles, /editorial-breathe 28s/);
  assert.match(styles, /\.solution-card\.is-visible \.solution-image\{animation:none!important/);
  assert.match(styles, /\.wordmark-pattern\.ambient-visible > span\s*\{ animation-play-state: running/);
  assert.match(styles, /animation: cine-wordmark 32s linear infinite/);
  const controller = await read("src/site/components/cinematic.tsx");
  assert.doesNotMatch(controller, /pointermove|mousemove|requestAnimationFrame|<video/);
});

test("the counted metrics are correct before the animation runs", async () => {
  const numbers = await read("src/components/v7/NumbersV7.tsx");
  // The final figure is what server-renders, so the number is right with JS
  // off and for a crawler; the count only replaces it afterwards.
  assert.match(numbers, /\{n\.value\}/);
  // The figures are copy (content/home.ts): «250+» counts up to 250 and keeps
  // its «+»; a year or «24/7» is not counted at all.
  assert.match(numbers, /const match = \/\^\(\\d\+\)\(\\D\*\)\$\/\.exec\(value\);\s*return match && Number\(match\[1\]\) < 1000 \? match : null;/);
  const content = await read("src/site/content/home.ts");
  assert.match(content, /\{ value: "2005", text:/);
  assert.match(content, /\{ value: "24\/7", text:/);
  // An ease-out that never overshoots: counting past the real figure would misreport it.
  assert.match(numbers, /1 - Math\.pow\(1 - f, 3\)/);
  // The count settles on the exact copy, not on a rounded number.
  assert.match(numbers, /v\.textContent = it\.n\.value;/);
});

test("the directions carousel holds while hovered and in a background tab", async () => {
  const showcase = await read("src/components/v7/DirectionsShowcase.tsx");
  const hook = showcase.match(/function useAutoStep\([\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(hook, /document\.hidden/);
  assert.match(showcase, /onMouseEnter=\{\(\) => window\.matchMedia\("\(hover: hover\)"\)\.matches && setPaused\(true\)\}/);
  // A button stops it for good; keyboard focus holds it, and arrows turn the pages.
  assert.match(showcase, /const held = stopped \|\| paused \|\| focused/);
  assert.match(showcase, /Остановить автопоказ направлений/);
  assert.match(showcase, /ArrowLeft/);
  // Every direction is a page of its own, reachable without waiting for the carousel.
  assert.match(showcase, /href=\{`\/directions\/\$\{c\.slug\}`\}/);
});

test("the words of the reel never push the page wider than the window", async () => {
  const reel = await read("src/components/v6/ReelV6.tsx");
  assert.match(reel, /EDGE_PX/);
  assert.match(reel, /overflow-x-clip/);
});

test("reduced motion switches the landing's motion off, not just down", async () => {
  const styles = await read("src/app/globals.css");
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
  // The JS-driven effects have to opt out themselves.
  for (const file of ["src/components/v7/NumbersV7.tsx", "src/components/v6/SmoothScroll.tsx", "src/components/v6/ReelV6.tsx", "src/components/v8/HeroGlobeV8.tsx", "src/components/v7/WorldV7.tsx"]) {
    assert.match(await read(file), /prefers-reduced-motion: reduce/, `${file} ignores reduced motion`);
  }
});
