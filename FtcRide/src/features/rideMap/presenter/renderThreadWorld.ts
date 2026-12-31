import type { RouteId } from '../../../model/routes/routes.data';
import type { RideWorld } from '../model/rideRoute';
import { RIDE_WORLDS } from '../model/rideRoute';

type RideWorlds = Readonly<Record<RouteId, RideWorld>>;

/** Each thread has its own globals, so this is kept once per thread. */
declare const global: { ftcRideWorlds?: RideWorlds };

/** Text is copied between threads, while objects stay slow remote views. */
const WORLDS_TEXT = JSON.stringify(RIDE_WORLDS);

/**
 * The route data as plain local arrays. Reading it across threads took about
 * 20 ms per frame on the test phone, which halved the frame rate. It must say
 * `global`: the worklet compiler tries to copy `globalThis`, which crashes.
 */
export function rideWorld(routeId: RouteId): RideWorld {
  'worklet';
  if (global.ftcRideWorlds === undefined) {
    global.ftcRideWorlds = JSON.parse(WORLDS_TEXT) as RideWorlds;
  }
  return global.ftcRideWorlds[routeId];
}
