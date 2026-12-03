import { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

import { easeInOutCubic, easeOutCubic, keys, mix, prog, rng } from "../lib/anim";
import { facts } from "../lib/content";
import { lightBlend, type Theme, themed, useTheme } from "../lib/theme";
import { Dust } from "../three/Dust";
import { Rig, Scene3D, useAspect } from "../three/Scene3D";
import { glowTexture, useLabel } from "../three/textures";
import { Layer, Stat } from "../ui/Overlay";

export const S3_DURATION = 540;
const STEP = 135;
const GAP = 16;

const glowMat = (c: THREE.Color, t: Theme) =>
  lightBlend(new THREE.SpriteMaterial({ map: glowTexture(), color: themed(t, c), depthWrite: false, toneMapped: false, transparent: true }), t);

/* ───────── лента-маршрут через все станции ───────── */
const ribbonVert = /* glsl */ `
  attribute float aU; attribute float aV;
  varying float vU; varying float vV; varying float vDepth;
  void main(){ vU = aU; vV = aV; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }
`;
const ribbonFrag = /* glsl */ `
  uniform float uTime; uniform float uReveal; uniform vec3 uTeal; uniform vec3 uAmber; uniform float uGain;
  varying float vU; varying float vV; varying float vDepth;
  void main(){
    vec3 teal = uTeal;
    vec3 amber = uAmber;
    vec3 col = mix(teal, amber, smoothstep(0.55, 1.0, vU) * 0.85);
    float p = fract(vU * 7.0 - uTime * 0.45) - 0.5;
    float pulse = exp(-p * p * 220.0);
    float edge = smoothstep(0.32, 0.5, abs(vV - 0.5));
    float body = (0.16 + 0.55 * edge + 1.6 * pulse) * uGain;
    float near = smoothstep(1.2, 3.4, vDepth);
    float a = min(body * near * step(vU, uReveal), 1.0);
    gl_FragColor = vec4(col * a, a);
  }
`;

function ribbonPoint(z: number, portrait: boolean) {
  return new THREE.Vector3((portrait ? 0 : 1.1) + 2.6 * Math.sin(z * 0.2 + 0.4), -1.35 + 0.8 * Math.sin(z * 0.13 + 1.0), z);
}

const Ribbon: React.FC<{ time: number; portrait: boolean }> = ({ time, portrait }) => {
  const theme = useTheme();
  const { geo, mat } = useMemo(() => {
    const N = 900;
    const W = 0.2;
    const pos = new Float32Array(N * 2 * 3);
    const u = new Float32Array(N * 2);
    const v = new Float32Array(N * 2);
    const idx: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const z = mix(14, -62, t);
      const p = ribbonPoint(z, portrait);
      const tan = ribbonPoint(z - 0.05, portrait).sub(p).normalize();
      const side = new THREE.Vector3().crossVectors(tan, up).normalize();
      side.applyAxisAngle(tan, Math.sin(z * 0.17) * 1.1);
      const a = p.clone().addScaledVector(side, W);
      const b = p.clone().addScaledVector(side, -W);
      pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
      u.set([t, t], i * 2);
      v.set([0, 1], i * 2);
      if (i < N - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aU", new THREE.BufferAttribute(u, 1));
    g.setAttribute("aV", new THREE.BufferAttribute(v, 1));
    g.setIndex(idx);
    const L = theme.light;
    const m = lightBlend(
      new THREE.ShaderMaterial({
        vertexShader: ribbonVert,
        fragmentShader: ribbonFrag,
        uniforms: {
          uTime: { value: 0 },
          uReveal: { value: 1 },
          uTeal: { value: L ? new THREE.Color(0, 0.5, 0.54) : new THREE.Color(0, 0.73, 0.77) },
          uAmber: { value: L ? new THREE.Color(0.9, 0.48, 0.2) : new THREE.Color(1.0, 0.6, 0.35) },
          uGain: { value: L ? 1.1 : 1 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      theme,
    );
    return { geo: g, mat: m };
  }, [portrait, theme]);
  mat.uniforms.uTime.value = time * 0.7;
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
};

/* ───────── станция 1: годы с 2005 ───────── */
const YEARS = 2026 - facts.since + 1;
const COL = new THREE.BoxGeometry(0.045, 1, 0.045).translate(0, 0.5, 0);

const Years: React.FC<{ f: number }> = ({ f }) => {
  const theme = useTheme();
  const l2005 = useLabel([{ text: String(facts.since), size: 96, weight: 700, color: "amber" }], { align: "center" });
  const l2026 = useLabel([{ text: "2026", size: 96, weight: 700, color: "accentPale" }], { align: "center" });
  const items = useMemo(
    () =>
      Array.from({ length: YEARS }, (_, i) => {
        const a = mix(-1.0, 1.0, i / (YEARS - 1));
        const R = 1.7;
        const first = i === 0;
        return {
          pos: new THREE.Vector3(R * Math.sin(a), -0.75, -R * (1 - Math.cos(a)) * 0.9),
          mat: new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }),
          cap: glowMat(first ? new THREE.Color(2.4, 1.6, 0.8) : new THREE.Color(0.6, 2.2, 2.3), theme),
          h: first ? 1.55 : 1.05,
        };
      }),
    [theme],
  );
  return (
    <group>
      {items.map((it, i) => {
        const t0 = 14 + i * 3;
        const g = prog(f, t0, t0 + 46, easeOutCubic);
        const flash = 1 - prog(f, t0 + 4, t0 + 40, easeOutCubic);
        it.mat.opacity = 0.35 + 0.65 * g;
        it.mat.color.setRGB(...((i === 0 ? [2.2, 1.5, 0.7] : [0.2 + flash * 0.9, 1.1 + flash * 1.2, 1.2 + flash * 1.2]) as [number, number, number]));
        themed(theme, it.mat.color);
        it.cap.opacity = g;
        const h = Math.max(0.001, it.h * g);
        return (
          <group key={i} position={it.pos}>
            <mesh geometry={COL} material={it.mat} scale={[1, h, 1]} />
            <sprite position={[0, h, 0]} scale={[0.16, 0.16, 1]} material={it.cap} />
          </group>
        );
      })}
      {l2005 && (
        <mesh position={[items[0].pos.x, -0.98, items[0].pos.z]} scale={[0.34 * l2005.aspect, 0.34, 1]} rotation={[0, 0.5, 0]} renderOrder={5}>
          <planeGeometry />
          <meshBasicMaterial map={l2005.texture} transparent opacity={prog(f, 20, 50)} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {l2026 && (
        <mesh position={[items[YEARS - 1].pos.x, -0.98, items[YEARS - 1].pos.z]} scale={[0.34 * l2026.aspect, 0.34, 1]} rotation={[0, -0.5, 0]} renderOrder={5}>
          <planeGeometry />
          <meshBasicMaterial map={l2026.texture} transparent opacity={prog(f, 14 + YEARS * 3, 14 + YEARS * 3 + 30)} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

/* ───────── станция 2: 250 учреждений ───────── */
const CUBE = new THREE.BoxGeometry(0.085, 0.085, 0.085);
const GRID_C = 25;
const GRID_R = 10;
const clientsPlan = (() => {
  const r = rng(250);
  return Array.from({ length: facts.clients }, (_, i) => {
    const c = i % GRID_C;
    const row = Math.floor(i / GRID_C);
    const grid = new THREE.Vector3((c - (GRID_C - 1) / 2) * 0.13, (row - (GRID_R - 1) / 2) * 0.13, 0);
    const dir = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    return { c, row, grid, from: dir.multiplyScalar(3 + r() * 3), at: 10 + r() * 62, spin: (r() - 0.5) * 8 };
  });
})();
export const clientsArrived = (f: number) => clientsPlan.filter((p) => f >= p.at + 26).length;

const Clients: React.FC<{ f: number }> = ({ f }) => {
  const theme = useTheme();
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(CUBE, new THREE.MeshBasicMaterial({ toneMapped: false }), facts.clients);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(facts.clients * 3), 3);
    return m;
  }, []);
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  const wave = (f - 85) * 0.42;
  clientsPlan.forEach((p, i) => {
    const t = prog(f, p.at, p.at + 56, easeOutCubic);
    o.position.copy(p.from).lerp(p.grid, t);
    o.rotation.set(p.spin * (1 - t), p.spin * 0.7 * (1 - t), 0);
    o.scale.setScalar(0.3 + 0.7 * t);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    const d = p.c + p.row * 0.7 - wave;
    const w = f > 85 ? Math.exp(-d * d * 0.12) : 0;
    const land = 1 - prog(f, p.at + 30, p.at + 60);
    const k = 0.25 + 0.75 * t;
    col.setRGB((0.04 + 0.9 * w + 0.6 * land) * k, (0.5 + 1.8 * w + 1.0 * land) * k, (0.55 + 1.9 * w + 1.0 * land) * k);
    if (theme.light) col.setRGB(0.02 + 0.1 * (1 - w), 0.42 + 0.22 * w + 0.1 * land, 0.46 + 0.22 * w + 0.1 * land).lerp(new THREE.Color(0.94, 0.96, 0.96), 1 - k);
    mesh.setColorAt(i, col);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return <primitive object={mesh} rotation={[-0.42, -0.42, 0.06]} />;
};

/* ───────── станция 3: 150 сотрудников — сеть ───────── */
const NODE = new THREE.IcosahedronGeometry(0.034, 1);
const staffPlan = (() => {
  const n = facts.staff;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts = Array.from({ length: n }, (_, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i;
    return new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad).multiplyScalar(1.15);
  });
  const order = pts.map((_, i) => i);
  const r = rng(150);
  const at = order.map(() => 8 + r() * 70);
  const edges: [number, number][] = [];
  pts.forEach((p, i) => {
    const near = pts
      .map((q, j) => [j, p.distanceToSquared(q)] as const)
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3);
    for (const [j] of near) if (i < j) edges.push([i, j]);
  });
  return { pts, at, edges };
})();
export const staffShown = (f: number) => staffPlan.at.filter((a) => f >= a + 10).length;

const Staff: React.FC<{ f: number }> = ({ f }) => {
  const theme = useTheme();
  const { mesh, lines, colors } = useMemo(() => {
    const m = new THREE.InstancedMesh(NODE, new THREE.MeshBasicMaterial({ toneMapped: false }), facts.staff);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(facts.staff * 3), 3);
    const pos = new Float32Array(staffPlan.edges.length * 6);
    staffPlan.edges.forEach(([a, b], k) => {
      pos.set([...staffPlan.pts[a].toArray(), ...staffPlan.pts[b].toArray()], k * 6);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const c = new Float32Array(staffPlan.edges.length * 6);
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const l = new THREE.LineSegments(g, lightBlend(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }), theme));
    return { mesh: m, lines: l, colors: c };
  }, [theme]);
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  const vis = staffPlan.at.map((a) => prog(f, a, a + 30, easeOutCubic));
  staffPlan.pts.forEach((p, i) => {
    o.position.copy(p);
    o.scale.setScalar(Math.max(0.001, vis[i]));
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    const flash = 1 - prog(f, staffPlan.at[i] + 4, staffPlan.at[i] + 34);
    const amber = i % 17 === 0;
    col.setRGB(amber ? 2.0 : 0.3 + flash * 1.2, amber ? 1.35 : 1.6 + flash, amber ? 0.6 : 1.7 + flash);
    mesh.setColorAt(i, themed(theme, col));
  });
  staffPlan.edges.forEach(([a, b], k) => {
    const e = Math.min(vis[a], vis[b]) * 0.55;
    if (theme.light) {
      // на светлом фоне линия — смесь фона и бирюзового
      const r = 0.98 - 0.98 * e;
      const gg = 0.98 - 0.45 * e;
      const b = 0.98 - 0.42 * e;
      colors.set([r, gg, b, r, gg, b], k * 6);
    } else colors.set([0, 0.7 * e, 0.75 * e, 0, 0.7 * e, 0.75 * e], k * 6);
  });
  (lines.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return (
    <group rotation={[0.35, f * 0.004, 0.1]}>
      <primitive object={mesh} />
      <primitive object={lines} />
    </group>
  );
};

/* ───────── станция 4: 24/7 ───────── */
const Clock: React.FC<{ f: number }> = ({ f }) => {
  const theme = useTheme();
  const segs = useMemo(() => {
    const outer = Array.from({ length: 24 }, (_, i) => ({
      geo: new THREE.TorusGeometry(1.3, 0.028, 8, 24, ((Math.PI * 2) / 24) * 0.78),
      rot: -(i * Math.PI * 2) / 24 + Math.PI / 2 - ((Math.PI * 2) / 24) * 0.78,
      mat: new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }),
    }));
    const inner = Array.from({ length: 7 }, (_, i) => ({
      geo: new THREE.TorusGeometry(0.92, 0.05, 8, 32, ((Math.PI * 2) / 7) * 0.84),
      rot: -(i * Math.PI * 2) / 7 + Math.PI / 2 - ((Math.PI * 2) / 7) * 0.84,
      mat: new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }),
    }));
    return { outer, inner, core: glowMat(new THREE.Color(0.6, 2.0, 2.1), theme), hand: glowMat(new THREE.Color(1.2, 2.6, 2.7), theme) };
  }, [theme]);
  const sweep = prog(f, 12, 78, easeInOutCubic);
  segs.outer.forEach((s, i) => {
    const on = prog(f, 12 + i * 2.75, 12 + i * 2.75 + 6);
    const hot = 1 - prog(f, 16 + i * 2.75, 16 + i * 2.75 + 30);
    s.mat.color.setRGB(0.05 + on * (0.2 + hot * 1.4), 0.25 + on * (1.2 + hot * 1.4), 0.27 + on * (1.3 + hot * 1.4));
    if (theme.light) s.mat.color.setRGB(0.86 - on * 0.86, 0.9 - on * (0.4 - hot * 0.1), 0.9 - on * (0.36 - hot * 0.1));
  });
  segs.inner.forEach((s, i) => {
    const on = prog(f, 80 + i * 5, 80 + i * 5 + 8);
    const hot = 1 - prog(f, 84 + i * 5, 84 + i * 5 + 36);
    s.mat.color.setRGB(0.12 + on * (1.6 + hot * 0.8), 0.08 + on * (1.05 + hot * 0.7), 0.04 + on * (0.45 + hot * 0.4));
    if (theme.light) s.mat.color.setRGB(0.9 + on * 0.04, 0.9 - on * 0.38, 0.9 - on * 0.68);
  });
  const ang = Math.PI / 2 - sweep * Math.PI * 2;
  segs.hand.opacity = sweep > 0 && sweep < 1 ? 1 : 0;
  segs.core.opacity = (0.4 + 0.6 * prog(f, 80, 120)) * (theme.light ? 0.45 : 1);
  return (
    <group rotation={[-0.5, 0.35, f * 0.001]}>
      {segs.outer.map((s, i) => (
        <mesh key={`o${i}`} geometry={s.geo} material={s.mat} rotation={[0, 0, s.rot]} />
      ))}
      {segs.inner.map((s, i) => (
        <mesh key={`i${i}`} geometry={s.geo} material={s.mat} rotation={[0, 0, s.rot]} />
      ))}
      <sprite position={[Math.cos(ang) * 1.3, Math.sin(ang) * 1.3, 0.01]} scale={[0.5, 0.5, 1]} material={segs.hand} />
      <sprite scale={[1.1, 1.1, 1]} material={segs.core} />
    </group>
  );
};

/* ───────── сцена ───────── */
const World: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { portrait, fit } = useAspect();
  const sx = portrait ? 0 : 1.85;
  const sy = portrait ? -0.75 : 0.05;
  const zc = (i: number) => -GAP * i;
  const camZ = keys(f, [
    [0, zc(0) + 10.5],
    [85, zc(0) + 6.0],
    [STEP, zc(1) + 7.2],
    [STEP + 85, zc(1) + 6.0],
    [STEP * 2, zc(2) + 7.2],
    [STEP * 2 + 85, zc(2) + 6.0],
    [STEP * 3, zc(3) + 7.2],
    [STEP * 4, zc(3) + 5.8],
  ]);
  // в перелётах — шире угол и крен: ощущение скорости
  const travel = [1, 2, 3].reduce((acc, i) => acc + Math.sin(Math.PI * prog(f, STEP * i - 50, STEP * i + 2)), 0);
  const sway = Math.sin(f * 0.008) * 0.18;
  const leave = (n: number) => Math.max(0.0001, 1 - prog(f, STEP * (n + 1) - 58, STEP * (n + 1) - 22, easeInOutCubic));
  return (
    <>
      <Rig
        position={[sx * 0.3 + sway, 0.3 + sy * 0.2, camZ + (fit - 1) * 6.5]}
        target={[sx * 0.6, sy * 0.55, camZ - 6]}
        fov={38 + travel * 5}
      />
      <Dust count={4000} box={[22, 14, 90]} center={[0, 0, -26]} size={20} opacity={0.75} seed={3} drift={[0, 0.03, 0]} />
      <Ribbon time={f / fps} portrait={portrait} />
      {/* станция уходит (сжимается) до того, как камера пролетит через её место */}
      <group position={[sx + (portrait ? 0 : 0.55), sy, zc(0)]} scale={leave(0)}>
        {f < STEP + 20 && <Years f={f} />}
      </group>
      <group position={[sx, sy, zc(1)]} scale={leave(1)}>
        {f > STEP - 60 && f < STEP * 2 + 20 && <Clients f={f - STEP} />}
      </group>
      <group position={[sx, sy, zc(2)]} scale={leave(2)}>
        {f > STEP * 2 - 60 && f < STEP * 3 + 20 && <Staff f={f - STEP * 2} />}
      </group>
      <group position={[sx, sy, zc(3)]}>{f > STEP * 3 - 60 && <Clock f={f - STEP * 3} />}</group>
    </>
  );
};

export const S3Numbers: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait } = useAspect();
  const place = portrait ? { left: 90, top: 150 } : { left: 140, top: 360 };
  const c = clientsArrived(f - STEP);
  const s = staffShown(f - STEP * 2);
  return (
    <>
      <Scene3D fov={38} bloom={1.15} threshold={0.2}>
        <World />
      </Scene3D>
      <Layer>
        <Stat eyebrow="на рынке с" value={String(facts.since)} start={18} end={STEP - 6} {...place} />
        {f >= STEP && (
          <Stat
            value={String(Math.max(1, c))}
            suffix={c >= facts.clients ? "+" : undefined}
            label={"государственных и частных\nучреждений ежегодно"}
            start={STEP + 14}
            end={STEP * 2 - 6}
            {...place}
          />
        )}
        {f >= STEP * 2 && (
          <Stat value={String(Math.max(1, s))} suffix={s >= facts.staff ? "+" : undefined} label="сотрудников" start={STEP * 2 + 14} end={STEP * 3 - 6} {...place} />
        )}
        {f >= STEP * 3 && <Stat value="24/7" label="техническая поддержка" start={STEP * 3 + 12} end={S3_DURATION + 30} {...place} />}
      </Layer>
    </>
  );
};
