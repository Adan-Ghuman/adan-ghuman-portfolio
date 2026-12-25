export type Point = [number, number];

export const LOGO_WIDTH = 1000;
export const LOGO_HEIGHT = 878;

/** The logo as three outlines, on a 1000 x 878 grid. */
export const LOGO_SHAPES: Point[][] = [
  [[12, 805], [470, 12], [483, 3], [497, 0], [511, 3], [524, 12], [724, 355], [607, 355], [497, 168], [102, 862], [92, 873], [75, 878], [40, 878], [14, 866], [0, 838]],
  [[473, 398], [749, 398], [995, 822], [1000, 845], [985, 870], [955, 878], [198, 878], [255, 781], [851, 781], [689, 501], [533, 501], [398, 737], [277, 737]],
  [[557, 630], [700, 630], [764, 738], [493, 738]],
];

export const LOGO_PATH = LOGO_SHAPES.map((shape) => `M${shape.map((p) => p.join(" ")).join("L")}Z`).join("");
