import React from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Image } from 'react-native';
import type { VehicleId } from '../../features/rideMap/config/assetConfig';

const IMAGES: Readonly<Record<VehicleId, ImageSourcePropType>> = {
  bike: require('../icons/vehicle_bike.png'),
  car: require('../icons/vehicle_car.png'),
};
const HEIGHT_TO_WIDTH = 0.8;

interface VehicleImageProps {
  readonly vehicleId: VehicleId;
  readonly width: number;
}

export function VehicleImage({ vehicleId, width }: VehicleImageProps) {
  return (
    <Image
      resizeMode="contain"
      source={IMAGES[vehicleId]}
      style={{ height: width * HEIGHT_TO_WIDTH, width }}
    />
  );
}
