import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../src/app/(classic)/admin/admin-experience.tsx", import.meta.url), "utf8");
const panel = (file) => readFile(new URL(`../src/app/(classic)/admin/${file}`, import.meta.url), "utf8");

test("provides dedicated editor workspaces instead of decorative navigation", () => {
  for (const label of ["Обзор", "Направления", "Решения", "Инсайты", "Вакансии", "Заявки", "Медиа", "Аналитика", "Настройки"]) {
    assert.match(source, new RegExp(label));
  }
  assert.match(source, /renderWorkspace/);
  assert.match(source, /api\/admin\/settings/);
  assert.match(source, /api\/admin\/media/);
  assert.match(source, /api\/admin\/requests/);
});

test("supports the full material lifecycle from the interface", async () => {
  assert.match(source, /method:\s*editing\s*\?\s*"PATCH"\s*:\s*"POST"/);
  assert.match(source, /method:\s*"DELETE"/);
  const materials = await panel("materials.tsx");
  assert.match(materials, /Редактировать/);
  assert.match(materials, /Снять с публикации/);
  assert.match(materials, /Опубликовать/);
  // Saving a draft and publishing are two buttons, not a status left selected.
  assert.match(materials, /save\("draft"\)/);
  assert.match(materials, /save\("published"\)/);
});

test("shows page analytics and lets editors triage requests", async () => {
  const analytics = await panel("analytics.tsx");
  assert.match(analytics, /metrika\.pages/);
  assert.match(analytics, /Популярные страницы/);
  const requests = await panel("requests.tsx");
  assert.match(requests, /in_progress/);
  assert.match(requests, /onStatus/);
});

test("the overview shows only measured figures", async () => {
  const dashboard = await panel("dashboard.tsx");
  // Without Metrika there is no visits figure and no chart, only a way to connect it.
  assert.match(dashboard, /Яндекс Метрика не подключена/);
  assert.match(dashboard, /metrika \? formatNumber\(metrika\.visits\) : null/);
  // Activity comes from the audit log, counts from the database.
  const overview = await panel("overview.ts");
  assert.match(overview, /FROM audit_events/);
  assert.match(overview, /FROM form_requests/);
  assert.match(overview, /GROUP BY collection, status/);
  const route = await readFile(new URL("../src/app/api/admin/overview/route.ts", import.meta.url), "utf8");
  assert.match(route, /getCmsAccess/);
});

test("the media library refuses to delete a picture a page still shows", async () => {
  const route = await readFile(new URL("../src/app/api/admin/media/route.ts", import.meta.url), "utf8");
  assert.match(route, /export async function DELETE/);
  assert.match(route, /body ~ \?/);
  assert.match(route, /value ~ \?/);
  assert.match(route, /status: 409/);
  assert.match(route, /export async function PATCH/);
});

test("the settings never show integration secrets", async () => {
  const route = await readFile(new URL("../src/app/api/admin/settings/route.ts", import.meta.url), "utf8");
  assert.match(route, /integrations: integrationStatus\(\)/);
  assert.doesNotMatch(route, /process\.env\.(YANDEX_METRIKA_TOKEN|TELEGRAM_BOT_TOKEN|SMTP_PASSWORD|MEDIA_SECRET_ACCESS_KEY)/);
});

test("loads the public Yandex counter from runtime configuration", async () => {
  const [layout, tracker, configRoute, cms] = await Promise.all([
    readFile(new URL("../src/app/(site)/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/site/components/yandex-metrika.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/app/api/analytics-config/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/app/(classic)/layout.tsx", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(cms, /YandexMetrika/);
  assert.match(layout, /YandexMetrika/);
  assert.match(tracker, /mc\.yandex\.ru\/metrika\/tag\.js/);
  assert.match(tracker, /trackLinks/);
  assert.match(configRoute, /YANDEX_METRIKA_COUNTER_ID/);
});

test("the inbox is paged and filtered by the server", async () => {
  const route = await readFile(new URL("../src/app/api/admin/requests/route.ts", import.meta.url), "utf8");
  // A cursor, not an offset: a request arriving meanwhile does not shift the next page.
  assert.match(route, /oldest \? "id > \?" : "id < \?"/);
  assert.match(route, /hasMore: page\.results\.length > limit/);
  // The search is literal: the user's % and _ are escaped.
  assert.match(route, /replace\(\/\[\\\\%_\]\/g/);
  assert.match(route, /ILIKE \?/);
  const view = await panel("requests.tsx");
  assert.match(view, /Показать ещё/);
  assert.doesNotMatch(view, /requests\.filter\(/, "the list must not be filtered on the client");
});

test("text for screen readers takes no room on the page", async () => {
  // A table never shrinks below its rows: `sr-only` on the table itself left a
  // column of invisible rows that made the page longer than the panel, and the
  // sidebar slid away with it. The table goes in a box that is hidden instead.
  const { readdir } = await import("node:fs/promises");
  const files = (await readdir(new URL("../src/", import.meta.url), { recursive: true })).filter((file) => file.endsWith(".tsx"));
  for (const file of files) {
    const text = await readFile(new URL(`../src/${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(text, /<table[^>]*className="[^"]*\bsr-only\b/, `${file}: wrap the table in <div className="sr-only">`);
  }
  assert.match(await panel("charts.tsx"), /<div className="sr-only">\s*<table>/);
});

test("a row menu is never cut off by the card or the table around it", async () => {
  const ui = await panel("ui.tsx");
  // Fixed to the window beside its button, flipping over it near the bottom.
  assert.match(ui, /const down = below >= needed \|\| below >= over;/);
  assert.match(ui, /window\.addEventListener\("scroll", onScroll, true\)/);
  const css = await readFile(new URL("../src/app/(classic)/admin/cms.css", import.meta.url), "utf8");
  assert.match(css, /\.cms-menu__list \{\s*position: fixed;/);
});

test("the media library helps finish the descriptions", async () => {
  const media = await panel("media.tsx");
  for (const label of ["Сначала новые", "Сначала старые", "По имени", "Сначала крупные", "Без описания", "Открыть оригинал"]) assert.ok(media.includes(label), `${label} is missing`);
  // The file being described stays in the filtered list, so the arrows lead on from it.
  assert.match(media, /!onlyNoAlt \|\| !asset\.altText \|\| asset\.id === open/);
  assert.match(media, /data-autofocus=\{focusAlt \|\| undefined\}/);
  const css = await readFile(new URL("../src/app/(classic)/admin/cms.css", import.meta.url), "utf8");
  assert.match(css, /\.cms-media-card__open img \{[^}]*object-fit: contain/);
});

test("«Загрузить» opens the file picker wherever it is pressed", async () => {
  // The picker must open inside the click: a browser refuses one opened later.
  assert.match(source, /const pickUploads = useCallback\(\(\) => \{\s*go\("media"\);\s*uploadInput\.current\?\.click\(\);/);
  assert.match(source, /className="btn btn--lime cms-add" onClick=\{pickUploads\}/);
  assert.match(source, /id: "action-upload"[^\n]*onSelect: pickUploads/);
  assert.match(source, /onUpload=\{pickUploads\}/);
  assert.match(source, /<input ref=\{uploadInput\} type="file" accept=\{IMAGE_ACCEPT\} multiple hidden/);
  assert.doesNotMatch(source, /filter: "upload"/);
  assert.match(await panel("dashboard.tsx"), /<button type="button" onClick=\{onUpload\}>/);
  // The library uploads what was chosen, once.
  assert.match(await panel("media.tsx"), /if \(!incoming \|\| taken\.current === incoming\) return;/);
});

test("a section that is one card fills the window down to the bottom margin", async () => {
  const css = await readFile(new URL("../src/app/(classic)/admin/cms.css", import.meta.url), "utf8");
  assert.match(css, /\.cms-main \{ display: flex; flex-direction: column;[^}]*min-height: 100dvh;/);
  assert.match(css, /\.cms-content \{ display: flex; flex-direction: column; flex: 1 0 auto; padding: 8px 32px 32px; \}/);
  // A flex column would shrink a centred block to its content: the width is set outright.
  assert.match(css, /\.cms-content > \* \{ width: 100%; max-width: 1520px; margin-inline: auto; \}/);
  assert.match(css, /\.cms-card--fill > \.cms-empty-state \{ flex: 1 0 auto; align-content: center; \}/);
  for (const file of ["materials.tsx", "requests.tsx", "media.tsx"]) assert.match(await panel(file), /className="cms-card cms-card--fill/, `${file} fills the height`);
});

test("every button and control of the panel is one size", async () => {
  const css = await readFile(new URL("../src/app/(classic)/admin/cms.css", import.meta.url), "utf8");
  const editor = await readFile(new URL("../src/app/(classic)/admin/section-editor.css", import.meta.url), "utf8");
  // 40px, radius 10: buttons, icon buttons, the close cross, fields and switches in a toolbar.
  assert.match(css, /--cms-control: 40px;/);
  assert.doesNotMatch(css, /\.btn--small[^{]*\{[^}]*height/, "a small button would break the row it stands in");
  for (const rule of [/\.cms-icon-button \{[^}]*width: var\(--cms-control\); height: var\(--cms-control\)/, /\.cms-close \{[^}]*height: var\(--cms-control\)/, /\.cms-topbar__search \{[^}]*height: var\(--cms-control\)/, /\.cms-search-field input[^{]*\{ height: var\(--cms-control\)/, /\.cms-select \{[^}]*height: var\(--cms-control\)/]) assert.match(css, rule);
  assert.doesNotMatch(css, /\.cms-topbar \.cms-icon-button \{[^}]*height/, "the top bar has no buttons of its own size");
  assert.match(editor, /\.section-editor__card-bar button \{[^}]*height: var\(--cms-control\)/);
  // The primary button differs by its fill, not by a glow that makes it look larger.
  assert.doesNotMatch(css, /\.btn--lime[^{]*\{[^}]*rgba\(17,197,213/);
});

test("a notification reads as a menu item: icon, title, hint and count", async () => {
  const shell = await panel("shell.tsx");
  assert.match(shell, /export type AttentionItem = \{[^}]*title: string;[^}]*hint: string;[^}]*icon: LucideIcon;/);
  assert.match(shell, /className=\{`cms-notification is-\$\{item\.tone\}`\}/);
  const css = await readFile(new URL("../src/app/(classic)/admin/cms.css", import.meta.url), "utf8");
  // Not `.cms-notice`: the site already has a full-screen page by that name.
  assert.match(css, /\.cms-notification \{[^}]*padding: 8px 12px;/);
  assert.doesNotMatch(css, /\.cms-notice \{/);
});

test("a material's picture is chosen by clicking or dropping on its area", async () => {
  const media = await panel("media.tsx");
  // The area is the control: a click picks a file, a drop uploads it.
  assert.match(media, /className="cms-cover__target"[\s\S]{0,200}onClick=\{\(\) => input\.current\?\.click\(\)\}[\s\S]{0,200}onDrop=\{drop\}/);
  assert.match(media, /aria-label="Убрать изображение"/);
  assert.match(media, /"Выбрать из медиатеки"/);
  const materials = await panel("materials.tsx");
  assert.match(materials, /<ImageDrop assets=\{assets\} value=\{draft\.image\}/);
  assert.doesNotMatch(materials, /"Выбрать"/, "no separate «Выбрать» button");
});

test("a missing figure or date says «Нет данных», never a dash", async () => {
  const dashboard = await panel("dashboard.tsx");
  assert.match(dashboard, /value === null \? <strong className="is-empty">Нет данных<\/strong>/);
  assert.match(dashboard, /value=\{metrika \? formatNumber\(metrika\.visits\) : null\}/);
  assert.match(await panel("types.ts"), /if \(!date\) return "Нет данных";/);
  // No view prints a bare dash in place of a value.
  for (const file of ["dashboard.tsx", "analytics.tsx", "materials.tsx", "media.tsx", "requests.tsx", "settings.tsx", "types.ts"]) {
    assert.doesNotMatch(await panel(file), /[?:]\s*"—"/, `${file} prints a dash for a missing value`);
  }
});
