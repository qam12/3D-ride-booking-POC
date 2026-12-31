import { DRIVING, kmhToMetersPerSecond } from '../../config/vehicleConfig';
import { ROUTE_IDS } from '../../../../model/routes/routes.data';
import { RIDE_WORLDS } from '../rideRoute';
import { locationAt } from '../timetable';

const LEGS = ROUTE_IDS.flatMap(id =>
  (['approach', 'trip'] as const).map(leg => [id, leg] as const),
);

describe.each(LEGS)('%s, %s', (id, legId) => {
  const timetable = RIDE_WORLDS[id].timetables[legId];
  const { leg, durationSeconds, distances, speeds, stepSeconds } = timetable;

  it('starts and ends at the stops, standing still', () => {
    expect(locationAt(timetable, 0)).toEqual({ distance: leg.start, speed: 0 });
    const end = locationAt(timetable, durationSeconds + 10);
    expect(end.distance).toBeCloseTo(leg.end, 5);
    expect(end.speed).toBeCloseTo(0, 5);
  });

  it('never goes backwards or above the speed limit', () => {
    const cruise = kmhToMetersPerSecond(DRIVING.cruiseSpeedKmh);
    distances.forEach((distance, i) => {
      expect(distance).toBeGreaterThanOrEqual(distances[i - 1] ?? 0);
      expect(speeds[i]).toBeLessThanOrEqual(cruise + 1e-9);
    });
    expect(Math.max(...speeds)).toBeCloseTo(cruise, 1);
  });

  it('speeds up and brakes gently', () => {
    const changes = speeds
      .slice(1, -1)
      .map((speed, i) => Math.abs(speed - speeds[i]) / stepSeconds);
    expect(Math.max(...changes)).toBeLessThan(DRIVING.braking + 0.1);
  });
});

it.each(ROUTE_IDS)('%s is slower on the loop', id => {
  const { distances, speeds } = RIDE_WORLDS[id].timetables.trip;
  const onLoop = speeds.filter(
    (_, i) => distances[i] > 250 && distances[i] < 800,
  );
  expect(Math.min(...onLoop)).toBeLessThan(kmhToMetersPerSecond(32));
});

it.each(ROUTE_IDS)('%s joins both legs at the pickup', id => {
  const { route, timetables } = RIDE_WORLDS[id];
  expect(timetables.approach.leg.end).toBe(timetables.trip.leg.start);
  expect(timetables.trip.leg.end).toBe(route.totalLength);
});
