import { PICKUP_SPOT, RIDE_ROUTE, TIMETABLES } from '../model/rideRoute';
import type { RideWorld } from './rideFrame';

/** Each thread has its own globals, so this is kept once per thread. */
declare const global: { ftcRideWorld?: RideWorld };

const WORLD: RideWorld = {
  route: RIDE_ROUTE,
  pickup: PICKUP_SPOT,
  timetables: TIMETABLES,
};

/** Text is copied between threads, while objects stay slow remote views. */
const WORLD_TEXT = JSON.stringify(WORLD);

/**
 * The route data as plain local arrays. Reading it across threads took about
 * 20 ms per frame on the test phone, which halved the frame rate. It must say
 * `global`: the worklet compiler tries to copy `globalThis`, which crashes.
 */
export function rideWorld(): RideWorld {
  'worklet';
  if (global.ftcRideWorld === undefined) {
    global.ftcRideWorld = JSON.parse(WORLD_TEXT) as RideWorld;
  }
  return global.ftcRideWorld;
}
