# Calm corporate edition

Branch: `codex/illustrated-corporate`.

The colourful edition is preserved unchanged on `codex/illustrated-rich`,
commit `dcac801`. A complete source ZIP of that commit is also saved locally at
`outputs/design-archive/seven-hills-bright-dcac801.zip` (generated dependencies
and environment secrets are not part of the source archive).

To restore the colourful edition, stop the preview, then:

```sh
git switch codex/illustrated-rich
npm run build
npm start
```

The corporate edition uses separately generated illustrations under
`public/images/illustrated-corporate/`. The bright originals remain under
`public/images/illustrated-rich/`. Each new composition has a few large readable
objects, satin graphite/ivory surfaces and a restrained smoked-teal accent.
Intricate wiring, circuit patterns, small ornaments, bright colours and intense
specular highlights have been removed from the rendered assets themselves.

`corporate-design.css` removes floating decorative badges and telemetry panels,
quiets illustration motion, and gives cards a consistent neutral surface.
The equipment photography, site background atmosphere and running wordmark
are retained. No content, dependencies or database changes are involved.

## Turquoise daylight revision

The previous calm edition is saved in commit `dea9944`; the colourful archive
above remains unchanged. Current assets are in
`public/images/illustrated-turquoise/` (seven transparent WebP illustrations)
and `public/images/hero-mountain-office.webp` (Kazakhstan homepage background).
The office is a generated architectural concept, not a photograph of an actual
Seven Hills office. Both themes use the same scene with separate CSS overlays;
the existing background atmosphere is preserved.

Generation used the built-in imagegen tool. Icon edit prompt: preserve the exact
composition, silhouettes, object count and simple detail level; replace dark
main surfaces with cool silver/ivory satin and gray-green parts with brand
turquoise acrylic (#33adb6 / #279ca6), bright soft studio lighting, transparent
background, no extra ornaments or text. Each existing corporate icon was used
as its own edit target.

Hero prompt: realistic wide architectural photograph of a modern low-rise glass
office on the right, Tian Shan / Almaty mountain ridges, morning daylight,
small pockets of low mist, calm negative space on the left for the headline,
turquoise glass reflections, white stone and graphite frames, no people,
lettering or logos. Source generated images remain in Codex's generated_images
folder; optimized project assets are separate copies.

## Kazakhstan office tower revision

The homepage now uses `public/images/hero-office-tower.webp`; the earlier
low-rise concept is retained as `public/images/hero-mountain-office.webp`.
Built-in imagegen edited the previous scene: replace the low-rise building with
an 18–24-storey glass corporate office tower in an Almaty business district,
Tian Shan mountains and small mist pockets behind it, bright morning light,
quiet space for the headline on the left. Upper-middle facade signage reads
“SEVEN HILLS / OF KAZAKHSTAN”. This remains a generated brand concept.
The same source is adapted by the existing dark and light theme overlays.
