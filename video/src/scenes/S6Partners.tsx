import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";

import { easeOutCubic, keys, prog } from "../lib/anim";
import { partnerLogos } from "../lib/partnerLogos";
import { glowColor, lightBlend, useTheme } from "../lib/theme";
import { Dust } from "../three/Dust";
import { Rig, Scene3D, useAspect } from "../three/Scene3D";
import { SevenMark } from "../three/SevenMark";
import { shapesFromPath } from "../three/svg";
import { glowTexture, useLabel } from "../three/textures";
import { Eyebrow, Layer } from "../ui/Overlay";

export const S6_DURATION = 300;
const TILT = 0.42;
const LOGO_H = 0.3;

/** Знак вендора: плоская фигура из SVG (Simple Icons, как в ленте партнёров лендинга) + подпись. */
const Logo: React.FC<{ i: number; f: number; R: number }> = ({ i, f, R }) => {
  const logo = partnerLogos[i];
  const label = useLabel(logo.label ? [{ text: logo.label, size: 80, weight: 600, color: "fg" }] : [], { pad: 4 });
  const { geo, w } = useMemo(() => {
    const [, minY, vw, vh] = logo.viewBox.split(" ").map(Number);
    const minX = Number(logo.viewBox.split(" ")[0]);
    const g = new THREE.ShapeGeometry(shapesFromPath(logo.d), 10);
    const s = (LOGO_H * logo.h) / vh;
    g.translate(-minX - vw / 2, -minY - vh / 2, 0);
    g.scale(s, -s, s);
    return { geo: g, w: vw * s };
  }, [logo]);
  const theme = useTheme();
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: theme.light ? new THREE.Color("#2b3437") : new THREE.Color(1.15, 1.25, 1.25), transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }),
    [theme.light],
  );
  const n = partnerLogos.length;
  const a = (i / n) * Math.PI * 2 + f * 0.0042 + 0.3;
  const pos = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R);
  const front = (Math.sin(a) + 1) / 2;
  const t0 = 20 + i * 6;
  const appear = prog(f, t0, t0 + 50, easeOutCubic);
  const op = appear * (0.18 + 0.82 * Math.pow(front, 1.6));
  mat.opacity = op;
  const labelH = LOGO_H * 0.55;
  const total = w + (label && logo.label ? 0.06 + labelH * label.aspect : 0);
  return (
    <group position={pos} rotation={[-TILT, 0, 0]} scale={0.6 + 0.4 * appear}>
      <mesh geometry={geo} material={mat} position={[-total / 2 + w / 2, 0, 0]} />
      {label && logo.label && (
        <mesh position={[-total / 2 + w + 0.06 + (labelH * label.aspect) / 2, 0, 0]} scale={[labelH * label.aspect, labelH, 1]} renderOrder={5}>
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
  const R = portrait ? 1.8 : 2.75;
  const theme = useTheme();
  const rings = useMemo(
    () => ({
      a: new THREE.MeshBasicMaterial({ color: glowColor(theme, [0.3, 1.5, 1.6], [0, 0.6, 0.64]), toneMapped: false, transparent: true }),
      b: new THREE.MeshBasicMaterial({ color: glowColor(theme, [1.6, 1.0, 0.45], [0.94, 0.55, 0.25]), toneMapped: false, transparent: true }),
      core: lightBlend(new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(theme.light ? "#9fdfe2" : "#00bbc4"), depthWrite: false, transparent: true }), theme),
    }),
    [theme],
  );
  const draw = prog(f, 0, 70, easeOutCubic);
  rings.a.opacity = draw * 0.9;
  rings.b.opacity = draw * 0.5;
  rings.core.opacity = 0.35;
  const camZ = keys(f, [[0, 8.8], [300, 7.6]]) * fit;
  return (
    <>
      <Rig position={[0, keys(f, [[0, 1.6], [300, 1.1]]), camZ]} target={[0, 0, 0]} fov={34} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[2, 3, 5]} intensity={2.2} color="#e6fdff" />
      <pointLight position={[-2.5, 0.5, 2]} intensity={18} color="#00bbc4" distance={8} />
      <pointLight position={[2.5, -0.5, 2]} intensity={12} color="#ffb06a" distance={8} />
      <Dust count={2200} box={[22, 12, 20]} size={20} opacity={0.6} seed={41} />
      <sprite scale={[4.2, 4.2, 1]} material={rings.core} position={[0, 0, -0.6]} />
      <SevenMark size={1.7} draw={prog(f, 0, 60, easeOutCubic)} solid={prog(f, 15, 60)} glow={0.8} rotation={[0, Math.sin(f * 0.009) * 0.4, 0]} />
      <group rotation={[TILT, 0, 0]}>
        <mesh material={rings.a} scale={R} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1, 0.0016, 6, 256, Math.PI * 2 * draw]} />
        </mesh>
        <mesh material={rings.b} scale={R * 1.22} rotation={[Math.PI / 2, 0, f * 0.003]}>
          <torusGeometry args={[1, 0.0012, 6, 256, Math.PI * 2 * draw]} />
        </mesh>
        {partnerLogos.map((_, i) => (
          <Logo key={i} i={i} f={f} R={R} />
        ))}
      </group>
    </>
  );
};

export const S6Partners: React.FC = () => {
  const { portrait } = useAspect();
  return (
    <>
      <Scene3D fov={34} bloom={0.95} threshold={0.3}>
        <World />
      </Scene3D>
      <Layer>
        <Eyebrow text="Мировые вендоры" start={14} end={S6_DURATION + 20} {...(portrait ? { left: 90, top: 140 } : { left: 140, top: 110 })} />
      </Layer>
    </>
  );
};
