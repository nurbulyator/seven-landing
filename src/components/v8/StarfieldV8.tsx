"use client";

import { useEffect, useRef } from "react";

import { useTheme } from "@/components/ThemeToggle";

/**
 * Звёзды за глобусом «Три страны» /v8 — только в тёмной теме. Без рамки: гуще всего вокруг шара,
 * к тексту слева и к верху секции редеют и гаснут, так что края блока не видно. Звёзды тихо мерцают,
 * часть — бирюзовые; шар (тело цвета страницы) закрывает те, что за ним. Рисуем, только пока блок
 * на экране; при «уменьшить движение» — один статичный кадр.
 */

type Star = { x: number; y: number; r: number; a: number; tw: number; ph: number; teal: boolean };

/** Центр шара в долях секции: по X как у глобуса (lg — 76 %, иначе по центру), по Y — у нижнего края. */
const ballCenter = (w: number, h: number) => ({ x: w * (window.matchMedia("(min-width: 1024px)").matches ? 0.76 : 0.5), y: h });

const smooth = (e0: number, e1: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function makeStars(w: number, h: number): Star[] {
  const c = ballCenter(w, h);
  const far = Math.max(Math.hypot(c.x, c.y), Math.hypot(w - c.x, c.y));
  const target = Math.round((w * h) / 2600);
  const stars: Star[] = [];
  // бросаем точки равномерно и оставляем с вероятностью, падающей от шара — плотность без границы
  for (let i = 0; i < target * 3 && stars.length < target; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const d = Math.hypot(x - c.x, y - c.y) / far;
    const keep = (0.12 + 0.88 * Math.pow(1 - Math.min(1, d), 1.6)) * smooth(0, h * 0.22, y);
    if (Math.random() > keep) continue;
    const big = Math.random() < 0.06;
    stars.push({
      x,
      y,
      r: big ? 1.1 + Math.random() * 0.7 : 0.35 + Math.random() * 0.65,
      // яркость тоже гаснет к верху — верхний край секции не читается
      a: (big ? 0.75 : 0.25 + Math.random() * 0.5) * smooth(0, h * 0.3, y),
      tw: 0.4 + Math.random() * 1.4,
      ph: Math.random() * Math.PI * 2,
      teal: Math.random() < 0.3,
    });
  }
  return stars;
}

export function StarfieldV8() {
  const dark = useTheme() === "dark";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!dark) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stars: Star[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = false;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = still ? s.a : s.a * (0.55 + 0.45 * Math.sin(t * 0.001 * s.tw + s.ph));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.teal ? "#7ff0ea" : "#e8fbff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        // у крупных — мягкий ореол
        if (s.r > 1.05) {
          ctx.globalAlpha = a * 0.18;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    const loop = (t: number) => {
      draw(t);
      raf = visible && !still ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = makeStars(w, h);
      draw(performance.now());
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(canvas);

    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [dark]);

  if (!dark) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
