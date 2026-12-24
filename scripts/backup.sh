#!/usr/bin/env bash
# Резервные копии: база, медиа, настройки и nginx в одном зашифрованном файле.
#
#   backup.sh run               — снять копию, проверить восстановлением, удалить старые
#   backup.sh verify  <файл>    — развернуть копию во временные контейнеры и сверить
#   backup.sh restore <файл>    — вернуть базу и медиа рабочего сайта из копии
#
# Порядок установки и восстановления: docs/DEPLOYMENT.md, раздел «Резервные копии».
set -euo pipefail
umask 077

DEPLOY_PATH="${DEPLOY_PATH:-/opt/seven-hills-site}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/seven-hills}"
KEY_FILE="${BACKUP_KEY_FILE:-/root/.seven-hills-backup.key}"
KEEP_DAILY="${KEEP_DAILY:-14}"
KEEP_MONTHLY="${KEEP_MONTHLY:-6}"
MIN_FREE_MB="${MIN_FREE_MB:-3072}"

cd "$DEPLOY_PATH"
env_value() { sed -n "s/^$1=//p" .env | tail -n 1; }
fail() { echo "✗ $*" >&2; exit 1; }

PROJECT="${COMPOSE_PROJECT_NAME:-seven-hills}"
compose=(docker compose -p "$PROJECT" --project-directory "$DEPLOY_PATH" -f "$DEPLOY_PATH/compose.yaml" --profile local-storage)
DB="$(env_value POSTGRES_DB)"; DB="${DB:-seven_hills}"
DB_USER="$(env_value POSTGRES_USER)"; DB_USER="${DB_USER:-seven_hills}"
MEDIA_VOLUME="${PROJECT}_minio-data"
PG_IMAGE=postgres:17-alpine
STORAGE_IMAGE="$(env_value STORAGE_IMAGE)"; STORAGE_IMAGE="${STORAGE_IMAGE:-pgsty/silo:RELEASE.2026-12-16T00-00-00Z}"

[[ -s "$KEY_FILE" ]] || fail "нет ключа шифрования $KEY_FILE"
mkdir -p "$BACKUP_DIR"; chmod 700 "$BACKUP_DIR"
exec 9> "$BACKUP_DIR/.lock"
if command -v flock > /dev/null; then flock -n 9 || fail "другая копия ещё снимается"; fi

WORK="$(mktemp -d "$BACKUP_DIR/.work.XXXXXX")"
TEST="seven-hills-backup-test-$$"
cleanup() {
  docker rm -f "$TEST-db" "$TEST-s3" > /dev/null 2>&1 || true
  docker volume rm "$TEST-media" > /dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT

crypt() { gpg --batch --yes --quiet --no-symkey-cache --homedir "$WORK/gpg" --pinentry-mode loopback --passphrase-file "$KEY_FILE" "$@"; }
new_gpg() { mkdir -p "$WORK/gpg"; }
psql_live() { "${compose[@]}" exec -T postgres psql -U "$DB_USER" -d "$DB" -AtX "$@" < /dev/null; }

# Число строк каждой таблицы: то, что сверяется после восстановления.
COUNTS="select n.nspname||'.'||c.relname||' '||(xpath('/row/c/text()',query_to_xml(format('select count(*) as c from %I.%I',n.nspname,c.relname),false,true,'')))[1]::text from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind='r' and n.nspname not in ('pg_catalog','information_schema') order by 1"

unpack() { # <файл> <каталог>
  new_gpg; mkdir -p "$2"
  crypt --decrypt "$1" | tar -xf - -C "$2"
  (cd "$2" && sha256sum -c --quiet SHA256SUMS)
}

wait_for() { # <описание> <команда…>
  local what=$1; shift
  for _ in $(seq 1 60); do "$@" > /dev/null 2>&1 && return 0; sleep 1; done
  fail "$what не запустилась"
}

verify() { # <файл>
  local d="$WORK/verify"
  unpack "$1" "$d"
  # Сеть отключена: копия проверяется отдельно от рабочего сайта.
  docker run -d --pull never --name "$TEST-db" --network none -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_USER="$DB_USER" -e POSTGRES_DB="$DB" --tmpfs /var/lib/postgresql/data "$PG_IMAGE" > /dev/null
  # Первый запуск образа поднимает временный сервер без TCP, поэтому ждём именно TCP.
  wait_for "проверочная база" docker exec "$TEST-db" pg_isready -h 127.0.0.1 -U "$DB_USER" -d "$DB"
  docker exec -i "$TEST-db" psql -qX -U "$DB_USER" -d postgres < "$d/roles.sql" > /dev/null 2>&1 || true
  docker exec -i "$TEST-db" pg_restore --exit-on-error --clean --if-exists -U "$DB_USER" -d "$DB" < "$d/db.dump"
  docker exec "$TEST-db" psql -AtX -U "$DB_USER" -d "$DB" -c "$COUNTS" > "$WORK/restored.txt"
  diff "$d/db.counts" "$WORK/restored.txt" || fail "после восстановления число строк отличается"
  if [[ -f "$d/media.tar" ]]; then
    docker volume create "$TEST-media" > /dev/null
    docker run --rm -i --pull never --network none -v "$TEST-media:/data" "$PG_IMAGE" tar -xf - -C /data < "$d/media.tar"
    [[ "$(media_count "$TEST-media")" == "$(cat "$d/media.count")" ]] || fail "после восстановления число файлов отличается"
    docker run -d --pull never --name "$TEST-s3" --network none -e MINIO_ROOT_USER=verify -e MINIO_ROOT_PASSWORD="$(openssl rand -hex 16)" -v "$TEST-media:/data" "$STORAGE_IMAGE" silo server /data > /dev/null
    wait_for "проверочное хранилище" docker exec "$TEST-s3" curl -fsS http://127.0.0.1:9000/minio/health/ready
  fi
  echo "✓ копия восстанавливается: таблиц $(wc -l < "$d/db.counts" | tr -d ' '), файлов медиа $(cat "$d/media.count" 2> /dev/null || echo 0)"
}

media_count() { docker run --rm --pull never --network none -v "$1:/data:ro" "$PG_IMAGE" sh -c "find /data -path /data/.minio.sys -prune -o -type f -print | wc -l" | tr -d ' '; }

run() {
  local free stamp d="$WORK/copy" file
  free="$(df -Pm "$BACKUP_DIR" | awk 'NR==2 {print $4}')"
  ((free >= MIN_FREE_MB)) || fail "на диске свободно ${free} МБ, нужно не меньше ${MIN_FREE_MB}"
  mkdir -p "$d"; new_gpg
  # Сначала база, затем медиа: всё, на что ссылается база, уже лежит в хранилище.
  # Число строк читается до и после дампа. Если сайт меняли в этот момент, дамп повторяется.
  local try
  for try in 1 2 3; do
    psql_live -c "$COUNTS" > "$d/db.counts"
    "${compose[@]}" exec -T postgres pg_dump -Fc -U "$DB_USER" "$DB" < /dev/null > "$d/db.dump"
    psql_live -c "$COUNTS" > "$WORK/after.txt"
    cmp -s "$d/db.counts" "$WORK/after.txt" && break
    ((try < 3)) || fail "база меняется во время копирования"
  done
  "${compose[@]}" exec -T postgres pg_dumpall --roles-only -U "$DB_USER" < /dev/null > "$d/roles.sql"
  if docker volume inspect "$MEDIA_VOLUME" > /dev/null 2>&1; then
    for try in 1 2 3; do
      media_count "$MEDIA_VOLUME" > "$d/media.count"
      docker run --rm --pull never --network none -v "$MEDIA_VOLUME:/data:ro" "$PG_IMAGE" tar -cf - -C /data . > "$d/media.tar" && break
      ((try < 3)) || fail "не удалось прочитать медиа"
    done
  fi
  cp .env "$d/env"; cp compose.yaml "$d/compose.yaml"
  if [[ -d /etc/nginx ]]; then
    # Только файлы сайта, без закрытых ключей TLS.
    (cd / && find etc/nginx -type f \( -name 'seven-hills*' -o -name '7hills*' \) -print0 | tar --null -T - -cf "$d/nginx.tar")
  fi
  (cd "$d" && sha256sum -- * > "$WORK/SUMS" && mv "$WORK/SUMS" SHA256SUMS)

  stamp="$(date +%Y-%m-%d_%H%M%S)"; file="$BACKUP_DIR/seven-hills-$stamp.tar.gpg"
  tar -cf - -C "$d" . | crypt --symmetric --cipher-algo AES256 --s2k-digest-algo SHA512 -o "$WORK/out.gpg"
  verify "$WORK/out.gpg"
  mv "$WORK/out.gpg" "$file"
  prune
  date -Is > "$BACKUP_DIR/last-success"
  echo "✓ $file ($(du -h "$file" | cut -f1)), всего копий: $(ls "$BACKUP_DIR"/seven-hills-*.tar.gpg | wc -l | tr -d ' ')"
}

# Остаются последние KEEP_DAILY копий и первая копия каждого из KEEP_MONTHLY последних месяцев.
prune() {
  local keep f
  keep="$( (cd "$BACKUP_DIR"
    ls seven-hills-*.tar.gpg | sort -r | head -n "$KEEP_DAILY"
    ls seven-hills-*.tar.gpg | sort | awk '{m=substr($0,13,7)} !(m in s) {s[m]=1; print}' | sort -r | head -n "$KEEP_MONTHLY") | sort -u)"
  for f in "$BACKUP_DIR"/seven-hills-*.tar.gpg; do
    grep -qxF "$(basename "$f")" <<< "$keep" || rm -f -- "$f"
  done
}

restore() { # <файл>
  local d="$WORK/restore" src
  src="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
  [[ "${CONFIRM:-}" == yes ]] || fail "команда заменит базу и медиа рабочего сайта. Повторите с CONFIRM=yes"
  unpack "$src" "$d"
  # Копия текущего состояния, чтобы можно было вернуться.
  "${compose[@]}" exec -T postgres pg_dump -Fc -U "$DB_USER" "$DB" < /dev/null | crypt --symmetric --cipher-algo AES256 -o "$BACKUP_DIR/before-restore-$(date +%Y-%m-%d_%H%M%S).dump.gpg"
  "${compose[@]}" stop app
  "${compose[@]}" exec -T postgres pg_restore --exit-on-error --single-transaction --clean --if-exists -U "$DB_USER" -d "$DB" < "$d/db.dump"
  psql_live -c "$COUNTS" | diff "$d/db.counts" - || fail "число строк отличается от копии, сайт остановлен"
  if [[ -f "$d/media.tar" ]]; then
    "${compose[@]}" stop minio
    # Файлы, загруженные после копии, остаются: лишний объект безвреден, а потерянный не вернуть.
    docker run --rm -i --pull never --network none -v "$MEDIA_VOLUME:/data" "$PG_IMAGE" tar -xf - -C /data < "$d/media.tar"
    "${compose[@]}" up -d --wait minio
  fi
  "${compose[@]}" up -d --wait app
  echo "✓ база и медиа восстановлены из $(basename "$src")"
}

case "${1:-}" in
  run) run ;;
  verify) verify "$(cd "$(dirname "${2:?укажите файл}")" && pwd)/$(basename "$2")" ;;
  restore) restore "${2:?укажите файл}" ;;
  *) fail "backup.sh run | verify <файл> | restore <файл>" ;;
esac
