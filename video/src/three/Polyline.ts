import * as THREE from "three";

/** Ломаная с параметризацией по длине — для трубок с острыми углами (контуры знака, границы стран). */
export class PolylineCurve3 extends THREE.Curve<THREE.Vector3> {
  private readonly pts: THREE.Vector3[];
  private readonly acc: number[];
  private readonly total: number;
  constructor(pts: THREE.Vector3[], closed = false) {
    super();
    this.pts = closed ? [...pts, pts[0].clone()] : pts;
    this.acc = [0];
    for (let i = 1; i < this.pts.length; i++) this.acc.push(this.acc[i - 1] + this.pts[i].distanceTo(this.pts[i - 1]));
    this.total = this.acc[this.acc.length - 1];
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const d = Math.min(1, Math.max(0, t)) * this.total;
    let lo = 0;
    let hi = this.acc.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (this.acc[m] < d) lo = m;
      else hi = m;
    }
    const seg = this.acc[hi] - this.acc[lo] || 1;
    return target.copy(this.pts[lo]).lerp(this.pts[hi], (d - this.acc[lo]) / seg);
  }
}

/** Трубка, которую можно «прорисовывать» — индексы идут вдоль пути. */
export function tube(curve: THREE.Curve<THREE.Vector3>, segments: number, radius: number, radial = 6) {
  const g = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const per = radial * 6;
  return {
    geometry: g,
    setProgress(p: number) {
      const n = Math.round(Math.min(1, Math.max(0, p)) * segments);
      g.setDrawRange(0, n * per);
    },
  };
}
