# seven-landing

Сайт Seven Hills of Kazakhstan (7hills.kz), а также сайты 7Hills Trading (7hills.ae) и 7Hills Prague (7hills.cz) с общей CMS.

- Главная и внутренние страницы Казахстана — дизайн и анимации лендинга: глобус первого экрана, сквозная 3D-лента, промо-ролик, галерея направлений.
- CMS, база, заявки, медиа, сайты ОАЭ и Чехии — из проекта seven-hills-kz-site (ветка `main`).

Стек: Next.js 16 (App Router, Turbopack), React 19, TypeScript strict, Tailwind CSS 4, three.js, PostgreSQL 17 (Drizzle для миграций), S3-совместимое хранилище (PGSTY Silo) для картинок CMS. Node 22 (`.nvmrc`).

## Запуск

```bash
nvm use                       # Node 22
cp .env.example .env.local    # заполнить DATABASE_URL, CMS_*, SESSION_SECRET, MEDIA_*
docker compose up -d          # PostgreSQL и Silo для разработки
npm ci
npm run db:migrate
npm run cms:editor -- editor@7hills.kz  # регистрация пароля и 2FA
npm run dev                   # http://localhost:3000
```

Для нового локального окружения задайте в `.env.local` два независимых ключа `CMS_TOTP_KEY` и `SESSION_SECRET` (дважды выполните `openssl rand -hex 32`). Для настройки боевого домена см. [проверку безопасности](docs/SECURITY.md). Стартовые материалы CMS: `src/db/seed/content.sql` (см. `docs/DEPLOYMENT.md`).

Локальные порты нового стека — 5545 для PostgreSQL, 9020 для S3 и 9021 для консоли Silo. Если вы используете существующие сервисы, сохраните адреса в `.env.local` и сначала проверьте, к какой базе подключены. Для чистого локального хранилища создайте бакет один раз.

```bash
docker compose exec minio sh -ec 'mcli alias set dev http://localhost:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" && mcli mb --ignore-existing dev/seven-hills-media'
```

Проверки:

```bash
npm run lint
npm run typecheck
npm test          # production-сборка и все тесты из tests/
```

## Где что лежит

Маршруты разведены по трём корневым макетам, у каждого свои стили:

- `src/app/(site)/` — сайт Казахстана в дизайне лендинга: главная (`page.tsx`), направления, решения, компания, новости, вакансии, контакты, поддержка, партнёрство, политика, страница запроса, предпросмотр главной и страниц продуктов для CMS (`admin/preview`).
- `src/app/(intl)/` — сайты ОАЭ (`/ae`, языки en/ar/ru, арабский справа налево) и Чехии (`/cz`) в дизайне сайта Казахстана: те же токены и Tailwind из `globals.css`. Общие шапка, первый экран, призыв, подвал, окно заявки и рамка внутренних страниц — `src/site/components/section/` (`chrome.tsx`, `ui.tsx`, `subpage.tsx`, `blocks.tsx`).
- `src/app/(classic)/` — CMS (`/admin`, `/signin`, редакторы `/ae/admin` и `/cz/admin`) со стилями kz-site (`styles/`).
- `src/app/api/` — API: заявки, авторизация, контент и медиа CMS, health-check.
- `src/app/global-not-found.tsx` — 404 для адресов вне всех разделов.
- `src/proxy.ts` — домены: 7hills.ae и 7hills.cz открывают свои разделы.

Главная:

- `src/components/home/HomeView.tsx` — порядок блоков главной; общий для сайта и предпросмотра в CMS.
- `src/site/content/home.ts` — тексты главной (словарь для CMS), `src/site/content/live.ts` — они же с правками из CMS.
- `src/components/home/HomeContent.tsx` — передача текстов в блоки; макет `(site)` отдаёт всем страницам шапку, «Рабочую встречу», форму и подвал.
- `src/components/v8/` — первый экран (глобус, WebGL-слой страницы, звёзды, атмосфера); `src/components/v6`, `v7`, `v3` — ролик, цифры, направления, «Почему нам доверяют», «Три страны», контакты.
- `src/components/site/` — шапка, подвал, форма заявки, блоки внутренних страниц (`page-kit.tsx`) и страниц продуктов (`product-blocks.tsx`).

Каталог решений:

- `src/site/catalog-content.js` — карточки каталога `/solutions`: название, категория, краткое описание.
- `src/site/product-pages.ts` — полное содержимое страниц продуктов и услуг со старого sevenhills.kz: линейки оборудования, характеристики SH300, функции программ, снимки экранов, PDF.
- `src/site/content/products.ts` — те же страницы как словарь раздела CMS «Продукты и услуги»; `src/site/content/live.ts` отдаёт их с правками и картинками из CMS, `src/components/site/product-page.tsx` — разметка страницы, общая для сайта и предпросмотра (`admin/preview/products`).
- `src/site/legacy-redirects.ts` — постоянные редиректы со старых адресов (`/products/csg/`, `/services/vds_vps/`, `/o_kompanii/` и др.).

CMS и данные:

- `src/site/` — общий код kz-site: секции CMS (`sections/`), чтение контента, контакты из настроек, SEO, авторизация.
- `src/db/` — схема, клиент PostgreSQL, сид; `drizzle/` — миграции.
- `docs/CMS.md` — работа редактора, `docs/DEPLOYMENT.md` — выкладка, `docs/ANALYTICS.md` — Метрика.

Ассеты:

- `public/v2/globe.json` — точки суши и контуры трёх стран (`scripts/build-globe.mjs`).
- `public/v5/products.bin` — облака точек продуктов для глобуса первого экрана (`blender/particles_products.py`).
- `public/v7/directions/` — фото направлений (в CMS заменяются в блоке «Наши направления»).
- `public/v8/media/` — промо Seven Hills в двух форматах для обеих тем. [Исходники и сборка](video/README.md).
- `public/catalog/` — фото оборудования, логотипы и снимки экранов продуктов; `public/catalog/docs/` — техописания и презентации в PDF.
- `blender/` — сцены, из которых собраны знак, продукты и ролики.
