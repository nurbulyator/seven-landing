#!/usr/bin/env bash
# Builds and applies a release on the server. The release workflow runs it from
# a checkout of the release tag; by hand it works the same way:
#
#   git checkout v1.2.0
#   APP_TAG=v1.2.0 bash scripts/deploy.sh      # deploy that release
#   APP_TAG=v1.1.0 bash scripts/deploy.sh      # roll back: its images are kept
#
# DEPLOY_PATH (default /opt/seven-hills-site) holds `.env` and receives the
# compose file of the release as compose.yaml, so a plain `docker compose` run
# there afterwards always describes what is live.
set -euo pipefail

SOURCE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPLOY_PATH="${DEPLOY_PATH:-/opt/seven-hills-site}"
TAG="${APP_TAG:?set APP_TAG to the release tag, e.g. v1.2.0}"

APP_REPO=seven-hills-site
MIGRATE_REPO=seven-hills-site-migrate

if [[ ! -f "$DEPLOY_PATH/.env" ]]; then
  echo "✗ $DEPLOY_PATH/.env is missing — see docs/DEPLOYMENT.md" >&2
  exit 1
fi

# One value from .env, without sourcing it: values may hold `$` and quotes.
env_value() {
  sed -n "s/^$1=//p" "$DEPLOY_PATH/.env" | tail -n 1
}

compose=(docker compose --project-directory "$DEPLOY_PATH" -f "$DEPLOY_PATH/compose.yaml")
app_port="$(env_value APP_PORT)"
# The path of NEXT_PUBLIC_SITE_URL is the build's basePath: /site on the demo hub.
base_path="$(env_value NEXT_PUBLIC_SITE_URL | sed -E 's#^[a-z]+://[^/]*##; s#/+$##')"
app_url="http://127.0.0.1:${app_port:-3230}${base_path}"

endpoint="$(env_value MEDIA_ENDPOINT)"
if [[ "$endpoint" == "http://minio:9000" ]]; then
  compose+=(--profile local-storage)
fi

if [[ "$(env_value NEXT_PUBLIC_SITE_URL)" != https://* ||
      -z "$(env_value MIGRATION_DATABASE_URL)" ||
      "$(env_value MIGRATION_DATABASE_URL)" == "$(env_value DATABASE_URL)" ]]; then
  echo "✗ Use HTTPS and a separate migration role. See docs/SECURITY.md" >&2
  exit 1
fi
if [[ "$endpoint" == "http://minio:9000" ]]; then
  if [[ -z "$(env_value MINIO_ROOT_USER)" || -z "$(env_value MINIO_ROOT_PASSWORD)" ||
        "$(env_value MINIO_ROOT_USER)" == "$(env_value MEDIA_ACCESS_KEY_ID)" ||
        "$(env_value MINIO_ROOT_PASSWORD)" == "$(env_value MEDIA_SECRET_ACCESS_KEY)" ]]; then
    echo "✗ Configure separate Silo and web credentials. See docs/SECURITY.md" >&2
    exit 1
  fi
elif [[ -n "$endpoint" && "$endpoint" != https://* ]]; then
  echo "✗ Use HTTPS for external S3 storage" >&2
  exit 1
fi

echo "→ release ${TAG}"

# NEXT_PUBLIC_* values are compiled into the client bundle, so they are build
# inputs and come from the server's .env, the same file the app runs with.
# A release already built here is reused: that is what makes a rollback quick.
if [[ -n "${REGISTRY:-}" ]]; then
  # GitLab builds the images on its runner. Pull immutable revision tags only.
  [[ "$TAG" =~ ^[0-9a-f]{40}$ ]] || exit 1
  for source in "$REGISTRY:$TAG" "$REGISTRY/migrate:$TAG"; do
    docker pull "$source"
  done
  docker tag "$REGISTRY:$TAG" "$APP_REPO:$TAG"
  docker tag "$REGISTRY/migrate:$TAG" "$MIGRATE_REPO:$TAG"
elif docker image inspect "$APP_REPO:$TAG" "$MIGRATE_REPO:$TAG" > /dev/null 2>&1; then
  echo "→ images ${TAG} already built, reusing them"
else
  if [[ "$(git -C "$SOURCE" describe --tags --exact-match 2> /dev/null)" != "$TAG" ]]; then
    echo "✗ no images for ${TAG} and ${SOURCE} is not a checkout of it" >&2
    exit 1
  fi
  build_args=()
  for name in NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_AE_SITE_URL NEXT_PUBLIC_CZ_SITE_URL; do
    build_args+=(--build-arg "$name=$(env_value "$name")")
  done
  revision="$(git -C "$SOURCE" rev-parse HEAD)"
  for target in runtime migrate; do
    repo=$APP_REPO
    [[ $target == migrate ]] && repo=$MIGRATE_REPO
    docker build "$SOURCE" --target "$target" "${build_args[@]}" \
      --label "org.opencontainers.image.version=$TAG" \
      --label "org.opencontainers.image.revision=$revision" \
      -t "$repo:$TAG"
  done
fi

# An image built for another origin will reject login and may serve a different basePath.
for name in NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_AE_SITE_URL NEXT_PUBLIC_CZ_SITE_URL; do
  compiled="$(docker image inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$APP_REPO:$TAG" | sed -n "s/^$name=//p")"
  if [[ "$compiled" != "$(env_value "$name")" ]]; then
    echo "✗ Rebuild for this server: $name differs" >&2
    exit 1
  fi
done
install -m 600 "$SOURCE/docker-compose.prod.yml" "$DEPLOY_PATH/compose.yaml"

# Migrations run while the previous release is still serving, so a schema
# change has to stay readable by the old code until the swap below.
MIGRATE_IMAGE="$MIGRATE_REPO:$TAG" "${compose[@]}" run --rm migrate
MIGRATE_IMAGE="$MIGRATE_REPO:$TAG" "${compose[@]}" run --rm -T check-access
if [[ "$endpoint" == "http://minio:9000" ]]; then
  "${compose[@]}" up -d --wait minio
fi
if [[ -n "$endpoint" || -n "$(env_value MEDIA_BUCKET)" ]]; then
  MIGRATE_IMAGE="$MIGRATE_REPO:$TAG" "${compose[@]}" run --rm -T check-storage
fi
docker tag "$MIGRATE_REPO:$TAG" "$MIGRATE_REPO:current"

# --wait blocks on the container healthchecks and exits non-zero if the new
# app never reports healthy. The previous image goes back to `:current` then,
# so a broken release does not stay live.
previous="$(docker image inspect -f '{{.Id}}' "$APP_REPO:current" 2> /dev/null || true)"
docker tag "$APP_REPO:$TAG" "$APP_REPO:current"
if ! "${compose[@]}" up -d --wait --remove-orphans; then
  echo "✗ ${TAG} did not become healthy" >&2
  "${compose[@]}" logs --tail 80 app >&2 || true
  if [[ -n "$previous" ]]; then
    echo "→ restoring the previous release" >&2
    docker tag "$previous" "$APP_REPO:current"
    "${compose[@]}" up -d --wait --remove-orphans || true
  fi
  exit 1
fi

curl -fsS "$app_url/api/health"
echo

# The build has no database, so the release starts with the shipped texts and
# contacts. Mark every page stale, then open the main ones twice: the first
# visit rebuilds, the second confirms.
token="$(env_value REVALIDATE_TOKEN)"
if [[ -n "$token" ]]; then
  printf 'Authorization: Bearer %s\n' "$token" | curl -fsS -X POST -H @- "$app_url/api/revalidate"
  echo
  for pass in 1 2; do
    # The home page as "" — under a basePath `/site/` is answered with a redirect.
    for path in "" /contacts /insights /sitemap.xml /ae/en /cz/cs; do
      curl -fsS -o /dev/null -w "pass $pass ${path:-/} %{http_code}\n" "$app_url$path"
    done
    sleep 3
  done
else
  echo "! REVALIDATE_TOKEN is empty: pages keep the shipped content until their periodic refresh (5 min)"
fi

"${compose[@]}" ps
echo "→ ${TAG} is live"
