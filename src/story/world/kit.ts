import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  EdgesGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector2,
  Vector3,
} from "three";

export const HALF_PI = Math.PI / 2;
export const v2 = (x: number, y: number) => new Vector2(x, y);

/** How a part looks and sits. Every field is optional. */
export interface PartOptions {
  /** Brightness of the surface: 0 is black, 1 is near white. */
  tone?: number;
  /** Light the part gives off itself, 0 to 1 (windows, lamps, signs). */
  glow?: number;
  /** Draw the hard edges as fine lines. */
  lines?: boolean;
  /** Only edges sharper than this angle (degrees) are drawn. */
  lineAngle?: number;
  /** Facet the surface instead of smoothing it. */
  flat?: boolean;
  scale?: number | [number, number, number];
  rx?: number;
  ry?: number;
  rz?: number;
}

interface ArchOptions extends PartOptions {
  round?: boolean;
  /** Height of the pointed part as a share of the width. */
  point?: number;
  depth?: number;
  frame?: number;
}

export type Model = { solid: BufferGeometry; edges: BufferGeometry };

/** An arch outline standing on y = 0, centred on x = 0. */
export const archShape = (w: number, h: number, round = false, point = 0.75) => {
  const s = new Shape();
  const a = w / 2;
  s.moveTo(-a, 0);
  if (round) {
    s.lineTo(-a, h - a);
    s.absarc(0, h - a, a, Math.PI, 0, true);
  } else {
    const spring = Math.max(0, h - w * point);
    const rise = h - spring;
    s.lineTo(-a, spring);
    s.bezierCurveTo(-a, spring + rise * 0.55, -a * 0.45, h - rise * 0.16, 0, h);
    s.bezierCurveTo(a * 0.45, h - rise * 0.16, a, spring + rise * 0.55, a, spring);
  }
  s.lineTo(a, 0);
  s.closePath();
  return s;
};

/**
 * Collects simple solids into one mesh, so a whole building is a single draw call.
 * +z faces the visitor, y is up and the ground is 0.
 */
export const createKit = () => {
  const positions: number[] = [];
  const normals: number[] = [];
  const tones: number[] = [];
  const edgeLines: number[] = [];
  let matrix: Matrix4 | null = null;

  const put = (g: BufferGeometry, x = 0, y = 0, z = 0, o: PartOptions = {}) => {
    if (o.scale) {
      const [sx, sy, sz] = Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale];
      g.scale(sx, sy, sz);
    }
    if (o.rx) g.rotateX(o.rx);
    if (o.rz) g.rotateZ(o.rz);
    if (o.ry) g.rotateY(o.ry);
    g.translate(x, y, z);
    if (matrix) g.applyMatrix4(matrix);

    const n = g.index ? g.toNonIndexed() : g;
    if (o.flat) n.computeVertexNormals();
    const p = n.attributes.position.array;
    const q = n.attributes.normal.array;
    for (let i = 0; i < p.length; i++) {
      positions.push(p[i]);
      normals.push(q[i]);
    }
    for (let i = 0; i < p.length; i += 3) tones.push(o.tone ?? 0.6, o.glow ?? 0);

    if (o.lines) {
      const e = new EdgesGeometry(g, o.lineAngle ?? 28);
      const l = e.attributes.position.array;
      for (let i = 0; i < l.length; i++) edgeLines.push(l[i]);
      e.dispose();
    }
    if (n !== g) n.dispose();
    g.dispose();
  };

  /** Draw a group of parts moved, scaled and turned together. */
  const at = (x: number, y: number, z: number, scale: number, turn: number, draw: () => void) => {
    const outer = matrix;
    const m = new Matrix4().makeRotationY(turn).scale(new Vector3(scale, scale, scale)).setPosition(x, y, z);
    matrix = outer ? outer.clone().multiply(m) : m;
    draw();
    matrix = outer;
  };

  const box = (w: number, h: number, d: number, x: number, y: number, z: number, o: PartOptions = {}) =>
    put(new BoxGeometry(w, h, d), x, y + h / 2, z, { lines: true, ...o });

  const cyl = (top: number, bottom: number, h: number, x: number, y: number, z: number, o: PartOptions = {}, sides = 20) =>
    put(new CylinderGeometry(top, bottom, h, sides), x, y + h / 2, z, o);

  const lathe = (profile: [number, number][], x: number, y: number, z: number, o: PartOptions = {}, sides = 30) =>
    put(new LatheGeometry(profile.map(([a, b]) => v2(a, b)), sides), x, y, z, o);

  const dome = (r: number, h: number, x: number, y: number, z: number, o: PartOptions = {}, sides = 36) =>
    lathe(
      Array.from({ length: 15 }, (_, i): [number, number] => {
        const a = (i / 14) * HALF_PI;
        return [Math.max(0, r * Math.cos(a)), h * Math.sin(a)];
      }),
      x, y, z, o, sides,
    );

  /** An opening, lit or dark inside, with a raised frame around it. */
  const arch = (w: number, h: number, x: number, y: number, z: number, o: ArchOptions = {}) => {
    const { round, point, depth = 0.18, frame = 0.13 } = o;
    put(new ShapeGeometry(archShape(w, h, round, point), 8), x, y, z + 0.03, { tone: 0.05, glow: o.glow });
    const ring = archShape(w + frame * 2, h + frame, round, point);
    ring.holes.push(new Path(archShape(w, h, round, point).getPoints(8)));
    put(new ExtrudeGeometry(ring, { depth, bevelEnabled: false, curveSegments: 8 }), x, y, z, {
      tone: o.tone ?? 1,
      lines: o.lines ?? true,
      lineAngle: 50,
    });
  };

  const steps = (w: number, d: number, count: number, h: number, x: number, y: number, z: number, o: PartOptions = {}) => {
    for (let i = 0; i < count; i++)
      box(w, (h / count) * (i + 1), d / count, x, y, z - (d / count) * (i + 0.5), { tone: 0.55, ...o });
  };

  /** Repeat a part around the four sides of a square tower. */
  const fourSides = (draw: (side: number) => void) => {
    for (let i = 0; i < 4; i++) at(0, 0, 0, 1, i * HALF_PI, () => draw(i));
  };

  const tree = (x: number, z: number, s: number, y = 0) => {
    cyl(0.1 * s, 0.16 * s, 1.3 * s, x, y, z, { tone: 0.3 }, 6);
    const crown = [[0, 1.9, 0, 1.05], [0.55, 1.5, 0.2, 0.7], [-0.5, 1.55, -0.1, 0.75]];
    crown.forEach(([a, b, c, r], i) =>
      put(new IcosahedronGeometry(r * s, 1), x + a * s, y + b * s, z + c * s, { tone: 0.34 + i * 0.04, flat: true }),
    );
  };

  const bush = (x: number, z: number, r: number, y = 0) =>
    put(new IcosahedronGeometry(r, 1), x, y + r * 0.6, z, { tone: 0.36, flat: true, scale: [1.25, 0.9, 1] });

  const palm = (x: number, z: number, s: number, y = 0) => {
    for (let i = 0; i < 5; i++) cyl(0.12 * s, 0.14 * s, 1.05 * s, x + i * i * 0.02 * s, y + i * s, z, { tone: 0.4 }, 7);
    for (let i = 0; i < 9; i++) {
      const leaf = new PlaneGeometry(2.4 * s, 0.42 * s, 5, 1);
      const p = leaf.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) / s + 1.2;
        p.setXYZ(k, u * s, (0.55 * u - 0.42 * u * u) * s, -p.getY(k) * (1 - u * 0.3) * 1.25);
      }
      leaf.computeVertexNormals();
      put(leaf, x + 0.34 * s, y + 5 * s, z, { tone: 1, ry: i * 0.7 });
    }
  };

  const lamp = (x: number, z: number, h = 2.6, y = 0) => {
    cyl(0.05, 0.08, h, x, y, z, { tone: 0.4 }, 6);
    put(new SphereGeometry(0.17, 8, 6), x, y + h + 0.1, z, { glow: 1 });
  };

  /** A small figure, only there to show how big the building is. */
  const person = (x: number, z: number, y = 0) => {
    cyl(0.09, 0.17, 0.62, x, y, z, { tone: 0.75 }, 7);
    put(new SphereGeometry(0.11, 8, 6), x, y + 0.74, z, { tone: 1 });
  };

  const finish = (): Model => {
    const solid = new BufferGeometry();
    solid.setAttribute("position", new Float32BufferAttribute(positions, 3));
    solid.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    solid.setAttribute("aTone", new Float32BufferAttribute(tones, 2));
    const edges = new BufferGeometry();
    edges.setAttribute("position", new Float32BufferAttribute(edgeLines, 3));
    return { solid, edges };
  };

  return { put, at, box, cyl, lathe, dome, arch, steps, fourSides, tree, bush, palm, lamp, person, finish };
};
