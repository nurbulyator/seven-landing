# Illustrated edition — Seven Hills

The illustrated edition is isolated on `codex/illustrated-design`.
The previous photographic edition stays on `main` at
`b40990f00fa9c9f04793a84d52ceebc96892cac2`.

## What changed

- Shared native SVG scenes for the hero, six directions, architecture, expertise,
  case studies, and the UAE / Czech homepages.
- Theme-aware glass gradients, depth, clear graphic/copy areas, rounded cards.
- Small automatic data-flow, floating-module, status and chart animations.
- Motion pauses outside the viewport, in background tabs, and with reduced-motion
  or data-saving preferences. Every new card observes its own visibility so
  filtering does not leave newly mounted illustrations paused.
- The existing background atmosphere and running wordmark are preserved.
- Custom images supplied through the CMS still render as images. Built-in photo
  files remain available in the repository for rollback.
- Internal direction catalogue uses the same illustrations; public catalogue
  cards share the rounded visual treatment. Existing product logos remain.

## Rollback

Stop the running preview, then:

```sh
git switch main
npm run build
npm start
```

To return to the illustrated edition, stop the preview and switch to
`codex/illustrated-design`, then build and start again. No database migration,
content deletion, or dependency change is involved.

## Validation

- Production build including TypeScript; 89 automated tests; ESLint.
- Browser checks of dark/light themes, desktop and 390px mobile layouts,
  Kazakhstan/Czech homepages and Arabic RTL layout.
- Mobile menu, direction filters, case switching, request dialog and Escape.
- Reduced-motion browser emulation disables SVG animations.
- SVG gradient IDs are unique across all illustrations on the rendered page.

## Environment limitation

This local environment has no DATABASE_URL. Built-in content and public pages
render successfully; CMS persistence and request storage require the existing
PostgreSQL setup. This redesign does not configure external infrastructure.
