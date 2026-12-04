import { createContext, useContext } from "react";
import * as THREE from "three";

/** Тема ролика — те же токены, что у лендинга (globals.css): светлая и тёмная. */
export type Theme = {
  light: boolean;
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  accentInk: string;
  amber: string;
  logoInk: string;
  /** заливка крупных цифр */
  numGradient: string;
  /** подпись под цифрой */
  label: string;
};

export const DARK: Theme = {
  light: false,
  bg: "#050708",
  fg: "#f3f5f5",
  muted: "#8e9a9c",
  accent: "#00bbc4",
  accentInk: "#3fd3db",
  amber: "#ffc974",
  logoInk: "#eef5f4",
  numGradient: "linear-gradient(180deg, #ffffff 0%, #8fe8ed 48%, #00bbc4 100%)",
  label: "rgba(243,245,245,0.82)",
};

export const LIGHT: Theme = {
  light: true,
  bg: "#fbfbfa",
  fg: "#111618",
  muted: "#5d6a6d",
  accent: "#00bbc4",
  accentInk: "#00828a",
  amber: "#f08a3c",
  logoInk: "#737374",
  numGradient: "linear-gradient(180deg, #1d3c40 0%, #00828a 55%, #00a9b2 100%)",
  label: "rgba(17,22,24,0.72)",
};

export const ThemeCtx = createContext<Theme>(DARK);
export const useTheme = () => useContext(ThemeCtx);

/**
 * Цвет «свечения»: в тёмной теме — яркий (выше 1, его подхватывает bloom), в светлой — насыщенный бирюзовый
 * без засветки. dark и light — RGB.
 */
export const glowColor = (t: Theme, dark: [number, number, number], light: [number, number, number] = [0, 0.6, 0.64]) =>
  new THREE.Color(...(t.light ? light : dark));

/** Смешивание для света: в тёмной теме — сложение, в светлой — обычное (сложение на белом не видно). */
export function lightBlend<M extends THREE.Material>(m: M, t: Theme): M {
  m.blending = t.light ? THREE.NormalBlending : THREE.AdditiveBlending;
  m.premultipliedAlpha = t.light && m instanceof THREE.ShaderMaterial;
  m.needsUpdate = true;
  return m;
}

/**
 * Перевод «светящегося» цвета (тёмная тема, значения выше 1) в светлую тему: тот же оттенок,
 * приглушённый до насыщенного бирюзового/янтарного, без засветки. В тёмной теме — без изменений.
 */
export function themed(t: Theme, c: THREE.Color): THREE.Color {
  if (!t.light) return c;
  const m = Math.max(c.r, c.g, c.b, 1e-3);
  const k = c.r > c.b ? 0.92 : 0.6;
  return c.setRGB((c.r / m) * k, (c.g / m) * k, (c.b / m) * k);
}
