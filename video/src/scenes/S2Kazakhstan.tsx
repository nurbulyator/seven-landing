import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";

import { easeOutCubic, easeOutExpo, keys, mix, prog, rng } from "../lib/anim";
import { ASTANA, REGIONS } from "../lib/content";
import { glowColor, lightBlend, useTheme } from "../lib/theme";
import { Dust } from "../three/Dust";
import { arcPoints, facing, Globe, toVec } from "../three/Globe";
import { PolylineCurve3, tube } from "../three/Polyline";
import { Rig, Scene3D, useAspect } from "../three/Scene3D";
import { glowTexture } from "../three/textures";
import { Eyebrow, Flash, Layer, Stat } from "../ui/Overlay";

export const S2_DURATION = 600;

const KZ = facing(48.2, 67.2);
const WAVE_START = 320;
const WAVE_FRAMES = 150;
const WAVE_MAX = 0.6;

const astana = toVec(ASTANA.lat, ASTANA.lon, 1);
/** Кадр, когда волна из Астаны доходит до области. */
const regionTimes = REGIONS.map(([la, lo]) => {
  const a = astana.angleTo(toVec(la, lo));
  return WAVE_START + 6 + (a / WAVE_MAX) * WAVE_FRAMES;
});
export const litCount = (f: number) => regionTimes.filter((t) => f >= t).length;

const PILLAR = new THREE.CylinderGeometry(0.0042, 0.0042, 1, 10, 1, true).translate(0, 0.5, 0);
const RING = new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2);

const pillarVert = /* glsl */ `
  varying float vY;
  void main(){ vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const pillarFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; varying float vY;
  void main(){ float a = pow(clamp(1.0 - vY, 0.0, 1.0), 1.6) * uOpacity; gl_FragColor = vec4(uColor * a, a); }
`;

/** 20 областей: столбы света, огни и сеть дуг из Астаны. */
const Regions: React.FC<{ f: number }> = ({ f }) => {
  const theme = useTheme();
  const L = theme.light;
  const items = useMemo(() => {
    const r = rng(20);
    const up = new THREE.Vector3(0, 1, 0);
    return REGIONS.map(([la, lo], i) => {
      const p = toVec(la, lo, 1.004);
      const q = new THREE.Quaternion().setFromUnitVectors(up, p.clone().normalize());
      const h = i === 0 ? 0.13 : 0.035 + r() * 0.06;
      const amber = i === 0;
      const mat = lightBlend(
        new THREE.ShaderMaterial({
          vertexShader: pillarVert,
          fragmentShader: pillarFrag,
          transparent: true,
          depthWrite: false,
          uniforms: { uColor: { value: amber ? glowColor(theme, [2.2, 1.6, 0.8], [0.94, 0.5, 0.2]) : glowColor(theme, [0.4, 2.0, 2.1], [0, 0.55, 0.6]) }, uOpacity: { value: 0 } },
        }),
        theme,
      );
      const cap = lightBlend(
        new THREE.SpriteMaterial({
          map: glowTexture(),
          color: amber ? glowColor(theme, [2.4, 1.7, 0.9], [0.95, 0.5, 0.2]) : glowColor(theme, [0.7, 2.4, 2.5], [0, 0.62, 0.66]),
          depthWrite: false,
          toneMapped: false,
          transparent: true,
        }),
        theme,
      );
      const ring = lightBlend(new THREE.MeshBasicMaterial({ color: glowColor(theme, [0.5, 2.2, 2.3], [0, 0.55, 0.6]), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }), theme);
      let arc = null as null | { tube: ReturnType<typeof tube>; mat: THREE.MeshBasicMaterial };
      if (i > 0) {
        const pts = arcPoints(astana, toVec(la, lo), 64, 0.22);
        arc = {
          tube: tube(new PolylineCurve3(pts), 64, 0.0016, 4),
          mat: lightBlend(new THREE.MeshBasicMaterial({ color: glowColor(theme, [0.3, 1.5, 1.6], [0, 0.5, 0.54]), transparent: true, toneMapped: false, depthWrite: false }), theme),
        };
      }
      return { p, q, h, mat, cap, ring, arc, t: regionTimes[i] };
    });
  }, [theme]);
  return (
    <>
      {items.map((it, i) => {
        const g = prog(f, it.t, it.t + 48, easeOutCubic);
        const on = prog(f, it.t - 2, it.t + 6);
        const burst = prog(f, it.t, it.t + 40, easeOutCubic);
        it.mat.uniforms.uOpacity.value = on * 0.95;
        it.cap.opacity = on * (L ? 0.85 : 1);
        it.ring.opacity = (1 - burst) * on;
        const arcP = it.arc ? prog(f, it.t - 30, it.t, easeOutCubic) : 0;
        if (it.arc) {
          it.arc.tube.setProgress(arcP);
          it.arc.mat.opacity = Math.min(1, arcP * 3) * (0.55 + 0.45 * (1 - burst));
        }
        const h = Math.max(0.0001, it.h * g);
        const top = it.p.clone().add(it.p.clone().normalize().multiplyScalar(h));
        const pulse = 1 + 0.12 * Math.sin(f * 0.06 + i);
        return (
          <group key={i}>
            {it.arc && arcP > 0 && <mesh geometry={it.arc.tube.geometry} material={it.arc.mat} />}
            {on > 0 && (
              <>
                <mesh position={it.p} quaternion={it.q} scale={[1, h, 1]} material={it.mat} geometry={PILLAR} />
                <sprite position={top} scale={[0.026 * pulse * (i === 0 ? 1.6 : 1), 0.026 * pulse * (i === 0 ? 1.6 : 1), 1]} material={it.cap} />
                <mesh position={it.p} quaternion={it.q} scale={0.005 + burst * 0.06} material={it.ring} geometry={RING} />
              </>
            )}
          </group>
        );
      })}
    </>
  );
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  const { fit, portrait } = useAspect();
  // шар с разгона доворачивается к Казахстану
  const settle = prog(f, 0, 250, easeOutCubic);
  const rotY = KZ.y - (1 - settle) * Math.PI * 0.9 + Math.max(0, f - 250) * 0.00035;
  const rotX = mix(0.45, KZ.x, prog(f, 0, 240, easeOutCubic));
  const kzGlow = prog(f, 110, 220, easeOutCubic);
  const outline = prog(f, 130, 290, easeOutCubic);
  const wave = f > WAVE_START ? prog(f, WAVE_START, WAVE_START + WAVE_FRAMES) * WAVE_MAX + 0.001 : 0;
  const origin = useMemo(() => astana.clone(), []);

  // камера: от шара целиком — к наклонному виду на страну
  const cz = keys(f, [[0, 6.4], [200, 3.7], [350, 2.0], [600, 1.86]]);
  const cy = keys(f, [[0, 0], [200, -0.05], [350, -0.74], [600, -0.84]]);
  const ty = keys(f, [[0, 0], [200, 0], [350, 0.05], [600, 0.08]]);
  const tz = keys(f, [[0, 0], [200, 0], [350, 1.0], [600, 1.0]]);
  // в горизонтальном кадре страна уходит вправо — слева цифра
  const side = portrait ? 0 : keys(f, [[0, 0], [300, 0], [420, 1]]);
  const target: [number, number, number] = [-0.27 * side, ty - (portrait ? 0.12 * prog(f, 300, 420) : 0), tz];
  const pos: [number, number, number] = [-0.14 * side + Math.sin(f * 0.006) * 0.04, cy, tz + (cz - tz) * fit];
  return (
    <>
      <Rig position={pos} target={target} fov={keys(f, [[0, 30], [340, 38]])} roll={keys(f, [[0, -0.05], [250, 0]], easeOutCubic)} />
      <Dust count={2500} box={[24, 16, 24]} size={18} opacity={0.6} drift={[0.02, 0.01, 0]} seed={11} />
      <Globe rotation={[rotX, rotY]} glow={[kzGlow, 0, 0]} outline={[outline, 0, 0]} wave={wave} origin={origin} opacity={prog(f, 0, 30, easeOutExpo)} dotSize={20}>
        <Regions f={f} />
      </Globe>
    </>
  );
};

export const S2Kazakhstan: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait } = useAspect();
  const n = litCount(f);
  return (
    <>
      <Scene3D fov={30} bloom={1.2} threshold={0.18}>
        <World />
      </Scene3D>
      <Layer>
        <Flash amount={1 - prog(f, 0, 30, easeOutCubic)} />
        <Eyebrow text="Seven Hills of Kazakhstan" start={150} end={330} {...(portrait ? { left: 90, top: 150 } : { left: 140, top: 120 })} />
        {f >= WAVE_START && (
          <Stat
            value={String(Math.max(1, n))}
            label={"областей с представительствами"}
            start={WAVE_START + 10}
            end={600}
            size={portrait ? 300 : 280}
            {...(portrait ? { left: 90, top: 160 } : { left: 140, top: 330 })}
          />
        )}
      </Layer>
    </>
  );
};
