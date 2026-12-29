import type { Vec3 } from './types';

const FULL_TURN = Math.PI * 2;

export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

export function lerp(from: number, to: number, fraction: number): number {
  'worklet';
  return from + (to - from) * fraction;
}

export function lerpVec3(from: Vec3, to: Vec3, fraction: number): Vec3 {
  'worklet';
  return [
    lerp(from[0], to[0], fraction),
    lerp(from[1], to[1], fraction),
    lerp(from[2], to[2], fraction),
  ];
}

/** Signed shortest turn between two angles, in the range [-PI, PI). */
export function shortestAngleDelta(from: number, to: number): number {
  'worklet';
  const wrapped = (to - from + Math.PI) % FULL_TURN;
  return (wrapped < 0 ? wrapped + FULL_TURN : wrapped) - Math.PI;
}

/** Interpolates between angles the short way round. */
export function lerpAngle(from: number, to: number, fraction: number): number {
  'worklet';
  return from + shortestAngleDelta(from, to) * fraction;
}
