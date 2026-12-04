import { useMemo } from "react";
import * as THREE from "three";

import { SEVEN_PATH } from "../lib/logo";
import { lightBlend, useTheme } from "../lib/theme";
import { glowTexture } from "./textures";
import { PolylineCurve3, tube } from "./Polyline";
import { shapesFromPath } from "./svg";

const W = 203.3;
const H = 285.92;
const DEPTH = 26;

/** Геометрия знака «7» и контуры (для прорисовки), в единицах SVG; центр — в нуле. */
function useSeven() {
  return useMemo(() => {
    const shapes = shapesFromPath(SEVEN_PATH);
    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth: DEPTH,
      bevelEnabled: true,
      bevelThickness: 2.2,
      bevelSize: 1.4,
      bevelSegments: 4,
      curveSegments: 12,
    });
    geo.translate(-W / 2, -H / 2, -DEPTH / 2);
    geo.computeVertexNormals();
    const contours = shapes.map((s) => {
      const pts = s.getPoints(12).map((p) => new THREE.Vector3(p.x - W / 2, p.y - H / 2, DEPTH / 2 + 2.4));
      const curve = new PolylineCurve3(pts, true);
      return { curve, ...tube(curve, 700, 1.25, 6) };
    });
    return { geo, contours };
  }, []);
}

export type SevenMarkProps = {
  /** 0..1 — прорисовка светящегося контура */
  draw?: number;
  /** 0..1 — проявление объёма */
  solid?: number;
  /** яркость контура */
  glow?: number;
  /** толщина выдавливания 0..1 */
  extrude?: number;
  position?: THREE.Vector3Tuple;
  rotation?: THREE.Vector3Tuple;
  /** высота знака в единицах сцены */
  size?: number;
  /** огонёк на конце прорисовки */
  head?: boolean;
};

/** Объёмный знак «7» с бирюзовой гранью и светящимся контуром. */
export const SevenMark: React.FC<SevenMarkProps> = ({
  draw = 1,
  solid = 1,
  glow = 1,
  extrude = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  size = 1,
  head = false,
}) => {
  const { geo, contours } = useSeven();
  const theme = useTheme();
  const L = theme.light;
  const mats = useMemo(() => {
    const face = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(L ? "#00b4bd" : "#0aa9b3"),
      metalness: L ? 0.35 : 0.85,
      roughness: L ? 0.3 : 0.26,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      emissive: new THREE.Color("#00bbc4"),
      emissiveIntensity: 0.35,
      transparent: true,
    });
    const side = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(L ? "#00808a" : "#0b5c63"),
      metalness: L ? 0.5 : 0.95,
      roughness: 0.22,
      clearcoat: 0.6,
      transparent: true,
    });
    const line = new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ff3f8"), toneMapped: false, transparent: true });
    const spark = lightBlend(new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(L ? "#00a9b2" : "#c8fdff"), depthWrite: false, toneMapped: false, transparent: true, opacity: L ? 0.6 : 1 }), theme);
    return { face, side, line, spark };
  }, [L, theme]);
  const s = size / H;
  mats.face.opacity = solid;
  mats.side.opacity = solid;
  mats.face.emissiveIntensity = L ? 0.05 + 0.12 * glow : 0.08 + 0.32 * glow;
  mats.face.depthWrite = solid > 0.98;
  mats.side.depthWrite = solid > 0.98;
  if (L) mats.line.color.setRGB(0, 0.5 + 0.1 * glow, 0.54 + 0.1 * glow);
  else mats.line.color.setRGB(0.5 * (1 + glow), 1.6 * glow + 0.3, 1.7 * glow + 0.3);
  mats.line.opacity = Math.min(1, draw * 4);
  for (const c of contours) c.setProgress(draw);
  const heads = head && draw > 0 && draw < 1 ? contours.map((c) => c.curve.getPoint(draw)) : [];
  return (
    <group position={position} rotation={rotation} scale={[s, -s, s * Math.max(0.02, extrude)]}>
      {solid > 0.001 && <mesh geometry={geo} material={[mats.face, mats.side]} />}
      {contours.map((c, i) => (
        <mesh key={i} geometry={c.geometry} material={mats.line} />
      ))}
      {heads.map((p, i) => (
        <sprite key={i} position={p} scale={[60, 60, 1]} material={mats.spark} />
      ))}
    </group>
  );
};
