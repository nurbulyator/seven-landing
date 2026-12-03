import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";

import { easeInOutCubic, easeOutCubic, keys, prog } from "../lib/anim";
import { cities } from "../lib/content";
import { glowColor, lightBlend, themed, useTheme } from "../lib/theme";
import { Dust } from "../three/Dust";
import { arcPoints, facing, Globe, toVec } from "../three/Globe";
import { PolylineCurve3, tube } from "../three/Polyline";
import { Rig, Scene3D, useAspect } from "../three/Scene3D";
import { glowTexture, useLabel } from "../three/textures";
import { Layer, Stat } from "../ui/Overlay";

export const S7_DURATION = 270;
const VIEW = facing(43, 44);
const ARC_AT = [50, 72];

const City: React.FC<{ i: number; f: number; at: number }> = ({ i, f, at }) => {
  const c = cities[i];
  const label = useLabel([{ text: c.name, size: 64, weight: 600 }], { pad: 6 });
  const theme = useTheme();
  const mats = useMemo(
    () => ({
      dot: lightBlend(
        new THREE.SpriteMaterial({ map: glowTexture(), color: themed(theme, i === 0 ? new THREE.Color(2.4, 1.6, 0.8) : new THREE.Color(0.6, 2.3, 2.4)), depthWrite: false, toneMapped: false, transparent: true }),
        theme,
      ),
      ring: new THREE.MeshBasicMaterial({ color: glowColor(theme, [0.5, 2.0, 2.1], [0, 0.55, 0.6]), toneMapped: false, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    }),
    [i, theme],
  );
  const p = toVec(c.lat, c.lon, 1.012);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.clone().normalize());
  const on = prog(f, at, at + 14);
  const burst = prog(f, at, at + 50, easeOutCubic);
  mats.dot.opacity = on;
  mats.ring.opacity = (1 - burst) * on;
  const labelPos = p.clone().normalize().multiplyScalar(1.02).add(new THREE.Vector3(0, 0.07, 0));
  return (
    <group>
      <sprite position={p} scale={[0.09, 0.09, 1]} material={mats.dot} />
      <mesh position={p} quaternion={q} scale={0.01 + burst * 0.12} material={mats.ring}>
        <ringGeometry args={[0.8, 1, 48]} />
      </mesh>
      {label && (
        <sprite position={labelPos} scale={[0.075 * label.aspect, 0.075, 1]} renderOrder={5}>
          <spriteMaterial map={label.texture} transparent opacity={on} depthWrite={false} toneMapped={false} />
        </sprite>
      )}
    </group>
  );
};

const Arc: React.FC<{ to: number; f: number; at: number }> = ({ to, f, at }) => {
  const theme = useTheme();
  const { t, curve, mat, head } = useMemo(() => {
    const pts = arcPoints(toVec(cities[0].lat, cities[0].lon), toVec(cities[to].lat, cities[to].lon), 160, 0.3);
    const curve = new PolylineCurve3(pts);
    return {
      t: tube(curve, 160, 0.0045, 6),
      curve,
      mat: new THREE.MeshBasicMaterial({ color: glowColor(theme, [0.4, 2.0, 2.1], [0, 0.55, 0.6]), toneMapped: false, transparent: true }),
      head: lightBlend(new THREE.SpriteMaterial({ map: glowTexture(), color: glowColor(theme, [1.0, 2.6, 2.7], [0, 0.6, 0.64]), depthWrite: false, toneMapped: false, transparent: true }), theme),
    };
  }, [to, theme]);
  const p = prog(f, at, at + 84, easeInOutCubic);
  t.setProgress(p);
  mat.opacity = Math.min(1, p * 4);
  head.opacity = p > 0 && p < 1 ? 1 : 0;
  return (
    <>
      {p > 0 && <mesh geometry={t.geometry} material={mat} />}
      <sprite position={curve.getPoint(p)} scale={[0.12, 0.12, 1]} material={head} />
    </>
  );
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait, fit } = useAspect();
  const rotY = VIEW.y + 0.35 - prog(f, 0, 270, easeOutCubic) * 0.35;
  const out = prog(f, 0, 20, easeOutCubic);
  const outline = prog(f, 10, 80, easeOutCubic);
  const glowOther = prog(f, ARC_AT[0] + 60, ARC_AT[0] + 90);
  return (
    <>
      <Rig position={[portrait ? 0 : 0.62, portrait ? -0.3 : 0.05, keys(f, [[0, 3.9], [270, 3.35]]) * fit]} target={[portrait ? 0 : 0.62, portrait ? -0.3 : 0, 0]} fov={36} />
      <Dust count={2600} box={[24, 16, 24]} size={18} opacity={0.6} seed={51} />
      <Globe rotation={[VIEW.x, rotY]} glow={[1, glowOther, glowOther]} outline={[outline, glowOther, glowOther]} opacity={out} dotSize={20}>
        <Arc to={1} f={f} at={ARC_AT[0]} />
        <Arc to={2} f={f} at={ARC_AT[1]} />
        <City i={0} f={f} at={20} />
        <City i={1} f={f} at={ARC_AT[0] + 70} />
        <City i={2} f={f} at={ARC_AT[1] + 70} />
      </Globe>
    </>
  );
};

export const S7Countries: React.FC = () => {
  const { portrait } = useAspect();
  return (
    <>
      <Scene3D fov={36} bloom={1.1} threshold={0.2}>
        <World />
      </Scene3D>
      <Layer>
        <Stat value="3" label={"страны присутствия"} start={150} end={S7_DURATION + 30} size={280} {...(portrait ? { left: 90, top: 150 } : { right: 150, top: 340, align: "right" })} />
      </Layer>
    </>
  );
};
