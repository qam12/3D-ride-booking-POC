import approachJson from '../../../../source-assets/approach.json';
import tripJson from '../../../../source-assets/trip.json';
import { PICKUP_PIN } from '../config/overlayConfig';
import { DRIVING, kmhToMetersPerSecond } from '../config/vehicleConfig';
import { createRoute, positionAtDistance } from './route';
import { createTimetable } from './timetable';
import type { Vec3 } from './types';

export type LegId = 'approach' | 'trip';

/** The approach and the trip as one line, so the pickup has no seam. */
export const RIDE_ROUTE = createRoute([
  ...approachJson.points,
  ...tripJson.points.slice(1),
]);

const PICKUP_DISTANCE = createRoute(approachJson.points).totalLength;

/** The ride starts past the footbridge, so the camera never touches it. */
const APPROACH_START_METERS = 30;

const LIMITS = {
  cruiseSpeed: kmhToMetersPerSecond(DRIVING.cruiseSpeedKmh),
  maxSidewaysAcceleration: DRIVING.maxSidewaysAcceleration,
  acceleration: DRIVING.acceleration,
  braking: DRIVING.braking,
};

export const TIMETABLES = {
  approach: createTimetable(
    RIDE_ROUTE,
    { start: APPROACH_START_METERS, end: PICKUP_DISTANCE },
    LIMITS,
  ),
  trip: createTimetable(
    RIDE_ROUTE,
    { start: PICKUP_DISTANCE, end: RIDE_ROUTE.totalLength },
    LIMITS,
  ),
} as const;

function besideRoad(distance: number, left: number, height: number): Vec3 {
  const before = positionAtDistance(RIDE_ROUTE, distance - 1);
  const after = positionAtDistance(RIDE_ROUTE, distance + 1);
  const at = positionAtDistance(RIDE_ROUTE, distance);
  const length = Math.hypot(after[0] - before[0], after[2] - before[2]);
  return [
    at[0] + ((after[2] - before[2]) / length) * left,
    at[1] + height,
    at[2] - ((after[0] - before[0]) / length) * left,
  ];
}

export const DROP_OFF_SPOT = positionAtDistance(
  RIDE_ROUTE,
  RIDE_ROUTE.totalLength,
);

export const PICKUP_SPOT = besideRoad(
  PICKUP_DISTANCE,
  PICKUP_PIN.leftMeters,
  PICKUP_PIN.height,
);
