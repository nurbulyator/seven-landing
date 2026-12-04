import { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender } from "remotion";
import * as THREE from "three";

import { DARK, type Theme, useTheme } from "../lib/theme";
import { ONEST } from "../lib/fonts";
import type { IconKind } from "../lib/content";

let glow: THREE.Texture | null = null;
/** Мягкое круглое пятно для частиц, огней и бликов. */
export function glowTexture() {
  if (glow) return glow;
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.18, "rgba(255,255,255,0.75)");
  grd.addColorStop(0.45, "rgba(255,255,255,0.18)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  glow = new THREE.CanvasTexture(c);
  glow.colorSpace = THREE.SRGBColorSpace;
  return glow;
}

const WEIGHTS = ["400", "500", "600", "700", "800"];

/** Шрифт Onest загружен — можно рисовать надписи на canvas. */
export function useFontsReady() {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Onest для текстур"));
  useEffect(() => {
    Promise.all(WEIGHTS.map((w) => document.fonts.load(`${w} 64px ${ONEST}`, "Аа1")))
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch(() => {
        setReady(true);
        continueRender(handle);
      });
  }, [handle]);
  return ready;
}

export type TextLine = {
  text: string;
  size: number;
  weight?: number;
  color?: Ink;
  tracking?: number;
  gap?: number;
};

export type Label = { texture: THREE.CanvasTexture; aspect: number };

/** Цвет надписи: токен темы или CSS-цвет. */
export type Ink = "fg" | "muted" | "accent" | "accentPale" | "amber" | (string & {});
function ink(c: Ink | undefined, t: Theme) {
  switch (c ?? "fg") {
    case "fg":
      return t.fg;
    case "muted":
      return t.light ? "#5d6a6d" : "#9fb0b2";
    case "accent":
      return t.light ? "#00828a" : "#3fd3db";
    case "accentPale":
      return t.light ? "#00a3ab" : "#8fe8ed";
    case "amber":
      return t.light ? "#e07a2e" : "#ffc974";
    default:
      return c as string;
  }
}

/** Многострочная надпись на прозрачном canvas; размеры строк — в пикселях текстуры. */
export function drawLabel(lines: readonly TextLine[], opts: { align?: "left" | "center"; pad?: number; icon?: IconKind; iconSize?: number } = {}, theme: Theme = DARK): Label {
  const pad = opts.pad ?? 24;
  const meas = document.createElement("canvas").getContext("2d")!;
  let w = 0;
  let h = pad;
  const iconSize = opts.icon ? (opts.iconSize ?? 160) : 0;
  if (opts.icon) h += iconSize + 40;
  for (const l of lines) {
    meas.font = `${l.weight ?? 600} ${l.size}px ${ONEST}`;
    (meas as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${l.tracking ?? 0}px`;
    w = Math.max(w, meas.measureText(l.text).width);
    h += l.size * 1.12 + (l.gap ?? 0);
  }
  w = Math.max(w, iconSize) + pad * 2;
  h += pad;
  const c = document.createElement("canvas");
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  const g = c.getContext("2d")! as CanvasRenderingContext2D & { letterSpacing?: string };
  g.textBaseline = "top";
  let y = pad;
  const x0 = opts.align === "center" ? c.width / 2 : pad;
  if (opts.icon) {
    drawIcon(g, opts.icon, opts.align === "center" ? c.width / 2 - iconSize / 2 : pad, y, iconSize, ink("accent", theme));
    y += iconSize + 40;
  }
  for (const l of lines) {
    g.font = `${l.weight ?? 600} ${l.size}px ${ONEST}`;
    g.letterSpacing = `${l.tracking ?? 0}px`;
    g.fillStyle = ink(l.color, theme);
    g.textAlign = opts.align === "center" ? "center" : "left";
    g.fillText(l.text, x0, y);
    y += l.size * 1.12 + (l.gap ?? 0);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return { texture, aspect: c.width / c.height };
}

/** Надпись-текстура, нарисованная после загрузки шрифта. */
export function useLabel(lines: readonly TextLine[], opts: Parameters<typeof drawLabel>[1] = {}) {
  const theme = useTheme();
  const key = JSON.stringify([lines, opts, theme.light]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => drawLabel(lines, opts, theme), [key]);
}

/** Линейные иконки направлений, бирюзовым штрихом. */
function drawIcon(g: CanvasRenderingContext2D, kind: IconKind, x: number, y: number, s: number, color: string) {
  g.save();
  g.translate(x, y);
  g.scale(s / 100, s / 100);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 4.5;
  g.lineCap = "round";
  g.lineJoin = "round";
  const rr = (x0: number, y0: number, w: number, h: number, r: number) => {
    g.beginPath();
    g.roundRect(x0, y0, w, h, r);
    g.stroke();
  };
  const line = (...p: number[]) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  };
  const dot = (cx: number, cy: number, r: number) => {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  };
  switch (kind) {
    case "ledger":
      rr(14, 12, 72, 76, 8);
      line(14, 32, 86, 32);
      line(14, 52, 86, 52);
      line(14, 70, 86, 70);
      line(40, 12, 40, 88);
      break;
    case "web":
      rr(8, 16, 84, 68, 8);
      line(8, 32, 92, 32);
      dot(18, 24, 3);
      dot(28, 24, 3);
      dot(38, 24, 3);
      line(22, 48, 58, 48);
      line(22, 62, 46, 62);
      rr(64, 44, 18, 28, 3);
      break;
    case "ai":
      line(10, 90, 90, 90);
      rr(16, 58, 12, 32, 2);
      rr(38, 42, 12, 48, 2);
      rr(60, 50, 12, 40, 2);
      line(18, 34, 44, 22, 66, 30, 88, 10);
      dot(88, 10, 4.5);
      break;
    case "shield":
      g.beginPath();
      g.moveTo(50, 8);
      g.lineTo(86, 22);
      g.bezierCurveTo(86, 58, 72, 80, 50, 92);
      g.bezierCurveTo(28, 80, 14, 58, 14, 22);
      g.closePath();
      g.stroke();
      line(34, 50, 46, 62, 68, 38);
      break;
    case "rack":
      rr(16, 8, 68, 24, 5);
      rr(16, 38, 68, 24, 5);
      rr(16, 68, 68, 24, 5);
      for (const yy of [20, 50, 80]) {
        dot(28, yy, 3.5);
        line(44, yy, 72, yy);
      }
      break;
    case "box":
      g.beginPath();
      g.moveTo(50, 8);
      g.lineTo(88, 28);
      g.lineTo(88, 72);
      g.lineTo(50, 92);
      g.lineTo(12, 72);
      g.lineTo(12, 28);
      g.closePath();
      g.stroke();
      line(12, 28, 50, 48, 88, 28);
      line(50, 48, 50, 92);
      line(31, 18, 69, 38);
      break;
  }
  g.restore();
}
