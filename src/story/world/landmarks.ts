import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  OctahedronGeometry,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { HALF_PI, archShape, createKit, v2 } from "./kit";
import type { Model } from "./kit";

const TAU = Math.PI * 2;

/** University of Sialkot: brick wings that step down from a white-columned centre. */
const university = (): Model => {
  const k = createKit();
  const { box, cyl, arch, put } = k;
  const window = (x: number, y: number, z: number, lit: boolean, w = 0.78, h = 1.05) => {
    put(new ShapeGeometry(archShape(w + 0.2, h + 0.12, false, 0.42), 5), x, y - 0.04, z + 0.02, { tone: 0.75 });
    put(new ShapeGeometry(archShape(w, h, false, 0.42), 5), x, y, z + 0.05, { tone: 0.05, glow: lit ? 0.95 : 0.45 });
    box(w + 0.34, 0.12, 0.2, x, y - 0.16, z + 0.06, { tone: 1.1, lines: false });
  };
  const parapet = (from: number, to: number, y: number, z: number, d: number) => {
    const count = Math.round((to - from) / 1.05);
    const w = (to - from) / count;
    box(to - from + 0.16, 0.62, 0.4, (from + to) / 2, y, z, { tone: 0.55 });
    box(0.4, 0.62, d, from + 0.1, y, z - d / 2, { tone: 0.5 });
    box(0.4, 0.62, d, to - 0.1, y, z - d / 2, { tone: 0.5 });
    for (let i = 0; i < count; i++)
      put(new ShapeGeometry(archShape(w * 0.72, 0.42, false, 0.4), 5), from + w * (i + 0.5), y + 0.1, z + 0.22, { tone: 1.15 });
  };

  box(29, 0.4, 7.4, 0, 0, 0.2, { tone: 0.3 });
  // Wings: a tall block beside the centre, a lower one outside it.
  for (const s of [-1, 1]) {
    box(5.4, 8.3, 5, s * 7.1, 0.4, -1.6, { tone: 0.5 });
    box(4.5, 6.3, 4.6, s * 12, 0.4, -1.7, { tone: 0.47 });
    parapet(s * 7.1 - 2.7, s * 7.1 + 2.7, 8.7, 0.75, 4.6);
    parapet(s * 12 - 2.25, s * 12 + 2.25, 6.7, 0.45, 4.2);
    for (let row = 0; row < 4; row++) {
      const y = 0.95 + row * 2;
      for (let i = 0; i < 4; i++) window(s * 7.1 - 1.95 + i * 1.3, y, 0.9, (i * 3 + row * 5) % 4 === 0);
      box(5.44, 0.12, 0.1, s * 7.1, y + 1.42, 0.92, { tone: 0.16, lines: false });
      if (row > 2) continue;
      for (let i = 0; i < 3; i++) window(s * 12 - 1.4 + i * 1.4, y, 0.6, (i * 2 + row * 3) % 5 === 1);
      box(4.54, 0.12, 0.1, s * 12, y + 1.42, 0.62, { tone: 0.16, lines: false });
    }
  }
  // Centre block.
  box(9.4, 9.2, 5.4, 0, 0.4, -1.5, { tone: 0.44 });
  box(9.6, 2.7, 5, 0, 9.9, -1.8, { tone: 0.52 });
  parapet(-4.8, 4.8, 12.6, 0.52, 4.6);
  for (let i = 0; i < 5; i++) window(-3.5 + i * 1.75, 10.5, 0.7, i === 2, 1, 1.35);
  box(9.7, 0.14, 0.1, 0, 12.3, 0.74, { tone: 0.16, lines: false });
  for (const x of [-3.55, -1.9, 1.9, 3.55]) {
    window(x, 5.1, 1.2, x < 0, 1, 1.4);
    window(x, 2.2, 1.2, x > 2, 1, 1.4);
  }
  window(0, 5.1, 1.2, true, 1.15, 1.5);
  box(9.44, 0.14, 0.1, 0, 4.3, 1.22, { tone: 0.16, lines: false });
  // Portico: slab, two brick piers, six white columns and the crest.
  box(10.6, 0.5, 2.6, 0, 9.4, 1.6, { tone: 1.1 });
  box(4.9, 2.6, 0.5, 0, 6.8, 2.1, { tone: 0.58 });
  for (const x of [-2.2, 2.2]) box(0.7, 6.4, 0.6, x, 0.4, 2.1, { tone: 0.52 });
  for (const x of [-4.9, -3.75, -2.95, 2.95, 3.75, 4.9]) {
    cyl(0.2, 0.22, 9, x, 0.4, 2.6, { tone: 1.2 }, 14);
    box(0.62, 0.22, 0.62, x, 0.4, 2.6, { tone: 1 });
  }
  put(new CylinderGeometry(1.08, 1.08, 0.14, 36), 0, 8.15, 2.42, { rx: HALF_PI, tone: 0.12, lines: true });
  put(new TorusGeometry(0.98, 0.07, 6, 36), 0, 8.15, 2.5, { tone: 1.2 });
  put(new TorusGeometry(0.66, 0.045, 6, 30), 0, 8.15, 2.5, { tone: 1.2 });
  put(new OctahedronGeometry(0.4), 0, 8.2, 2.5, { glow: 1, scale: [0.55, 1.1, 0.3] });
  // Entrance.
  arch(2.5, 3, 0, 1, 1.24, { point: 0.3, glow: 0.8, tone: 0.9, depth: 0.3 });
  for (const x of [-0.62, 0, 0.62]) box(0.08, 2.5, 0.08, x, 1, 1.34, { tone: 0.05, lines: false });
  k.steps(4, 1.7, 4, 0.8, 0, 0.2, 4.1, { tone: 0.75 });
  // Flag, hedges and palms.
  cyl(0.04, 0.05, 2.2, 0, 13.2, -0.4, { tone: 1 }, 6);
  put(new PlaneGeometry(1.1, 0.65), 0.58, 15, -0.4, { glow: 0.8 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) k.bush(s * (3.1 + i * 1.25), 4.4 + (i % 2) * 0.35, 0.55, 0.3);
    k.palm(s * 5.6, 3.6, 0.72, 0.3);
    k.palm(s * 3, 4, 0.55, 0.3);
    k.tree(s * 13.4, 3.4, 1.5, 0.3);
  }
  return k.finish();
};

/** Clock Tower, Sialkot: five narrowing storeys on a roundabout, with evening traffic around it. */
const clockTower = (): Model => {
  const k = createKit();
  const { box, cyl, arch, put } = k;
  // The island: a ring wall, a fence and pointed steps.
  cyl(5.5, 5.6, 0.35, 0, 0, 0, { tone: 0.7, lines: true }, 48);
  cyl(5.15, 5.15, 0.12, 0, 0.35, 0, { tone: 0.24 }, 48);
  put(new TorusGeometry(5.38, 0.05, 5, 64), 0, 1.02, 0, { rx: HALF_PI, tone: 1 });
  put(new TorusGeometry(5.38, 0.035, 5, 64), 0, 0.72, 0, { rx: HALF_PI, tone: 0.8 });
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * TAU;
    box(0.07, 0.72, 0.07, Math.cos(a) * 5.38, 0.35, Math.sin(a) * 5.38, { tone: 0.95, lines: false });
  }
  for (let i = 0; i < 4; i++)
    box(6.6 - i * 0.75, 0.16, 6.6 - i * 0.75, 0, 0.42 + i * 0.16, 0, { tone: i % 2 ? 0.95 : 0.42, ry: Math.PI / 4 });

  const width = [3.5, 3.15, 2.65, 2.3, 2.1];
  const height = [3.7, 3.1, 2.6, 2.3, 2.75];
  let y = 1.02;
  width.forEach((w, i) => {
    const h = height[i];
    const base = y;
    box(w, h, w, 0, base, 0, { tone: 0.42 });
    k.fourSides(() => {
      // White corner stones, long and short in turn.
      for (const s of [-1, 1])
        for (let q = 0; q < Math.floor(h / 0.36); q++)
          box(q % 2 ? 0.44 : 0.26, 0.3, 0.07, s * (w / 2 - (q % 2 ? 0.22 : 0.13)), base + 0.05 + q * 0.36, w / 2, { tone: 1.05, lines: false });
      if (i === 0) {
        arch(1.15, 2.35, 0, base, w / 2, { round: true, glow: 0.95, frame: 0.28, depth: 0.28 });
        box(2.2, 0.16, 0.3, 0, base + 2.95, w / 2 + 0.05, { tone: 1 });
      } else if (i === 1) {
        arch(1.05, 1.5, 0, base + 1.15, w / 2, { round: true, glow: 0.85, frame: 0.17 });
        box(1.9, 0.5, 0.1, 0, base + 0.42, w / 2 + 0.06, { glow: 1, lines: false });
        box(1.7, 0.12, 0.3, 0, base + 1, w / 2 + 0.05, { tone: 1 });
      } else if (i < 4) {
        arch(0.72, 1.4, 0, base + 0.5, w / 2, { round: true, glow: 0.9, frame: 0.16 });
        box(1.3, 0.12, 0.26, 0, base + 0.38, w / 2 + 0.06, { tone: 1 });
      } else {
        for (const s of [-1, 1]) arch(0.36, 0.85, s * 0.32, base + 0.22, w / 2, { round: true, glow: 0.85, frame: 0.08, depth: 0.1 });
        put(new CylinderGeometry(0.74, 0.74, 0.14, 36), 0, base + 1.86, w / 2 + 0.05, { rx: HALF_PI, tone: 1.1, lines: true });
        put(new CircleGeometry(0.62, 36), 0, base + 1.86, w / 2 + 0.14, { glow: 1 });
        for (let n = 0; n < 12; n++) {
          const a = (n / 12) * TAU;
          put(new BoxGeometry(0.05, 0.13, 0.03), Math.sin(a) * 0.52, base + 1.86 + Math.cos(a) * 0.52, w / 2 + 0.16, { tone: 0, rz: -a });
        }
        put(new BoxGeometry(0.07, 0.46, 0.04), 0.09, base + 2.02, w / 2 + 0.17, { tone: 0, rz: -0.5 });
        put(new BoxGeometry(0.06, 0.38, 0.04), -0.17, base + 1.92, w / 2 + 0.17, { tone: 0, rz: 1.25 });
      }
    });
    y += h;
    box(w + 0.62, 0.17, w + 0.62, 0, y - 0.05, 0, { tone: 1.05 });
    box(w + 0.34, 0.16, w + 0.34, 0, y - 0.21, 0, { tone: 0.75 });
  });
  // Ribbed dome.
  cyl(1.05, 1.15, 0.4, 0, y + 0.12, 0, { tone: 0.85, lines: true }, 12);
  k.dome(1.05, 1.15, 0, y + 0.5, 0, { tone: 0.62, flat: true, lines: true, lineAngle: 18 }, 12);
  cyl(0.24, 0.3, 0.3, 0, y + 1.58, 0, { tone: 1 }, 8);
  cyl(0, 0.12, 0.55, 0, y + 1.88, 0, { tone: 1.1 }, 8);

  // The bazaar behind, with lit signs.
  const shops: [number, number, number, number][] = [
    [-13, 3.6, 4.4, 0.3], [-9.6, 2.9, 5.6, 0.6], [-6.9, 2.3, 3.6, 0.2], [7, 2.5, 4, 0.5], [9.9, 3, 5.2, 0.25], [13.1, 3.2, 3.8, 0.55],
  ];
  shops.forEach(([x, w, h, sign], i) => {
    const z = -4.4 + (i % 2) * 0.3;
    box(w, h, 2.8, x, 0, z, { tone: 0.27 });
    box(w + 0.2, 0.18, 3, x, h, z, { tone: 0.55 });
    box(w * 0.86, 1.25, 0.08, x, 0.1, z + 1.42, { glow: 0.85, lines: false });
    box(w * (0.5 + sign * 0.4), 0.85, 0.1, x, h - 1.5, z + 1.46, { glow: 0.75 + sign * 0.4, lines: false });
    put(new BoxGeometry(w * 0.94, 0.07, 0.8), x, 1.65, z + 1.75, { tone: 0.7, rx: 0.35, lines: true });
  });

  // Long-exposure light trails of the traffic around the island.
  const trail = (radius: number, from: number, length: number, stretch: number, glow: number, lift: number) =>
    put(new TorusGeometry(radius, 0.045, 4, 70, length), 0, 0.12 + lift, 0, { rx: HALF_PI, ry: from, scale: [stretch, 1, 1], glow });
  trail(6, 0, TAU, 1.12, 1, 0);
  trail(6.25, 0, TAU, 1.32, 0.8, 0.06);
  trail(6.1, 0, TAU, 1.62, 0.95, 0.1);
  trail(6.3, 0, TAU, 1.95, 0.7, 0.02);
  const car = (x: number, z: number, turn: number) =>
    k.at(x, 0.1, z, 1, turn, () => {
      box(1.9, 0.42, 0.85, 0, 0.18, 0, { tone: 0.95 });
      box(1.05, 0.36, 0.74, -0.1, 0.6, 0, { tone: 0.2 });
      box(0.95, 0.06, 0.76, -0.1, 0.96, 0, { tone: 0.95 });
      for (const s of [-1, 1]) put(new SphereGeometry(0.08, 6, 5), 0.96, 0.42, s * 0.28, { glow: 1 });
      for (const a of [-0.6, 0.6]) for (const s of [-1, 1]) put(new CylinderGeometry(0.2, 0.2, 0.12, 12), a, 0.2, s * 0.42, { rx: HALF_PI, tone: 0.12 });
    });
  car(-9.6, 3.2, 0.5);
  car(9.2, 3.7, -0.55);
  car(12.4, 1.2, -1.1);
  k.lamp(-6.6, 4.6, 3.2);
  k.lamp(6.8, 4.6, 3.2);
  return k.finish();
};

/** Mazar-e-Quaid, Karachi: sloped white walls, tall pointed arches and one great dome. */
const mazar = (): Model => {
  const k = createKit();
  const { box, cyl, put } = k;
  const bottom = 9.4;
  const top = 8;
  const wall = 7.1;
  k.at(0, 0, -0.3, 1.1, -0.52, () => {
    [13, 12.2, 11.4].forEach((w, i) => box(w, 0.32, w, 0, i * 0.32, 0, { tone: 0.5 + i * 0.1 }));
    k.at(0, 0.96, 0, 1, 0, () => {
      put(new CylinderGeometry(top * Math.SQRT1_2, bottom * Math.SQRT1_2, wall, 4, 1).rotateY(Math.PI / 4), 0, wall / 2, 0, { tone: 0.93, flat: true, lines: true });
      k.fourSides(() => {
        const slope = -Math.atan((bottom - top) / 2 / wall);
        // Everything on the wall is drawn upright, then leaned back with it.
        const onWall = (g: ShapeGeometry | ExtrudeGeometry | PlaneGeometry, x: number, y: number, lift: number, tone: number, lines = false) => {
          g.translate(x, y, lift);
          put(g, 0, 0, bottom / 2, { rx: slope, tone, lines, lineAngle: 50 });
        };
        const archW = 2.7;
        const archH = 5.8;
        const halfOpening = (y: number) => (y > archH + 0.3 ? 0 : (archW / 2 + 0.34) * Math.sqrt(Math.max(0, 1 - Math.pow(y / (archH + 0.3), 2.6))));
        const rows = 17;
        const tile = wall / rows;
        for (let r = 0; r < rows; r++) {
          const y = tile * (r + 0.5);
          const half = bottom / 2 - ((bottom - top) / 2) * (y / wall);
          for (let c = -8; c <= 8; c++) {
            const x = c * 0.62 + (r % 2 ? 0.31 : 0);
            if (Math.abs(x) > half - 0.36 || Math.abs(x) - 0.26 < halfOpening(y)) continue;
            onWall(new PlaneGeometry(0.47, tile * 0.62), x, y, 0.03, (r + c) % 2 ? 0.8 : 0.86);
          }
        }
        onWall(new ShapeGeometry(archShape(archW, archH, false, 2.05), 14), 0, 0, 0.05, 0.02);
        const ring = archShape(archW + 0.4, archH + 0.3, false, 1.85);
        ring.holes.push(new Path(archShape(archW, archH, false, 2.05).getPoints(14)));
        onWall(new ExtrudeGeometry(ring, { depth: 0.12, bevelEnabled: false, curveSegments: 14 }), 0, 0, 0, 1.15, true);
        // Raised corners, stepping down towards the middle of each wall.
        const c = top / 2;
        box(1.7, 0.95, 0.5, c - 0.85, wall, c - 0.25, { tone: 0.95 });
        box(1.7, 0.95, 0.5, -c + 0.85, wall, c - 0.25, { tone: 0.95 });
        box(0.8, 0.45, 0.5, c - 2.1, wall, c - 0.25, { tone: 0.95 });
        box(0.8, 0.45, 0.5, -c + 2.1, wall, c - 0.25, { tone: 0.95 });
      });
      // Drum with groups of three screened windows, then the dome.
      cyl(3.86, 3.9, 1.35, 0, wall, 0, { tone: 0.98 }, 64);
      for (let side = 0; side < 4; side++)
        for (const n of [-1, 0, 1]) {
          const a = side * HALF_PI + n * 0.24;
          k.at(Math.sin(a) * 3.88, wall + 0.16, Math.cos(a) * 3.88, 1, a, () => k.arch(0.56, 1.05, 0, 0, 0, { round: true, glow: 0.5, frame: 0.08, depth: 0.08, lines: false }));
        }
      put(new TorusGeometry(3.88, 0.05, 6, 64), 0, wall + 1.36, 0, { rx: HALF_PI, tone: 0.7 });
      k.dome(3.86, 4.1, 0, wall + 1.35, 0, { tone: 1.02 }, 64);
    });
    for (const [x, z] of [[-2.4, 5.6], [0.7, 5.9], [1.2, 5.8], [3.6, 5.5], [5.7, 2.2]]) k.person(x, z, 0.64);
  });
  k.palm(-11.6, -1.8, 1.25);
  k.palm(-13.4, 2.4, 1);
  k.palm(11.8, -2.2, 1.3);
  k.palm(13.3, 2.2, 1.05);
  k.lamp(-9.4, 4.6, 2.8);
  k.lamp(9.8, 4.6, 2.8);
  return k.finish();
};

/** Daska: a tractor at work in the field, for the farm business there. */
const tractor = (): Model => {
  const k = createKit();
  const { box, cyl, put } = k;
  // Ploughed field, with young crop behind and in front.
  box(29.4, 0.3, 12.6, 0, 0, 0, { tone: 0.2 });
  for (let i = 0; i < 11; i++)
    put(new CylinderGeometry(0.42, 0.42, 29, 3, 1).rotateZ(HALF_PI), 0, 0.3, -5.5 + i * 1.1, { tone: i % 2 ? 0.42 : 0.32, flat: true, scale: [1, 0.75, 1] });
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 230; i++) {
    const front = random() > 0.72;
    const x = -14 + random() * 28;
    const z = front ? 5.2 + random() * 0.8 : -5.9 + random() * 1.9;
    const h = front ? 0.5 + random() * 0.3 : 1.1 + random() * 0.7;
    cyl(0.02, 0.04, h, x, 0.4, z, { tone: 0.55 }, 3);
    put(new OctahedronGeometry(0.12), x, h + 0.5, z, { tone: 0.95, scale: [1, 2.4, 1] });
  }

  const wheel = (r: number, w: number, x: number, z: number, lugs: number) => {
    const out = Math.sign(z);
    const profile: [number, number][] = [[0.6, -0.5], [0.93, -0.5], [1, -0.32], [1, 0.32], [0.93, 0.5], [0.6, 0.5]];
    put(new LatheGeometry(profile.map(([a, b]) => v2(a * r, b * w)), 40).rotateX(HALF_PI), x, r, z, { tone: 0.3 });
    put(new CylinderGeometry(r * 0.62, r * 0.62, w * 0.8, 32), x, r, z, { rx: HALF_PI, tone: 0.95, lines: true });
    put(new CylinderGeometry(r * 0.47, r * 0.47, w * 0.86, 28), x, r, z, { rx: HALF_PI, tone: 0.5, lines: true });
    put(new CylinderGeometry(r * 0.2, r * 0.26, w * 1.1, 16), x, r, z, { rx: HALF_PI, tone: 0.95, lines: true });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      put(new CylinderGeometry(0.035 * r, 0.035 * r, 0.1, 6), x + Math.cos(a) * r * 0.36, r + Math.sin(a) * r * 0.36, z + out * w * 0.45, { rx: HALF_PI, tone: 1.1 });
    }
    for (let i = 0; i < lugs; i++)
      for (const s of [-1, 1]) {
        const a = ((i + (s > 0 ? 0.5 : 0)) / lugs) * TAU;
        put(new BoxGeometry(r * 0.09, r * 0.09, w * 0.56).rotateY(s * 0.5), x + Math.cos(a) * r * 1.02, r + Math.sin(a) * r * 1.02, z + s * w * 0.25, { rz: a, tone: 0.42 });
      }
  };

  k.at(0.2, 0.62, 0, 2.45, -0.42, () => {
    for (const s of [1, -1]) {
      wheel(1.55, 0.72, -1.55, s * 1.22, 18);
      wheel(0.92, 0.48, 2.15, s * 1.12, 14);
      // Mudguards over the back wheels, steps and lights.
      put(new CylinderGeometry(1.78, 1.78, 0.78, 26, 1, true, Math.PI - 0.75, 2), -1.55, 1.55, s * 1.22, { rx: HALF_PI, tone: 0.9 });
      box(0.5, 0.06, 0.4, 0.05, 0.85, s * 0.85, { tone: 0.7 });
      box(0.5, 0.06, 0.4, 0.05, 0.5, s * 0.85, { tone: 0.7 });
      put(new SphereGeometry(0.15, 12, 8), 3.03, 2.18, s * 0.36, { glow: 1, scale: [0.6, 1, 1] });
      put(new SphereGeometry(0.09, 8, 6), -0.42, 3.98, s * 0.6, { glow: 1 });
      for (let i = 0; i < 6; i++) box(0.09, 0.42, 0.04, 1.15 + i * 0.24, 1.72, s * 0.585, { tone: 0.12, lines: false });
      box(1.9, 0.06, 0.03, 1.6, 2.28, s * 0.59, { tone: 1.2, lines: false });
    }
    // Chassis, axles and front weights.
    box(4.2, 0.42, 0.8, 0.7, 0.92, 0, { tone: 0.3 });
    put(new CylinderGeometry(0.13, 0.13, 2.3, 10), 2.15, 0.92, 0, { rx: HALF_PI, tone: 0.4 });
    put(new CylinderGeometry(0.2, 0.2, 2.4, 10), -1.55, 1.55, 0, { rx: HALF_PI, tone: 0.4 });
    for (let i = 0; i < 5; i++) box(0.42, 0.55, 0.15, 3.18, 0.85, -0.36 + i * 0.18, { tone: 0.55 });
    // Bonnet: a rounded section, pushed out along the length.
    const hood = new Shape();
    hood.moveTo(-0.58, 0);
    hood.lineTo(-0.58, 0.82);
    hood.quadraticCurveTo(-0.56, 1.16, -0.2, 1.2);
    hood.lineTo(0.2, 1.2);
    hood.quadraticCurveTo(0.56, 1.16, 0.58, 0.82);
    hood.lineTo(0.58, 0);
    hood.closePath();
    put(new ExtrudeGeometry(hood, { depth: 2.75, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 6 }).rotateY(HALF_PI), 0.18, 1.38, 0, { tone: 0.95, lines: true, lineAngle: 60 });
    box(0.06, 0.85, 0.86, 3.05, 1.5, 0, { tone: 0.08 });
    for (let i = 0; i < 6; i++) box(0.05, 0.04, 0.84, 3.09, 1.56 + i * 0.14, 0, { tone: 0.8, lines: false });
    // Exhaust.
    cyl(0.1, 0.1, 0.75, 1.75, 2.55, 0.3, { tone: 0.35 }, 12);
    cyl(0.055, 0.055, 1.05, 1.75, 3.2, 0.3, { tone: 0.85 }, 10);
    // Cab: posts, glass, seat, wheel and roof.
    box(1.95, 0.55, 1.5, -1.1, 1.35, 0, { tone: 0.88 });
    box(0.6, 0.18, 0.62, -1.45, 1.92, 0, { tone: 0.15 });
    box(0.14, 0.75, 0.62, -1.78, 1.98, 0, { tone: 0.15 });
    put(new TorusGeometry(0.27, 0.035, 6, 20), -0.62, 2.5, 0, { ry: HALF_PI, rz: -0.5, tone: 0.8 });
    for (const x of [-2.02, -0.2]) for (const z of [0.7, -0.7]) box(0.09, 1.95, 0.09, x, 1.9, z, { tone: 0.95 });
    for (const z of [0.7, -0.7]) box(0.07, 1.95, 0.07, -1.25, 1.9, z, { tone: 0.95 });
    box(1.78, 0.07, 1.42, -1.1, 3.05, 0, { tone: 0.5, lines: false });
    put(new ExtrudeGeometry(new Shape([v2(-1.12, 0), v2(1.12, 0), v2(1.02, 0.24), v2(-1.02, 0.24)]), { depth: 1.78, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }), -1.12, 3.86, -0.89, { tone: 1, lines: true, lineAngle: 60 });
    // Hitch at the back.
    box(0.7, 0.12, 0.2, -2.6, 0.95, 0, { tone: 0.6 });
  });
  return k.finish();
};

/** Minar-e-Pakistan, Lahore: ribbed tower on its petals, above stepped round terraces and gardens. */
const minar = (): Model => {
  const k = createKit();
  const { box, cyl, put, lathe } = k;
  // Lawns, the path to the tower and the round terraces.
  box(29, 0.2, 12.4, 0, 0, 0, { tone: 0.24 });
  box(3.4, 0.08, 3, 0, 0.2, 4.7, { tone: 0.75 });
  box(1.1, 0.12, 2.6, 0, 0.2, 4.9, { tone: 0.34 });
  for (const s of [-1, 1]) box(9.4, 0.06, 0.9, s * 9.9, 0.2, 0.6, { tone: 0.65 });
  [[6, 0.35], [5.1, 0.4], [4.2, 0.45], [3.3, 0.4]].reduce((y, [r, h], i) => {
    cyl(r, r + 0.06, h, 0, y, -0.4, { tone: i % 2 ? 0.98 : 0.7, lines: true }, 56);
    return y + h;
  }, 0.2);
  for (const s of [-1, 1]) k.at(0, 0, -0.4, 1, s * 0.62, () => k.steps(1.5, 1.7, 5, 1.2, 0, 0.2, 5.9, { tone: 0.9 }));

  k.at(0, 1.8, -0.4, 1.08, 0, () => {
    // Ten petals, curling up and outwards around the arched foot.
    const petal = new Shape();
    petal.moveTo(-0.62, 0);
    petal.quadraticCurveTo(-0.78, 0.8, 0, 1.75);
    petal.quadraticCurveTo(0.78, 0.8, 0.62, 0);
    petal.closePath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      k.at(Math.sin(a) * 1.75, 0.95, Math.cos(a) * 1.75, 1, a, () => put(new ExtrudeGeometry(petal, { depth: 0.12, bevelEnabled: false }), 0, 0, 0, { rx: 0.62, tone: 1.08, lines: true, lineAngle: 50 }));
      k.at(Math.sin(a) * 1.72, 0, Math.cos(a) * 1.72, 1, a, () => k.arch(0.62, 1.15, 0, 0, 0, { glow: 0.85, frame: 0.12, depth: 0.12, lines: false }));
    }
    cyl(1.72, 1.8, 1.3, 0, 0, 0, { tone: 0.7 }, 20);
    lathe([[2.5, 1.2], [2.3, 1.35], [1.6, 1.42], [1.3, 1.7], [1.12, 2.3]], 0, 0, 0, { tone: 1, flat: true, lines: true, lineAngle: 24 }, 10);
    // Shaft: a dark core between ten bright ribs that flare at the foot.
    cyl(0.52, 0.98, 8.6, 0, 2, 0, { tone: 0.3 }, 10);
    const rib = new Shape();
    rib.moveTo(0, 0);
    rib.quadraticCurveTo(-0.5, 1.6, -0.66, 4);
    rib.lineTo(-0.95, 8.7);
    rib.lineTo(-1.14, 8.7);
    rib.lineTo(-0.92, 4);
    rib.quadraticCurveTo(-0.75, 1.6, -0.36, 0);
    rib.closePath();
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * TAU;
      k.at(0, 0, 0, 1, a, () => put(new ExtrudeGeometry(rib, { depth: 0.16, bevelEnabled: false }).translate(1.62, 0, -0.08), 0, 2, 0, { tone: 1.1, lines: true, lineAngle: 60 }));
    }
    for (let j = 0; j < 7; j++) cyl(1 - j * 0.065, 1.02 - j * 0.065, 0.09, 0, 3.3 + j * 1.05, 0, { tone: 0.8 }, 20);
    // First gallery, upper shaft, second gallery and the crown.
    lathe([[0.62, 0], [1.02, 0.34], [1.05, 0.5], [0.95, 0.5]], 0, 10.55, 0, { tone: 1.1, lines: true }, 20);
    put(new TorusGeometry(1.02, 0.035, 5, 30), 0, 11.35, 0, { rx: HALF_PI, tone: 1 });
    for (let i = 0; i < 16; i++) cyl(0.025, 0.025, 0.32, Math.cos((i / 16) * TAU) * 1.02, 11.05, Math.sin((i / 16) * TAU) * 1.02, { tone: 1 }, 4);
    cyl(0.36, 0.44, 2.5, 0, 11, 0, { tone: 0.35 }, 10);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      put(new BoxGeometry(0.09, 2.5, 0.14), Math.sin(a) * 0.44, 12.25, Math.cos(a) * 0.44, { tone: 1.1, ry: a });
    }
    lathe([[0.42, 0], [0.7, 0.22], [0.7, 0.34], [0.5, 0.34]], 0, 13.45, 0, { tone: 1.1, lines: true }, 18);
    cyl(0.3, 0.32, 0.65, 0, 13.75, 0, { glow: 0.95 }, 10);
    for (let i = 0; i < 8; i++) cyl(0.04, 0.04, 0.65, Math.cos((i / 8) * TAU) * 0.36, 13.75, Math.sin((i / 8) * TAU) * 0.36, { tone: 1 }, 5);
    lathe([[0.48, 0], [0.5, 0.1], [0.4, 0.4], [0.2, 0.66], [0.06, 0.85], [0, 1.25]], 0, 14.4, 0, { tone: 1.1 }, 18);
  });
  // Gardens on both sides.
  for (const s of [-1, 1]) {
    for (const [x, z, r] of [[8, -4, 1.15], [10.6, -4.8, 1.4], [13.2, -3.4, 1.2], [8.2, 4, 0.8], [10.8, 3.6, 1], [13.4, 4, 0.9]]) k.tree(s * x, z, r, 0.2);
    for (let i = 0; i < 5; i++) k.bush(s * (2.2 + i * 0.95), 5.6, 0.42, 0.2);
    k.lamp(s * 6.6, 5.4, 2.4, 0.2);
  }
  k.person(-0.9, 5, 0.28);
  k.person(1, 4.5, 0.28);
  return k.finish();
};

/** Cologne Cathedral: the west front with its two open spires. */
const cathedral = (): Model => {
  const k = createKit();
  const { box, cyl, put } = k;
  const stone = 0.5;
  const trim = 0.92;

  const finial = (x: number, y: number, z: number, s: number) => {
    cyl(0.03 * s, 0.05 * s, 0.4 * s, x, y, z, { tone: 1.1 }, 5);
    put(new OctahedronGeometry(0.13 * s), x, y + 0.3 * s, z, { tone: 1.15, scale: [1.5, 0.7, 1.5] });
    put(new OctahedronGeometry(0.09 * s), x, y + 0.52 * s, z, { tone: 1.15 });
  };
  /** Slim four-sided turret, the detail that makes the outline bristle. */
  const pinnacle = (x: number, y: number, z: number, s: number) => {
    box(0.34 * s, 0.9 * s, 0.34 * s, x, y, z, { tone: 0.66 });
    cyl(0, 0.27 * s, 1.35 * s, x, y + 0.9 * s, z, { tone: 0.8, flat: true, lines: true, ry: Math.PI / 4 }, 4);
    put(new OctahedronGeometry(0.08 * s), x, y + 2.27 * s, z, { tone: 1.2, scale: [1, 1.6, 1] });
  };
  /** Steep open gable that stands over a window or door. */
  const gable = (w: number, h: number, x: number, y: number, z: number, s = 1) => {
    const g = new Shape([v2(-w / 2, 0), v2(w / 2, 0), v2(0, h)]);
    const t = 0.13 * s;
    g.holes.push(new Path([v2(-w / 2 + t * 2.1, t), v2(0, h - t * 3), v2(w / 2 - t * 2.1, t)]));
    put(new ExtrudeGeometry(g, { depth: 0.16, bevelEnabled: false }), x, y, z, { tone: trim, lines: true });
    put(new TorusGeometry(w * 0.13, 0.04 * s, 5, 16), x, y + h * 0.3, z + 0.08, { tone: 1 });
    for (let i = 1; i < 5; i++)
      for (const side of [-1, 1]) put(new OctahedronGeometry(0.075 * s), x + side * (w / 2) * (1 - i / 5), y + (h * i) / 5 + 0.05, z + 0.08, { tone: 1.1 });
    finial(x, y + h - 0.05, z + 0.08, s);
  };
  /** Lit pointed window with stone tracery. */
  const window = (w: number, h: number, x: number, y: number, z: number, bars: number, glow = 0.85) => {
    k.arch(w, h, x, y, z, { point: 1.05, glow, tone: trim, frame: 0.12, depth: 0.2 });
    const spring = h - w * 1.05;
    for (let i = 1; i <= bars; i++) box(0.055, spring + w * 0.34, 0.08, x - w / 2 + (w * i) / (bars + 1), y, z + 0.09, { tone: 0.3, lines: false });
    for (const r of [0.33, 0.66]) box(w, 0.05, 0.08, x, y + spring * r, z + 0.09, { tone: 0.3, lines: false });
    put(new TorusGeometry(w * 0.2, 0.035, 5, 16), x, y + spring + w * 0.48, z + 0.1, { tone: 0.35 });
  };

  box(15.4, 0.28, 11, 0, 0, -0.4, { tone: 0.42 });
  box(14.2, 0.28, 10, 0, 0.28, -0.5, { tone: 0.55 });
  k.steps(4.4, 1.2, 4, 0.56, 0, 0, 5.3, { tone: 0.72 });

  k.at(0, 0.56, -0.7, 1, 0, () => {
    // Nave behind the towers.
    box(5.6, 6.6, 5, 0, 0, -1.9, { tone: 0.36 });
    put(new ExtrudeGeometry(new Shape([v2(-2.9, 0), v2(2.9, 0), v2(0, 3.4)]), { depth: 4.8, bevelEnabled: false }), 0, 6.6, -4.4, { tone: 0.3, lines: true });

    for (const s of [-1, 1])
      k.at(s * 3.55, 0, 1.2, 1, 0, () => {
        const levels: [number, number, number][] = [[4.5, 0, 3.7], [4.1, 3.7, 3.7], [3.4, 7.4, 3]];
        levels.forEach(([w, y, h], level) => {
          box(w, h, w, 0, y, 0, { tone: stone - level * 0.02 });
          box(w + 0.3, 0.16, w + 0.3, 0, y + h - 0.1, 0, { tone: trim });
          k.fourSides(() => {
            // Buttresses at the corners and in the middle, stepping back as they rise.
            for (const bx of level < 2 ? [-1, 0, 1] : [-1, 1]) {
              const x = bx * (w / 2 - 0.12);
              box(0.46, h, 0.62, x, y, w / 2 + 0.12, { tone: 0.62 });
              for (let q = 1; q < 4; q++) box(0.12, h * 0.2, 0.05, x, y + (h * q) / 4, w / 2 + 0.45, { tone: 0.9, lines: false });
              pinnacle(x, y + h - 0.1, w / 2 + 0.2, bx ? 0.92 : 0.74);
            }
            const half = w / 4;
            if (level === 0)
              for (const q of [-1, 1]) {
                k.arch(1.15, 2.2, q * half, 0, w / 2, { point: 1, glow: 0.7, tone: trim, frame: 0.2, depth: 0.32 });
                gable(1.75, 1.9, q * half, 2.15, w / 2 + 0.3);
              }
            else if (level === 1)
              for (const q of [-1, 1]) {
                window(1.08, 2.75, q * half, y + 0.35, w / 2, 2, q === s ? 0.95 : 0.8);
                gable(1.55, 1.45, q * half, y + 2.75, w / 2 + 0.14, 0.85);
              }
            else {
              window(1.5, 2.5, 0, y + 0.25, w / 2, 3, 0.92);
              gable(2.1, 1.75, 0, y + 2.3, w / 2 + 0.16);
            }
          });
        });
        // Octagon with tall open windows, ringed by turrets.
        const y = 10.4;
        cyl(1.28, 1.42, 2.7, 0, y, 0, { tone: 0.46, flat: true, lines: true, lineAngle: 20 }, 8);
        for (let i = 0; i < 8; i++) {
          const a = ((i + 0.5) / 8) * TAU;
          k.at(Math.sin(a) * 1.26, y + 0.2, Math.cos(a) * 1.26, 1, a, () => {
            k.arch(0.56, 2.05, 0, 0, 0, { point: 1.1, glow: 0.8, tone: trim, frame: 0.08, depth: 0.1, lines: false });
            box(0.04, 1.6, 0.05, 0, 0, 0.06, { tone: 0.3, lines: false });
            gable(0.86, 0.95, 0, 1.95, 0.04, 0.6);
          });
          const b = (i / 8) * TAU;
          pinnacle(Math.sin(b) * 1.5, y + (i % 2 ? 0.2 : 1.3), Math.cos(b) * 1.5, i % 2 ? 1.05 : 0.7);
        }
        // The spire: eight ribs, cross bands and leaf-like crockets up every edge.
        const base = y + 2.7;
        const tall = 5.1;
        cyl(0.05, 1.2, tall, 0, base, 0, { tone: 0.5, flat: true, lines: true, lineAngle: 20 }, 8);
        for (let j = 1; j < 7; j++) {
          const r = 1.2 * (1 - j / 7.3);
          cyl(r + 0.02, r + 0.07, 0.09, 0, base + (tall * j) / 7.3, 0, { tone: 0.95, flat: true }, 8);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU;
            put(new OctahedronGeometry(0.1 - j * 0.007), Math.sin(a) * (r + 0.07), base + (tall * j) / 7.3 + 0.1, Math.cos(a) * (r + 0.07), { tone: 1.1, scale: [1, 1.5, 1] });
          }
          if (j < 5)
            for (let i = 0; i < 8; i++) {
              const a = ((i + 0.5) / 8) * TAU;
              const rr = 1.2 * (1 - (j + 0.4) / 7.3) * 0.93;
              put(new CircleGeometry(0.15 - j * 0.02, 10), Math.sin(a) * (rr + 0.03), base + (tall * (j + 0.45)) / 7.3, Math.cos(a) * (rr + 0.03), { ry: a, glow: 0.7 });
            }
        }
        finial(0, base + tall - 0.15, 0, 1.7);
      });

    // Middle bay: main door, great west window and the gable between the towers.
    k.at(0, 0, 1.2, 1, 0, () => {
      box(2.9, 8.2, 3.6, 0, 0, 0.1, { tone: 0.46 });
      k.arch(1.7, 2.9, 0, 0, 1.95, { point: 0.95, glow: 0.95, tone: trim, frame: 0.3, depth: 0.42 });
      box(0.08, 2, 0.1, 0, 0, 2.02, { tone: 0.2, lines: false });
      gable(2.6, 2.5, 0, 2.7, 2.3, 1.15);
      window(1.75, 3.4, 0, 4.4, 1.92, 5, 1);
      gable(2.7, 2.7, 0, 8, 1.95, 1.2);
      box(2.9, 0.14, 0.4, 0, 8, 1.95, { tone: trim });
      put(new ShapeGeometry(new Shape([v2(-1.25, 0), v2(1.25, 0), v2(0, 2.5)])), 0, 8, 1.9, { tone: 0.42 });
      for (const s of [-1, 1]) pinnacle(s * 1.3, 8, 1.9, 0.9);
    });
  });
  for (const s of [-1, 1]) {
    k.tree(s * 10.2, -3, 1.6);
    k.tree(s * 12.6, -1.4, 1.35);
    k.tree(s * 12.9, 3, 1.15);
    k.lamp(s * 9, 4.6, 2.6);
  }
  for (const [x, z] of [[-5.4, 5.6], [-4.9, 5.7], [3.6, 5.8], [7.8, 5.2]]) k.person(x, z);
  return k.finish();
};

/** One builder per stop of the journey, in order. */
export const landmarks = [university, clockTower, mazar, tractor, minar, cathedral];
