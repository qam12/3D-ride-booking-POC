import approachJson from '../../../../../source-assets/approach.json';
import routeJson from '../../../../../source-assets/route.json';
import tripJson from '../../../../../source-assets/trip.json';
import { shortestAngleDelta } from '../math';
import type { BlenderPoint } from '../types';

const PICKUP = { lat: 24.85536056440521, lon: 67.05140800650307 };
const DROP_OFF = { lat: 24.859460064012616, lon: 67.05239185100581 };
const VISUAL_PARK_CENTRE = { x: 5, y: 155 };
/** The vehicle stops at the kerb, beside the requested point. */
const MAX_PICKUP_ERROR_METERS = 7;
const MAX_DROP_OFF_ERROR_METERS = 1;
const MAX_TURN_DEGREES = 8;
const MAX_GRADE = 0.075;

const flatDistance = (
  a: { x: number; y: number },
  b: { x: number; y: number },
) => Math.hypot(b.x - a.x, b.y - a.y);

const toMeters = ({ lat, lon }: { lat: number; lon: number }) => {
  const { origin } = routeJson;
  return {
    x: (lon - origin.lon) * 111_320 * Math.cos((origin.lat * Math.PI) / 180),
    y: (lat - origin.lat) * 110_574,
  };
};

/** Change of direction at each inner point, in degrees; positive is left. */
const turnsOf = (points: readonly BlenderPoint[]) =>
  points.slice(1, -1).map((point, i) => {
    const before = points[i];
    const after = points[i + 2];
    const headingIn = Math.atan2(point.y - before.y, point.x - before.x);
    const headingOut = Math.atan2(after.y - point.y, after.x - point.x);
    return (shortestAngleDelta(headingIn, headingOut) * 180) / Math.PI;
  });

const wholeRide = [...approachJson.points, ...tripJson.points.slice(1)];

describe.each([
  ['approach.json', approachJson],
  ['trip.json', tripJson],
])('%s', (_name, route) => {
  it('has the same format as route.json', () => {
    expect(route.origin).toEqual(routeJson.origin);
    expect(route.axes).toBe(routeJson.axes);
    expect(route.spacing_m).toBe(routeJson.spacing_m);
    expect(Object.keys(route.points[0]).sort()).toEqual(
      Object.keys(routeJson.points[0]).sort(),
    );
  });

  it('has evenly spaced points and no steep steps', () => {
    route.points.slice(1).forEach((point, i) => {
      const step = flatDistance(route.points[i], point);
      expect(Math.abs(step - route.spacing_m)).toBeLessThan(0.1);
      expect(Math.abs(point.z - route.points[i].z) / step).toBeLessThan(
        MAX_GRADE,
      );
    });
  });
});

it('starts the trip exactly where the approach ends', () => {
  const [tripStart] = tripJson.points;
  expect(approachJson.points[approachJson.points.length - 1]).toEqual(
    tripStart,
  );
});

it('stops close to the requested pickup and drop-off', () => {
  const [pickup] = tripJson.points;
  const dropOff = tripJson.points[tripJson.points.length - 1];
  expect(flatDistance(pickup, toMeters(PICKUP))).toBeLessThan(
    MAX_PICKUP_ERROR_METERS,
  );
  expect(flatDistance(dropOff, toMeters(DROP_OFF))).toBeLessThan(
    MAX_DROP_OFF_ERROR_METERS,
  );
});

it('has no sharp turns anywhere, including at the pickup', () => {
  const sharpest = Math.max(...turnsOf(wholeRide).map(Math.abs));
  expect(sharpest).toBeLessThan(MAX_TURN_DEGREES);
});

it('uses the outer loop, clockwise around Visual Park', () => {
  const ways = [...new Set(tripJson.points.map(point => point.way))];
  expect(ways).toEqual([
    '26160522',
    '1223257867',
    '1223256741',
    '96587948',
    '483149615',
    '96587957',
    '1218320320',
  ]);
  const loop = tripJson.points.filter(point => point.way === '483149615');
  const angles = loop.map(({ x, y }) =>
    Math.atan2(y - VISUAL_PARK_CENTRE.y, x - VISUAL_PARK_CENTRE.x),
  );
  const swept = angles
    .slice(1)
    .reduce((sum, angle, i) => sum + shortestAngleDelta(angles[i], angle), 0);
  expect((swept * 180) / Math.PI).toBeLessThan(-90);
});
