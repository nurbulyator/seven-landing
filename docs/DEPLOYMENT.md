# Ветки, релизы и публикация

> Здесь описан демостенд. Для публичного домена сначала выполните [настройку безопасности](SECURITY.md). На боевом сервере нужны отдельные права БД и хранилища.

Сайт — Next.js-приложение под Node 22 в контейнерах: приложение, PostgreSQL 17
и Silo в одном `docker compose`. TLS и домен держит системный nginx сервера.

| | |
|---|---|
| Сервер | `fsystest`, `10.10.3.7` (вход через джамп-хост `10.10.3.9:18122`) |
| Адрес | `https://demo.sevenhills.kz:8443/site` — путь в демо-хабе, закрыт от индексации |
| Каталог | `/opt/seven-hills-site`: `.env` и `compose.yaml` текущего релиза |
| Приложение | `127.0.0.1:3230`, консоль Silo — `127.0.0.1:3231` |
| nginx | `/etc/nginx/demo-systems/site.conf` из `deploy/nginx/demo-systems/` |
| Выкладка | workflow **Release** на self-hosted раннере сервера, метка `seven-hills-site` |

---

## 1. Ветки и релизы

| Ветка | Назначение | Как попадает код |
|---|---|---|
| `main` | Стабильная. Каждый релиз — тег `vX.Y.Z` на ней | Только PR из `develop` или `hotfix/*` |
| `develop` | Текущая разработка | PR из `feature/*`, `fix/*` |
| `feature/*`, `fix/*` | Одна задача | От `develop` |
| `hotfix/*` | Срочное исправление релиза | От `main`, затем `main` вливается в `develop` |

CI (lint, типы, тесты со сборкой) идёт на каждый PR и push в `develop` и `main`.
На сервер не выкатывается ни одна ветка — только опубликованный релиз.

Версии — [SemVer](https://semver.org/lang/ru/): `v1.4.0` — новые возможности,
`v1.4.1` — исправления, `v2.0.0` — несовместимые изменения (например, схема
базы, с которой не работает прошлый релиз).

### Выпустить релиз

1. PR `develop` → `main`, дождаться зелёного CI, влить.
2. **Releases → Draft a new release**: тег `vX.Y.Z` (создать новый),
   **Target: `main`**, **Generate release notes**, **Publish release**.

   Или из терминала:

   ```bash
   gh release create v1.4.0 --target main --generate-notes
   ```

3. Публикация запускает workflow **Release**: проверки на теге → сборка
   образов на сервере → миграции → переключение → обновление страниц из CMS.
   Ход и ссылка на стенд — во вкладке Actions и в окружении `test`.

Релиз проверяется: тег должен быть вида `vX.Y.Z`, а его коммит — входить в
`main`. Иначе выкладка останавливается до сборки. Черновик (Draft) ничего не
выкатывает — только **Publish**.

Разделы заметок релиза задаёт `.github/release.yml` по меткам PR: `feature`,
`bug`, `ci`, `deploy`, `dependencies`; `skip-changelog` скрывает PR.

### Hotfix

```bash
git switch -c hotfix/форма-заявки origin/main
# исправление, PR в main, влить, выпустить v1.4.1
git switch develop && git pull && git merge origin/main && git push
```

## 2. Откат

Образы каждого релиза остаются на сервере, поэтому откат — та же выкладка
старого тега, без сборки: **Actions → Release → Run workflow**, `tag` = `v1.3.2`.

Вручную на сервере:

```bash
cd ~/actions-runner-seven-hills-site/_work/seven-landing/seven-landing
APP_TAG=v1.3.2 bash scripts/deploy.sh
```

Если новый релиз не стал healthy, `deploy.sh` сам возвращает прошлый образ и
завершается с ошибкой — сломанный релиз не остаётся в работе.

**Откат образа не откатывает базу.** Миграции применяются до переключения,
пока работает прошлая версия, поэтому схема должна оставаться совместимой со
старым кодом.

---

## 3. Как устроена выкладка

`scripts/deploy.sh`, запускается раннером из checkout тега:

1. Собирает образы `seven-hills-site:<тег>` и `seven-hills-site-migrate:<тег>`
   (`Dockerfile`, стадии `runtime` и `migrate`). Если образы тега уже есть —
   берёт их. `NEXT_PUBLIC_*` берутся из `/opt/seven-hills-site/.env`: они
   компилируются в клиентский бандл, поэтому смена домена требует новой сборки.
2. Кладёт `docker-compose.prod.yml` релиза в `/opt/seven-hills-site/compose.yaml` —
   поэтому там работает обычный `docker compose`.
3. Применяет миграции, проверяет веб-роль, регистрацию 2FA и доступ к хранилищу.
4. Помечает образ как `:current` и поднимает стек с `up --wait`.
5. Проверяет `/api/health`, вызывает `/api/revalidate` и дважды открывает
   основные страницы — они пересобираются из CMS (при сборке базы нет).

Серверу не нужны реестр образов и доступ к GitHub, кроме самого раннера.
Секреты живут только в `/opt/seven-hills-site/.env` — ни в репозитории, ни в
GitHub.

## 4. Первое развёртывание с нуля

Уже выполнено на `fsystest`; порядок — для переноса на другой сервер.

### Каталог и `.env`

```bash
sudo install -d -m 700 -o "$USER" -g "$USER" /opt/seven-hills-site
```

Настройте [персональный пароль и TOTP для каждого редактора](SECURITY.md).
Случайные строки: `openssl rand -base64 32 | tr -d '/+='`.

```ini
# /opt/seven-hills-site/.env, chmod 600
APP_PORT=3230
MINIO_CONSOLE_PORT=3231

# Путь в адресе — это basePath сборки (раздел «Сайт под путём»)
NEXT_PUBLIC_SITE_URL=https://demo.sevenhills.kz:8443/site
NEXT_PUBLIC_AE_SITE_URL=
NEXT_PUBLIC_CZ_SITE_URL=

POSTGRES_DB=seven_hills
POSTGRES_USER=seven_hills
POSTGRES_PASSWORD=<случайный>
MIGRATION_DATABASE_URL=postgres://seven_hills:<пароль-владельца>@postgres:5432/seven_hills
DATABASE_URL=postgres://seven_web:<пароль-веб-роли>@postgres:5432/seven_hills
DATABASE_SSL=false
DATABASE_POOL_MAX=10

CMS_ADMIN_EMAILS=editor@7hills.kz,administrator@7hills.kz
CMS_TOTP_KEY=<openssl rand -hex 32>
SESSION_SECRET=<отдельный openssl rand -hex 32>
REVALIDATE_TOKEN=<случайный, от 32 символов>

MINIO_ROOT_USER=<владелец-хранилища>
MINIO_ROOT_PASSWORD=<пароль-владельца-хранилища>
MEDIA_BUCKET=seven-hills-media
MEDIA_ENDPOINT=http://minio:9000
MEDIA_ACCESS_KEY_ID=<случайный>
MEDIA_SECRET_ACCESS_KEY=<случайный>
MEDIA_REGION=us-east-1
MEDIA_FORCE_PATH_STYLE=true

# необязательно: Метрика, Telegram, SMTP — см. .env.example
```

`DATABASE_URL` и `MEDIA_ENDPOINT` указывают на имена сервисов Compose, а не на
`localhost`. Храните зашифрованную копию .env вне сервера. Потеря CMS_TOTP_KEY потребует повторной регистрации редакторов.

### Первая выкладка

До первого запуска или перехода с общего пароля выполните [подготовку БД, хранилища и редакторов](SECURITY.md). Скрипт проверяет права и настройки перед заменой приложения.

```bash
APP_TAG=v1.0.0 bash scripts/deploy.sh
```

Материалы и контакты в пустую базу (повторный запуск ничего не перезапишет),
из checkout репозитория:

```bash
docker compose -f /opt/seven-hills-site/compose.yaml exec -T postgres psql -U seven_hills -d seven_hills \
  -v author=editor@7hills.kz -v ON_ERROR_STOP=1 < src/db/seed/content.sql
```

### nginx

Сайт живёт в демо-хабе `demo.sevenhills.kz:8443` по пути `/site`, как остальные
системы (`/audit`, `/smartdesk`, `/corp-portal`): хаб подключает по файлу на
систему из `/etc/nginx/demo-systems/` внутри своего `server {}`.

```bash
sudo cp deploy/nginx/conf.d/seven-hills-site-cache.conf /etc/nginx/conf.d/
sudo cp deploy/nginx/demo-systems/site.conf /etc/nginx/demo-systems/
sudo nginx -t && sudo systemctl reload nginx
```

`seven-hills-site-cache.conf` (уровень `http`) переводит страницы на `Cache-Control:
no-cache`. Без него браузеры читают `stale-while-revalidate` на год из заголовка Next
и после выкладки показывают сохранённую старую версию. `site.conf` без этого файла
не пройдёт `nginx -t`, поэтому их копируют вместе.

nginx общий для всех проектов сервера: `nginx -t` обязателен, ошибка в одном
файле блокирует перезагрузку всех сайтов. DNS и проброс `8443 → 10.10.3.7:443`
у `demo.sevenhills.kz` уже есть — новых записей не нужно. Карточку в каталоге
хаба добавляет его администратор (админка хаба, `/_hub/admin/`).

### Раннер

Регистрирует администратор репозитория: **Settings → Actions → Runners → New
self-hosted runner → Linux x64**. Токен со страницы живёт час.

```bash
mkdir ~/actions-runner-seven-hills-site && cd ~/actions-runner-seven-hills-site
tar xzf ~/actions-runner-daz/actions-runner-linux-x64-*.tar.gz
./config.sh --unattended --url https://github.com/<владелец>/seven-landing \
  --token <токен> --name fsystest --labels seven-hills-site --work _work
sudo ./svc.sh install "$USER" && sudo ./svc.sh start
```

Метка `seven-hills-site` обязательна: по ней workflow Release находит раннер.
Пользователь раннера должен быть в группе `docker`.

---

## 5. Проверка и обслуживание

```bash
curl -sS https://demo.sevenhills.kz:8443/site/api/health     # {"ok":true,...}
# с самого сервера, мимо NAT:
curl -sS --resolve demo.sevenhills.kz:443:127.0.0.1 https://demo.sevenhills.kz/site/api/health
```

Вручную после релиза: главная и разделы ОАЭ (`/site/ae/en`) и Чехии (`/site/cz/cs`)
открываются, форма `/request` создаёт заявку и она видна в CMS, `/signin`
пускает редактора, загрузка изображения в CMS открывается по `/api/media/:id`.

```bash
cd /opt/seven-hills-site
docker compose ps
docker compose logs -f app
```

### Резервные копии

`scripts/backup.sh` каждую ночь складывает в один файл базу, роли базы, медиа, `.env`, `compose.yaml` и
файлы сайта из nginx. Файл шифруется (GPG, AES-256). Копия принимается только после того, как
развернулась во временных контейнерах без сети и совпало число строк и файлов. Остаются 14 последних копий
и первые копии шести последних месяцев. О сбое приходит письмо на `BACKUP_ALERT_EMAIL_TO`.

Установка, от root из каталога релиза:

```bash
(umask 077; [ -s /root/.seven-hills-backup.key ] || openssl rand -hex 32 > /root/.seven-hills-backup.key)
install -m 700 scripts/backup.sh scripts/backup-alert.py /opt/seven-hills-site/
install -m 644 deploy/systemd/seven-hills-backup* /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now seven-hills-backup.timer
systemctl start seven-hills-backup.service     # первая копия сразу
journalctl -u seven-hills-backup -n 20
```

- **Сохраните ключ** `/root/.seven-hills-backup.key` вне сервера, в менеджере паролей. Без него копии не
  открыть.
- Копии лежат в `/var/backups/seven-hills` на том же сервере. От потери диска или сервера они не защищают:
  переносите файлы `*.tar.gpg` на другую машину. Они зашифрованы, ключ рядом с ними не храните.

Проверка и восстановление, от root:

```bash
cd /opt/seven-hills-site
bash backup.sh verify /var/backups/seven-hills/<файл>
CONFIRM=yes bash backup.sh restore /var/backups/seven-hills/<файл>
```

`restore` сначала сохраняет текущую базу рядом с копиями (`before-restore-…`), затем останавливает сайт,
возвращает базу и медиа и запускает его снова. На новом сервере сначала разверните релиз с `.env` из копии:
в нём ключи, без которых не сработает вход редакторов.

## 6. Что важно знать

- **Docker Hub с сервера недоступен.** Сборка и стек работают на образах, уже
  загруженных на сервер: `node:22-alpine`, `postgres:17-alpine`,
  `pgsty/silo:RELEASE.2026-12-16T00-00-00Z` с digest из Compose. Новый базовый образ (смена версии
  Node, PostgreSQL или Silo) нужно сначала завезти: `docker save` на машине с
  доступом → `docker load` на сервере. После `docker load` у образа нет digest
  реестра, поэтому для Silo задайте в `.env` тег: `STORAGE_IMAGE=pgsty/silo:RELEASE.2026-12-16T00-00-00Z`. По той же причине в `Dockerfile` нет
  строки `# syntax=…`: она скачивала бы frontend сборки с Docker Hub.
- **HTTPS обязателен.** Cookie сессии CMS помечена `Secure`: по HTTP вход не работает.
- **Домены — параметры сборки.** Смена `NEXT_PUBLIC_*` в `.env` вступает в силу
  со следующей сборкой: выпустите новый релиз или удалите образы текущего тега
  (`docker rmi seven-hills-site:<тег> seven-hills-site-migrate:<тег>`) и
  перезапустите Release.
- **CMS всех трёх сайтов — на основном домене**; `/admin` на доменах ОАЭ и
  Чехии ведёт туда.
- **Сайт под путём.** Путь из `NEXT_PUBLIC_SITE_URL` (`/site`) становится
  `basePath` сборки (`next.config.ts`). Next сам добавляет его к `next/link`,
  роутеру и `redirect()`; всё остальное — `fetch`, `<a>`, `<img>`, `next/image`,
  шрифты, адреса медиа из CMS — проходит через `withBasePath()` из
  `src/site/site-origin.ts`. В базе адреса хранятся без префикса (`/api/media/12`),
  поэтому та же база работает и в корне домена. Новая ссылка мимо `next/link`
  без `withBasePath()` на стенде даст 404 — это ловит `tests/base-path.test.mjs`.
  Cookie сессии CMS ставится на путь `/site`, а не на весь общий домен.
- **На боевом домене** (`NEXT_PUBLIC_SITE_URL=https://7hills.kz`) путь пуст и
  ничего не меняется.
- **Стенд закрыт от поисковиков** заголовком `X-Robots-Tag: noindex` в nginx,
  чтобы не конкурировать с `sevenhills.kz`. Для боевого домена его нужно убрать.
  Вдобавок само приложение ставит `<meta name="robots" content="noindex">`, если
  `NEXT_PUBLIC_SITE_URL` похож на стенд: адрес с портом, localhost или поддомен
  demo/staging/stage/dev/test/preview (`indexingAllowedFor` в `src/site/site-origin.ts`).
  robots.txt при этом не закрывает страницы: иначе поисковик не увидит noindex.
- **Уведомления о заявках** включаются переменными в `.env` (см. `.env.example`):
  Telegram — `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`; почта — `SMTP_HOST`,
  `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `REQUEST_NOTIFY_EMAIL_TO`. Для ОАЭ и Чехии
  можно задать своих получателей: `REQUEST_NOTIFY_EMAIL_TO_AE`, `REQUEST_NOTIFY_EMAIL_TO_CZ`. Без них заявки
  только сохраняются в CMS. Переменные читаются при запуске: после правки `.env`
  достаточно `cd /opt/seven-hills-site && docker compose up -d app`.
- **Ограничение попыток входа в приложении — best-effort** в памяти процесса;
  настоящий лимит ставится на nginx.
- **Консоль Silo** — только через туннель: `ssh -L 3231:127.0.0.1:3231 …`.
- **Старые образы** не удаляются сами; раз в несколько релизов:
  `docker images seven-hills-site*` и `docker rmi` ненужных тегов.

## 7. Настройки репозитория (администратор)

Делаются в GitHub владельцем репозитория — у участников с правом push этих
настроек нет.

1. **Settings → General → Default branch** → `develop`, чтобы PR по умолчанию
   шли в разработку.
2. **Settings → Rules → Rulesets → New branch ruleset** для `main` и `develop`:
   Restrict deletions, Block force pushes, Require a pull request before
   merging, Require status checks to pass → `check` (из CI). Для `main`
   дополнительно — Require approvals: 1.
3. **Settings → Rules → Rulesets → New tag ruleset** для `v*`: Restrict
   deletions, Restrict updates — опубликованный релиз нельзя подменить.
4. **Settings → Environments → `test`**: Deployment branches and tags →
   Selected → ветка `main` и тег `v*` (ручной перезапуск идёт от `main`).
5. **Раннер** — раздел 4.
6. **Vercel**: удалить проект в панели Vercel (Project → Settings → Delete),
   затем GitHub → Settings → Applications → Vercel → Uninstall или убрать из
   списка этот репозиторий; в репозитории **Settings → Environments** удалить
   `Preview` и `Production`, оставшиеся от Vercel.
