# Промо-ролик Seven Hills of Kazakhstan

Remotion 4 + three.js / @react-three/fiber. Отдельный проект со своими зависимостями — лендинг его не собирает
(`video/` исключён в `tsconfig.json` и `eslint.config.mjs` корня).

## Команды

```bash
npm install
npm run studio            # превью и правки в Remotion Studio
npm run render                # светлая тема: out/seven-hills-promo-light-1080p60.mp4 — 1920×1080, 60 fps, 45,5 с
npm run render:vertical       # светлая: out/seven-hills-promo-light-vertical-1080x1920p60.mp4 — 1080×1920, 30,7 с
npm run render:dark           # тёмная: out/seven-hills-promo-dark-1080p60.mp4
npm run render:dark-vertical  # тёмная: out/seven-hills-promo-dark-vertical-1080x1920p60.mp4
```

Качество: кадры PNG, H.264 CRF 14, preset slow (`remotion.config.ts`). WebGL — через ANGLE.

## Темы

Светлая и тёмная — токены лендинга (`src/lib/theme.ts`), тема передаётся через контекст (`PromoLight` / `Promo`).
В тёмной свет складывается (additive) и подхватывается bloom; в светлой — обычное смешивание, без bloom,
линейная тональная кривая (фон остаётся #fbfbfa). Цвета «свечения» для светлой темы — `glowColor` / `themed`.

## Устройство

- `src/Promo.tsx` — порядок сцен и переходы (`FULL` — горизонталь, `SHORT` — вертикаль).
- `src/scenes/` — сцены: S1 искра и знак «7», S2 глобус и 20 областей, S3 цифры, S4 направления,
  S5 продукты, S6 вендоры, S7 три страны, S8 логотип.
- `src/three/` — холст с постобработкой (bloom, виньетка, ACES), камера, глобус, знак «7», частицы.
- `src/lib/content.ts` — вся фактура: цифры, направления, продукты, города. Менять тексты — здесь.
- `src/lib/globe.json` — точки суши и границы стран (копия `public/v2/globe.json` лендинга),
  `src/lib/logo.ts` — векторы логотипа, `src/lib/partnerLogos.ts` — знаки вендоров (копии из лендинга).

Анимация — только от `useCurrentFrame()`; `useFrame` используется лишь для вывода постобработки.
В шейдерах не вызывать `pow()` с отрицательным основанием: на Metal это NaN, и bloom затирает кадр чёрным.
