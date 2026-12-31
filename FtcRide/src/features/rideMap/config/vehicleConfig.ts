import type { VehicleId } from './assetConfig';

/** How the vehicle drives. Speeds shown in the app come from here. */
export const DRIVING = {
  cruiseSpeedKmh: 40,
  /** Sideways push allowed in bends; this is what slows the loop. */
  maxSidewaysAcceleration: 1.2,
  acceleration: 1.6,
  braking: 1.6,
} as const;

/** Just above the roof or the rider, where the marker points. In metres. */
export const MARKER_HEIGHT: Readonly<Record<VehicleId, number>> = {
  car: 1.9,
  bike: 2,
};

/** Plays the ride faster than real time, so the demo stays short. */
export const DEMO_SPEED = 1.5;

const METERS_PER_KILOMETER = 1000;
const SECONDS_PER_HOUR = 3600;

export function kmhToMetersPerSecond(kmh: number): number {
  return (kmh * METERS_PER_KILOMETER) / SECONDS_PER_HOUR;
}

export function metersPerSecondToKmh(metersPerSecond: number): number {
  return (metersPerSecond * SECONDS_PER_HOUR) / METERS_PER_KILOMETER;
}
