"use client";

import { Moon, Sun } from "lucide-react";
import Image from "next/image";
import { useSyncExternalStore } from "react";
import { withBasePath } from "../site-origin";

export type Theme = "light" | "dark";

export const THEME_KEY = "seven-hills-theme";
export const themeChangeEvent = "seven-hills-theme-change";

/**
 * The CMS keeps a theme of its own: it opens light, whatever the visitor-facing
 * site is set to, and switching it there leaves the site's choice alone.
 */
export const CMS_THEME_KEY = "seven-hills-cms-theme";
/**
 * The editor panels and the sign-in screen in front of them — not the preview
 * pages under them, which show the site as visitors see it.
 */
export const CMS_PATH_PATTERN = "^/(?:(?:(?:ae|cz)/)?admin|signin)/?$";

/**
 * The theme lives on <html> so every page inherits it — subpages, the CMS and
 * the sign-in screen are server components with no theme plumbing of their own.
 */
export function readTheme(): Theme {
  if (typeof document !== "undefined") {
    const current = document.documentElement.dataset.theme;
    if (current === "light" || current === "dark") return current;
  }
  return "dark";
}

export function subscribeToTheme(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(themeChangeEvent, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(themeChangeEvent, onStoreChange);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribeToTheme, readTheme, () => "dark");
}

/** Switches the page now and remembers the choice under `key` — the site's theme unless told otherwise. */
export function setTheme(next: Theme, key: string = THEME_KEY) {
  document.documentElement.dataset.theme = next;
  try {
    window.localStorage.setItem(key, next);
  } catch {
    // Storage blocked (private mode, policy): the choice lasts for this visit only.
  }
  window.dispatchEvent(new Event(themeChangeEvent));
}

/**
 * Applies the saved theme before first paint, so a light-theme visitor never
 * sees a dark flash. Kept tiny and dependency-free on purpose.
 */
export function ThemeScript({ nonce }: { nonce?: string }) {
  const script = `(function(){var c=false;try{c=new RegExp(${JSON.stringify(CMS_PATH_PATTERN)}).test(location.pathname);var t=localStorage.getItem(c?${JSON.stringify(CMS_THEME_KEY)}:${JSON.stringify(THEME_KEY)});document.documentElement.dataset.theme=(t==="light"||t==="dark")?t:(c?"light":"dark");}catch(e){document.documentElement.dataset.theme=c?"light":"dark";}})();`;
  return <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: script }} />;
}

/** `cms` switches the CMS theme (the sign-in screens) and leaves the site's alone. */
export function ThemeToggle({ cms = false }: { cms?: boolean }) {
  const theme = useTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button className="theme-toggle" onClick={() => setTheme(next, cms ? CMS_THEME_KEY : THEME_KEY)} aria-label="Переключить тему" aria-pressed={theme === "light"}>
      <span className="theme-toggle__glyph" aria-hidden="true">{theme === "dark" ? <Moon size={15} strokeWidth={2} /> : <Sun size={15} strokeWidth={2} />}</span>
      <span>{theme === "dark" ? "Светлая тема" : "Тёмная тема"}</span>
      <span className="sr-only">Светлая тема Тёмная тема</span>
    </button>
  );
}

/**
 * Logo lockup. Both plates ship; CSS reveals the one that fits the theme.
 * `preload` for the header's copy only: the footer's is far below the fold.
 *
 * `kz` is the Kazakhstan site's horizontal lockup, "Seven Hills of
 * Kazakhstan" (an SVG; the dark-theme copy has a light wordmark). The UAE and
 * Czech sites are other companies of the group and keep the shared `group`
 * mark, without a country.
 */
export function BrandMark({ variant = "kz", preload = true }: { variant?: "kz" | "group"; preload?: boolean }) {
  if (variant === "group") {
    return (
      <>
        <Image className="brand__plate brand__plate--dark" src={withBasePath("/seven-hills-logo.png")} alt="Seven Hills" width={736} height={350} preload={preload} />
        <Image className="brand__plate brand__plate--light" src={withBasePath("/seven-hills-logo-light.png")} alt="" aria-hidden="true" width={736} height={350} preload={preload} />
      </>
    );
  }
  return (
    <>
      <Image className="brand__plate brand__plate--dark brand__plate--wide" src={withBasePath("/seven-hills-kz-logo.svg")} alt="Seven Hills of Kazakhstan" width={1110} height={288} preload={preload} unoptimized />
      <Image className="brand__plate brand__plate--light brand__plate--wide" src={withBasePath("/seven-hills-kz-logo-light.svg")} alt="" aria-hidden="true" width={1110} height={288} preload={preload} unoptimized />
    </>
  );
}
