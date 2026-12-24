import type Lenis from "lenis";

let lenisInstance: Lenis | null = null;

export const getLenis = () => lenisInstance;

export const setLenis = (lenis: Lenis | null) => {
  lenisInstance = lenis;
};
