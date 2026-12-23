# ---------------------------------------------------------------------------
# Dependencies, in their own layer so a source-only change skips npm ci.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------------------------------------------------------------------------
# Build. devDependencies are required here — TypeScript, Tailwind and the
# Next compiler all live in them, so this stage cannot use --omit=dev.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 BUILD_STANDALONE=true
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# NEXT_PUBLIC_* values are inlined into the client bundle by the compiler, so
# the public origin has to be known now and not when the container starts.
ARG NEXT_PUBLIC_SITE_URL=https://sevenhills.kz
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
# The UAE and Czech sites' own domains; empty keeps them under /ae and /cz.
ARG NEXT_PUBLIC_AE_SITE_URL=
ENV NEXT_PUBLIC_AE_SITE_URL=$NEXT_PUBLIC_AE_SITE_URL
ARG NEXT_PUBLIC_CZ_SITE_URL=
ENV NEXT_PUBLIC_CZ_SITE_URL=$NEXT_PUBLIC_CZ_SITE_URL
RUN npm run build

# ---------------------------------------------------------------------------
# Migrations, run as a one-off container before the app is swapped:
# `docker compose run --rm migrate`.
#
# Built from `deps` rather than `build`: drizzle-kit is a devDependency and
# cannot come from the runtime image, but inheriting the whole build stage
# would also drag in .next — a layer that changes on every commit, so every
# deploy would re-download a few hundred megabytes to run a two-second job.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS migrate
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json drizzle.config.ts ./
COPY src/db ./src/db
COPY drizzle ./drizzle
COPY scripts/cms-editor.mjs scripts/check-storage.mjs ./scripts/
COPY src/site/site-origin.ts ./src/site/
COPY src/site/lib/auth.ts src/site/lib/mfa.ts src/site/lib/storage.ts ./src/site/lib/
CMD ["npx", "drizzle-kit", "migrate"]

# ---------------------------------------------------------------------------
# Runtime: the traced server, the static output and the public assets.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S nextjs -G nodejs
# Public build parameters used to detect a stale image before deploying.
ARG NEXT_PUBLIC_SITE_URL=https://sevenhills.kz
ARG NEXT_PUBLIC_AE_SITE_URL=
ARG NEXT_PUBLIC_CZ_SITE_URL=
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_AE_SITE_URL=$NEXT_PUBLIC_AE_SITE_URL NEXT_PUBLIC_CZ_SITE_URL=$NEXT_PUBLIC_CZ_SITE_URL
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Mount point of the image-cache volume: a new named volume takes this owner,
# so the app can write optimised images into it.
# Next 16 writes ISR responses to server/route-cache. The application,
# including the prerendered build output, remains root-owned.
RUN mkdir -p .next/cache/images .next/server/route-cache \
    && chown -R nextjs:nodejs .next/cache .next/server/route-cache
USER nextjs
EXPOSE 3000
# Exec form, no shell wrapper: SIGTERM reaches Node directly, so `docker stop`
# shuts down cleanly instead of waiting out the kill timeout.
CMD ["node", "server.js"]
