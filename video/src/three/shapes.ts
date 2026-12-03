import * as THREE from "three";

import { PolylineCurve3 } from "./Polyline";

export function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Плита со скруглёнными углами (лицевая сторона — +Z) и контур её лица. */
export function slab(w: number, h: number, d: number, r: number) {
  const shape = roundedRect(w, h, r);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 8 });
  geo.translate(0, 0, -d / 2);
  const pts = shape.getPoints(10).map((p) => new THREE.Vector3(p.x, p.y, d / 2 + 0.014));
  const edge = new THREE.TubeGeometry(new PolylineCurve3(pts, true), 400, 0.006, 5, false);
  return { geo, edge };
}
