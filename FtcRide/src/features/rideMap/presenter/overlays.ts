import type { Mat3f } from 'react-native-filament';
import { PICKUP_RING, RIBBON } from '../config/overlayConfig';
import { clamp } from '../model/math';

/** The lit stretch of the route, in metres from its start. */
export interface RibbonStretch {
  readonly start: number;
  readonly length: number;
  readonly opacity: number;
}

/**
 * The ribbon runs from just ahead of the vehicle to 60 m further, but never
 * past the stop. Returns null when there is nothing to show.
 */
export function ribbonStretch(
  frontOfVehicle: number,
  stop: number,
  secondsDriving: number,
): RibbonStretch | null {
  'worklet';
  const start = frontOfVehicle + RIBBON.gapMeters;
  const growth = clamp(secondsDriving / RIBBON.growSeconds, 0, 1);
  const length = Math.min(RIBBON.lengthMeters * growth, stop - start);
  return length < RIBBON.minLengthMeters
    ? null
    : { start, length, opacity: Math.min(length / RIBBON.fadeBelowMeters, 1) };
}

/**
 * Texture matrix that stretches the ribbon's gradient over the lit part. The
 * texture is transparent at both ends, so everything else stays invisible.
 */
export function ribbonMatrix(stretch: RibbonStretch | null): Mat3f {
  'worklet';
  if (stretch === null) {
    return [1, 0, 0, 0, 0, -1, 0, 0, 1];
  }
  const { start, length } = stretch;
  return [1, 0, 0, 0, 1 / length, -start / length, 0, 0, 1];
}

export interface RingPulse {
  readonly radius: number;
  readonly opacity: number;
}

export function ringPulse(seconds: number): RingPulse {
  'worklet';
  const fraction =
    (seconds % PICKUP_RING.secondsPerPulse) / PICKUP_RING.secondsPerPulse;
  const eased = 1 - (1 - fraction) * (1 - fraction);
  return {
    radius:
      PICKUP_RING.minRadius +
      (PICKUP_RING.maxRadius - PICKUP_RING.minRadius) * eased,
    opacity: 1 - fraction,
  };
}
