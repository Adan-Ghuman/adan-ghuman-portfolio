export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const ease = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before `from`, 1 after `to`, smooth in between. */
export const smooth = (from: number, to: number, x: number) => ease(clamp((x - from) / (to - from)));

/** Repeatable random numbers, so the city looks the same on every visit. */
export const createRandom = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
