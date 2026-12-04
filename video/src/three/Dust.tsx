import { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

import { rng } from "../lib/anim";
import { lightBlend, useTheme } from "../lib/theme";

const vert = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aTint;
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uDrift;
  varying float vA;
  varying float vTint;
  void main() {
    vec3 p = position + uDrift * uTime + vec3(sin(uTime * 0.6 + aPhase) * 0.08, cos(uTime * 0.5 + aPhase * 1.3) * 0.08, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * aScale / -mv.z;
    vA = 0.6 + 0.4 * sin(uTime * 0.9 + aPhase * 6.0);
    vTint = aTint;
  }
`;
const frag = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uA;
  uniform vec3 uB;
  varying float vA;
  varying float vTint;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a = a * a * vA * uOpacity;
    gl_FragColor = vec4(mix(uA, uB, vTint) * a, a);
  }
`;

/** Пыль в пространстве — частицы с мерцанием, движение только от кадра. */
export const Dust: React.FC<{
  count?: number;
  box?: [number, number, number];
  center?: [number, number, number];
  size?: number;
  opacity?: number;
  seed?: number;
  drift?: [number, number, number];
}> = ({ count = 1500, box = [30, 18, 30], center = [0, 0, 0], size = 26, opacity = 1, seed = 7, drift = [0, 0.05, 0] }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const geo = useMemo(() => {
    const r = rng(seed);
    const pos = new Float32Array(count * 3);
    const sc = new Float32Array(count);
    const ph = new Float32Array(count);
    const ti = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = center[0] + (r() - 0.5) * box[0];
      pos[i * 3 + 1] = center[1] + (r() - 0.5) * box[1];
      pos[i * 3 + 2] = center[2] + (r() - 0.5) * box[2];
      sc[i] = 0.25 + Math.pow(r(), 3) * 1.6;
      ph[i] = r() * 10;
      ti[i] = r() < 0.75 ? 0 : 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aScale", new THREE.BufferAttribute(sc, 1));
    g.setAttribute("aPhase", new THREE.BufferAttribute(ph, 1));
    g.setAttribute("aTint", new THREE.BufferAttribute(ti, 1));
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, seed]);
  const theme = useTheme();
  const mat = useMemo(
    () =>
      lightBlend(new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: 1 },
          uOpacity: { value: 1 },
          uDrift: { value: new THREE.Vector3() },
          uA: { value: new THREE.Color(theme.light ? "#2a9aa1" : "#3fd3db") },
          uB: { value: new THREE.Color(theme.light ? "#e9a465" : "#ffc974") },
        },
      }), theme),
    [theme],
  );
  mat.uniforms.uTime.value = frame / fps;
  mat.uniforms.uSize.value = size * (height / 1080);
  mat.uniforms.uOpacity.value = opacity * (theme.light ? 0.5 : 1);
  mat.uniforms.uDrift.value.set(...drift);
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};
