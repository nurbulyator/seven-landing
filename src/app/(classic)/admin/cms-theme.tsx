"use client";

import { Moon, Sun } from "lucide-react";
import { useLayoutEffect } from "react";
import { CMS_THEME_KEY, THEME_KEY, setTheme, themeChangeEvent, useTheme, type Theme } from "../../../site/components/theme";

function stored(key: string): Theme | null {
  try {
    const value = window.localStorage.getItem(key);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    // Storage blocked (private mode, policy): the default theme is a fine answer.
    return null;
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new Event(themeChangeEvent));
}

/**
 * Puts the CMS theme on <html> while a panel is mounted and gives the site's
 * own back when it unmounts. The pre-paint script already does the first half
 * on a full load; this covers arriving and leaving by client navigation.
 */
export function useCmsThemeScope() {
  useLayoutEffect(() => {
    apply(stored(CMS_THEME_KEY) ?? "light");
    return () => apply(stored(THEME_KEY) ?? "dark");
  }, []);
}

/** The same scope for server-rendered CMS screens: sign-in and access notices. */
export function CmsThemeScope() {
  useCmsThemeScope();
  return null;
}

/** The panel's theme switch: changes the CMS theme only, never the site's. */
export function CmsThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const theme = useTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Тёмная тема" : "Светлая тема";
  return (
    <button
      type="button"
      className={withLabel ? "cms-menu__item" : "cms-icon-button"}
      role={withLabel ? "menuitem" : undefined}
      onClick={() => setTheme(next, CMS_THEME_KEY)}
      aria-label={label}
      title={label}
    >
      {theme === "dark" ? <Sun size={16} strokeWidth={2} /> : <Moon size={16} strokeWidth={2} />}{withLabel && label}
    </button>
  );
}
