import { BAKED_ROUTES } from '../routes.baked';
import type { RouteId } from '../routes.data';
import { ROUTE_IDS, ROUTE_PINS, ROUTE_POINTS } from '../routes.data';
import { latLonToWorld } from '../latLonToWorld';

type Point = readonly [x: number, y: number, z: number];

const LEFT_OFFSET_METERS = 1.5;
/** The deck of the flyover, well above the road below it. */
const DECK_METERS = 6;

const tripOf = (id: RouteId) =>
  BAKED_ROUTES[id].points.slice(BAKED_ROUTES[id].pickupIndex);
const lengthOf = (points: readonly Point[]) =>
  points
    .slice(1)
    .reduce(
      (sum, [x, , z], i) =>
        sum + Math.hypot(x - points[i][0], z - points[i][2]),
      0,
    );

/** Change of direction at each inner point in degrees; positive is left. */
const turnsOf = (points: readonly Point[]) =>
  points.slice(1, -1).map(([x, , z], i) => {
    const [x0, , z0] = points[i];
    const [x2, , z2] = points[i + 2];
    const cross = (x - x0) * (z2 - z) - (z - z0) * (x2 - x);
    const dot = (x - x0) * (x2 - x) + (z - z0) * (z2 - z);
    return (Math.atan2(-cross, dot) * 180) / Math.PI;
  });

/** The largest total turn to one side, as on a loop. */
function biggestTurn(points: readonly Point[], side: 1 | -1): number {
  let turned = 0;
  let largest = 0;
  for (const turn of turnsOf(points)) {
    turned = Math.max(turned + turn * side, 0);
    largest = Math.max(largest, turned);
  }
  return largest;
}

it('puts coordinates on the 3D map with east on +X and north on -Z', () => {
  const [start] = ROUTE_POINTS['korangi-ftc'];
  const end = ROUTE_POINTS['korangi-ftc'][36];
  const from = latLonToWorld(...start);
  const to = latLonToWorld(...end);
  expect(to.x - from.x).toBeCloseTo(103, -0.5);
  expect(Math.abs(to.x - from.x - 103)).toBeLessThan(1);
  expect(Math.abs(from.z - to.z - 453)).toBeLessThan(1);
});

it.each([
  ['korangi-ftc', 745],
  ['gora-korangi', 740],
] as const)('%s is about %d m long', (id, meters) => {
  const given = ROUTE_POINTS[id].map(([lat, lon]): Point => {
    const { x, z } = latLonToWorld(lat, lon);
    return [x, 0, z];
  });
  [lengthOf(given), lengthOf(tripOf(id))].forEach(length =>
    expect(Math.abs(length - meters) / meters).toBeLessThan(0.02),
  );
});

it('turns right around the outer loop and left around the inner one', () => {
  expect(biggestTurn(tripOf('korangi-ftc'), -1)).toBeGreaterThan(130);
  expect(biggestTurn(tripOf('korangi-ftc'), 1)).toBeLessThan(90);
  expect(biggestTurn(tripOf('gora-korangi'), 1)).toBeGreaterThan(200);
  expect(biggestTurn(tripOf('gora-korangi'), -1)).toBeLessThan(45);
});

it('passes under the flyover first and over the same place later', () => {
  const points = tripOf('gora-korangi');
  const crossings = points.flatMap((low, i) =>
    points
      .slice(i + 50)
      .filter(high => Math.hypot(high[0] - low[0], high[2] - low[2]) < 1)
      .map(high => [low[1], high[1]]),
  );
  expect(crossings.length).toBeGreaterThan(0);
  crossings.forEach(([before, after]) => {
    expect(before).toBeLessThan(1);
    expect(after).toBeGreaterThan(DECK_METERS);
  });
});

describe.each(ROUTE_IDS)('%s', id => {
  const { points, pickupIndex, pickupPin, dropOffPin } = BAKED_ROUTES[id];

  it('has a point every metre, with no jumps, steep steps or sharp turns', () => {
    points.slice(1).forEach(([x, y, z], i) => {
      const [x0, y0, z0] = points[i];
      expect(Math.abs(Math.hypot(x - x0, z - z0) - 1)).toBeLessThan(0.02);
      expect(Math.abs(y - y0)).toBeLessThan(0.09);
    });
    expect(Math.max(...turnsOf(points).map(Math.abs))).toBeLessThan(5);
  });

  it('stays left of the given points and never cuts across', () => {
    const given = ROUTE_POINTS[id].map(([lat, lon]) => latLonToWorld(lat, lon));
    given.slice(1, -1).forEach(({ x, z }, i) => {
      const from = given[i];
      const to = given[i + 2];
      const reach = Math.hypot(to.x - from.x, to.z - from.z);
      const left = [(to.z - from.z) / reach, -(to.x - from.x) / reach];
      const nearest = points.reduce(
        (best, [px, , pz]) => {
          const distance = Math.hypot(px - x, pz - z);
          return distance < best.distance
            ? { distance, side: (px - x) * left[0] + (pz - z) * left[1] }
            : best;
        },
        { distance: Infinity, side: 0 },
      );
      expect(nearest.side).toBeGreaterThan(0);
      expect(Math.abs(nearest.distance - LEFT_OFFSET_METERS)).toBeLessThan(0.8);
    });
  });

  it('brings the driver along 180 m and stops beside the pins', () => {
    expect(Math.abs(pickupIndex - 180)).toBeLessThan(3);
    const pickup = latLonToWorld(...ROUTE_PINS[id].pickup);
    const stop = points[pickupIndex];
    const toRequested = Math.hypot(pickup.x - stop[0], pickup.z - stop[2]);
    expect(toRequested).toBeLessThan(5);
    const toPin = Math.hypot(pickupPin[0] - stop[0], pickupPin[2] - stop[2]);
    expect(toPin).toBeGreaterThan(3);
    expect(toPin).toBeLessThan(8);
    const dropOff = latLonToWorld(...ROUTE_PINS[id].dropOff);
    const [end, before] = [points[points.length - 1], points[points.length - 6]];
    const reach = Math.hypot(end[0] - before[0], end[2] - before[2]);
    const ahead =
      ((dropOff.x - end[0]) * (end[0] - before[0]) +
        (dropOff.z - end[2]) * (end[2] - before[2])) /
      reach;
    expect(Math.abs(ahead)).toBeLessThan(0.5);
    expect(dropOffPin[0]).toBeCloseTo(dropOff.x, 2);
    expect(dropOffPin[2]).toBeCloseTo(dropOff.z, 2);
  });
});
