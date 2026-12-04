import assert from "node:assert/strict";
import test from "node:test";
import { toPositionalPlaceholders, withReturningId } from "../src/db/client.ts";

test("translates D1 placeholders to Postgres positional parameters", () => {
  assert.equal(
    toPositionalPlaceholders("SELECT id FROM form_requests WHERE id = ? LIMIT 1"),
    "SELECT id FROM form_requests WHERE id = $1 LIMIT 1",
  );
  assert.equal(
    toPositionalPlaceholders("UPDATE form_requests SET status = ? WHERE id = ?"),
    "UPDATE form_requests SET status = $1 WHERE id = $2",
  );
});

test("leaves question marks inside string literals alone", () => {
  // The CMS stores free text, so a `?` in a literal must not become a parameter.
  assert.equal(
    toPositionalPlaceholders("INSERT INTO t (a, b) VALUES (?, 'is it? yes')"),
    "INSERT INTO t (a, b) VALUES ($1, 'is it? yes')",
  );
  assert.equal(
    toPositionalPlaceholders("SELECT * FROM t WHERE s = 'a?b' AND x = ? AND s2 = 'c?d' AND y = ?"),
    "SELECT * FROM t WHERE s = 'a?b' AND x = $1 AND s2 = 'c?d' AND y = $2",
  );
});

test("numbers parameters in order across a multi-column insert", () => {
  const sql = "INSERT INTO form_requests (name, contact, message, source) VALUES (?, ?, ?, ?)";
  assert.equal(
    toPositionalPlaceholders(sql),
    "INSERT INTO form_requests (name, contact, message, source) VALUES ($1, $2, $3, $4)",
  );
});

test("adds RETURNING id to inserts so run() can report last_row_id", () => {
  const added = withReturningId("INSERT INTO media_assets (object_key) VALUES (?)");
  assert.equal(added.returnsId, true);
  assert.match(added.sql, /RETURNING id$/);
});

test("never rewrites statements that cannot report an id", () => {
  for (const sql of [
    "UPDATE form_requests SET status = ? WHERE id = ?",
    "DELETE FROM content_entries WHERE id = ?",
    "SELECT id FROM content_entries WHERE id = ?",
  ]) {
    const result = withReturningId(sql);
    assert.equal(result.returnsId, false, sql);
    assert.equal(result.sql, sql);
  }
});

test("keeps an existing RETURNING clause untouched", () => {
  const sql = "INSERT INTO content_entries (slug) VALUES (?) RETURNING id, slug";
  const result = withReturningId(sql);
  assert.equal(result.returnsId, true);
  assert.equal(result.sql, sql);
});

test("CMS queries quote camelCase aliases", async () => {
  // Postgres folds unquoted identifiers to lower case, so `AS publishedAt`
  // would reach the UI as `publishedat` and read as undefined.
  const { readFile } = await import("node:fs/promises");
  const files = [
    "src/app/(classic)/admin/page.tsx",
    "src/app/api/admin/content/route.ts",
    "src/app/api/admin/media/route.ts",
    "src/app/api/admin/requests/route.ts",
    "src/app/api/admin/settings/route.ts",
    "src/app/api/content/route.ts",
    "src/app/api/media/[id]/route.ts",
  ];
  for (const file of files) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    const unquoted = source.match(/AS [a-z]+[A-Z]\w*/g);
    assert.equal(unquoted, null, `${file}: unquoted camelCase alias ${unquoted?.join(", ")}`);
  }
});

test("no Cloudflare bindings or edge runtime remain in the app", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const file of [
    "src/site/cms-store.ts",
    "src/site/cms-access.ts",
    "src/app/api/admin/media/route.ts",
    "src/app/api/media/[id]/route.ts",
    "src/app/api/analytics-config/route.ts",
    "src/db/client.ts",
  ]) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /cloudflare:workers/, file);
    assert.doesNotMatch(source, /runtime = "edge"/, file);
  }
});
