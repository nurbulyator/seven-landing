# Rich illustrated edition

Branch: `codex/illustrated-rich`.

The previous SVG edition is preserved on `codex/illustrated-design`, commit
`8b42bd0`. The older photographic edition remains on `main`, commit `b40990f`.
Stop the preview before switching editions, then rebuild and start the site.

```sh
git switch codex/illustrated-design
npm run build
npm start
```

Use `git switch codex/illustrated-rich` to return to this edition, or
`git switch main` for the photographic edition. No content or database changes.

## Visual approach

The reference was https://dev.2gis.kz/ru/onpremise. Its illustrations use rendered
transparent materials, multiple planes, bright accents and depth; they are
image assets rather than interactive WebGL scenes. Our assets were generated
specifically for Seven Hills, without copying the reference's graphics.

Seven detailed compositions are in `public/images/illustrated-rich/`:
hero, automation, web, AI, security, infrastructure and supply. They use
transparent WebP with aqua glass, cobalt metal, ivory, emerald and amber.
Original generation files remain in the local Codex generated-images directory.

The shared `VisualArt` component combines rendered images with independently
animated SVG signal paths, status lights and floating badges. Native SVG scenes
have extra material highlights and small details. The engineering block mixes
an existing equipment photo with a floating SVG component. Small badges and
some rendered objects extend beyond card edges. The previous hover dimming is
removed to keep neighbouring descriptions readable.

Background atmosphere and running wordmark are unchanged. Motion is paused
outside the viewport and in hidden tabs, and disabled for reduced motion.
Custom CMS images continue to override built-in illustrations.

## Checks

Production build with TypeScript, ESLint, and automated route/content checks.
The new asset test verifies alpha, usable resolution, and download size.
Browser validation: light/dark themes, 1280px desktop, 390px phone, filters,
visible-card animation, reduced motion and horizontal overflow. The rich visual
component is shared by Kazakhstan, UAE and Czech homepages and the direction
catalogue; the Arabic layout keeps the hero composition mirrored.

Existing environment limitation: PostgreSQL is not configured locally; built-in
content renders, but live CMS content and request persistence need DATABASE_URL.
