import { DRIVING, kmhToMetersPerSecond } from '../../config/vehicleConfig';
import { RIDE_ROUTE, TIMETABLES } from '../rideRoute';
import { locationAt } from '../timetable';

describe.each(Object.entries(TIMETABLES))('%s timetable', (_, timetable) => {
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

it('drives slower on the loop than on the straight road', () => {
  const { distances, speeds } = TIMETABLES.trip;
  const onLoop = speeds.filter(
    (_, i) => distances[i] > 450 && distances[i] < 800,
  );
  expect(Math.min(...onLoop)).toBeLessThan(kmhToMetersPerSecond(32));
});

it('joins both legs at the pickup', () => {
  expect(TIMETABLES.approach.leg.end).toBe(TIMETABLES.trip.leg.start);
  expect(TIMETABLES.trip.leg.end).toBe(RIDE_ROUTE.totalLength);
});
