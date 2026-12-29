import type { AxleOffsets } from '../model/types';

/** Corrections applied when a model is placed. The GLB files stay unmodified. */
export interface ModelCorrection {
  readonly scale: number;
  readonly yawOffsetRadians: number;
  readonly groundOffsetMeters: number;
}

export type VehicleId = 'car' | 'bike';

export interface VehicleAsset {
  readonly label: string;
  readonly correction: ModelCorrection;
  readonly axles: AxleOffsets;
}

/** Inspection showed metre scale, Y-up, -Z forward and wheels at y = 0. */
const NO_CORRECTION: ModelCorrection = {
  scale: 1,
  yawOffsetRadians: 0,
  groundOffsetMeters: 0,
};

export const VEHICLE_ASSETS: Readonly<Record<VehicleId, VehicleAsset>> = {
  car: {
    label: 'Suzuki Alto',
    correction: NO_CORRECTION,
    axles: { front: 1.18, rear: 1.27 },
  },
  bike: {
    label: 'Honda CG 125',
    correction: NO_CORRECTION,
    axles: { front: 0.66, rear: 0.54 },
  },
};
