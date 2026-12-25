import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  PlaneGeometry,
  Shape,
  SphereGeometry,
} from "three";
import { HALF_PI, createKit, v2 } from "./kit";
import type { Model } from "./kit";

/** The plane, nose along +x. */
export const plane = (): Model => {
  const k = createKit();
  const { put, cyl } = k;
  const body = [
    [0, -7.2], [0.28, -6.7], [0.55, -5.6], [0.88, -4], [1.05, -2.4], [1.08, 3.4],
    [1, 4.6], [0.78, 5.6], [0.45, 6.3], [0.18, 6.62], [0, 6.7],
  ];
  put(new LatheGeometry(body.map(([r, x]) => v2(r, x)), 28).rotateZ(-HALF_PI), 0, 0, 0, { tone: 0.98 });
  const wing = (outline: number[][], thickness: number, x: number, y: number) =>
    put(new ExtrudeGeometry(new Shape(outline.map(([a, b]) => v2(a, b))), { depth: thickness, bevelEnabled: false }).rotateX(HALF_PI), x, y, 0, { tone: 0.85, lines: true });

  for (const s of [1, -1]) {
    wing([[1.7, s * 0.7], [-1.1, s * 0.7], [-3.5, s * 7.6], [-2.6, s * 7.6]], 0.2, 0.3, -0.35);
    wing([[-4.9, s * 0.3], [-6.5, s * 0.3], [-7.3, s * 2.7], [-6.6, s * 2.7]], 0.13, 0, 0.35);
    put(new BoxGeometry(0.75, 0.95, 0.1), -2.75, 0.02, s * 7.6, { tone: 1.1, rz: -0.35, lines: true });
    put(new CylinderGeometry(0.5, 0.42, 1.9, 18).rotateZ(-HALF_PI), 0.55, -0.98, s * 2.9, { tone: 0.7, lines: true });
    put(new CircleGeometry(0.4, 16).rotateY(HALF_PI), 1.52, -0.98, s * 2.9, { tone: 0.05 });
    for (let i = 0; i < 13; i++) put(new BoxGeometry(0.24, 0.32, 0.05), 3.1 - i * 0.55, 0.3, s * 1.045, { tone: 0.02, rx: -s * 0.28 });
    put(new BoxGeometry(1.1, 0.3, 0.05), 4.9, 0.45, s * 0.84, { tone: 0.02, rx: -s * 0.35, ry: s * 0.18 });
    put(new CylinderGeometry(0.32, 0.32, 0.24, 14), -0.9, -1.55, s * 1.1, { rx: HALF_PI, tone: 0.14 });
    cyl(0.07, 0.07, 0.7, -0.9, -1.5, s * 1.1, { tone: 0.5 }, 6);
  }
  put(new ExtrudeGeometry(new Shape([v2(-4.5, 0.7), v2(-6.7, 0.5), v2(-7.7, 3.7), v2(-6.8, 3.7)]), { depth: 0.18, bevelEnabled: false }), 0, 0, -0.09, { tone: 1, lines: true });
  put(new CylinderGeometry(0.26, 0.26, 0.3, 14), 4.5, -1.6, 0, { rx: HALF_PI, tone: 0.14 });
  cyl(0.06, 0.06, 0.8, 4.5, -1.5, 0, { tone: 0.5 }, 6);
  return k.finish();
};

/** One carriage of the train, travelling along +x. The leading one has a sloped nose. */
export const trainCar = (leading: boolean): Model => {
  const k = createKit();
  const { put, box } = k;
  const [half, floor, roof, curve] = [0.92, 0.62, 2.72, 0.34];
  const section = new Shape();
  section.moveTo(-half, floor);
  section.lineTo(-half, roof - curve * 1.4);
  section.quadraticCurveTo(-half, roof - 0.05, -half + curve * 1.3, roof);
  section.lineTo(half - curve * 1.3, roof);
  section.quadraticCurveTo(half, roof - 0.05, half, roof - curve * 1.4);
  section.lineTo(half, floor);
  section.closePath();
  const length = leading ? 3.5 : 5.2;
  put(new ExtrudeGeometry(section, { depth: length, bevelEnabled: false, curveSegments: 5 }).rotateY(HALF_PI), -2.6, 0, 0, { tone: 0.92, lines: true, lineAngle: 50 });

  if (leading) {
    // The nose is the same section, shrinking and dropping towards the front.
    const rings = 9;
    const outline = section.getPoints(5);
    const m = outline.length;
    const points: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= rings; i++) {
      const u = i / rings;
      const drop = 1 - Math.pow(u, 2.3);
      const narrow = 1 - Math.pow(u, 2.6) * 0.42;
      outline.forEach((a) => points.push(0.9 + u * 2.75, floor + (a.y - floor) * (0.2 + 0.8 * drop), a.x * narrow));
    }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = i * m + j;
        const b = a + m;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const cap = points.length / 3;
    points.push(...points.slice(rings * m * 3, (rings + 1) * m * 3));
    for (let j = 1; j < m - 1; j++) index.push(cap, cap + j, cap + j + 1);
    const nose = new BufferGeometry();
    nose.setAttribute("position", new Float32BufferAttribute(points, 3));
    nose.setIndex(index);
    nose.computeVertexNormals();
    // Turn every normal outwards and flatten it lengthways, so the light matches the carriage behind.
    const n = nose.attributes.normal;
    const p = nose.attributes.position;
    for (let i = 0; i < n.count; i++) {
      const inwards = n.getZ(i) * p.getZ(i) < -1e-4 || (Math.abs(p.getZ(i)) < 0.6 && n.getY(i) < 0);
      const sign = inwards ? -1 : 1;
      const [x, y, z] = [n.getX(i) * sign * 0.35, Math.max(n.getY(i) * sign, 0), n.getZ(i) * sign];
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(i, x / l, y / l, z / l);
    }
    put(nose, 0, 0, 0, { tone: 0.92 });
    put(new PlaneGeometry(1.15, 1.1).rotateY(HALF_PI).rotateZ(1.02), 2.42, 2.17, 0, { tone: 0.02 });
    for (const z of [0.52, -0.52]) put(new SphereGeometry(0.13, 10, 8), 3.5, 1, z, { glow: 1 });
    box(0.9, 0.42, 1.9, 1.55, 1.68, 0, { tone: 0.02, lines: false });
  }

  const from = -2.35;
  const to = leading ? 0.75 : 2.35;
  const windows = leading ? 4 : 6;
  const pitch = (to - from) / windows;
  box(to - from, 0.62, 1.87, (from + to) / 2, 1.55, 0, { tone: 0.03, lines: false });
  for (let i = 0; i < windows; i++) {
    if (i === (leading ? 1 : 4)) continue; // the door is here
    box(pitch - 0.14, 0.46, 1.9, from + pitch * (i + 0.5), 1.63, 0, { glow: 0.95, lines: false });
  }
  box(length + (leading ? 2 : 0) - 0.1, 0.09, 1.89, 0, 1.12, 0, { tone: 0.2, lines: false });
  for (const x of leading ? [-1.9] : [-1.75, 1.75]) box(0.62, 1.5, 1.89, x, 0.82, 0, { tone: 0.72 });
  box(leading ? 1.6 : 2.6, 0.2, 1, leading ? -1.2 : 0, 2.7, 0, { tone: 0.5 });
  if (leading) {
    put(new BoxGeometry(0.06, 0.75, 0.06), -1.5, 3.2, 0, { rz: 0.6, tone: 0.7 });
    put(new BoxGeometry(0.06, 0.75, 0.06), -1.5, 3.72, 0, { rz: -0.6, tone: 0.7 });
    box(0.12, 0.06, 1.3, -1.28, 4, 0, { tone: 0.8, lines: false });
  }
  box(leading ? 5.6 : 4.9, 0.34, 1.5, leading ? 0.1 : 0, 0.36, 0, { tone: 0.14 });
  for (const x of leading ? [-1.8, -1, 1.4, 2.2] : [-1.9, -1.1, 1.1, 1.9])
    for (const z of [0.62, -0.62]) put(new CylinderGeometry(0.34, 0.34, 0.2, 16), x, 0.34, z * 1.18, { rx: HALF_PI, tone: 0.42 });
  return k.finish();
};
