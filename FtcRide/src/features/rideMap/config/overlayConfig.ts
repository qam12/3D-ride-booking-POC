export const RIBBON = {
  lengthMeters: 60,
  /** Space between the front axle and the start of the ribbon. */
  gapMeters: 2.5,
  minLengthMeters: 1.5,
  /** Below this length the ribbon fades out instead of becoming a bar. */
  fadeBelowMeters: 22,
  /** Time to grow to full length when a drive starts. */
  growSeconds: 1.2,
} as const;

export const PICKUP_RING = {
  minRadius: 6,
  maxRadius: 14,
  /** The filled circle under the pulse. */
  discRadius: 6.5,
  secondsPerPulse: 2.4,
  height: 0.25,
} as const;

/** The pins are larger when seen from high above. */
export const PIN_SCALE = { overview: 7, pickup: 1.6, road: 1 } as const;

/** Continues the ground past the edge of the map. */
export const GROUND_HEIGHT = -0.6;

/** The pin stands beside the road, to the left of where the vehicle stops. */
export const PICKUP_PIN = { leftMeters: 3.4, height: 0.15 } as const;

/** Soft shadow under each vehicle, in metres. */
export const SHADOW_SIZE = {
  car: { width: 3, length: 5 },
  bike: { width: 1.5, length: 2.8 },
} as const;
export const SHADOW_LIFT_METERS = 0.04;
