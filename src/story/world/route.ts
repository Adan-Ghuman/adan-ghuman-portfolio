import { clamp, mix } from "../math";
import type { Point } from "../logo";

export interface RoutePoint {
  x: number;
  z: number;
  /** Distance from the start of the route. */
  d: number;
}

/** A position on the route, with the direction of travel. */
export interface Position {
  x: number;
  z: number;
  tx: number;
  tz: number;
}

const SCALE = 0.16;

/** From the logo's grid to the ground of the 3D city. */
export const toGround = (x: number, y: number): Point => [(x - 500) * SCALE, (y - 440) * SCALE];

/** The wire follows the logo's outline, so finishing the journey draws the logo. */
export const CORNERS: Point[] = [[55, 835], [497, 62], [925, 828], [232, 828]];

const buildRoute = () => {
  const corners = CORNERS.map(([x, y]) => toGround(x, y));
  const route: RoutePoint[] = [];
  const push = (x: number, z: number) => {
    const last = route.at(-1);
    const step = last ? Math.hypot(x - last.x, z - last.z) : 0;
    if (!last || step > 0.05) route.push({ x, z, d: (last?.d ?? 0) + step });
  };
  const line = (a: Point, b: Point) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2);
    for (let i = 0; i <= n; i++) push(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n));
  };
  const towards = (a: Point, b: Point, r: number): Point => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) * r) / l, a[1] + ((b[1] - a[1]) * r) / l];
  };

  let from = corners[0];
  for (let i = 1; i < corners.length; i++) {
    const corner = corners[i];
    if (i === corners.length - 1) {
      line(from, corner);
      break;
    }
    // Round the corner with a short curve.
    const a = towards(corner, corners[i - 1], 8);
    const b = towards(corner, corners[i + 1], 8);
    line(from, a);
    for (let k = 1; k < 12; k++) {
      const t = k / 12;
      push(
        (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * corner[0] + t * t * b[0],
        (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * corner[1] + t * t * b[1],
      );
    }
    from = b;
  }
  return route;
};

export const route = buildRoute();
export const ROUTE_LENGTH = route[route.length - 1].d;

export const positionAt = (distance: number): Position => {
  const d = clamp(distance, 0, ROUTE_LENGTH - 0.01);
  let a = 0;
  let b = route.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (route[m].d <= d) a = m;
    else b = m;
  }
  const p = route[a];
  const q = route[b];
  const t = (d - p.d) / (q.d - p.d);
  const l = Math.hypot(q.x - p.x, q.z - p.z);
  return { x: mix(p.x, q.x, t), z: mix(p.z, q.z, t), tx: (q.x - p.x) / l, tz: (q.z - p.z) / l };
};

/** The closest spot on the route: where it is, and how far away. */
export const nearest = (x: number, z: number) => {
  let best = Infinity;
  let d = 0;
  for (const p of route) {
    const h = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (h < best) {
      best = h;
      d = p.d;
    }
  }
  return { d, distance: Math.sqrt(best) };
};

const along = (a: Point, b: Point, t: number) => toGround(mix(a[0], b[0], t), mix(a[1], b[1], t));

export interface Station {
  d: number;
  x: number;
  z: number;
  /** Direction away from the logo, where the landmark stands. */
  nx: number;
  nz: number;
}

const [cornerA, cornerB, cornerC, cornerD] = CORNERS;
const centre = toGround(492, 575);

export const stations: Station[] = [
  along(cornerA, cornerB, 0.1),
  along(cornerA, cornerB, 0.45),
  along(cornerA, cornerB, 0.84),
  along(cornerB, cornerC, 0.26),
  along(cornerB, cornerC, 0.7),
  along(cornerC, cornerD, 0.55),
].map(([x, z]) => {
  const { d } = nearest(x, z);
  const p = positionAt(d);
  const outward = (p.x - centre[0]) * -p.tz + (p.z - centre[1]) * p.tx >= 0 ? 1 : -1;
  return { d, x: p.x, z: p.z, nx: -p.tz * outward, nz: p.tx * outward };
});

/** The logo has a break in its outline; the signal jumps across it. */
export const GAP_START = nearest(...along(cornerB, cornerC, (355 - 62) / 766)).d;
export const GAP_END = nearest(...along(cornerB, cornerC, (398 - 62) / 766)).d;
