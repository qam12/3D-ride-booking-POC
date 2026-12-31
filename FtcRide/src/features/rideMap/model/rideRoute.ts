import { BAKED_ROUTES } from '../../../model/routes/routes.baked';
import type { RouteId } from '../../../model/routes/routes.data';
import { DRIVING, kmhToMetersPerSecond } from '../config/vehicleConfig';
import { createRoute } from './route';
import type { Timetable } from './timetable';
import { createTimetable } from './timetable';
import type { Route, Vec3 } from './types';

export type LegId = 'approach' | 'trip';

/** Fixed facts about one ride, shared by every frame. */
export interface RideWorld {
  /** The approach and the trip as one line, so the pickup has no seam. */
  readonly route: Route;
  readonly timetables: Readonly<Record<LegId, Timetable>>;
  readonly pickup: Vec3;
  readonly dropOff: Vec3;
}

const LIMITS = {
  cruiseSpeed: kmhToMetersPerSecond(DRIVING.cruiseSpeedKmh),
  maxSidewaysAcceleration: DRIVING.maxSidewaysAcceleration,
  acceleration: DRIVING.acceleration,
  braking: DRIVING.braking,
};

/**
 * How far along its 180 m approach the driver starts. A footbridge crosses the
 * first metres of both roads, and the camera must not pass through it.
 */
const APPROACH_START_METERS: Readonly<Record<RouteId, number>> = {
  'korangi-ftc': 10,
  'gora-korangi': 40,
};

function createWorld(id: RouteId): RideWorld {
  const baked = BAKED_ROUTES[id];
  const route = createRoute(baked.points);
  const pickupDistance = route.cumulativeDistances[baked.pickupIndex];
  return {
    route,
    timetables: {
      approach: createTimetable(
        route,
        { start: APPROACH_START_METERS[id], end: pickupDistance },
        LIMITS,
      ),
      trip: createTimetable(
        route,
        { start: pickupDistance, end: route.totalLength },
        LIMITS,
      ),
    },
    pickup: baked.pickupPin,
    dropOff: baked.dropOffPin,
  };
}

export const RIDE_WORLDS: Readonly<Record<RouteId, RideWorld>> = {
  'korangi-ftc': createWorld('korangi-ftc'),
  'gora-korangi': createWorld('gora-korangi'),
};
