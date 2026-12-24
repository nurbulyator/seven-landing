/**
 * The theme of the public sites before the first paint: the visitor's own
 * choice, light on a phone, the system's setting on anything larger.
 *
 * Free of client code, so the root layouts — server components — can use it.
 */

/** A phone upright, or turned on its side. */
const PHONE = "(max-width: 767px), (pointer: coarse) and (max-height: 500px)";

export function themeScript(storageKey: string): string {
  return `(function(){var t;try{t=localStorage.getItem(${JSON.stringify(storageKey)})}catch(e){}if(t!=="light"&&t!=="dark"){t=!matchMedia(${JSON.stringify(PHONE)}).matches&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t})();`;
}

/** The browser's own bars follow the same rule: dark only where the page may open dark. */
export const themeColors = [
  { media: `(prefers-color-scheme: light), ${PHONE}`, color: "#d7ebed" },
  { media: "(prefers-color-scheme: dark)", color: "#050708" },
];
