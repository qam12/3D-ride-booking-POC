import type { RouteId } from '../../../model/routes/routes.data';
import type { VehicleId } from '../../rideMap/config/assetConfig';
import { DEMO_SPEED } from '../../rideMap/config/vehicleConfig';
import type { SceneRequest } from '../../rideMap/presenter/rideFrame';
import type { RidePhase } from '../model/rideFlow';

type PhaseScene = Pick<
  SceneRequest,
  'view' | 'leg' | 'isDriving' | 'isVisible' | 'showsPin'
>;

/** All ride screens share one 3D map; this is what each one asks of it. */
const SCENES: Readonly<Record<RidePhase, PhaseScene>> = {
  idle: {
    view: 'overview',
    leg: 'approach',
    isDriving: false,
    isVisible: true,
    showsPin: true,
  },
  finding: {
    view: 'pickup',
    leg: 'approach',
    isDriving: false,
    isVisible: true,
    showsPin: true,
  },
  approaching: {
    view: 'chase',
    leg: 'approach',
    isDriving: true,
    isVisible: true,
    showsPin: true,
  },
  driverHere: {
    view: 'meet',
    leg: 'approach',
    isDriving: false,
    isVisible: true,
    showsPin: true,
  },
  waiting: {
    view: 'wait',
    leg: 'approach',
    isDriving: false,
    isVisible: true,
    showsPin: true,
  },
  onTrip: {
    view: 'chase',
    leg: 'trip',
    isDriving: true,
    isVisible: true,
    showsPin: false,
  },
  arrived: {
    view: 'arrived',
    leg: 'trip',
    isDriving: false,
    isVisible: true,
    showsPin: false,
  },
};

export function sceneForPhase(
  phase: RidePhase,
  rideNumber: number,
  vehicleId: VehicleId,
  routeId: RouteId,
  hidesOverview: boolean,
): SceneRequest {
  const scene = SCENES[phase];
  return {
    ...scene,
    isVisible: scene.isVisible && !(hidesOverview && phase === 'idle'),
    rideNumber,
    vehicleId,
    routeId,
    showsPath: false,
    playbackSpeed: DEMO_SPEED,
  };
}
