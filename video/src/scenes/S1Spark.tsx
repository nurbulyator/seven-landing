import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";

import { easeInCubic, easeInOutCubic, easeOutCubic, easeOutExpo, keys, mix, prog } from "../lib/anim";
import { glowColor, lightBlend, useTheme } from "../lib/theme";
import { Dust } from "../three/Dust";
import { Rig, Scene3D, useAspect } from "../three/Scene3D";
import { SevenMark } from "../three/SevenMark";
import { glowTexture } from "../three/textures";
import { Flash, Layer } from "../ui/Overlay";

export const S1_DURATION = 240;

/** Искра → лента прорисовывает знак «7» → объём → камера ныряет в знак. */
const World: React.FC = () => {
  const f = useCurrentFrame();
  const { fit } = useAspect();
  const glow = glowTexture();
  const theme = useTheme();
  const L = theme.light;
  const mats = useMemo(
    () => ({
      flare: lightBlend(new THREE.SpriteMaterial({ map: glow, color: glowColor(theme, [1.4, 2.4, 2.5], [0, 0.66, 0.7]), depthWrite: false, toneMapped: false, transparent: true }), theme),
      streak: lightBlend(new THREE.SpriteMaterial({ map: glow, color: glowColor(theme, [0.4, 1.6, 1.8], [0, 0.6, 0.64]), depthWrite: false, toneMapped: false, transparent: true }), theme),
      back: lightBlend(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(L ? "#7fd6da" : "#00bbc4"), depthWrite: false, transparent: true }), theme),
      ring: lightBlend(new THREE.MeshBasicMaterial({ color: glowColor(theme, [0.5, 2.2, 2.3], [0, 0.55, 0.58]), transparent: true, toneMapped: false, depthWrite: false }), theme),
    }),
    [glow, theme, L],
  );

  // искра: вспыхивает в центре и уходит на старт контура
  const spark = prog(f, 0, 26, easeOutExpo) * (1 - prog(f, 34, 60, easeInCubic));
  mats.flare.opacity = spark;
  mats.streak.opacity = spark * 0.9;

  const draw = prog(f, 26, 118, easeInOutCubic);
  const solid = prog(f, 96, 150, easeOutCubic);
  const extrude = prog(f, 100, 170, easeOutExpo);
  const glowAmt = 1 - 0.55 * prog(f, 120, 180);

  // ударная волна, когда знак обретает объём
  const ringT = prog(f, 104, 170, easeOutCubic);
  mats.ring.opacity = (1 - ringT) * (L ? 0.6 : 0.8) * (ringT > 0 ? 1 : 0);
  mats.back.opacity = (L ? 0.35 : 1) * (0.08 + 0.26 * prog(f, 90, 160, easeOutCubic) * (1 - prog(f, 200, 240)));

  const rotY = keys(f, [[0, -0.6], [150, -0.14], [205, 0.03], [240, 0]], easeOutCubic);
  const rotX = keys(f, [[0, 0.22], [160, -0.04], [240, 0]]);

  // камера: медленный подход, затем рывок в просвет под малой «7»
  // мягкий нырок: без резкого разгона и сильного расширения угла
  const rush = prog(f, 160, 240, easeInOutCubic);
  const z = mix(keys(f, [[0, 5.2], [160, 3.9]], easeOutCubic) * fit, 0.25, rush);
  const tx = mix(0, -0.3, prog(f, 150, 240, easeInOutCubic));
  const ty = mix(0, -0.42, prog(f, 150, 240, easeInOutCubic));
  return (
    <>
      <Rig position={[tx * rush + Math.sin(f * 0.01) * 0.05, ty * rush + 0.02, z]} target={[tx, ty, -2]} fov={mix(35, 44, rush)} roll={mix(0.03, 0, prog(f, 0, 200, easeOutCubic))} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#dffcff" />
      <pointLight position={[-2.5, -1, 2]} intensity={18} color="#00bbc4" distance={9} />
      <pointLight position={[mix(-3, 3, prog(f, 120, 220)), 1.2, 1.6]} intensity={22} color="#ffc974" distance={6} />
      <sprite position={[0, 0, -1.6]} scale={[7, 7, 1]} material={mats.back} />
      <Dust count={1800} box={[16, 10, 14]} center={[0, 0, -3]} size={22} opacity={0.75} drift={[0, 0.04, 0.12]} />
      <sprite position={[0, 0, 0.4]} scale={[0.9 * spark + 0.01, 0.9 * spark + 0.01, 1]} material={mats.flare} />
      <sprite position={[0, 0, 0.4]} scale={[9 * spark + 0.01, 0.07, 1]} material={mats.streak} />
      <mesh position={[0, 0, -0.1]} scale={0.3 + ringT * 4.2}>
        <torusGeometry args={[1, 0.006, 8, 160]} />
        <primitive object={mats.ring} attach="material" />
      </mesh>
      <SevenMark size={2} draw={draw} solid={solid} extrude={extrude} glow={glowAmt} rotation={[rotX, rotY, 0]} head />
    </>
  );
};

export const S1Spark: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Scene3D fov={35} bloom={1.25} threshold={0.2}>
        <World />
      </Scene3D>
      <Layer>
        <Flash amount={prog(f, 200, 240, easeInOutCubic)} />
      </Layer>
    </>
  );
};
