import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import test, { after, before } from "node:test";

const templateRoot = new URL("../", import.meta.url);
const PORT = Number(process.env.TEST_PORT ?? 3457);
const BASE = `http://127.0.0.1:${PORT}`;

let server;

/** Boots the real Next server once so both static and dynamic routes are exercised. */
before(async () => {
  server = spawn("node", ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(PORT)], {
    cwd: new URL("../", import.meta.url),
    env: { ...process.env, NODE_ENV: "production" },
    stdio: "ignore",
  });

  const deadline = Date.now() + 60_000;
  for (;;) {
    try {
      const probe = await fetch(`${BASE}/`, { headers: { accept: "text/html" } });
      if (probe.ok) return;
    } catch {
      // not listening yet
    }
    if (Date.now() > deadline) throw new Error(`Next did not start on ${BASE}. Run \`npm run build\` first.`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
});

after(() => {
  server?.kill("SIGTERM");
});

function render(path = "/") {
  return fetch(`${BASE}${path}`, { headers: { accept: "text/html" } });
}

test("the request API rejects a null JSON body without a server error", async () => {
  const response = await fetch(`${BASE}/api/requests`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "null",
  });
  assert.equal(response.status, 400);
  assert.ok((await response.json()).error);
});

test("renders Seven Hills digital transformation services", async () => {
  const response = await render();
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /1С и бизнес-автоматизация/);
  assert.match(html, /Веб-системы и цифровые продукты/);
  assert.match(html, /AI-системы и данные/);
  assert.match(html, /Инфраструктура и ЦОД/);
  assert.match(html, /Поставка оборудования и ПО/);
  assert.match(html, /Поддержка 24\/7/);
});

test("opens a dedicated direction page from every homepage direction card", async () => {
  const html = await (await render("/")).text();

  for (const slug of [
    "business-automation",
    "digital-products",
    "ai-data",
    "security",
    "infrastructure",
    "supply",
  ]) {
    assert.match(html, new RegExp(`href="/directions/${slug}"`));
  }

  const detail = await render("/directions/business-automation");
  assert.equal(detail.status, 200);
  assert.match(await detail.text(), /Системы, в которых бизнес работает точно\./);
});

test("ships the Next client router so catalogue links navigate without a reload", async () => {
  // The vinext build had no working client router, so every link was a full
  // document load through a hand-rolled anchor component.
  const [home, direction] = await Promise.all([
    render("/"),
    render("/directions/business-automation"),
  ]);

  assert.equal(home.status, 200);
  assert.equal(direction.status, 200);

  const homeHtml = await home.text();
  assert.match(homeHtml, /\/_next\/static\//);

  const shell = await readFile(new URL("../src/site/components/subpage-shell.tsx", import.meta.url), "utf8");
  const header = await readFile(new URL("../src/components/site/SiteHeader.tsx", import.meta.url), "utf8");
  for (const source of [shell, header]) {
    assert.match(source, /from "next\/link"/);
    assert.doesNotMatch(source, /native-link/);
  }
});

test("renders the landing home: hero, directions with photographs, theme control and the request form", async () => {
  const html = await (await render()).text();
  // The globe hero, its heading and the two actions are server-rendered text.
  assert.match(html, /Системный интегратор · с 2005 года/);
  assert.match(html, /Обсудить задачу/);
  for (const photo of ["automation", "web-product", "ai-data", "security", "infrastructure", "supply"]) {
    assert.match(html, new RegExp(`${photo}\\.webp`));
  }
  // The trust block, the three countries and the contact band.
  assert.match(html, /id="trust"/);
  assert.match(html, /id="world"/);
  assert.match(html, /id="contact"/);
  assert.match(html, /aria-label="Включить (тёмную|светлую) тему"/);
  // The old kz homepage is gone, not hidden.
  assert.doesNotMatch(html, /hero-journey|site-experience|case-automation\.webp/);
});

test("keeps the starter preview removed and uses the finished site metadata", async () => {
  const [layout, packageJson] = await Promise.all([
    readFile(new URL("../src/app/(classic)/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(layout, /Seven Hills/);
  assert.match(layout, /og\.jpg/);
  assert.doesNotMatch(layout, /codex-preview|_sites-preview/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("src/site/_sites-preview", templateRoot)));
});

test("uses distinct editorial subjects across service cards and cases", async () => {
  const content = await readFile(new URL("../src/site/site-content.ts", import.meta.url), "utf8");
  for (const name of ["automation", "web-product", "ai-data", "security", "infrastructure", "supply", "case-automation", "case-ai", "case-infrastructure"]) {
    assert.ok(content.includes(`/images/editorial/${name}.webp`));
    await access(new URL(`../public/images/editorial/${name}.webp`, import.meta.url));
  }
  const html = await (await render()).text();
  assert.doesNotMatch(html, /cine-hud|cine-focus|hero-video|case-hall|hero-curtain|hero-flare/);
});

test("an unknown catalog slug is a real 404, not a 200 with an empty shell", async () => {
  // Both pages used to render on the client: they answered 200 with a
  // placeholder and only became "not found" once the CMS lookup resolved, so a
  // crawler recorded every mistyped URL as a live page.
  //
  // An unknown slug is looked up in the CMS. With the database up that is a
  // 404; with it down the answer is not known, and it is an error — a 404
  // would be cached and could drop a real page from search, a 5xx is retried.
  // Either way, never a 200.
  const databaseUp = (await fetch(`${BASE}/api/health`)).status === 200;
  for (const path of ["/directions/nope", "/directions/%20"]) {
    const response = await render(path);
    if (databaseUp) assert.equal(response.status, 404, `${path} answered ${response.status}`);
    else assert.ok(response.status >= 500, `${path} answered ${response.status} without a database`);
  }

  // Real slugs must not have been caught by the same change.
  for (const path of ["/directions/business-automation", "/directions/supply", "/products/vds-vps"]) {
    const response = await render(path);
    assert.equal(response.status, 200, `${path} answered ${response.status}`);
  }
  // The product catalogue is all in code: an unknown slug is a 404 without asking the database.
  assert.equal((await render("/products/nope")).status, 404);
});

test("the 404 response carries the branded page, not an empty body", async (t) => {
  // An unknown CMS slug only reads as 404 when the database can say so.
  if ((await fetch(`${BASE}/api/health`)).status !== 200) {
    t.diagnostic("no database: the CMS lookup is an error, see the test above; checking the unmatched route only");
  }
  const response = await render("/directions/nope");
  const body = response.status === 404 ? await response.text() : "";

  // Next 16 delivers a notFound() thrown inside a rendered segment as a flight
  // payload rather than server-rendered HTML — dropping generateStaticParams
  // and adding segment-level not-found boundaries both leave that unchanged.
  // The 404 status is what decides indexing, and the content is in the
  // response either way, so assert on the payload rather than on markup.
  if (body) {
    assert.match(body, /Такой страницы/);
    for (const href of ["/directions", "/products", "/contacts"]) {
      assert.ok(body.includes(href), `404 does not link to ${href}`);
    }
  }

  // A route matching nothing at all does server-render, and must keep doing so.
  const unmatched = await render("/totally-unknown-path");
  assert.equal(unmatched.status, 404);
  const html = (await unmatched.text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  assert.match(html, /Такой страницы/);
  assert.match(html, /<header\b/);
});

test("the catalog pages read the database directly, not their own API", async () => {
  for (const file of ["src/app/(site)/directions/[slug]/page.tsx"]) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    // A server component fetching its own route needs an absolute origin, pays
    // a second round trip, and turns a database outage into a fetch failure.
    assert.doesNotMatch(source, /fetch\(/, `${file} still fetches over HTTP`);
    assert.doesNotMatch(source, /"use client"/, `${file} is still a client component`);
    assert.match(source, /publishedEntry/, `${file} does not use the shared reader`);
    assert.match(source, /notFound\(\)/, `${file} does not answer 404`);
    assert.match(source, /generateStaticParams/, `${file} does not prerender its known slugs`);
  }

  // The API and the pages must not drift apart on what "published" means.
  const api = await readFile(new URL("../src/app/api/content/route.ts", import.meta.url), "utf8");
  assert.match(api, /from "\.\.\/\.\.\/\.\.\/site\/cms-content"/);
  const reader = await readFile(new URL("../src/site/cms-content.ts", import.meta.url), "utf8");
  assert.match(reader, /status = 'published'/);
  // One entry: an outage is an error, so its 404 is never cached for a page
  // that exists. Lists: an outage reads as no CMS entries — the page still
  // renders, and the build, which has no database, still succeeds.
  assert.match(reader, /cannot read \$\{collection\}\/\$\{slug\}`, error\);\s*throw error;/);
  assert.equal((reader.match(/cannot list \$\{collection\}`, error\);\s*return \[\];/g) ?? []).length, 2);
})


test("direction pages explain their work rather than just technology tags", async () => {
  const scopes = {
    "business-automation": "Обследование бизнес-процессов",
    "digital-products": "Личные кабинеты и корпоративные порталы",
    "ai-data": "Подготовка и объединение данных",
    "security": "Аудит информационной безопасности",
    "infrastructure": "Проектирование сетей и ЦОД",
    "supply": "Подбор оборудования и лицензий",
  };
  for (const [slug, scope] of Object.entries(scopes)) {
    const response = await render(`/directions/${slug}`);
    assert.equal(response.status, 200);
    const html = (await response.text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
    assert.ok(html.includes(scope), `${slug} is missing its scope`);
    assert.match(html, /Результат/);
    assert.match(html, /href="\/request"/);
  }
});

test("products list hardware and software; services live on their directions", async () => {
  const html = (await (await render("/products")).text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  // A filter button carries the number of its cards; each category is a group with a heading.
  assert.match(html, /<button[^>]*aria-pressed="false"[^>]*>Оборудование(?:<!-- -->)?\s*<span/);
  assert.match(html, /<h2[^>]*>Программные продукты<\/h2>/);
  assert.match(html, /href="\/products\/computers-accessories"/);
  assert.doesNotMatch(html, /href="\/products\/vds-vps"/);
  const infra = (await (await render("/directions/infrastructure")).text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  assert.match(infra, /href="\/products\/vds-vps"/);
  const support = (await (await render("/support")).text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  assert.match(support, /href="\/products\/it-service-management"/);
  // A service page leads back to its direction, not to a catalogue that no longer exists.
  const vds = (await (await render("/products/vds-vps")).text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  assert.match(vds, /href="\/directions\/infrastructure"/);
  assert.doesNotMatch(vds, /href="\/solutions/);
});

test("a product page leads to the request form with the product chosen", async () => {
  const product = (await (await render("/products/smart-batyr")).text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  assert.match(product, /href="\/request\?product=smart-batyr"/);
  const form = (await (await render("/request?product=smart-batyr")).text()).replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  assert.match(form, /<option value="smart-batyr"/, "the visitor can change the product");
  assert.match(form, /Поля со звёздочкой обязательны/);
});

test("old sevenhills.kz product addresses redirect permanently to the new product pages", async () => {
  const response = await fetch(`${BASE}/products/csg`, { redirect: "manual" });
  assert.equal(response.status, 308);
  assert.equal(new URL(response.headers.get("location"), BASE).pathname, "/products/computers-accessories");
  // The former «Решения» catalogue keeps its addresses alive.
  for (const [from, to] of [["/solutions", "/products"], ["/solutions/vds-vps", "/products/vds-vps"]]) {
    const moved = await fetch(`${BASE}${from}`, { redirect: "manual" });
    assert.equal(moved.status, 308, from);
    assert.equal(new URL(moved.headers.get("location"), BASE).pathname, to, from);
  }
  const pdf = await fetch(`${BASE}/catalog/docs/seven-hills-sh-series-datasheet.pdf`, { method: "HEAD" });
  assert.equal(pdf.status, 200);
});

test("the computers page carries the product lines, photos and the datasheet", async () => {
  const html = await (await render("/products/computers-accessories")).text();
  for (const line of ["SEVEN HILLS серии SH50", "Моноблоки SEVEN HILLS серии SH50", "Ноутбуки SEVEN HILLS серии SH70", "Trust Loader"]) assert.ok(html.includes(line), line);
  assert.match(html, /href="\/catalog\/docs\/seven-hills-sh-series-datasheet\.pdf"/);
  assert.match(html, /_next\/image\?url=%2Fcatalog%2Fsh70-laptop\.webp/);
  const specs = await (await render("/products/sh300-qct")).text();
  assert.match(specs, /Intel Core i5-14500 vPro/);
});

test("production responses protect the CMS and issue fresh script nonces", async () => {
  const homepage = await render();
  assert.equal(homepage.headers.get("x-content-type-options"), "nosniff");
  assert.equal(homepage.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.match(homepage.headers.get("content-security-policy"), /object-src 'none'/);
  const seen = new Set();
  for (const path of ["/signin", "/signin", "/admin", "/ae/admin", "/cz/admin"]) {
    const response = await render(path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.match(response.headers.get("x-robots-tag"), /noindex/);
    const policy = response.headers.get("content-security-policy");
    const nonce = policy.match(/'nonce-([^']+)'/)?.[1];
    assert.ok(nonce && !seen.has(nonce), path);
    seen.add(nonce);
    assert.doesNotMatch(policy, /script-src [^;]*unsafe-inline|yandex/);
    const html = await response.text();
    const scripts = [...html.matchAll(/<script([^>]*)>/g)];
    assert.ok(scripts.length);
    for (const [, attrs] of scripts) {
      if (!attrs.includes(" src=")) assert.ok(attrs.includes(`nonce="${nonce}"`), "missing nonce on " + path + " " + attrs);
    }
    if (path === "/signin") {
      assert.match(html, /<form[^>]+method="post"/i);
      assert.match(html, /<input[^>]+autocomplete="one-time-code"[^>]+required/i);
    }
  }
});

test("crawler rules expose no CMS paths and public media remains discoverable", async () => {
  for (const path of ["/robots.txt", "/ae/robots.txt", "/cz/robots.txt"]) {
    const response = await render(path);
    assert.equal(response.status, 200);
    const rules = await response.text();
    assert.doesNotMatch(rules, /admin|signin|auth|health|revalidate/i);
    assert.match(rules, /Allow: \/api\/media\//i);
    assert.match(rules, /Disallow: \/api\//i);
  }
});

test("anonymous clients cannot read or change CMS data", async () => {
  for (const [path, methods] of Object.entries({
    analytics: ["GET"], overview: ["GET"], requests: ["GET", "PATCH"], settings: ["GET", "PUT"],
    content: ["GET", "POST", "PATCH", "DELETE"], media: ["GET", "POST", "PATCH", "DELETE"],
    sections: ["GET", "PUT"], "sections/catalogue": ["POST"],
  })) {
    for (const method of methods) {
      const response = await fetch(BASE + "/api/admin/" + path, { method });
      assert.equal(response.status, 403, method + " " + path);
      assert.match(response.headers.get("cache-control"), /no-store/);
    }
  }
  for (const method of ["POST", "DELETE"]) {
    const response = await fetch(BASE + "/api/auth", { method, headers: { origin: "https://other.example" } });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("set-cookie"), null);
  }
  assert.ok([401, 404].includes((await fetch(BASE + "/api/revalidate", { method: "POST" })).status));
  assert.deepEqual(Object.keys(await (await fetch(BASE + "/api/health")).json()), ["ok"]);
});
