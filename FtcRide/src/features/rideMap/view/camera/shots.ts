import type { RouteId } from '../../../../model/routes/routes.data';
import type { VehicleId } from '../../config/assetConfig';
import type { CameraView } from '../../config/cameraConfig';
import {
  CAMERA_MOTION,
  CHASE_SCALE,
  ORBIT,
  OVERVIEWS,
  PICKUP_VIEW,
  ROUTE_VIEWS,
} from '../../config/cameraConfig';
import { clamp, lerpVec3 } from '../../model/math';
import { positionBeyondEnds } from '../../model/route';
import type { Route, Vec3 } from '../../model/types';

// Worklets here read arrays by index. Destructuring compiles to a Babel helper
// that does not exist on Filament's render thread.

/** Where the camera is, what it looks at and what it turns around. */
export interface Shot {
  readonly eye: Vec3;
  readonly target: Vec3;
  readonly pivot: Vec3;
}

/** The user's own adjustment: 0 yaw, 1 tilt and 1 zoom mean none. */
export interface Orbit {
  readonly yaw: number;
  readonly tilt: number;
  readonly zoom: number;
}

const HEADING_REACH_METERS = 5;

function smoothPosition(route: Route, distance: number): Vec3 {
  'worklet';
  const reach = CAMERA_MOTION.smoothingMeters;
  const a = positionBeyondEnds(route, distance - reach);
  const b = positionBeyondEnds(route, distance);
  const c = positionBeyondEnds(route, distance + reach);
  return [
    (a[0] + b[0] + c[0]) / 3,
    (a[1] + b[1] + c[1]) / 3,
    (a[2] + b[2] + c[2]) / 3,
  ];
}

function pickupShot(pickup: Vec3, seconds: number): Shot {
  'worklet';
  const yaw =
    PICKUP_VIEW.yawRadians + PICKUP_VIEW.driftRadiansPerSecond * seconds;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return {
    eye: [
      pickup[0] + sin * PICKUP_VIEW.distance,
      pickup[1] + PICKUP_VIEW.height,
      pickup[2] + cos * PICKUP_VIEW.distance,
    ],
    target: [
      pickup[0] + sin * PICKUP_VIEW.lookShortBy,
      pickup[1],
      pickup[2] + cos * PICKUP_VIEW.lookShortBy,
    ],
    pivot: pickup,
  };
}

/**
 * While driving, the camera sits above the route itself. The road is always
 * clear, so it can never end up inside a building or the flyover.
 */
export function shotFor(
  view: CameraView,
  routeId: RouteId,
  route: Route,
  distance: number,
  pickup: Vec3,
  vehicleId: VehicleId,
  secondsInView: number,
): Shot {
  'worklet';
  if (view === 'overview') {
    const overview = OVERVIEWS[routeId];
    const middle: Vec3 = [overview.targetX, overview.targetY, overview.targetZ];
    return {
      eye: [overview.eyeX, overview.eyeY, overview.eyeZ],
      target: middle,
      pivot: middle,
    };
  }
  if (view === 'pickup') {
    return pickupShot(pickup, secondsInView);
  }
  const { behind, above, ahead, right, aimRight } = ROUTE_VIEWS[view];
  const scale = view === 'chase' ? CHASE_SCALE[vehicleId] : 1;
  const pivot = positionBeyondEnds(route, distance);
  const back = smoothPosition(route, distance - behind * scale);
  const aim = smoothPosition(route, distance + ahead);
  const rear = smoothPosition(route, distance - HEADING_REACH_METERS);
  const front = smoothPosition(route, distance + HEADING_REACH_METERS);
  const dx = front[0] - rear[0];
  const dz = front[2] - rear[2];
  const length = Math.max(Math.sqrt(dx * dx + dz * dz), 0.001);
  const rightX = -dz / length;
  const rightZ = dx / length;
  return {
    eye: [
      back[0] + rightX * right,
      back[1] + above * scale,
      back[2] + rightZ * right,
    ],
    target: [aim[0] + rightX * aimRight, aim[1], aim[2] + rightZ * aimRight],
    pivot,
  };
}

/** Turns, tilts and zooms a shot around its pivot. */
export function applyOrbit(shot: Shot, orbit: Orbit): Shot {
  'worklet';
  if (orbit.yaw === 0 && orbit.tilt === 1 && orbit.zoom === 1) {
    return shot;
  }
  const { eye, target, pivot } = shot;
  const sin = Math.sin(orbit.yaw);
  const cos = Math.cos(orbit.yaw);
  const ex = (eye[0] - pivot[0]) / orbit.zoom;
  const ey = ((eye[1] - pivot[1]) * orbit.tilt) / orbit.zoom;
  const ez = (eye[2] - pivot[2]) / orbit.zoom;
  const tx = target[0] - pivot[0];
  const tz = target[2] - pivot[2];
  return {
    eye: [
      pivot[0] + ex * cos + ez * sin,
      pivot[1] + Math.max(ey, ORBIT.minEyeAbovePivot),
      pivot[2] - ex * sin + ez * cos,
    ],
    target: [
      pivot[0] + tx * cos + tz * sin,
      target[1],
      pivot[2] - tx * sin + tz * cos,
    ],
    pivot,
  };
}

export function easeInOut(fraction: number): number {
  'worklet';
  const t = clamp(fraction, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function blendSeconds(from: Vec3, to: Vec3): number {
  'worklet';
  const distance = Math.hypot(
    to[0] - from[0],
    to[1] - from[1],
    to[2] - from[2],
  );
  return clamp(
    distance / CAMERA_MOTION.blendMetersPerSecond,
    CAMERA_MOTION.minBlendSeconds,
    CAMERA_MOTION.maxBlendSeconds,
  );
}

export function blendShots(
  fromEye: Vec3,
  fromTarget: Vec3,
  to: Shot,
  fraction: number,
): Shot {
  'worklet';
  const eased = easeInOut(fraction);
  return {
    eye: lerpVec3(fromEye, to.eye, eased),
    target: lerpVec3(fromTarget, to.target, eased),
    pivot: to.pivot,
  };
}
