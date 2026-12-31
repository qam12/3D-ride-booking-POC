import { LENS } from '../../config/cameraConfig';
import type { Vec3 } from '../../model/types';

/** A place on the screen, measured from its centre in screen heights. */
export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** Filament's lens calculation assumes a 24 mm high sensor. */
const SENSOR_HEIGHT_MILLIMETERS = 24;

/** Where the camera shows a point of the map, or null when it is behind it. */
export function projectToScreen(
  eye: Vec3,
  target: Vec3,
  point: Vec3,
): ScreenPoint | null {
  'worklet';
  const lookX = target[0] - eye[0];
  const lookY = target[1] - eye[1];
  const lookZ = target[2] - eye[2];
  const flat = Math.max(Math.hypot(lookX, lookZ), 0.001);
  const length = Math.hypot(flat, lookY);
  const x = point[0] - eye[0];
  const y = point[1] - eye[1];
  const z = point[2] - eye[2];
  const depth = (x * lookX + y * lookY + z * lookZ) / length;
  if (depth < LENS.nearMeters) {
    return null;
  }
  const right = (z * lookX - x * lookZ) / flat;
  const forward = (x * lookX + z * lookZ) / flat;
  const up = (y * flat - forward * lookY) / length;
  const zoom = LENS.focalLengthMillimeters / SENSOR_HEIGHT_MILLIMETERS / depth;
  return { x: right * zoom, y: -up * zoom };
}
