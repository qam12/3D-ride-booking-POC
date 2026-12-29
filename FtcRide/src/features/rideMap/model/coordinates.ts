import type { BlenderPoint, Vec3 } from './types';

export function blenderToWorld(point: BlenderPoint): Vec3 {
  // Subtracting from zero avoids producing -0.
  return [point.x, point.z, 0 - point.y];
}
