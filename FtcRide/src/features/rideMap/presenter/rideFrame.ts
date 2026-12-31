import type { RouteId } from '../../../model/routes/routes.data';
import { DEFAULT_ROUTE_ID } from '../../../model/routes/routes.data';
import type { VehicleId } from '../config/assetConfig';
import { VEHICLE_ASSETS } from '../config/assetConfig';
import type { CameraView } from '../config/cameraConfig';
import { ORBIT } from '../config/cameraConfig';
import { MARKER_HEIGHT } from '../config/vehicleConfig';
import { clamp } from '../model/math';
import type { LegId, RideWorld } from '../model/rideRoute';
import { locationAt } from '../model/timetable';
import type { Vec3, VehiclePose } from '../model/types';
import { poseAtDistance } from '../model/vehiclePose';
import {
  applyOrbit,
  blendSeconds,
  blendShots,
  shotFor,
} from '../view/camera/shots';
import type { ScreenPoint } from '../view/camera/project';
import { projectToScreen } from '../view/camera/project';
import type { RibbonStretch, RingPulse } from './overlays';
import { ribbonStretch, ringPulse } from './overlays';

/** What the 3D map should show. Decided by the ride flow, on the JS thread. */
export interface SceneRequest {
  /** A new number places the camera directly, without a move from the last ride. */
  readonly rideNumber: number;
  readonly vehicleId: VehicleId;
  readonly routeId: RouteId;
  readonly view: CameraView;
  readonly leg: LegId;
  readonly isDriving: boolean;
  readonly isVisible: boolean;
  /** 1 is real time. */
  readonly playbackSpeed: number;
  readonly showsPin: boolean;
  /** Draws the exact driving line on the road, to check it. */
  readonly showsPath: boolean;
}

/** Running totals, so the render thread can never lose or repeat a gesture. */
export interface GestureInput {
  readonly dragX: number;
  readonly dragY: number;
  readonly zoom: number;
  readonly isTouching: boolean;
  readonly viewHeight: number;
}

/** Only the JS thread writes this. */
export type RideInput = SceneRequest & GestureInput;

/**
 * State carried between frames. Only the render thread writes it. It holds no
 * arrays, because arrays in shared values come back as proxies that Filament's
 * native calls reject.
 */
export interface RideFrameState {
  readonly rideNumber: number;
  readonly routeId: RouteId;
  readonly leg: LegId;
  readonly legSeconds: number;
  readonly view: CameraView;
  readonly viewSeconds: number;
  readonly blendSeconds: number;
  readonly fromEyeX: number;
  readonly fromEyeY: number;
  readonly fromEyeZ: number;
  readonly fromTargetX: number;
  readonly fromTargetY: number;
  readonly fromTargetZ: number;
  readonly eyeX: number;
  readonly eyeY: number;
  readonly eyeZ: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly targetZ: number;
  readonly yaw: number;
  readonly tilt: number;
  readonly zoom: number;
  readonly idleSeconds: number;
  readonly dragX: number;
  readonly dragY: number;
  readonly zoomTotal: number;
}

export interface RideFrame {
  readonly state: RideFrameState;
  readonly pose: VehiclePose;
  readonly eye: Vec3;
  readonly target: Vec3;
  readonly distance: number;
  readonly speed: number;
  readonly secondsLeft: number;
  readonly hasArrived: boolean;
  readonly ribbon: RibbonStretch | null;
  readonly ring: RingPulse | null;
  /** Just above the waiting vehicle; null when nothing marks it. */
  readonly marker: ScreenPoint | null;
  readonly showsPin: boolean;
  readonly showsRoute: boolean;
  readonly showsPath: boolean;
  readonly routeId: RouteId;
  readonly pickup: Vec3;
  readonly dropOff: Vec3;
  /** True when the next frame would look the same. */
  readonly isStill: boolean;
}

/** Longest step for one frame, so resuming from background does not jump. */
export const MAX_STEP_SECONDS = 0.25;

export function createInput(vehicleId: VehicleId): RideInput {
  return {
    rideNumber: 0,
    vehicleId,
    routeId: DEFAULT_ROUTE_ID,
    view: 'overview',
    leg: 'approach',
    isDriving: false,
    isVisible: false,
    playbackSpeed: 1,
    showsPin: false,
    showsPath: false,
    dragX: 0,
    dragY: 0,
    zoom: 1,
    isTouching: false,
    viewHeight: 0,
  };
}

/**
 * Copies the input once per frame. The shared value is a live view, so reading
 * it again later in the frame could mix two different requests.
 */
export function copyInput(input: RideInput): RideInput {
  'worklet';
  return {
    rideNumber: input.rideNumber,
    vehicleId: input.vehicleId,
    routeId: input.routeId,
    view: input.view,
    leg: input.leg,
    isDriving: input.isDriving,
    isVisible: input.isVisible,
    playbackSpeed: input.playbackSpeed,
    showsPin: input.showsPin,
    showsPath: input.showsPath,
    dragX: input.dragX,
    dragY: input.dragY,
    zoom: input.zoom,
    isTouching: input.isTouching,
    viewHeight: input.viewHeight,
  };
}

export const INITIAL_FRAME_STATE: RideFrameState = {
  rideNumber: -1,
  routeId: DEFAULT_ROUTE_ID,
  leg: 'approach',
  legSeconds: 0,
  view: 'overview',
  viewSeconds: 0,
  blendSeconds: 0,
  fromEyeX: 0,
  fromEyeY: 0,
  fromEyeZ: 0,
  fromTargetX: 0,
  fromTargetY: 0,
  fromTargetZ: 0,
  eyeX: 0,
  eyeY: 0,
  eyeZ: 0,
  targetX: 0,
  targetY: 0,
  targetZ: 0,
  yaw: 0,
  tilt: 1,
  zoom: 1,
  idleSeconds: 0,
  dragX: 0,
  dragY: 0,
  zoomTotal: 1,
};

type OrbitState = Pick<
  RideFrameState,
  'yaw' | 'tilt' | 'zoom' | 'idleSeconds' | 'dragX' | 'dragY' | 'zoomTotal'
>;

function advanceOrbit(
  state: RideFrameState,
  input: RideInput,
  seconds: number,
): OrbitState {
  'worklet';
  const height = Math.max(input.viewHeight, 1);
  const turn = (input.dragX - state.dragX) / height;
  const lift = (input.dragY - state.dragY) / height;
  const pinch = input.zoom / state.zoomTotal;
  const isIdle = !input.isTouching && turn === 0 && lift === 0 && pinch === 1;
  const idleSeconds = isIdle ? state.idleSeconds + seconds : 0;
  const keep =
    idleSeconds > ORBIT.returnAfterSeconds
      ? Math.exp(-ORBIT.returnRatePerSecond * seconds)
      : 1;
  return {
    yaw: clamp(
      (state.yaw - turn * ORBIT.yawPerViewHeight) * keep,
      -ORBIT.maxYawRadians,
      ORBIT.maxYawRadians,
    ),
    tilt: clamp(
      1 + (state.tilt + lift * ORBIT.tiltPerViewHeight - 1) * keep,
      ORBIT.minTilt,
      ORBIT.maxTilt,
    ),
    zoom: clamp(
      1 + (state.zoom * pinch - 1) * keep,
      ORBIT.minZoom,
      ORBIT.maxZoom,
    ),
    idleSeconds,
    dragX: input.dragX,
    dragY: input.dragY,
    zoomTotal: input.zoom,
  };
}

/** True when the camera is back where the view wants it. */
function isOrbitSettled(orbit: OrbitState): boolean {
  'worklet';
  const isUntouched = orbit.yaw === 0 && orbit.tilt === 1 && orbit.zoom === 1;
  return (
    isUntouched ||
    orbit.idleSeconds > ORBIT.returnAfterSeconds + ORBIT.settleSeconds
  );
}

/** Works out one frame of the ride from the previous one. */
export function advanceRide(
  state: RideFrameState,
  input: RideInput,
  elapsedSeconds: number,
  world: RideWorld,
): RideFrame {
  'worklet';
  const seconds = clamp(elapsedSeconds, 0, MAX_STEP_SECONDS);
  const isNewRide = input.rideNumber !== state.rideNumber;
  const isNewRoute = input.routeId !== state.routeId;
  const isNewLeg = isNewRide || isNewRoute || input.leg !== state.leg;
  const isNewView = isNewRide || isNewRoute || input.view !== state.view;

  const timetable = world.timetables[input.leg];
  const legSeconds = Math.min(
    (isNewLeg ? 0 : state.legSeconds) +
      (input.isDriving ? seconds * input.playbackSpeed : 0),
    timetable.durationSeconds,
  );
  const { distance, speed } = locationAt(timetable, legSeconds);
  const hasArrived = legSeconds >= timetable.durationSeconds;
  const { axles } = VEHICLE_ASSETS[input.vehicleId];
  const pose = poseAtDistance(world.route, distance, axles);

  const viewSeconds = isNewView ? 0 : state.viewSeconds + seconds;
  const orbit = advanceOrbit(state, input, seconds);
  const shot = shotFor(
    input.view,
    input.routeId,
    world.route,
    distance,
    world.pickup,
    input.vehicleId,
    viewSeconds,
  );
  const fromEye: Vec3 = isNewView
    ? [state.eyeX, state.eyeY, state.eyeZ]
    : [state.fromEyeX, state.fromEyeY, state.fromEyeZ];
  const fromTarget: Vec3 = isNewView
    ? [state.targetX, state.targetY, state.targetZ]
    : [state.fromTargetX, state.fromTargetY, state.fromTargetZ];
  let blend = isNewView ? blendSeconds(fromEye, shot.eye) : state.blendSeconds;
  // A new ride flies in from the overview; anything else is placed directly.
  if (isNewRide && (state.rideNumber < 0 || state.view !== 'overview')) {
    blend = 0;
  }
  const blended =
    viewSeconds < blend
      ? blendShots(fromEye, fromTarget, shot, viewSeconds / blend)
      : shot;
  const { eye, target } = applyOrbit(blended, orbit);

  // `wait` follows `meet` with the same camera, so the marker can stay.
  const isMarked =
    input.view === 'wait' || (input.view === 'meet' && viewSeconds >= blend);
  const roof: Vec3 = [
    pose.position[0],
    pose.position[1] + MARKER_HEIGHT[input.vehicleId],
    pose.position[2],
  ];

  const isUnderWay = input.isDriving && !hasArrived;
  return {
    state: {
      rideNumber: input.rideNumber,
      routeId: input.routeId,
      leg: input.leg,
      legSeconds,
      view: input.view,
      viewSeconds,
      blendSeconds: blend,
      fromEyeX: fromEye[0],
      fromEyeY: fromEye[1],
      fromEyeZ: fromEye[2],
      fromTargetX: fromTarget[0],
      fromTargetY: fromTarget[1],
      fromTargetZ: fromTarget[2],
      eyeX: blended.eye[0],
      eyeY: blended.eye[1],
      eyeZ: blended.eye[2],
      targetX: blended.target[0],
      targetY: blended.target[1],
      targetZ: blended.target[2],
      yaw: orbit.yaw,
      tilt: orbit.tilt,
      zoom: orbit.zoom,
      idleSeconds: orbit.idleSeconds,
      dragX: orbit.dragX,
      dragY: orbit.dragY,
      zoomTotal: orbit.zoomTotal,
    },
    pose,
    eye,
    target,
    distance,
    speed,
    secondsLeft: timetable.durationSeconds - legSeconds,
    hasArrived,
    ribbon: isUnderWay
      ? ribbonStretch(distance + axles.front, timetable.leg.end, legSeconds)
      : null,
    ring: input.view === 'pickup' ? ringPulse(viewSeconds) : null,
    marker: isMarked ? projectToScreen(eye, target, roof) : null,
    showsPin: input.showsPin,
    showsRoute: input.view === 'overview',
    showsPath: input.showsPath,
    routeId: input.routeId,
    pickup: world.pickup,
    dropOff: world.dropOff,
    isStill:
      input.view === 'overview' && viewSeconds > blend && isOrbitSettled(orbit),
  };
}
