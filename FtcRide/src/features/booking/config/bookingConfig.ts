import tripJson from '../../../../source-assets/trip.json';
import { formatDuration } from '../../../shared/format';
import { TIMETABLES } from '../../rideMap/model/rideRoute';
import type { RideOption } from '../model/types';

export const TRIP = {
  pickup: 'Korangi Road',
  dropOff: 'FTC Building',
  pickupTime: formatDuration(TIMETABLES.approach.durationSeconds),
  tripTime: formatDuration(TIMETABLES.trip.durationSeconds),
} as const;

/** Demo fares in rupees, not real prices. */
export const RIDE_OPTIONS: readonly RideOption[] = [
  {
    id: 'bike',
    name: 'Bike',
    vehicleName: 'Honda CG 125',
    vehicleLabel: 'Red Honda CG 125',
    seats: 1,
    recommendedFare: 100,
    minimumFare: 70,
  },
  {
    id: 'car',
    name: 'Car',
    vehicleName: 'Suzuki Alto',
    vehicleLabel: 'White Suzuki Alto',
    seats: 4,
    recommendedFare: 250,
    minimumFare: 180,
  },
];

const MAP_HALF_SIZE_METERS = 500;
const xs = tripJson.points.map(point => point.x);
const ys = tripJson.points.map(point => point.y);

/** Where the trip is on trip_map.png, in metres from its top-left corner. */
export const TRIP_MAP = {
  sizeMeters: MAP_HALF_SIZE_METERS * 2,
  route: {
    left: Math.min(...xs) + MAP_HALF_SIZE_METERS,
    top: MAP_HALF_SIZE_METERS - Math.max(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  },
} as const;

/** The map is drawn from OpenStreetMap data, whose licence needs a credit. */
export const MAP_CREDIT = '© OpenStreetMap contributors';
