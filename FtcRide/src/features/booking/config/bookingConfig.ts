import type { ImageSourcePropType } from 'react-native';
import { formatDuration, formatKilometers } from '../../../shared/format';
import { BAKED_ROUTES } from '../../../model/routes/routes.baked';
import type { RouteId } from '../../../model/routes/routes.data';
import { RIDE_WORLDS } from '../../rideMap/model/rideRoute';
import type { Rect } from '../model/mapPlacement';
import type { RideOption } from '../model/types';

export interface TripFacts {
  readonly pickupTime: string;
  readonly tripTime: string;
  readonly distance: string;
}

function factsOf(id: RouteId): TripFacts {
  const { approach, trip } = RIDE_WORLDS[id].timetables;
  return {
    pickupTime: formatDuration(approach.durationSeconds),
    tripTime: formatDuration(trip.durationSeconds),
    distance: formatKilometers(trip.leg.end - trip.leg.start),
  };
}

export const TRIP_FACTS: Readonly<Record<RouteId, TripFacts>> = {
  'korangi-ftc': factsOf('korangi-ftc'),
  'gora-korangi': factsOf('gora-korangi'),
};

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

/** Where the trip is on its map picture, in metres from the top-left corner. */
function areaOf(id: RouteId): Rect {
  const { points, pickupIndex } = BAKED_ROUTES[id];
  const trip = points.slice(pickupIndex);
  const xs = trip.map(point => point[0]);
  const zs = trip.map(point => point[2]);
  return {
    left: Math.min(...xs) + MAP_HALF_SIZE_METERS,
    top: Math.min(...zs) + MAP_HALF_SIZE_METERS,
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...zs) - Math.min(...zs),
  };
}

export const TRIP_MAP_METERS = MAP_HALF_SIZE_METERS * 2;

interface TripMapPicture {
  readonly source: ImageSourcePropType;
  readonly route: Rect;
}

/** One map picture for each route, because the route is drawn on it. */
export const TRIP_MAPS: Readonly<Record<RouteId, TripMapPicture>> = {
  'korangi-ftc': {
    source: require('../assets/trip_map_korangi_ftc.png'),
    route: areaOf('korangi-ftc'),
  },
  'gora-korangi': {
    source: require('../assets/trip_map_gora_korangi.png'),
    route: areaOf('gora-korangi'),
  },
};

/** The map is drawn from OpenStreetMap data, whose licence needs a credit. */
export const MAP_CREDIT = '© OpenStreetMap contributors';
