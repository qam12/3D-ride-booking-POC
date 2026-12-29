import type { VehicleId } from '../../rideMap/config/assetConfig';

export interface RideOption {
  readonly id: VehicleId;
  readonly name: string;
  readonly vehicleName: string;
  /** With its colour, so the passenger can spot it. */
  readonly vehicleLabel: string;
  readonly seats: number;
  readonly recommendedFare: number;
  readonly minimumFare: number;
}

export type Fares = Readonly<Record<VehicleId, number>>;
