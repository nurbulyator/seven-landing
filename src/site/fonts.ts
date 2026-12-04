import { withBasePath } from "./site-origin";

/**
 * Commissioner, self-hosted from public/fonts. WOFF2, subset to Latin (with the
 * Czech letters), Cyrillic (with the Kazakh ones), punctuation and currency
 * signs — about a quarter of the TTF it was cut from; the TTF stays as a
 * fallback that no current browser downloads.
 *
 * Declared here rather than in globals.css: a stylesheet cannot know the
 * site's basePath, and the preload in the root layout has to request exactly
 * the same address as the face.
 */
const faces = [["Light", 300], ["Regular", 400], ["SemiBold", 600], ["Bold", 700]] as const;

export type FontFace = (typeof faces)[number][0];

export const fontUrl = (face: FontFace, format: "woff2" | "ttf" = "woff2") => withBasePath(`/fonts/Commissioner-${face}.${format}`);

export const fontFaceCss = faces
  .map(([face, weight]) => `@font-face { font-family: "Commissioner"; src: url("${fontUrl(face)}") format("woff2"), url("${fontUrl(face, "ttf")}") format("truetype"); font-weight: ${weight}; font-display: swap; }`)
  .join("\n");
