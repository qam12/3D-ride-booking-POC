import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import type { MapOptions } from '../../rideMap/presenter/useMapOptions';
import type { DriveProgress } from '../../rideMap/presenter/useRideMapPresenter';
import type { VehicleMarkerPosition } from '../../rideMap/presenter/useVehicleMarker';
import type { RideFlow } from '../model/rideFlow';
import type { RideActions } from '../presenter/useRidePresenter';
import { RideCard } from './RideCard';
import { RideHeader } from './RideHeader';
import { VehicleMarker } from './VehicleMarker';

interface RideScreenProps {
  readonly flow: RideFlow;
  readonly progress: DriveProgress;
  readonly actions: RideActions;
  readonly mapOptions: MapOptions;
  readonly marker: VehicleMarkerPosition | null;
}

/** Controls and cards on top of the shared 3D map. */
export function RideScreen(props: RideScreenProps) {
  const { flow, progress, actions, mapOptions, marker } = props;
  const { phase, offer } = flow;
  const isVehicleWaiting = phase === 'driverHere' || phase === 'waiting';
  useEffect(() => {
    // Cancelling is ignored once the trip has started.
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        actions.cancel();
        return true;
      },
    );
    return () => subscription.remove();
  }, [actions]);

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {isVehicleWaiting && offer && marker && (
        <VehicleMarker
          plate={offer.plate}
          position={marker}
          styleId={mapOptions.styleId}
        />
      )}
      <RideHeader
        isMenuOpen={mapOptions.isMenuOpen}
        onCancel={actions.cancel}
        onToggleMenu={mapOptions.toggleMenu}
        phase={phase}
      />
      <RideCard actions={actions} flow={flow} progress={progress} />
    </View>
  );
}
