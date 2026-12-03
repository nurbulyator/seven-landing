import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";

import { easeInOutCubic, easeOutCubic, keys, prog } from "../lib/anim";
import { products } from "../lib/content";
import { glowColor, lightBlend, useTheme } from "../lib/theme";
import { Dust } from "../three/Dust";
import { Rig, Scene3D, useAspect } from "../three/Scene3D";
import { slab } from "../three/shapes";
import { glowTexture, useLabel } from "../three/textures";
import { Eyebrow, Layer } from "../ui/Overlay";

export const S5_DURATION = 300;
const MW = 1.18;
const MH = 2.3;
const MONO = slab(MW, MH, 0.36, 0.06);
const FLOOR_Y = -MH / 2;
const STRIP = new THREE.PlaneGeometry(0.03, MH * 0.86);

const Monolith: React.FC<{ i: number; f: number; mirror?: boolean }> = ({ i, f, mirror }) => {
  const p = products[i];
  const label = useLabel(
    [
      { text: p.name, size: 92, weight: 700 },
      { text: p.kind, size: 46, weight: 400, color: "muted" },
    ],
    { pad: 8 },
  );
  const theme = useTheme();
  const L = theme.light;
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(L ? "#ffffff" : "#0b1416"),
        metalness: L ? 0.05 : 0.7,
        roughness: L ? 0.32 : 0.24,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        transparent: true,
      }),
      edge: new THREE.MeshBasicMaterial({ color: glowColor(theme, [0.3, 1.5, 1.6], [0, 0.6, 0.64]), toneMapped: false, transparent: true }),
      strip: new THREE.MeshBasicMaterial({ color: glowColor(theme, [0.5, 2.4, 2.5], [0, 0.68, 0.72]), toneMapped: false, transparent: true }),
      top: lightBlend(new THREE.SpriteMaterial({ map: glowTexture(), color: glowColor(theme, [0.6, 2.2, 2.3], [0, 0.66, 0.7]), depthWrite: false, toneMapped: false, transparent: true }), theme),
    }),
    [L, theme],
  );
  const t0 = 10 + i * 15;
  const rise = prog(f, t0, t0 + 80, easeOutCubic);
  const on = prog(f, t0 + 45, t0 + 75);
  const flick = on;
  const m = mirror ? (L ? 0.12 : 0.22) : 1;
  mats.strip.opacity = flick * m;
  mats.edge.opacity = (0.25 + 0.75 * on) * m;
  mats.body.opacity = m < 1 ? 0.35 : 1;
  mats.top.opacity = on * m * (L ? 0.5 : 1);
  const y = (rise - 1) * (MH + 0.4);
  const x = (i - 2) * 1.75;
  const z = -Math.abs(i - 2) * 0.55 - i * 0.1;
  return (
    <group position={[x, mirror ? FLOOR_Y * 2 - y : y, z]} scale={[1, mirror ? -1 : 1, 1]} rotation={[0, (2 - i) * 0.1, 0]}>
      <mesh geometry={MONO.geo} material={mats.body} />
      <mesh geometry={MONO.edge} material={mats.edge} />
      <mesh geometry={STRIP} material={mats.strip} position={[-MW / 2 + 0.09, 0, 0.2]} />
      <sprite material={mats.top} position={[-MW / 2 + 0.09, MH / 2 - 0.08, 0.22]} scale={[0.35, 0.35, 1]} />
      {label && (
        <mesh position={[-MW / 2 + 0.17 + (0.25 * label.aspect) / 2, -MH / 2 + 0.3, 0.2]} scale={[0.25 * label.aspect, 0.25, 1]} renderOrder={5}>
          <planeGeometry />
          <meshBasicMaterial map={label.texture} transparent opacity={on * m} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  const { fit } = useAspect();
  const cx = keys(f, [[0, -3.6], [300, 2.6]], easeInOutCubic);
  const tx = keys(f, [[0, -1.6], [300, 1.4]], easeInOutCubic);
  const theme = useTheme();
  const L = theme.light;
  const floor = useMemo(() => {
    const g = new THREE.GridHelper(40, 80, new THREE.Color(L ? "#7fc9cd" : "#0a6d74"), new THREE.Color(L ? "#cfdfe0" : "#0a3c40"));
    const mat = g.material as THREE.Material;
    mat.transparent = true;
    mat.opacity = L ? 0.6 : 0.35;
    return g;
  }, [L]);
  return (
    <>
      <Rig position={[cx, 0.55, 5.4 * fit]} target={[tx, -0.1, -0.4]} fov={38} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[-3, 4, 5]} intensity={2.6} color="#e9fdff" />
      <pointLight position={[keys(f, [[0, -4], [300, 4]]), 1.4, 2]} intensity={24} color="#00bbc4" distance={8} />
      <pointLight position={[3, 2.5, -2]} intensity={14} color="#ffb06a" distance={9} />
      <Dust count={1600} box={[18, 8, 14]} center={[0, 1, -2]} size={18} opacity={0.55} seed={31} />
      {products.map((_, i) => (
        <Monolith key={`m${i}`} i={i} f={f} />
      ))}
      {products.map((_, i) => (
        <Monolith key={`r${i}`} i={i} f={f} mirror />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y - 0.002, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshBasicMaterial color={theme.bg} transparent opacity={L ? 0.8 : 0.72} />
      </mesh>
      <primitive object={floor} position={[0, FLOOR_Y, 0]} />
    </>
  );
};

export const S5Products: React.FC = () => {
  const { portrait } = useAspect();
  return (
    <>
      <Scene3D fov={38} bloom={1.05} threshold={0.24} envIntensity={0.9}>
        <World />
      </Scene3D>
      <Layer>
        <Eyebrow text="Собственные продукты" start={14} end={S5_DURATION + 20} {...(portrait ? { left: 90, top: 140 } : { left: 140, top: 110 })} />
      </Layer>
    </>
  );
};
