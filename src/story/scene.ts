/**
 * The page is one long scene, numbered so that scroll and camera share a language:
 * -1 is the opening, 0 to 5 are the stops of the journey, 6 is the logo with the
 * numbers and 7 is the contact section. Values in between are travel.
 */
export const SCENE = { opening: -1, firstStop: 0, lastStop: 5, numbers: 6, contact: 7 } as const;

/** While the numbers are on screen, scroll runs from 0 to 1. Number `i` is poured in over this part. */
export const numberProgress = (i: number, progress: number) => Math.min(1, Math.max(0, (progress - i * 0.29) / 0.25));
