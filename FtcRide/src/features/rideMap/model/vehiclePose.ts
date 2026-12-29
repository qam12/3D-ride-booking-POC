import { clamp, lerpVec3 } from './math';
import { positionAtDistance } from './route';
import type { AxleOffsets, Route, VehiclePose } from './types';

/**
 * Places a vehicle so that both axles touch the route. The line between the
 * axles gives the heading and pitch, which keeps both smooth between points.
 */
export function poseAtDistance(
  route: Route,
  distance: number,
  axles: AxleOffsets,
): VehiclePose {
  'worklet';
  // Keeps both axles on the route at its two ends.
  const origin = clamp(distance, axles.rear, route.totalLength - axles.front);
  const front = positionAtDistance(route, origin + axles.front);
  const rear = positionAtDistance(route, origin - axles.rear);

  const dx = front[0] - rear[0];
  const dy = front[1] - rear[1];
  const dz = front[2] - rear[2];

  return {
    position: lerpVec3(rear, front, axles.rear / (axles.rear + axles.front)),
    headingRadians: Math.atan2(-dx, -dz),
    pitchRadians: Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)),
  };
}
