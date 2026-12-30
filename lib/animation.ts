import type { MutableRefObject } from "react";

/** Shared mutable scroll progress (0..1) written by GSAP, read each frame by R3F. */
export type ProgressRef = MutableRefObject<number>;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Smoothstep easing over a normalised 0..1 value. */
export const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

export const easeInOut = (v: number) => {
  const t = clamp01(v);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};

/** 0 before `start`, 1 after `end`, smooth in between — the building block of every stage. */
export const stage = (p: number, start: number, end: number, ease: (v: number) => number = smooth) =>
  ease((p - start) / (end - start));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Deterministic pseudo-random generator so procedural textures/particles are stable between renders. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
