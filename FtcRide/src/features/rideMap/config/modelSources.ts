import overlaysModel from '../../../../app-assets/ride-overlays.glb';
import bikeModel from '../../../../source-assets/honda_cg125.glb';
import carModel from '../../../../source-assets/suzuki_alto.glb';

export const OVERLAYS_SOURCE = overlaysModel;
export const VEHICLE_SOURCES = { car: carModel, bike: bikeModel } as const;
