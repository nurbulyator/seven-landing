"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import { SEVEN_PATH, WORDMARK_PATHS } from "@/components/Logo";
import { useTheme } from "@/components/ThemeToggle";
import { StarField } from "@/components/v3/StarField";
import { LOGO_BOX, WORDMARK_SHIFT } from "@/components/v7/tourParticles";
import { REGIONS } from "@/components/v7/WorldV7";
import { productsV4 } from "@/content/v4";
import { tourV7 } from "@/content/v7";
import { clamp01 } from "@/lib/scroll";

/**
 * Первый экран /v8 — короткая сцена (~4 с), играет, когда первый экран на виду:
 * 1) из темноты (в светлой теме — из светлого фона) проявляется глобус из точек и быстро доворачивается
 *    к Казахстану, по границе пробегает свечение, камера подходит — страна целиком, в сетке точек;
 * 2) из Астаны расходится одна волна: по сетке страны бежит светлое кольцо, огоньки 20 областей
 *    вспыхивают, когда до них доходит фронт; та же волна идёт дальше и проявляет логотип Seven Hills
 *    of Kazakhstan (маска-круг из Астаны), по фронту по буквам скользит блик. Логотип при этом
 *    поднимается из Казахстана: из-под черты у северной границы страны выходит знак «7», следом —
 *    надпись. В светлой теме вокруг букв — мягкое свечение цвета фона, чтобы точки глобуса
 *    не лезли в надпись.
 * Как в /v7, Казахстан с логотипом — посередине между концом заголовка и правым краем, логотип над
 * страной; пара опускается ниже, если иначе логотип задел бы плашку продуктов.
 * Плашка справа вверху — продукты: сменяются сами по таймеру (шкала показывает отсчёт), стрелки
 * и отрезки шкалы листают вручную. «Пропустить» — сразу к концу, «Собрать заново» — с начала.
 * Цвета сцены — по теме сайта (светлая и тёмная).
 */

const DEG = Math.PI / 180;
const ease = (t: number) => t * t * (3 - 2 * t);
const smooth = (a: number, b: number, v: number) => ease(clamp01((v - a) / (b - a)));

/** Таймлайн, секунды: глобус и подход камеры, волна из Астаны. */
const TURN = 1.2;
const ZOOM_A = 0.9;
const ZOOM_B = 2.2;
const WAVE = 2.05;
/** За сколько секунд фронт волны доходит до самой дальней области или угла логотипа. */
const WAVE_S = 1.4;
const END = WAVE + WAVE_S + 0.2;
/** Подъём логотипа из-под черты у границы страны: начало, длительность, задержка надписи после знака. */
const RISE = WAVE + 0.15;
const RISE_S = 1.0;
const RISE_WORDS = 0.1;
/** Черта, из-под которой поднимается логотип, — по низу логотипа (SVG логотипа — 287,96 по высоте). */
const RISE_LINE = 296;
/** На сколько логотип ниже черты до подъёма, единицы SVG. */
const RISE_DY = 330;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
/** Смена продукта в плашке, мс. */
const PRODUCT_MS = 5000;

const N = productsV4.items.length;
function toVec(lat: number, lon: number, r = 1) {
  const la = lat * DEG;
  const lo = lon * DEG;
  return new THREE.Vector3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo));
}
const Y = new THREE.Vector3(0, 1, 0);
function frameAt(n: THREE.Vector3) {
  const north = Y.clone().addScaledVector(n, -n.y).normalize();
  const east = new THREE.Vector3().crossVectors(north, n).normalize();
  return { north, east };
}

type Pose = { pos: THREE.Vector3; target: THREE.Vector3; up: THREE.Vector3 };
function lerpPose(a: Pose, b: Pose, t: number, out: Pose) {
  out.pos.lerpVectors(a.pos, b.pos, t);
  out.target.lerpVectors(a.target, b.target, t);
  out.up.lerpVectors(a.up, b.up, t).normalize();
  return out;
}

const rgb = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
/** Цвета сцены по теме: тёмная — как глобус /v7, светлая — как «Три страны» в светлой теме. */
const PALETTE = {
  dark: {
    body: rgb(0.01, 0.024, 0.03),
    rim: rgb(0, 0.62, 0.66),
    rimK: 0.75,
    halo: rgb(0, 0.73, 0.77),
    haloK: 0.55,
    dots: rgb(0.55, 0.66, 0.68),
    dotsA: 0.42,
    kz: rgb(0, 0.8, 0.84),
    grid: rgb(0.35, 0.9, 0.93),
    gridK: 1,
    line: new THREE.Color(0x2fd6de),
    glow: new THREE.Color(0x00bbc4),
    glowA: 0.22,
    hi: rgb(0.85, 1, 1),
    region: rgb(0.3, 0.92, 0.96),
    regionHi: rgb(0.9, 1, 1),
  },
  light: {
    body: rgb(0.995, 0.997, 0.997),
    rim: rgb(0, 0.64, 0.67),
    rimK: 0.3,
    halo: rgb(0, 0.64, 0.67),
    haloK: 0.3,
    dots: rgb(0.32, 0.4, 0.42),
    dotsA: 0.5,
    kz: rgb(0, 0.64, 0.67),
    grid: rgb(0, 0.5, 0.53),
    gridK: 1,
    line: new THREE.Color(0x00a3ab),
    glow: new THREE.Color(0x00bbc4),
    glowA: 0.16,
    hi: rgb(0, 0.42, 0.46),
    region: rgb(0, 0.64, 0.67),
    regionHi: rgb(0, 0.36, 0.4),
  },
} as const;

/** Общие настройки смешивания: цвет в шейдерах уже умножен на альфу. */
const premul = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
} as const;

const dotsVertex = /* glsl */ `
  attribute float aKind;
  uniform float uSize;
  uniform float uMax;
  uniform float uGlow;  // свечение точек Казахстана
  uniform float uAlpha;
  uniform vec3 uBase;
  uniform vec3 uKzCol;
  uniform float uBaseA;
  varying vec3 vColor;
  varying float vA;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec3 n = normalize(wp.xyz);
    float front = smoothstep(0.0, 0.35, dot(n, normalize(cameraPosition - wp.xyz)));
    float kz = aKind == 1.0 ? 1.0 : 0.0;
    vColor = mix(uBase, uKzCol, kz * uGlow);
    // ОАЭ и Чехия (2, 3) в данных засеяны плотнее — здесь они не нужны, иначе светятся пятнами
    vA = front * mix(uBaseA, 1.0, kz * uGlow) * uAlpha * step(aKind, 1.5);
    vec4 mv = viewMatrix * wp;
    gl_PointSize = min(uSize / -mv.z, uMax);
    gl_Position = projectionMatrix * mv;
  }
`;
const dotsFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = vA * smoothstep(0.5, 0.2, d);
    gl_FragColor = vec4(vColor * a, a);
  }
`;

/**
 * Сетка точек по территории Казахстана. По ней бежит волна из Астаны: uWave — центр (пиксели холста,
 * y снизу), радиус фронта и ширина кольца; точки на фронте ярче и крупнее.
 */
const gridVertex = /* glsl */ `
  attribute float aR;
  uniform float uPx;
  uniform float uAlpha;
  uniform float uTime;
  uniform vec3 uFocus;
  uniform vec2 uRes;
  uniform vec4 uWave;   // x, y — центр; z — радиус фронта; w — ширина кольца
  uniform float uWaveOn;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vec2 sp = (gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uRes;
    float crest = exp(-pow((distance(sp, uWave.xy) - uWave.z) / uWave.w, 2.0)) * uWaveOn;
    float near = 1.0 - smoothstep(0.05, 0.4, distance(position, uFocus));
    vA = uAlpha * (0.35 + 0.45 * near) * (0.75 + 0.25 * sin(uTime * 2.0 + aR * 30.0)) * (1.0 + 1.6 * crest);
    gl_PointSize = min(uPx * 0.3 / -mv.z, uPx * 2.5) * (0.8 + 0.4 * aR) * (1.0 + 0.7 * crest);
  }
`;
const gridFragment = /* glsl */ `
  uniform vec3 uCol;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = vA * smoothstep(0.5, 0.1, d);
    gl_FragColor = vec4(uCol * a, a);
  }
`;

/** Граница Казахстана — трубка постоянной толщины на экране, рисуется по длине (uDraw), по ней бежит блик. */
const lineVertex = /* glsl */ `
  uniform float uR;
  uniform float uK;
  varying float vU;
  void main() {
    vU = uv.x;
    vec3 c = position - normal * uR;
    vec4 mvc = modelViewMatrix * vec4(c, 1.0);
    vec3 p = c + normal * uK * -mvc.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const lineFragment = /* glsl */ `
  uniform float uDraw;
  uniform float uAlpha;
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uHi;
  varying float vU;
  void main() {
    if (vU > uDraw) discard;
    float head = smoothstep(uDraw - 0.08, uDraw, vU) * step(uDraw, 0.999);
    float run = pow(max(0.0, sin((vU - uTime * 0.05) * 6.2832 * 2.0)), 24.0);
    vec3 c = mix(uColor, uHi, clamp(head + run * 0.6, 0.0, 1.0));
    float a = uAlpha * (1.0 + head);
    gl_FragColor = vec4(c * a, a);
  }
`;

/**
 * Огоньки 20 областей: каждый загорается в свой момент (aLit — часы сцены в этот момент), со вспышкой
 * и расходящимся кольцом; дальше кольца изредка повторяются.
 */
const regionVertex = /* glsl */ `
  attribute float aLit;
  uniform float uClock;
  uniform float uPx;
  varying float vOn;
  varying float vPh;
  void main() {
    float since = uClock - aLit;
    vOn = clamp(since / 0.35, 0.0, 1.0);
    vPh = max(since, 0.0);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(uPx * 16.0 / -mv.z, uPx * 20.0, uPx * 48.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const regionFragment = /* glsl */ `
  uniform vec3 uCol;
  uniform vec3 uHi;
  varying float vOn;
  varying float vPh;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0 || vOn <= 0.0) discard;
    float core = smoothstep(0.19, 0.13, d);
    float glow = exp(-d * d * 9.0) * 0.5 * (1.0 + 1.5 * exp(-vPh * 2.5));
    float ph = fract(vPh * 0.45);
    float ring = smoothstep(0.06, 0.0, abs(d - ph)) * (1.0 - ph) * 0.8;
    vec3 c = mix(uCol, uHi, core);
    float a = (core + glow + ring) * vOn;
    gl_FragColor = vec4(c * a, a);
  }
`;

const pad = (n: number) => String(n).padStart(2, "0");

export function HeroGlobeV8() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<SVGSVGElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  /** Управление таймлайном из интерфейса — заполняет эффект сцены. */
  const ctl = useRef<{ restart: () => void; skip: () => void } | null>(null);
  const dark = useTheme() === "dark";
  const darkRef = useRef(dark);
  const [product, setProduct] = useState(0);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    darkRef.current = dark;
  }, [dark]);

  // продукты сменяются сами; ручное листание начинает отсчёт заново. Шкала текущего отрезка
  // заполняется за то же время
  useEffect(() => {
    const id = window.setTimeout(() => setProduct((p) => (p + 1) % N), PRODUCT_MS);
    const anim = fillRef.current?.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
      duration: PRODUCT_MS,
      easing: "linear",
      fill: "forwards",
    });
    return () => {
      window.clearTimeout(id);
      anim?.cancel();
    };
  }, [product]);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true });
    } catch {
      return;
    }
    renderer.setClearColor(0x000000, 0);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 30);
    const globe = new THREE.Group();
    scene.add(globe);

    // тело Земли закрывает обратную сторону; по краю — атмосфера
    const bodyMat = new THREE.ShaderMaterial({
      transparent: true,
      // цвет уже умножен на альфу — иначе светлый шар при проявлении на миг сереет
      premultipliedAlpha: true,
      uniforms: { uAlpha: { value: 0 }, uBody: { value: new THREE.Color() }, uRim: { value: new THREE.Color() }, uRimK: { value: 0 } },
      vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uAlpha; uniform vec3 uBody; uniform vec3 uRim; uniform float uRimK; varying vec3 vN; void main(){ float rim = pow(1.0 - max(vN.z, 0.0), 6.0); gl_FragColor = vec4(mix(uBody, uRim, rim * uRimK) * uAlpha, uAlpha); }`,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.995, 96, 96), bodyMat);
    body.renderOrder = -1;
    globe.add(body);
    const haloMat = new THREE.ShaderMaterial({
      ...premul,
      side: THREE.BackSide,
      uniforms: { uAlpha: { value: 0 }, uCol: { value: new THREE.Color() }, uK: { value: 0 } },
      vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uAlpha; uniform vec3 uCol; uniform float uK; varying vec3 vN; void main(){ float i = pow(smoothstep(0.0, 0.55, abs(vN.z)), 2.0) * uK * uAlpha; gl_FragColor = vec4(uCol * i, i); }`,
    });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.18, 64, 64), haloMat);
    scene.add(halo);

    const dotsMat = new THREE.ShaderMaterial({
      ...premul,
      vertexShader: dotsVertex,
      fragmentShader: dotsFragment,
      uniforms: {
        uSize: { value: 9 },
        uMax: { value: 6 },
        uGlow: { value: 0 },
        uAlpha: { value: 0 },
        uBase: { value: new THREE.Color() },
        uKzCol: { value: new THREE.Color() },
        uBaseA: { value: 0.42 },
      },
    });
    const gridMat = new THREE.ShaderMaterial({
      ...premul,
      vertexShader: gridVertex,
      fragmentShader: gridFragment,
      uniforms: {
        uPx: { value: 2 },
        uAlpha: { value: 0 },
        uTime: { value: 0 },
        uFocus: { value: new THREE.Vector3() },
        uCol: { value: new THREE.Color() },
        uRes: { value: new THREE.Vector2(1, 1) },
        uWave: { value: new THREE.Vector4(0, 0, -1e4, 30) },
        uWaveOn: { value: 0 },
      },
    });
    const lineMat = (r: number) =>
      new THREE.ShaderMaterial({
        ...premul,
        vertexShader: lineVertex,
        fragmentShader: lineFragment,
        uniforms: {
          uR: { value: r },
          uK: { value: 0.001 },
          uDraw: { value: 0 },
          uAlpha: { value: 1 },
          uTime: { value: 0 },
          uColor: { value: new THREE.Color() },
          uHi: { value: new THREE.Color() },
        },
      });
    const coreMat = lineMat(0.002);
    const glowMat = lineMat(0.006);
    let glowBase = 0.22;

    // огоньки областей (в координатах глобуса); aLit — когда загорелся (NOT_LIT — ещё нет):
    // когда до огонька на экране доходит фронт волны из Астаны (REGIONS[0])
    const NOT_LIT = 1e5;
    const regionAt = REGIONS.map(([la, lo]) => toVec(la, lo, 1.006));
    /** Где огоньки на экране (пиксели холста, y сверху) — считается каждый кадр. */
    const regionPx = regionAt.map(() => new THREE.Vector2());
    const regGeo = new THREE.BufferGeometry();
    regGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(regionAt.flatMap((v) => [v.x, v.y, v.z])), 3));
    const litAttr = new THREE.BufferAttribute(new Float32Array(regionAt.length).fill(NOT_LIT), 1);
    regGeo.setAttribute("aLit", litAttr);
    const lit = litAttr.array as Float32Array;
    const regMat = new THREE.ShaderMaterial({
      ...premul,
      vertexShader: regionVertex,
      fragmentShader: regionFragment,
      uniforms: {
        uClock: { value: 0 },
        uPx: { value: 2 },
        uCol: { value: new THREE.Color() },
        uHi: { value: new THREE.Color() },
      },
    });
    const regs = new THREE.Points(regGeo, regMat);
    regs.renderOrder = 4;
    regs.frustumCulled = false;
    globe.add(regs);

    let kzWest: THREE.Vector3 | null = null;
    let kzEast: THREE.Vector3 | null = null;
    let kzNorth: THREE.Vector3 | null = null;
    let kzSouth: THREE.Vector3 | null = null;
    let westLon = 180;
    let eastLon = -180;
    let northLat = -90;
    let southLat = 90;
    const title = root.parentElement?.querySelector("h1") ?? null;
    /** Надзаголовок первого экрана: на телефоне Казахстан с логотипом должны уместиться выше него. */
    const eyebrow = title?.previousElementSibling ?? null;
    const titleRange = document.createRange();
    const abort = new AbortController();
    fetch("/v2/globe.json", { signal: abort.signal })
      .then((r) => r.json() as Promise<{ points: number[]; outlines: Record<string, number[][]> }>)
      .then(({ points: data, outlines }) => {
        const n = data.length / 3;
        const pos = new Float32Array(n * 3);
        const kind = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const v = toVec(data[i * 3], data[i * 3 + 1], 1.002);
          pos.set([v.x, v.y, v.z], i * 3);
          kind[i] = data[i * 3 + 2];
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
        globe.add(new THREE.Points(g, dotsMat));

        // граница Казахстана (контур "1") и сетка точек внутри неё
        const ring = outlines["1"]?.[0];
        if (!ring) return;
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i < ring.length; i += 2) pts.push(toVec(ring[i], ring[i + 1], 1.004));
        // крайние точки страны — по ним Казахстан встаёт в кадр
        pts.forEach((v, i) => {
          if (ring[i * 2 + 1] < westLon) [westLon, kzWest] = [ring[i * 2 + 1], v];
          if (ring[i * 2 + 1] > eastLon) [eastLon, kzEast] = [ring[i * 2 + 1], v];
          if (ring[i * 2] > northLat) [northLat, kzNorth] = [ring[i * 2], v];
          if (ring[i * 2] < southLat) [southLat, kzSouth] = [ring[i * 2], v];
        });
        const path = new THREE.CatmullRomCurve3(pts, true);
        globe.add(new THREE.Mesh(new THREE.TubeGeometry(path, 2400, 0.006, 5, true), glowMat));
        globe.add(new THREE.Mesh(new THREE.TubeGeometry(path, 2400, 0.002, 5, true), coreMat));
        const poly: [number, number][] = [];
        for (let i = 0; i < ring.length; i += 2) poly.push([ring[i], ring[i + 1]]);
        const inside = (lat: number, lon: number) => {
          let ins = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const [ai, oi] = poly[i];
            const [aj, oj] = poly[j];
            if (ai > lat !== aj > lat && lon < ((oj - oi) * (lat - ai)) / (aj - ai) + oi) ins = !ins;
          }
          return ins;
        };
        const grid: number[] = [];
        const gr: number[] = [];
        const STEP_DEG = 0.32;
        for (let lat = 40.4; lat < 55.6; lat += STEP_DEG) {
          const dl = STEP_DEG / Math.cos(lat * DEG);
          for (let lon = 46.4; lon < 87.5; lon += dl) {
            if (!inside(lat, lon)) continue;
            const v = toVec(lat, lon, 1.003);
            grid.push(v.x, v.y, v.z);
            gr.push(Math.random());
          }
        }
        const gg = new THREE.BufferGeometry();
        gg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(grid), 3));
        gg.setAttribute("aR", new THREE.BufferAttribute(new Float32Array(gr), 1));
        globe.add(new THREE.Points(gg, gridMat));
      })
      .catch(() => {});

    const kz = toVec(48.4, 67.6);
    const kzFrame = frameAt(kz);
    const orbit: Pose = { pos: kz.clone().multiplyScalar(3.5), target: new THREE.Vector3(0, 0, 0), up: Y.clone() };
    const finale: Pose = {
      // крупный Казахстан, логотип над ним; камера доводится в layout — страна встаёт
      // посередине между концом заголовка и правым краем, под логотипом
      pos: kz.clone().multiplyScalar(1.95).addScaledVector(kzFrame.north, -0.3),
      target: kz.clone().addScaledVector(kzFrame.north, 0.1),
      up: kzFrame.north.clone().addScaledVector(kz, 0.4).normalize(),
    };

    let applied: boolean | null = null;
    const applyPalette = (isDark: boolean) => {
      applied = isDark;
      const p = PALETTE[isDark ? "dark" : "light"];
      bodyMat.uniforms.uBody.value.copy(p.body);
      bodyMat.uniforms.uRim.value.copy(p.rim);
      bodyMat.uniforms.uRimK.value = p.rimK;
      haloMat.uniforms.uCol.value.copy(p.halo);
      haloMat.uniforms.uK.value = p.haloK;
      dotsMat.uniforms.uBase.value.copy(p.dots);
      dotsMat.uniforms.uKzCol.value.copy(p.kz);
      dotsMat.uniforms.uBaseA.value = p.dotsA;
      gridMat.uniforms.uCol.value.copy(p.grid).multiplyScalar(p.gridK);
      coreMat.uniforms.uColor.value.copy(p.line);
      glowMat.uniforms.uColor.value.copy(p.glow);
      coreMat.uniforms.uHi.value.copy(p.hi);
      glowMat.uniforms.uHi.value.copy(p.hi);
      glowBase = p.glowA;
      regMat.uniforms.uCol.value.copy(p.region);
      regMat.uniforms.uHi.value.copy(p.regionHi);
    };

    let W = 1;
    let H = 1;
    let wide = true;
    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      wide = camera.aspect > 1.1;
      // на широком экране сцена смещена вправо и вверх — внизу слева надписи первого экрана
      if (wide) camera.setViewOffset(W, H, -W * 0.2, H * 0.07, W, H);
      // на телефоне текст внизу — сцена выше, между плашкой и текстом
      else camera.setViewOffset(W, H, 0, H * 0.15, W, H);
      camera.updateProjectionMatrix();
      dotsMat.uniforms.uSize.value = 9 * dpr * Math.min(1.4, Math.max(0.8, H / 900));
      dotsMat.uniforms.uMax.value = 5 * dpr;
      (gridMat.uniforms.uRes.value as THREE.Vector2).set(W, H);
      const px = Math.max(1.4 * dpr, H * dpr * 0.0024);
      regMat.uniforms.uPx.value = px;
      gridMat.uniforms.uPx.value = px * 1.5;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // таймлайн: t идёт, пока блок на экране; clock — часы огоньков (идут и после конца таймлайна)
    let t = 0;
    let clock = 0;
    let started = false;
    let visible = false;
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && !started) {
          started = true;
          // без анимации — сразу конечный кадр
          if (reduce) t = END;
        }
      },
      { threshold: 0.35 },
    );
    io.observe(root);
    ctl.current = {
      restart: () => {
        started = true;
        t = reduce ? END : 0;
        clock = 0;
        lit.fill(NOT_LIT);
        litAttr.needsUpdate = true;
      },
      skip: () => {
        started = true;
        t = END;
      },
    };

    const pose: Pose = { pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3() };
    const aTmp = new THREE.Vector3();
    const bTmp = new THREE.Vector3();
    const cTmp = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    let shownEnded = false;
    let raf = 0;
    let prev = performance.now();
    const t0 = prev;

    /** Точка мира → координаты NDC (cTmp переиспользуется — читать сразу). */
    const ndc = (v: THREE.Vector3) => cTmp.copy(v).project(camera);
    /**
     * Логотип над Казахстаном, как в /v7 (широкий экран — посередине между концом заголовка
     * и правым краем, телефон — по центру над надписями), но не выше низа плашки продуктов.
     * Камера отъезжает, пока страна не влезет под логотип, и сдвигается так, чтобы её верх встал
     * под логотипом. w — доля подхода камеры (доводится плавно, вместе с подходом).
     */
    const layout = (w: number, svg: SVGSVGElement) => {
      if (!kzWest || !kzEast || !kzNorth || !kzSouth) return;
      const cr = canvas.getBoundingClientRect();
      let cx = cr.width / 2;
      let room = cr.width;
      let bottom = (eyebrow ? eyebrow.getBoundingClientRect().top - cr.top : cr.height * 0.6) - 12;
      if (wide && title) {
        // конец заголовка — по самому тексту строк (у блочных строк рамка во всю ширину)
        let right = cr.left;
        title.querySelectorAll("span").forEach((line) => {
          if (!line.firstChild) return;
          titleRange.selectNodeContents(line.firstChild);
          right = Math.max(right, titleRange.getBoundingClientRect().right);
        });
        cx = (right - cr.left + cr.width) / 2;
        room = cr.width - (right - cr.left);
        // снизу — кнопка «Пропустить»
        bottom = cr.height - 96;
      }
      const logoW = wide ? Math.min(34 * 16, 0.36 * cr.width, room * 0.8) : Math.min(0.62 * cr.width, 22 * 16);
      const logoH = (logoW * LOGO_BOX.h) / LOGO_BOX.w;
      const panel = panelRef.current?.getBoundingClientRect();
      const logoTop = Math.max(cr.height * (wide ? 0.21 : 0.16), panel ? panel.bottom - cr.top + 8 : 0);
      const kzTop = logoTop + logoH * 0.95;
      const availW = room * (wide ? 0.84 : 0.9);
      const availH = Math.max(60, bottom - kzTop);

      camera.getWorldDirection(fwd);
      const halfH = Math.tan((camera.fov * DEG) / 2);
      const halfW = halfH * camera.aspect;
      let depth = aTmp.copy(kzWest).add(kzEast).multiplyScalar(0.5).sub(camera.position).dot(fwd);
      const wNow = ((ndc(kzEast).x - ndc(kzWest).x) / 2) * cr.width;
      const hNow = ((ndc(kzNorth).y - ndc(kzSouth).y) / 2) * cr.height;
      // не влезает — камера отъезжает, пока страна не займёт свободное место
      const dolly = Math.max(0, depth * (Math.max(wNow / availW, hNow / availH) - 1));
      camera.position.addScaledVector(fwd, -dolly * w);
      camera.updateMatrixWorld();
      depth += dolly * w;
      const mid = (ndc(kzWest).x + ndc(kzEast).x) / 2;
      camera.position.addScaledVector(bTmp.setFromMatrixColumn(camera.matrixWorld, 0), (mid - ((cx / cr.width) * 2 - 1)) * halfW * depth * w);
      camera.updateMatrixWorld();
      const top = ndc(kzNorth).y;
      camera.position.addScaledVector(bTmp.setFromMatrixColumn(camera.matrixWorld, 1), (top - (1 - (2 * kzTop) / cr.height)) * halfH * depth * w);
      camera.updateMatrixWorld();
      svg.style.left = `${cx}px`;
      svg.style.top = `${logoTop}px`;
      svg.style.width = `${logoW}px`;
    };

    // маска логотипа: круг из Астаны (проявление) и узкое кольцо по фронту (блик)
    const svgEl = logoRef.current;
    const reveal = svgEl?.querySelector<SVGRadialGradientElement>("#v8-wave") ?? null;
    const glint = svgEl?.querySelector<SVGRadialGradientElement>("#v8-glint") ?? null;
    const revealStops = reveal ? Array.from(reveal.querySelectorAll("stop")) : [];
    const glintStops = glint ? Array.from(glint.querySelectorAll("stop")) : [];
    const riseSign = svgEl ? Array.from(svgEl.querySelectorAll<SVGGElement>("[data-rise='sign']")) : [];
    const riseWords = svgEl ? Array.from(svgEl.querySelectorAll<SVGGElement>("[data-rise='words']")) : [];
    const center = new THREE.Vector2();
    /**
     * Волна из Астаны: центр — Астана на экране, фронт доходит до самой дальней области или угла
     * логотипа за WAVE_S. Огоньки загораются на фронте; логотип виден внутри круга, по фронту — блик.
     */
    const wave = (svg: SVGSVGElement) => {
      const cr = canvas.getBoundingClientRect();
      const a = ndc(aTmp.copy(regionAt[0]).applyMatrix4(globe.matrixWorld));
      center.set((a.x * 0.5 + 0.5) * W, (0.5 - a.y * 0.5) * H);
      let maxD = 0;
      regionAt.forEach((v, i) => {
        const p = ndc(aTmp.copy(v).applyMatrix4(globe.matrixWorld));
        regionPx[i].set((p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H);
        maxD = Math.max(maxD, regionPx[i].distanceTo(center));
      });
      const lr = svg.getBoundingClientRect();
      const lx = lr.left - cr.left;
      const ly = lr.top - cr.top;
      for (const [x, y] of [
        [lx, ly],
        [lx + lr.width, ly],
        [lx, ly + lr.height],
        [lx + lr.width, ly + lr.height],
      ]) {
        maxD = Math.max(maxD, Math.hypot(x - center.x, y - center.y));
      }
      const band = Math.max(24, maxD * 0.07);
      const r = (maxD + band) * clamp01((t - WAVE) / WAVE_S) - (t < WAVE ? band : 0);
      const on = t >= WAVE ? 1 - smooth(0.85, 1, (t - WAVE) / WAVE_S) : 0;
      (gridMat.uniforms.uWave.value as THREE.Vector4).set(center.x, H - center.y, r, band * 0.6);
      gridMat.uniforms.uWaveOn.value = on;

      // огоньки — на фронте
      let changed = false;
      for (let i = 0; i < lit.length; i++) {
        if (lit[i] !== NOT_LIT || t < WAVE || regionPx[i].distanceTo(center) > r) continue;
        // после «Пропустить» — сразу горят, без вспышки
        lit[i] = t >= END ? clock - 1 : clock;
        changed = true;
      }
      if (changed) litAttr.needsUpdate = true;

      // маска логотипа — в единицах SVG
      const k = LOGO_BOX.w / lr.width;
      const cx = LOGO_BOX.x + (center.x - lx) * k;
      const cy = LOGO_BOX.y + (center.y - ly) * k;
      const R = Math.max(1, r * k);
      const B = band * k;
      for (const g of [reveal, glint]) {
        g?.setAttribute("cx", String(cx));
        g?.setAttribute("cy", String(cy));
        g?.setAttribute("r", String(R));
      }
      // проявление: внутри круга — видно, к фронту — мягко гаснет
      revealStops[1]?.setAttribute("offset", String(clamp01((R - B) / R)));
      // блик: узкое кольцо чуть внутри фронта
      glintStops[1]?.setAttribute("offset", String(clamp01((R - B * 1.6) / R)));
      glintStops[2]?.setAttribute("offset", String(clamp01((R - B * 0.7) / R)));
      glintStops[3]?.setAttribute("offset", String(clamp01((R - B * 0.1) / R)));
      svg.style.setProperty("--glint", String(on));

      // подъём из-под черты у границы страны: знак, следом надпись
      const lift = (start: number) => RISE_DY * (1 - easeOut(clamp01((t - start) / RISE_S)));
      riseSign.forEach((g) => g.setAttribute("transform", `translate(0 ${lift(RISE)})`));
      riseWords.forEach((g) => g.setAttribute("transform", `translate(0 ${lift(RISE + RISE_WORDS)})`));
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (!visible || document.hidden) return;
      if (applied !== darkRef.current) applyPalette(darkRef.current);
      if (started && t < END) t = Math.min(END, t + dt);
      if (started && !reduce) clock += dt;
      const time = reduce ? 0 : (now - t0) / 1000;

      // 1. глобус проявляется и быстро доворачивается, по границе пробегает свечение
      const appear = smooth(0.05, 0.7, t);
      globe.rotation.y = 1.3 * (1 - ease(clamp01(t / TURN)));
      const zoom = smooth(ZOOM_A, ZOOM_B, t);
      bodyMat.uniforms.uAlpha.value = appear;
      haloMat.uniforms.uAlpha.value = appear;
      dotsMat.uniforms.uAlpha.value = appear;
      dotsMat.uniforms.uGlow.value = smooth(0.6, 1.3, t);
      const draw = smooth(0.4, 1.3, t);
      const linePx = 1.1 + 0.6 * zoom;
      const k = (2 * Math.tan((camera.fov * DEG) / 2)) / H;
      for (const m of [coreMat, glowMat]) {
        m.uniforms.uDraw.value = draw;
        m.uniforms.uTime.value = time;
        m.uniforms.uK.value = k * (m === coreMat ? linePx : linePx * 4);
        m.uniforms.uAlpha.value = (m === coreMat ? 1 : glowBase) * appear;
      }
      gridMat.uniforms.uAlpha.value = smooth(1.4, 2.2, t);
      gridMat.uniforms.uTime.value = time;

      // 2. камера: орбита → Казахстан целиком, логотип над ним (место доводит layout)
      lerpPose(orbit, finale, zoom, pose);
      // на вертикальном экране отходим дальше, чтобы Казахстан помещался
      const fit = wide ? 1 : Math.max(1, 0.9 / camera.aspect);
      camera.position.copy(pose.pos).sub(pose.target).multiplyScalar(fit).add(pose.target);
      camera.up.copy(pose.up);
      camera.lookAt(pose.target);
      camera.updateMatrixWorld();
      const svg = logoRef.current;
      if (svg && zoom > 0) layout(zoom, svg);
      else if (svg && svg.style.left) {
        svg.style.left = "";
        svg.style.top = "";
        svg.style.width = "";
      }
      halo.position.copy(globe.position);
      gridMat.uniforms.uFocus.value.copy(pose.target);

      // 3. волна из Астаны: кольцо по сетке, огоньки, проявление логотипа
      if (svg) wave(svg);
      regMat.uniforms.uClock.value = clock;

      const isEnd = t >= END;
      if (isEnd !== shownEnded) {
        shownEnded = isEnd;
        setEnded(isEnd);
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      abort.abort();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      ctl.current = null;
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  const item = productsV4.items[product];
  const [frame, inner] = SEVEN_PATH.split(/(?=M58\.64)/);
  /** Знак и надпись логотипа без заливки — цвет задаёт <use> (свой у логотипа и у блика). */
  const sign = (
    <>
      <path d={frame} />
      <path d={inner} />
    </>
  );
  const words = (
    <g transform={`translate(0 ${WORDMARK_SHIFT})`}>
      {WORDMARK_PATHS.map((d) => (
        <path key={d.slice(0, 24)} d={d} />
      ))}
    </g>
  );

  return (
    <div
      ref={rootRef}
      className="absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_40%,#ffffff_0%,#edf1f1_65%)] text-fg dark:bg-[#030506] dark:bg-none"
    >
      {dark && <StarField />}
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      {/* подложка под надписями первого экрана (они внизу слева) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(237,241,241,0.92)_0%,rgba(237,241,241,0.55)_38%,transparent_62%)] lg:bg-[linear-gradient(20deg,rgba(237,241,241,0.92)_0%,rgba(237,241,241,0.5)_35%,transparent_58%)] dark:bg-[linear-gradient(0deg,rgba(3,5,6,0.9)_0%,rgba(3,5,6,0.55)_38%,transparent_62%)] dark:lg:bg-[linear-gradient(20deg,rgba(3,5,6,0.9)_0%,rgba(3,5,6,0.5)_35%,transparent_58%)]"
      />

      {/* логотип над Казахстаном: место задаёт layout, проявляет волна (маска-круг из Астаны) */}
      <svg
        ref={logoRef}
        viewBox={`${LOGO_BOX.x} ${LOGO_BOX.y} ${LOGO_BOX.w} ${LOGO_BOX.h}`}
        aria-hidden
        // в светлой теме — мягкое свечение цвета фона по контуру букв: точки глобуса не лезут в надпись
        style={dark ? undefined : { filter: "drop-shadow(0 0 5px #f7f9f9) drop-shadow(0 0 12px #f7f9f9) drop-shadow(0 0 22px #f7f9f9)" }}
        className="pointer-events-none absolute top-[16%] left-1/2 w-[min(72vw,26rem)] -translate-x-1/2 lg:top-[21%] lg:left-[73%] lg:w-[min(36vw,34rem)]"
      >
        <defs>
          <radialGradient id="v8-wave" gradientUnits="userSpaceOnUse" cx={0} cy={0} r={1}>
            <stop offset={0} stopColor="#fff" />
            <stop offset={0} stopColor="#fff" />
            <stop offset={1} stopColor="#000" />
          </radialGradient>
          <radialGradient id="v8-glint" gradientUnits="userSpaceOnUse" cx={0} cy={0} r={1}>
            <stop offset={0} stopColor="#000" />
            <stop offset={0} stopColor="#000" />
            <stop offset={0} stopColor="#fff" />
            <stop offset={0} stopColor="#000" />
          </radialGradient>
          <mask id="v8-logo-reveal" maskUnits="userSpaceOnUse" x={LOGO_BOX.x} y={LOGO_BOX.y} width={LOGO_BOX.w} height={LOGO_BOX.h}>
            <rect x={LOGO_BOX.x} y={LOGO_BOX.y} width={LOGO_BOX.w} height={LOGO_BOX.h} fill="url(#v8-wave)" />
          </mask>
          <clipPath id="v8-logo-rise">
            <rect x={LOGO_BOX.x} y={LOGO_BOX.y} width={LOGO_BOX.w} height={RISE_LINE - LOGO_BOX.y} />
          </clipPath>
          <mask id="v8-logo-glint" maskUnits="userSpaceOnUse" x={LOGO_BOX.x} y={LOGO_BOX.y} width={LOGO_BOX.w} height={LOGO_BOX.h}>
            <rect x={LOGO_BOX.x} y={LOGO_BOX.y} width={LOGO_BOX.w} height={LOGO_BOX.h} fill="url(#v8-glint)" />
          </mask>
        </defs>
        <g clipPath="url(#v8-logo-rise)">
          <g mask="url(#v8-logo-reveal)">
            <g data-rise="sign" transform={`translate(0 ${RISE_DY})`} fill="#00bbc4">
              {sign}
            </g>
            <g data-rise="words" transform={`translate(0 ${RISE_DY})`} fill="var(--logo-ink)">
              {words}
            </g>
          </g>
          {/* блик на фронте волны */}
          <g mask="url(#v8-logo-glint)" fill={dark ? "#e6fdfe" : "#00bbc4"} style={{ opacity: "var(--glint, 0)" }}>
            <g data-rise="sign" transform={`translate(0 ${RISE_DY})`}>
              {sign}
            </g>
            <g data-rise="words" transform={`translate(0 ${RISE_DY})`}>
              {words}
            </g>
          </g>
        </g>
      </svg>

      {/* продукты: сменяются по таймеру, стрелки и отрезки шкалы — листать */}
      <div ref={panelRef} className="absolute top-[4.25rem] right-5 z-20 w-[min(21rem,calc(100%-2.5rem))] text-right sm:right-10 lg:top-[5rem] lg:right-14">
        <p className="text-[0.78rem] font-medium tracking-[0.16em] text-fg/40 tabular-nums">
          <span className="text-accent-ink dark:text-[#7fe3e8]">{pad(product + 1)}</span> / {pad(N)}
        </p>
        <div key={product} className="animate-[tour-card-in_0.6s_ease-out]" aria-live="polite">
          <h3 className="mt-2 text-[clamp(1.6rem,2.3vw,2.3rem)] leading-[1.05] font-semibold tracking-[-0.03em]">{item.name}</h3>
          <p className="mt-2 ml-auto min-h-[4.2em] max-w-[19rem] text-[0.95rem] leading-snug text-fg/55">{item.text}</p>
        </div>
        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            aria-label={tourV7.prev}
            onClick={() => setProduct((p) => (p - 1 + N) % N)}
            className="grid size-6 cursor-pointer place-items-center text-[1.1rem] leading-none text-fg/45 transition-colors hover:text-fg"
          >
            ‹
          </button>
          <div className="flex w-[9.5rem] gap-1">
            {productsV4.items.map((p, i) => (
              <button
                key={p.name}
                type="button"
                aria-label={p.name}
                aria-current={i === product}
                onClick={() => setProduct(i)}
                className="group/seg relative h-4 flex-1 cursor-pointer"
              >
                <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 overflow-hidden rounded-full bg-fg/15 transition-colors group-hover/seg:bg-fg/35">
                  {i < product && <span className="absolute inset-0 bg-fg/50" />}
                  {i === product && (
                    <span ref={fillRef} className="absolute inset-0 origin-left scale-x-0 bg-accent-ink dark:bg-[#7fe3e8]" />
                  )}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={tourV7.next}
            onClick={() => setProduct((p) => (p + 1) % N)}
            className="grid size-6 cursor-pointer place-items-center text-[1.1rem] leading-none text-fg/45 transition-colors hover:text-fg"
          >
            ›
          </button>
        </div>
      </div>

      {/* низ справа: пропустить / собрать заново */}
      <button
        type="button"
        onClick={() => (ended ? ctl.current?.restart() : ctl.current?.skip())}
        className="absolute right-6 bottom-6 z-20 cursor-pointer rounded-full border border-fg/20 px-4 py-2 text-[0.85rem] whitespace-nowrap text-fg/85 transition-colors hover:border-accent hover:text-fg sm:right-10 sm:bottom-8 max-lg:hidden"
      >
        {ended ? tourV7.replay : tourV7.skip}
      </button>

      <ul className="sr-only">
        {productsV4.items.map((p) => (
          <li key={p.name}>
            {p.name} — {p.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
