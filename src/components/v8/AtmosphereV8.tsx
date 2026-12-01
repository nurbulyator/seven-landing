"use client";

import type { CSSProperties } from "react";

import { useTheme } from "@/components/ThemeToggle";

/**
 * Атмосфера пустот /v8: в пустом углу блока — мягкий бирюзовый свет, который медленно дышит и плывёт;
 * сквозь него идут тонкие линии связи со скруглёнными поворотами и узлом на конце, по ним бегут
 * светящиеся импульсы; край большой орбиты (отсылка к глобусам) медленно поворачивается с огоньком
 * на ней; несколько частиц парят. Всё — позади текста и карточек, к контенту гаснет.
 * В тёмной теме за двумя глобусами (первый экран и «Три страны») атмосферы нет — там свои звёзды.
 */

type Anchor = "tl" | "tr";

type Scene = {
  /** От какого угла блока строится сцена; координаты путей — от этого угла внутрь. */
  anchor: Anchor;
  /** Насколько сцена ниже верхней границы блока, px (у границы слой гаснет). */
  top: number;
  /** Размер сцены, px. */
  w: number;
  h: number;
  /** Линии связи (в координатах сцены) и узлы на их концах. */
  paths: { d: string; end: [number, number]; dur: number; delay: number }[];
  /** Орбита: центр и радиус в координатах сцены. */
  orbit?: { x: number; y: number; r: number; dur: number };
  /** Частицы: точка и период парения, с. */
  dots: [number, number, number][];
};

const SCENES = {
  hero: [{
    top: 70,
    anchor: "tl",
    w: 1040,
    h: 440,
    paths: [
      { d: "M-20 132H236Q276 132 276 172V252Q276 292 316 292H548", end: [548, 292], dur: 7, delay: 0 },
      { d: "M168 -20V44Q168 84 208 84H612Q652 84 652 124V196Q652 236 692 236H860", end: [860, 236], dur: 9, delay: -3 },
      { d: "M-20 368H92Q132 368 132 328V232Q132 192 172 192H212", end: [212, 192], dur: 6, delay: -4.5 },
    ],
    orbit: { x: -60, y: -90, r: 300, dur: 46 },
    dots: [
      [420, 170, 7],
      [760, 120, 9],
      [96, 260, 8],
      [520, 380, 10],
      [930, 330, 7.5],
    ],
  }],
  dirs: [{
    top: 50,
    anchor: "tr",
    w: 760,
    h: 300,
    paths: [
      { d: "M-20 64H196Q236 64 236 104V188Q236 228 276 228H420", end: [420, 228], dur: 7, delay: -1 },
      { d: "M92 -20V20Q92 40 112 40H560", end: [560, 40], dur: 8, delay: -5 },
    ],
    orbit: { x: -40, y: -60, r: 220, dur: 40 },
    dots: [
      [330, 120, 8],
      [140, 250, 7],
      [620, 90, 9.5],
    ],
  },
  // левое поле у заголовка, над галереей
  {
    top: 40,
    anchor: "tl",
    w: 230,
    h: 420,
    paths: [
      { d: "M-20 96H58Q90 96 90 128V298Q90 330 122 330H172", end: [172, 330], dur: 7.5, delay: -2 },
      { d: "M34 -20V36Q34 60 58 60H150", end: [150, 60], dur: 6, delay: -4 },
    ],
    dots: [
      [150, 200, 8],
      [56, 380, 9],
    ],
  }],
  facts: [{
    top: 70,
    anchor: "tr",
    w: 900,
    h: 360,
    paths: [
      { d: "M-20 96H180Q220 96 220 136V236Q220 276 260 276H500", end: [500, 276], dur: 8, delay: 0 },
      { d: "M-20 172H96Q136 172 136 132V66Q136 26 176 26H700", end: [700, 26], dur: 9, delay: -4 },
      { d: "M360 -20V120Q360 160 400 160H620", end: [620, 160], dur: 6.5, delay: -2 },
    ],
    orbit: { x: -70, y: -40, r: 260, dur: 50 },
    dots: [
      [300, 230, 8],
      [560, 90, 7],
      [760, 210, 9],
      [120, 320, 10],
    ],
  }],
  world: [{
    top: 40,
    anchor: "tl",
    w: 1200,
    h: 300,
    paths: [
      { d: "M-20 72H300Q340 72 340 112V164Q340 204 380 204H640", end: [640, 204], dur: 8, delay: -2 },
      { d: "M560 -20V24Q560 64 600 64H980Q1020 64 1020 104V150", end: [1020, 150], dur: 9, delay: -6 },
    ],
    orbit: { x: -40, y: -120, r: 260, dur: 44 },
    dots: [
      [470, 140, 8],
      [820, 200, 7],
      [180, 230, 9],
      [1100, 60, 10],
    ],
  },
  // справа над глобусом
  {
    top: 30,
    anchor: "tr",
    w: 820,
    h: 200,
    paths: [
      { d: "M-20 60H220Q250 60 250 90V120Q250 150 280 150H520", end: [520, 150], dur: 8, delay: -3 },
      { d: "M380 -20V20Q380 40 400 40H700", end: [700, 40], dur: 7, delay: -1 },
    ],
    dots: [
      [160, 110, 8],
      [600, 90, 9],
      [440, 20, 7],
    ],
  }],
} satisfies Record<string, Scene[]>;

type Zone = keyof typeof SCENES;

const KEYFRAMES = `
@keyframes atm-light{0%{transform:translate3d(-4%,-3%,0) scale(.92);opacity:.7}100%{transform:translate3d(8%,10%,0) scale(1.12);opacity:1}}
@keyframes atm-pulse{from{stroke-dashoffset:1}to{stroke-dashoffset:-1}}
@keyframes atm-node{0%,100%{opacity:.4}50%{opacity:.8}}
@keyframes atm-orbit{to{transform:rotate(360deg)}}
@keyframes atm-dot{0%,100%{transform:translateY(0);opacity:.25}50%{transform:translateY(-14px);opacity:.7}}
`;

/** Атмосфера пустоты блока. darkOff — в тёмной теме не показывать (блоки с глобусом). */
export function AtmosphereV8({ zone, darkOff = false }: { zone: Zone; darkOff?: boolean }) {
  const dark = useTheme() === "dark";
  if (dark && darkOff) return null;
  // весь слой гаснет к верхней и нижней границе блока — без резких срезов на стыке секций
  const edges = "linear-gradient(180deg, transparent 0, #000 100px, #000 calc(100% - 100px), transparent 100%)";
  const scenes: Scene[] = SCENES[zone];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ maskImage: edges, WebkitMaskImage: edges }}>
      <style>{KEYFRAMES}</style>
      {scenes.map((s, i) => (
        <SceneView key={i} s={s} dark={dark} />
      ))}
    </div>
  );
}

/** Одна сцена в углу: свет, орбита, линии с импульсами и узлами, частицы. */
function SceneView({ s, dark }: { s: Scene; dark: boolean }) {
  const right = s.anchor === "tr";
  const line = dark ? "#3fd3db" : "#148d97";
  const glow = dark ? "rgba(63,211,219,0.9)" : "rgba(0,187,196,0.85)";
  // сцена от угла: у правого угла — зеркалим, чтобы координаты шли от края внутрь
  const box: CSSProperties = {
    position: "absolute",
    top: s.top,
    [right ? "right" : "left"]: 0,
    width: s.w,
    height: s.h,
    transform: right ? "scaleX(-1)" : undefined,
  };
  const fade = `radial-gradient(${s.w}px ${s.h * 1.15}px at ${right ? "100%" : "0%"} 0%, #000 0%, rgba(0,0,0,0.85) 45%, transparent 100%)`;

  return (
    <>
      {/* свет в углу */}
      <div
        className="absolute motion-reduce:!animate-none"
        style={{
          top: -s.h * 0.15,
          [right ? "right" : "left"]: -s.w * 0.2,
          width: s.w * 1.25,
          height: s.h * 1.9,
          borderRadius: "50%",
          background: dark
            ? "radial-gradient(closest-side, rgba(0,187,196,0.13), rgba(0,187,196,0.04) 45%, transparent)"
            : "radial-gradient(closest-side, rgba(0,187,196,0.1), rgba(0,187,196,0.03) 45%, transparent)",
          animation: "atm-light 16s ease-in-out infinite alternate",
        }}
      />

      <div style={{ ...box, maskImage: fade, WebkitMaskImage: fade }}>
        {/* край орбиты с огоньком */}
        {s.orbit && (
          <div
            className="absolute rounded-full motion-reduce:!animate-none"
            style={{
              left: s.orbit.x - s.orbit.r,
              top: s.orbit.y - s.orbit.r,
              width: s.orbit.r * 2,
              height: s.orbit.r * 2,
              border: `1px solid ${dark ? "rgba(63,211,219,0.18)" : "rgba(20,141,151,0.15)"}`,
              animation: `atm-orbit ${s.orbit.dur}s linear infinite`,
            }}
          >
            <span
              className="absolute rounded-full"
              style={{
                left: "50%",
                bottom: -4,
                width: 8,
                height: 8,
                marginLeft: -4,
                background: dark ? "#7ff0ea" : "#00bbc4",
                boxShadow: `0 0 14px ${glow}`,
              }}
            />
          </div>
        )}

        <svg width={s.w} height={s.h} viewBox={`0 0 ${s.w} ${s.h}`} className="absolute inset-0 overflow-visible" fill="none">
          {s.paths.map((p) => (
            <g key={p.d}>
              {/* сама линия — едва видна */}
              <path d={p.d} stroke={line} strokeOpacity={dark ? 0.2 : 0.15} strokeWidth={1} />
              {/* импульс */}
              <path
                d={p.d}
                pathLength={1}
                stroke={dark ? "#9ff4f6" : "#00bbc4"}
                strokeWidth={2}
                strokeLinecap="round"
                strokeDasharray="0.07 0.93"
                strokeOpacity={0.65}
                className="motion-reduce:hidden"
                style={{ filter: `drop-shadow(0 0 4px ${glow})`, animation: `atm-pulse ${p.dur}s linear ${p.delay}s infinite` }}
              />
              {/* узел на конце */}
              <circle
                cx={p.end[0]}
                cy={p.end[1]}
                r={3.5}
                fill={dark ? "#050708" : "#fbfbfa"}
                stroke={line}
                strokeOpacity={0.45}
                strokeWidth={1.2}
                style={{ animation: `atm-node ${p.dur / 2}s ease-in-out ${p.delay}s infinite` }}
              />
            </g>
          ))}
        </svg>

        {/* частицы */}
        {s.dots.map(([x, y, dur], i) => (
          <span
            key={i}
            className="absolute rounded-full motion-reduce:!animate-none"
            style={{
              left: x,
              top: y,
              width: i % 3 === 0 ? 6 : 4,
              height: i % 3 === 0 ? 6 : 4,
              background: dark ? "#7ff0ea" : "#00bbc4",
              boxShadow: `0 0 10px ${glow}`,
              opacity: 0.7,
              animation: `atm-dot ${dur}s ease-in-out ${-i * 1.3}s infinite`,
            }}
          />
        ))}
      </div>
    </>
  );
}
