import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";

test("rendered illustrations retain transparency and enough detail without large downloads", async () => {
  for (const edition of ["illustrated-rich", "illustrated-corporate", "illustrated-turquoise"]) {
    for (const kind of ["hero", "automation", "web", "ai", "security", "infrastructure", "supply"]) {
      const path = new URL(`../public/images/${edition}/${kind}.webp`, import.meta.url);
      const metadata = await sharp(await readFile(path)).metadata();
      assert.equal(metadata.hasAlpha, true, `${edition}/${kind} must blend into both themes`);
      assert.ok(metadata.width >= 800 && metadata.width <= 1440, `${edition}/${kind} resolution`);
      assert.ok((await stat(path)).size < 500_000, `${edition}/${kind} download size`);
    }
  }
});
