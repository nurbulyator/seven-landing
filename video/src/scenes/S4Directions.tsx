import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";

import { easeInOutCubic, easeOutCubic, keys, mix, prog, rng } from "../lib/anim";
import { directions } from "../lib/content";
import { useTheme } from "../lib/theme";
import { Dust } from "../three/Dust";
import { Rig, Scene3D, useAspect } from "../three/Scene3D";
import { SevenMark } from "../three/SevenMark";
import { slab } from "../three/shapes";
import { useLabel } from "../three/textures";
import { Eyebrow, Layer } from "../ui/Overlay";

export const S4_DURATION = 420;
const W = 1.5;
const H = 1.0;
const SLAB = slab(W, H, 0.07, 0.09);
const RING_AT = 230;

const Card: React.FC<{ i: number; f: number; portrait: boolean }> = ({ i, f, portrait }) => {
  const d = directions[i];
  const label = useLabel(
    [
      { text: d.id, size: 44, weight: 500, color: "accent", tracking: 4, gap: 26 },
      { text: d.label[0], size: 70, weight: 600 },
      { text: d.label[1], size: 70, weight: 600 },
    ],
    { icon: d.icon, iconSize: 150, pad: 10 },
  );
  const theme = useTheme();
  const L = theme.light;
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(L ? "#ffffff" : "#0d1719"),
        metalness: L ? 0.05 : 0.5,
        roughness: L ? 0.38 : 0.28,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        transparent: true,
      }),
      edge: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.6, 1.7), toneMapped: false, transparent: true }),
    }),
    [L],
  );
  const plan = useMemo(() => {
    const r = rng(40 + i);
    return { fx: (r() - 0.5) * 5, fy: (r() - 0.5) * 3, rx: (r() - 0.5) * 1.4, ry: (r() - 0.5) * 1.8, rz: (r() - 0.5) * 0.6 };
  }, [i]);

  // 1) прилёт в сетку 3×2 (в вертикальном кадре — 2×3)
  const t0 = 8 + i * 13;
  const t = prog(f, t0, t0 + 80, easeOutCubic);
  const col = portrait ? i % 2 : i % 3;
  const row = portrait ? Math.floor(i / 2) : Math.floor(i / 3);
  const grid = portrait
    ? new THREE.Vector3((col - 0.5) * (W + 0.14), (1 - row) * (H + 0.16), 0)
    : new THREE.Vector3((col - 1) * (W + 0.16), (0.5 - row) * (H + 0.16), 0);
  const from = new THREE.Vector3(grid.x + plan.fx, grid.y + plan.fy, -12);
  // 2) раскрываются в кольцо вокруг знака «7» и вращаются
  const k = prog(f, RING_AT, RING_AT + 90, easeInOutCubic);
  const a = (i / 6) * Math.PI * 2 + (f - RING_AT) * 0.004 * k - Math.PI / 2 + 0.25;
  const R = portrait ? 2.1 : 2.55;
  const ring = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R + 0.2);
  const pos = from.clone().lerp(grid, t).lerp(ring, k);
  const rot: [number, number, number] = [
    mix(plan.rx * (1 - t), 0, k) - 0.08 * k,
    mix(plan.ry * (1 - t), -a - Math.PI / 2 + Math.PI, k),
    plan.rz * (1 - t),
  ];

  // подсветка: пробегает по карточкам по очереди
  const hl = Math.max(0, Math.sin(Math.PI * prog(f, 110 + i * 14, 150 + i * 14)));
  const land = 1 - prog(f, t0 + 30, t0 + 70);
  const e = 0.45 + 1.2 * hl + 1.4 * land;
  if (L) mats.edge.color.setRGB(0, 0.62 - 0.12 * Math.min(1, e - 0.45), 0.66 - 0.12 * Math.min(1, e - 0.45));
  else mats.edge.color.setRGB(0.25 * e, 1.25 * e, 1.35 * e);
  const op = prog(f, t0, t0 + 12);
  mats.body.opacity = op;
  mats.edge.opacity = op;
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={SLAB.geo} material={mats.body} />
      <mesh geometry={SLAB.edge} material={mats.edge} />
      {label && (
        <mesh position={[-W / 2 + 0.12 + (0.86 * label.aspect) / 2, 0, 0.05]} scale={[0.86 * label.aspect, 0.86, 1]} renderOrder={5}>
          <planeGeometry />
          <meshBasicMaterial map={label.texture} transparent opacity={op} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait, fit } = useAspect();
  const k = prog(f, RING_AT, RING_AT + 90, easeInOutCubic);
  const orbit = keys(f, [[0, -0.22], [RING_AT, 0.12], [420, 0.3]]);
  const dist = mix(keys(f, [[0, 6.6], [RING_AT, 5.7]]), 6.3, k) * fit;
  const camY = mix(0.25, 1.75, k);
  return (
    <>
      <Rig position={[Math.sin(orbit) * dist, camY, Math.cos(orbit) * dist]} target={[0, mix(0.1, -0.15, k), 0]} fov={36} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[2, 3, 4]} intensity={2.4} color="#e6fdff" />
      <pointLight position={[-3, 1, 2]} intensity={16} color="#00bbc4" distance={10} />
      <pointLight position={[3, -1, 2.5]} intensity={10} color="#ffb06a" distance={9} />
      <Dust count={1800} box={[20, 12, 20]} size={20} opacity={0.6} seed={21} />
      {directions.map((_, i) => (
        <Card key={i} i={i} f={f} portrait={portrait} />
      ))}
      {k > 0 && <SevenMark size={1.5 * k + 0.001} draw={prog(f, RING_AT + 10, RING_AT + 80, easeOutCubic)} solid={prog(f, RING_AT + 40, RING_AT + 100)} glow={1} rotation={[0, (f - RING_AT) * 0.01, 0]} position={[0, 0.05, 0]} />}
    </>
  );
};

export const S4Directions: React.FC = () => {
  const { portrait } = useAspect();
  return (
    <>
      <Scene3D fov={36} bloom={1.0} threshold={0.24} envIntensity={0.8}>
        <World />
      </Scene3D>
      <Layer>
        <Eyebrow text="Направления" start={20} end={S4_DURATION + 20} {...(portrait ? { left: 90, top: 140 } : { left: 140, top: 110 })} />
      </Layer>
    </>
  );
};
