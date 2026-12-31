import { BAKED_ROUTES } from '../../../model/routes/routes.baked';
import type { RouteId } from '../../../model/routes/routes.data';
import { clamp } from '../../rideMap/model/math';

/** What the passenger reads for each road of the 3D map. */
const ROAD_NAMES: Readonly<Record<string, string>> = {
  Road_KorangiRoad: 'On Korangi Road',
  Road_ShahrahEFaisal: 'On Shahrah-e-Faisal',
  Ramp_1223257867: 'Going up to the flyover',
  Bridge_1223256741: 'On the flyover',
  Bridge_96587948: 'On the flyover',
  Bridge_483149615: 'On the loop',
  Ramp_96587957: 'Joining Shahrah-e-Faisal',
  Ramp_10378555: 'Going up to the loop',
  Bridge_176181494: 'On the loop',
  Bridge_483149614: 'On the flyover',
  Ramp_1223256740: 'Coming down to Korangi Road',
};

/** The road at a place on the trip, from 0 to 1. Joints keep the last name. */
export function roadAt(id: RouteId, fraction: number): string {
  const { points: line, pickupIndex, roads } = BAKED_ROUTES[id];
  const last = line.length - 1;
  const index = pickupIndex + clamp(fraction, 0, 1) * (last - pickupIndex);
  const passed = roads.filter(
    ({ from, name }) => from <= index && name in ROAD_NAMES,
  );
  const road = passed[passed.length - 1];
  return road ? ROAD_NAMES[road.name] : 'On the way';
}
