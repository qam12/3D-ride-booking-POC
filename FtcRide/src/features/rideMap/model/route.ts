import { blenderToWorld } from './coordinates';
import { clamp, lerpVec3 } from './math';
import type { BlenderPoint, Route, Vec3 } from './types';

const MIN_ROUTE_POINTS = 2;

function distanceBetween(a: Vec3, b: Vec3): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
}

function accumulateDistances(points: readonly Vec3[]): number[] {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(
      distances[i - 1] + distanceBetween(points[i - 1], points[i]),
    );
  }
  return distances;
}

export function createRoute(blenderPoints: readonly BlenderPoint[]): Route {
  if (blenderPoints.length < MIN_ROUTE_POINTS) {
    throw new Error(`A route needs at least ${MIN_ROUTE_POINTS} points.`);
  }
  const points = blenderPoints.map(blenderToWorld);
  const cumulativeDistances = accumulateDistances(points);
  return {
    points,
    cumulativeDistances,
    totalLength: cumulativeDistances[cumulativeDistances.length - 1],
  };
}

/**
 * Finds the segment that contains the distance. Route points are evenly spaced,
 * so a guess is at most a few steps off. That matters because every array read
 * on the render thread is slow.
 */
function findSegmentIndex(
  cumulativeDistances: readonly number[],
  distance: number,
  totalLength: number,
): number {
  'worklet';
  const last = cumulativeDistances.length - 2;
  let index = Math.min(Math.floor((distance / totalLength) * (last + 1)), last);
  while (index > 0 && cumulativeDistances[index] > distance) {
    index--;
  }
  while (index < last && cumulativeDistances[index + 1] <= distance) {
    index++;
  }
  return index;
}

/** Position on the route, clamped to its start and end. */
export function positionAtDistance(route: Route, distance: number): Vec3 {
  'worklet';
  const { points, cumulativeDistances, totalLength } = route;
  const clamped = clamp(distance, 0, totalLength);
  const index = findSegmentIndex(cumulativeDistances, clamped, totalLength);
  const segmentStart = cumulativeDistances[index];
  const segmentLength = cumulativeDistances[index + 1] - segmentStart;
  const fraction =
    segmentLength > 0 ? (clamped - segmentStart) / segmentLength : 0;
  return lerpVec3(points[index], points[index + 1], fraction);
}

/** Like `positionAtDistance`, but continues straight past both ends. */
export function positionBeyondEnds(route: Route, distance: number): Vec3 {
  'worklet';
  const overshoot =
    distance < 0 ? distance : Math.max(distance - route.totalLength, 0);
  if (overshoot === 0) {
    return positionAtDistance(route, distance);
  }
  const last = route.points.length - 1;
  const from = route.points[distance < 0 ? 0 : last - 1];
  const to = route.points[distance < 0 ? 1 : last];
  const edge = distance < 0 ? from : to;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const steps = overshoot / length;
  return [
    edge[0] + (to[0] - from[0]) * steps,
    edge[1] + (to[1] - from[1]) * steps,
    edge[2] + (to[2] - from[2]) * steps,
  ];
}
