import type { RouteId } from '../../../model/routes/routes.data';
import type { VehicleId } from './assetConfig';

const degreesToRadians = (degrees: number) => (degrees * Math.PI) / 180;

export const LENS = {
  focalLengthMillimeters: 26,
  nearMeters: 0.5,
  farMeters: 1500,
} as const;

/** A camera placed along the route, relative to the vehicle, in metres. */
export interface RouteView {
  /** Negative puts the camera ahead of the vehicle. */
  readonly behind: number;
  readonly above: number;
  /** How far ahead of the vehicle the camera looks. */
  readonly ahead: number;
  /** Positive moves the camera to the right of the vehicle. */
  readonly right: number;
  /** Moves the point it looks at to the right. */
  readonly aimRight: number;
}

export type RouteViewId = 'chase' | 'meet' | 'wait' | 'arrived';

/** `overview` shows the whole trip, `pickup` looks down at the pickup. */
export type CameraView = 'overview' | 'pickup' | RouteViewId;

export const ROUTE_VIEWS: Readonly<Record<RouteViewId, RouteView>> = {
  chase: { behind: 9, above: 5.4, ahead: 5, right: 0, aimRight: 0 },
  meet: { behind: 16, above: 11, ahead: -1.6, right: 6, aimRight: -1.4 },
  wait: { behind: 16, above: 11, ahead: -1.6, right: 6, aimRight: -1.4 },
  arrived: { behind: -6, above: 5.2, ahead: -1.6, right: -12, aimRight: 1.5 },
};

/** The bike is smaller, so the camera follows it more closely. */
export const CHASE_SCALE: Readonly<Record<VehicleId, number>> = {
  car: 1,
  bike: 0.8,
};

export interface Overview {
  readonly eyeX: number;
  readonly eyeY: number;
  readonly eyeZ: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly targetZ: number;
}

/** Chosen so the whole trip fits between the route card and the sheet, in GLB metres. */
export const OVERVIEWS: Readonly<Record<RouteId, Overview>> = {
  'korangi-ftc': {
    eyeX: 387,
    eyeY: 528,
    eyeZ: 784,
    targetX: 200,
    targetY: 0,
    targetZ: 230,
  },
  'gora-korangi': {
    eyeX: 280,
    eyeY: 500,
    eyeZ: 740,
    targetX: 110,
    targetY: 0,
    targetZ: 208,
  },
};

export const PICKUP_VIEW = {
  distance: 32,
  height: 36,
  yawRadians: degreesToRadians(28),
  driftRadiansPerSecond: degreesToRadians(1.2),
  /** Looks short of the pickup, so the card does not cover it. */
  lookShortBy: 7,
} as const;

export const CAMERA_MOTION = {
  minBlendSeconds: 1,
  maxBlendSeconds: 2,
  /** Long moves get more time, so they do not become a jump. */
  blendMetersPerSecond: 110,
  /** Averages the route over this reach, which removes shaking. */
  smoothingMeters: 3,
} as const;

export const ORBIT = {
  maxYawRadians: degreesToRadians(75),
  minTilt: 0.6,
  maxTilt: 2,
  minZoom: 0.7,
  maxZoom: 2,
  yawPerViewHeight: degreesToRadians(180),
  tiltPerViewHeight: 1.8,
  /** The camera goes back to following this long after the last touch. */
  returnAfterSeconds: 3,
  returnRatePerSecond: 4,
  settleSeconds: 2,
  minEyeAbovePivot: 1.5,
} as const;
