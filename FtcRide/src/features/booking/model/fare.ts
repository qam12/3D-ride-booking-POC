import type { Fares, RideOption } from './types';

export const FARE_STEP = 10;
const MAX_FARE_RATIO = 3;

const maximumFare = ({ recommendedFare }: RideOption) =>
  recommendedFare * MAX_FARE_RATIO;

/** The nearest fare that can be offered. */
export function allowedFare(fare: number, option: RideOption): number {
  const rounded = Math.round(fare / FARE_STEP) * FARE_STEP;
  return Math.min(Math.max(rounded, option.minimumFare), maximumFare(option));
}

/** The fare at a place on the ruler, from 0 to 1. */
export function fareAt(position: number, option: RideOption): number {
  const range = maximumFare(option) - option.minimumFare;
  return allowedFare(option.minimumFare + position * range, option);
}

export function rulerPosition(fare: number, option: RideOption): number {
  return (
    (fare - option.minimumFare) / (maximumFare(option) - option.minimumFare)
  );
}

export function fareNote(
  fare: number,
  { recommendedFare }: RideOption,
): string {
  if (fare === recommendedFare) {
    return 'Fair price';
  }
  return fare < recommendedFare ? 'Below fair price' : 'Above fair price';
}

export function recommendedFares(options: readonly RideOption[]): Fares {
  const fares = { bike: 0, car: 0 };
  options.forEach(option => {
    fares[option.id] = option.recommendedFare;
  });
  return fares;
}
