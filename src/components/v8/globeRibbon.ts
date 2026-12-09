import * as THREE from "three";

/**
 * Лента внутри сцены глобуса /v8 — трёхмерная плоская полоса, которая честно уходит за шар (её
 * закрывает тело Земли по глубине). Путь задаётся точками в мировых координатах каждый кадр:
 * они равномерно пересэмплируются по длине, чуть сглаживаются, и по ним строится полоса.
 * Видимый кусок — от хвоста до головы (длина дуги, доли 0…1), ширина — по профилю вдоль пути.
 * Подача — как у ленты страницы (PageGL): та же бирюзовая гамма и свет.
 */
export type GlobeRibbon = {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /**
   * path — точки пути; head/tail — доли длины; width(f, p) — ширина в единицах мира в точке p (f∈[0,1]);
   * eye — положение камеры; face(f) — насколько полоса развёрнута к камере (0 — лежит на сфере, 1 — к камере)
   */
  update(
    path: THREE.Vector3[],
    head: number,
    tail: number,
    width: (f: number, p: THREE.Vector3) => number,
    eye: THREE.Vector3,
    face: (f: number) => number,
  ): void;
  /** общая непрозрачность полосы, 0…1 */
  setMix(k: number): void;
  dispose(): void;
};

const vertex = /* glsl */ `
  attribute float aS;
  varying float vS;
  varying vec3 vN;
  void main() {
    vS = aS;
    vN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uHead;
  uniform float uTail;
  uniform float uMix;
  varying float vS;
  varying vec3 vN;
  vec3 tealRamp(float l) {
    vec3 c = mix(vec3(0.0, 0.22, 0.25), vec3(0.0, 0.44, 0.48), smoothstep(0.05, 0.55, l));
    return mix(c, vec3(0.42, 0.82, 0.85), smoothstep(0.6, 1.0, l));
  }
  void main() {
    if (vS > uHead || vS < uTail) discard;
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) n = -n;
    vec3 L = normalize(vec3(-0.45, 0.65, 0.62));
    float diff = max(dot(n, L), 0.0);
    float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 48.0);
    gl_FragColor = vec4(tealRamp(0.2 + 0.75 * diff) + spec * 0.25, uMix);
  }
`;

/** Точек вдоль полосы. */
const N = 320;

export function createGlobeRibbon(): GlobeRibbon {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 2 * 3);
  const nrm = new Float32Array(N * 2 * 3);
  const s = new Float32Array(N * 2);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute("aS", new THREE.BufferAttribute(s, 1));
  const index: number[] = [];
  for (let i = 0; i < N - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    side: THREE.DoubleSide,
    uniforms: { uHead: { value: 0 }, uTail: { value: 0 }, uMix: { value: 1 } },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;

  const pts = Array.from({ length: N }, () => new THREE.Vector3());
  const tmp = Array.from({ length: N }, () => new THREE.Vector3());
  const t = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  const n = new THREE.Vector3();

  return {
    mesh,
    update(path, head, tail, width, eye, face) {
      mat.uniforms.uHead.value = head;
      mat.uniforms.uTail.value = tail;
      if (path.length < 2) return;
      // равномерно по длине
      const acc = [0];
      for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + path[i].distanceTo(path[i - 1]));
      const total = acc[acc.length - 1] || 1;
      let j = 0;
      for (let i = 0; i < N; i++) {
        const d = (i / (N - 1)) * total;
        while (j < path.length - 2 && acc[j + 1] < d) j++;
        const k = (d - acc[j]) / (acc[j + 1] - acc[j] || 1);
        pts[i].lerpVectors(path[j], path[j + 1], Math.min(1, Math.max(0, k)));
      }
      // сглаживание стыков (граница → отрыв → дуга вокруг шара)
      for (let it = 0; it < 6; it++) {
        for (let i = 1; i < N - 1; i++) tmp[i].copy(pts[i - 1]).add(pts[i + 1]).multiplyScalar(0.5).lerp(pts[i], 0.5);
        for (let i = 1; i < N - 1; i++) pts[i].copy(tmp[i]);
      }
      for (let i = 0; i < N; i++) {
        const p = pts[i];
        t.subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
        // полоса лежит на сфере (нормаль — от центра Земли) и чуть развёрнута к камере: у края шара
        // не становится ребром и не пропадает
        const k = face(i / (N - 1));
        up.copy(p).normalize().multiplyScalar(1 - k).add(n.subVectors(eye, p).normalize().multiplyScalar(k)).normalize();
        side.crossVectors(t, up).normalize();
        n.crossVectors(side, t).normalize();
        const f = i / (N - 1);
        const w = width(f, p) / 2;
        pos.set([p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w], i * 6);
        nrm.set([n.x, n.y, n.z, n.x, n.y, n.z], i * 6);
        s[i * 2] = f;
        s[i * 2 + 1] = f;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.normal.needsUpdate = true;
      geo.attributes.aS.needsUpdate = true;
    },
    setMix(k) {
      if (mat.uniforms.uMix.value === k) return;
      mat.uniforms.uMix.value = k;
      const on = k < 1;
      if (mat.transparent !== on) {
        mat.transparent = on;
        mat.needsUpdate = true;
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
