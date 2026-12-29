import { RIDE_OPTIONS } from '../../config/bookingConfig';
import {
  allowedFare,
  fareAt,
  fareNote,
  recommendedFares,
  rulerPosition,
} from '../fare';

const [bike] = RIDE_OPTIONS;

it('rounds to whole steps within the limits', () => {
  expect(allowedFare(104, bike)).toBe(100);
  expect(allowedFare(106, bike)).toBe(110);
  expect(allowedFare(0, bike)).toBe(bike.minimumFare);
  expect(allowedFare(9999, bike)).toBe(bike.recommendedFare * 3);
});

it('maps the ruler to the fare and back', () => {
  expect(fareAt(0, bike)).toBe(70);
  expect(fareAt(1, bike)).toBe(300);
  expect(fareAt(-2, bike)).toBe(70);
  expect(fareAt(rulerPosition(150, bike), bike)).toBe(150);
});

it('says whether a fare is fair', () => {
  expect(fareNote(100, bike)).toBe('Fair price');
  expect(fareNote(90, bike)).toBe('Below fair price');
  expect(fareNote(110, bike)).toBe('Above fair price');
});

it('starts every option at its recommended fare', () => {
  expect(recommendedFares(RIDE_OPTIONS)).toEqual({ bike: 100, car: 250 });
});
