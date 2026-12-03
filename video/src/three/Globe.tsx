import { type ReactNode, useMemo } from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";

import globeJson from "../lib/globe.json";
import { lightBlend, useTheme } from "../lib/theme";
import { PolylineCurve3, tube } from "./Polyline";

export const DEG = Math.PI / 180;

/** Широта/долгота → точка на сфере (как в глобусе лендинга). */
export function toVec(lat: number, lon: number, r = 1) {
  const la = lat * DEG;
  const lo = lon * DEG;
  return new THREE.Vector3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo));
}

/** Повороты шара, при которых точка (lat, lon) смотрит в камеру (+Z). */
export function facing(lat: number, lon: number) {
  return { x: lat * DEG, y: -lon * DEG - Math.PI / 2 };
}

type GlobeData = { points: number[]; outlines: Record<string, number[][]> };
/** Точки суши и границы трёх стран — те же данные, что у глобуса лендинга (public/v2/globe.json). */
const data = globeJson as unknown as GlobeData;

const dotsVert = /* glsl */ `
  attribute float aKind;
  uniform float uSize;
  uniform vec3 uGlow;
  uniform vec3 uOrigin;
  uniform float uWave;
  uniform float uOpacity;
  uniform vec3 uBase;
  uniform vec3 uKz;
  uniform vec3 uCrest;
  uniform float uBaseAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec3 n = normalize(wp.xyz - (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
    float facing = dot(n, normalize(cameraPosition - wp.xyz));
    float g = aKind > 2.5 ? uGlow.z : aKind > 1.5 ? uGlow.y : aKind > 0.5 ? uGlow.x : 0.0;
    float ang = acos(clamp(dot(normalize(position), uOrigin), -1.0, 1.0));
    float dw = (ang - uWave) / 0.03;
    float crest = uWave > 0.0 ? exp(-dw * dw) * smoothstep(0.75, 0.5, ang) : 0.0;
    float inside = uWave > 0.0 ? smoothstep(uWave + 0.02, uWave - 0.06, ang) : 0.0;
    float isKz = step(0.5, aKind) * step(aKind, 1.5);
    vColor = mix(mix(uBase, uKz * (1.0 + 0.3 * inside * isKz), g), uCrest, clamp(crest * isKz * 0.85, 0.0, 1.0));
    vAlpha = (uBaseAlpha + (1.0 - uBaseAlpha) * g + 0.6 * crest * isKz) * smoothstep(-0.1, 0.3, facing) * uOpacity;
    // у стран сетка точек гуще, чем у остальной суши (шаг 0,42° / 0,11° / 0,14° против 0,85°)
    float dens = aKind > 2.5 ? 0.17 : aKind > 1.5 ? 0.14 : aKind > 0.5 ? 0.5 : 1.0;
    vAlpha *= aKind > 0.5 ? mix(0.45, 1.0, g) * (aKind > 1.5 ? 0.6 : 1.0) : 1.0;
    vec4 mv = viewMatrix * wp;
    gl_PointSize = max(1.5, uSize * dens * (1.0 + g * 0.25 + crest * isKz * 0.9) / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const dotsFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.32, d) * vAlpha;
    gl_FragColor = vec4(vColor * a, a);
  }
`;
const fresnelVert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export type GlobeProps = {
  rotation: [number, number];
  /** подсветка стран: Казахстан, ОАЭ, Чехия */
  glow?: [number, number, number];
  /** прорисовка границ: Казахстан, ОАЭ, Чехия */
  outline?: [number, number, number];
  /** волна от uOrigin, угол в радианах (0 — нет волны) */
  wave?: number;
  origin?: THREE.Vector3;
  opacity?: number;
  dotSize?: number;
  position?: THREE.Vector3Tuple;
  scale?: number;
  children?: ReactNode;
};

/** Глобус из точек: суша по данным лендинга (public/globe.json), атмосфера, границы трёх стран. */
export const Globe: React.FC<GlobeProps> = ({
  rotation,
  glow = [1, 0, 0],
  outline = [0, 0, 0],
  wave = 0,
  origin,
  opacity = 1,
  dotSize = 26,
  position = [0, 0, 0],
  scale = 1,
  children,
}) => {
  const { height } = useVideoConfig();
  const built = useMemo(() => {
    const n = data.points.length / 3;
    const pos = new Float32Array(n * 3);
    const kind = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = toVec(data.points[i * 3], data.points[i * 3 + 1], 1.002);
      pos.set([v.x, v.y, v.z], i * 3);
      kind[i] = data.points[i * 3 + 2];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    const lines = ["1", "2", "3"].map((k) => {
      const ring = data.outlines[k][0];
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < ring.length; i += 2) pts.push(toVec(ring[i], ring[i + 1], 1.005));
      const curve = new PolylineCurve3(pts, true);
      return tube(curve, Math.min(2400, pts.length * 2), 0.0028, 5);
    });
    return { dots: g, lines };
  }, []);

  const theme = useTheme();
  const L = theme.light;
  const mats = useMemo(() => {
    const dots = lightBlend(new THREE.ShaderMaterial({
      vertexShader: dotsVert,
      fragmentShader: dotsFrag,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uBase: { value: L ? new THREE.Color(0.32, 0.4, 0.42) : new THREE.Color(0.34, 0.44, 0.47) },
        uKz: { value: L ? new THREE.Color(0, 0.6, 0.63) : new THREE.Color(0, 0.733, 0.769) },
        uCrest: { value: L ? new THREE.Color(0, 0.4, 0.43) : new THREE.Color(0.9, 1.9, 2.0) },
        uBaseAlpha: { value: L ? 0.42 : 0.32 },
        uSize: { value: 26 },
        uGlow: { value: new THREE.Vector3() },
        uOrigin: { value: new THREE.Vector3(0, 0, 1) },
        uWave: { value: 0 },
        uOpacity: { value: 1 },
      },
    }), theme);
    const body = new THREE.ShaderMaterial({
      vertexShader: fresnelVert,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; uniform vec3 uBody; uniform vec3 uBg; uniform float uRim; varying vec3 vN; varying vec3 vV;
        void main(){
          float rim = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 3.0);
          vec3 c = mix(uBody, vec3(0.0, 0.55, 0.6), rim * uRim);
          gl_FragColor = vec4(mix(uBg, c, uOpacity), 1.0);
        }`,
      uniforms: {
        uOpacity: { value: 1 },
        uBody: { value: L ? new THREE.Color(0.93, 0.95, 0.95) : new THREE.Color(0.02, 0.035, 0.04) },
        uBg: { value: new THREE.Color(theme.bg) },
        uRim: { value: L ? 0.35 : 0.65 },
      },
    });
    const halo = new THREE.ShaderMaterial({
      vertexShader: fresnelVert,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; varying vec3 vN; varying vec3 vV;
        void main(){
          float c = abs(dot(normalize(vN), normalize(vV)));
          float i = pow(smoothstep(0.0, 0.5, c), 3.0) * 0.42 * uOpacity;
          gl_FragColor = vec4(vec3(0.0, 0.73, 0.77) * i, i);
        }`,
      uniforms: { uOpacity: { value: 1 } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    lightBlend(halo, theme);
    const line = [0, 1, 2].map(
      () => new THREE.MeshBasicMaterial({ color: L ? new THREE.Color(0, 0.5, 0.54) : new THREE.Color(0.35, 1.9, 2.0), toneMapped: false, transparent: true }),
    );
    return { dots, body, halo, line };
  }, [L, theme]);

  mats.dots.uniforms.uSize.value = dotSize * (height / 1080);
  mats.dots.uniforms.uGlow.value.set(...glow);
  mats.dots.uniforms.uWave.value = wave;
  mats.dots.uniforms.uOpacity.value = opacity;
  if (origin) mats.dots.uniforms.uOrigin.value.copy(origin).normalize();
  mats.body.uniforms.uOpacity.value = opacity;
  mats.halo.uniforms.uOpacity.value = opacity * (L ? 0.55 : 1);
  built?.lines.forEach((l, i) => {
    l.setProgress(outline[i]);
    mats.line[i].opacity = Math.min(1, outline[i] * 3) * opacity;
  });

  return (
    <group position={position} scale={scale}>
      <mesh material={mats.halo} scale={1.1}>
        <sphereGeometry args={[1, 96, 64]} />
      </mesh>
      <group rotation={[rotation[0], rotation[1], 0]}>
        <mesh material={mats.body}>
          <sphereGeometry args={[0.992, 128, 96]} />
        </mesh>
        {built && <points geometry={built.dots} material={mats.dots} frustumCulled={false} />}
        {built?.lines.map((l, i) => (outline[i] > 0 ? <mesh key={i} geometry={l.geometry} material={mats.line[i]} /> : null))}
        {children}
      </group>
    </group>
  );
};

/** Дуга над сферой между двумя точками (как у глобуса «Три страны»). */
export function arcPoints(a: THREE.Vector3, b: THREE.Vector3, n: number, liftK = 0.32) {
  const ua = a.clone().normalize();
  const ub = b.clone().normalize();
  const angle = ua.angleTo(ub);
  const lift = 0.03 + angle * liftK;
  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3().crossVectors(ua, ub).normalize();
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    q.setFromAxisAngle(axis, angle * t);
    return ua.clone().applyQuaternion(q).multiplyScalar(1.006 + lift * Math.sin(Math.PI * t));
  });
}
