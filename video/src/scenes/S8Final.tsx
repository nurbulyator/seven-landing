import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";

import { easeInOutCubic, easeOutCubic, keys, mix, prog, rng } from "../lib/anim";
import { ONEST } from "../lib/fonts";
import { LOGO_VIEWBOX, WORDMARK_PATHS, WORDMARK_SHIFT_Y } from "../lib/logo";
import { lightBlend, useTheme } from "../lib/theme";
import { Dust } from "../three/Dust";
import { Rig, Scene3D, useAspect } from "../three/Scene3D";
import { SevenMark } from "../three/SevenMark";
import { shapesFromPath } from "../three/svg";
import { glowTexture } from "../three/textures";
import { Layer } from "../ui/Overlay";

export const S8_DURATION = 270;
const LOGO_W = 4.4;
const S = LOGO_W / LOGO_VIEWBOX.w;
/** Знак «7» в SVG логотипа: x 0…203,3, y 0…285,92 — центр относительно центра логотипа. */
const SEVEN_CX = (101.65 - LOGO_VIEWBOX.w / 2) * S;
const SEVEN_CY = -(142.96 - LOGO_VIEWBOX.h / 2) * S;

/** Буквы надписи: каждая — отдельное тело, прилетают по очереди. */
const Wordmark: React.FC<{ f: number }> = ({ f }) => {
  const theme = useTheme();
  const letters = useMemo(() => {
    const r = rng(77);
    return WORDMARK_PATHS.map((d, i) => {
      const geo = new THREE.ExtrudeGeometry(shapesFromPath(d), { depth: 10, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 0.8, bevelSegments: 2, curveSegments: 8 });
      geo.computeBoundingBox();
      const c = new THREE.Vector3();
      geo.boundingBox!.getCenter(c);
      geo.translate(-c.x, -c.y, -5);
      return {
        geo,
        center: c,
        from: new THREE.Vector3((r() - 0.5) * 160, (r() - 0.5) * 120 + 60, 160 + r() * 220),
        spin: new THREE.Vector3((r() - 0.5) * 1.2, (r() - 0.5) * 1.4, (r() - 0.5) * 0.5),
        at: 34 + (i < 10 ? i * 3.2 : 34 + (i - 10) * 2.2),
        mat: new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(theme.logoInk),
          metalness: theme.light ? 0.2 : 0.55,
          roughness: 0.25,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
          emissive: new THREE.Color(theme.light ? "#00a3ab" : "#9fe9ee"),
          emissiveIntensity: 0,
          transparent: true,
        }),
      };
    });
  }, [theme]);
  return (
    <group scale={[S, -S, S]} position={[(-LOGO_VIEWBOX.w / 2) * S, (LOGO_VIEWBOX.h / 2) * S, 0]}>
      {letters.map((l, i) => {
        const t = prog(f, l.at, l.at + 64, easeOutCubic);
        const p = l.from.clone().lerp(new THREE.Vector3(l.center.x, l.center.y + WORDMARK_SHIFT_Y, 0), t);
        l.mat.opacity = prog(f, l.at, l.at + 26);
        // блик пробегает по буквам слева направо
        const sweep = prog(f, 150, 215, easeInOutCubic) * 1300 - 100;
        const d = (l.center.x - sweep) / 120;
        l.mat.emissiveIntensity = (theme.light ? 0.25 : 0.04) * (theme.light ? Math.exp(-d * d) : 1) + (theme.light ? 0 : 0.5 * Math.exp(-d * d));
        return <mesh key={i} geometry={l.geo} material={l.mat} position={p} rotation={[l.spin.x * (1 - t), l.spin.y * (1 - t), l.spin.z * (1 - t)]} />;
      })}
    </group>
  );
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  const { fit, portrait } = useAspect();
  const glow = glowTexture();
  const theme = useTheme();
  const back = useMemo(
    () => lightBlend(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(theme.light ? "#c7ecee" : "#00bbc4"), depthWrite: false, transparent: true }), theme),
    [glow, theme],
  );
  back.opacity = (theme.light ? 0.5 : 0.25) * prog(f, 0, 80);
  // знак сначала в центре, потом уезжает на своё место в логотипе
  const slide = prog(f, 40, 110, easeInOutCubic);
  const markX = mix(0, SEVEN_CX, slide);
  const markY = mix(0, SEVEN_CY, slide);
  const markSize = mix(1.9, 285.92 * S, slide);
  return (
    <>
      <Rig position={[Math.sin(f * 0.006) * 0.15, keys(f, [[0, -0.5], [180, 0.05]]), keys(f, [[0, 7.2], [180, 6.0], [270, 5.8]]) * fit * (portrait ? 1.3 : 1)]} target={[0, -0.05, 0]} fov={34} roll={keys(f, [[0, 0.05], [180, 0]], easeOutCubic)} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[2, 3, 5]} intensity={2.4} color="#e6fdff" />
      <pointLight position={[mix(-4, 4, prog(f, 140, 230, easeInOutCubic)), 0.8, 1.8]} intensity={30} color="#ffd9a0" distance={6} />
      <pointLight position={[-3, -1, 2]} intensity={12} color="#00bbc4" distance={9} />
      <Dust count={2000} box={[20, 12, 16]} size={18} opacity={0.55} seed={61} />
      <sprite scale={[9, 4, 1]} position={[0, 0, -1.5]} material={back} />
      <SevenMark size={markSize} draw={prog(f, 0, 55, easeOutCubic)} solid={prog(f, 20, 70)} extrude={prog(f, 20, 100, easeOutCubic)} glow={mix(1, 0.8, slide)} position={[markX, markY, 0]} rotation={[0, mix(-0.4, 0, prog(f, 0, 120, easeOutCubic)), 0]} head />
      <Wordmark f={f} />
    </>
  );
};

export const S8Final: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait, scale } = useAspect();
  const t = prog(f, 120, 170, easeOutCubic);
  const theme = useTheme();
  return (
    <>
      <Scene3D fov={34} bloom={0.75} threshold={0.62} envIntensity={0.9}>
        <World />
      </Scene3D>
      <Layer>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: portrait ? 700 : 170 * scale,
            textAlign: "center",
            fontFamily: ONEST,
            fontSize: portrait ? 40 : 40 * scale,
            fontWeight: 500,
            letterSpacing: "0.28em",
            color: theme.light ? theme.muted : theme.fg,
            opacity: t * (1 - prog(f, 262, 270)),
            transform: `translateY(${(1 - t) * 30}px)`,
            filter: `blur(${(1 - t) * 4}px)`,
          }}
        >
          SEVENHILLS.KZ
        </div>
      </Layer>
    </>
  );
};
