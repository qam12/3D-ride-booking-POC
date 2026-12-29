import {
  formatClock,
  formatDistance,
  formatDuration,
  formatFare,
} from '../format';

it.each([
  [formatFare(100), 'PKR100'],
  [formatFare(1022), 'PKR1,022'],
  [formatFare(1234567), 'PKR1,234,567'],
  [formatDistance(143), '150 m'],
  [formatDistance(-1), '0 m'],
  [formatDistance(996), '1.0 km'],
  [formatDuration(23), '1 min'],
  [formatDuration(0), '1 min'],
  [formatDuration(61), '2 min'],
  [formatClock(120), '2:00'],
  [formatClock(59.2), '1:00'],
  [formatClock(5), '0:05'],
  [formatClock(-3), '0:00'],
])('formats %s', (actual, expected) => {
  expect(actual).toBe(expected);
});
