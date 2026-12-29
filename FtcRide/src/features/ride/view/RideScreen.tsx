import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import type { MapOptions } from '../../rideMap/presenter/useMapOptions';
import type { DriveProgress } from '../../rideMap/presenter/useRideMapPresenter';
import type { RideFlow } from '../model/rideFlow';
import type { RideActions } from '../presenter/useRidePresenter';
import { RideCard } from './RideCard';
import { RideHeader } from './RideHeader';

interface RideScreenProps {
  readonly flow: RideFlow;
  readonly progress: DriveProgress;
  readonly actions: RideActions;
  readonly mapOptions: MapOptions;
}

/** Controls and cards on top of the shared 3D map. */
export function RideScreen(props: RideScreenProps) {
  const { flow, progress, actions, mapOptions } = props;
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
      <RideHeader
        isMenuOpen={mapOptions.isMenuOpen}
        onCancel={actions.cancel}
        onToggleMenu={mapOptions.toggleMenu}
        phase={flow.phase}
      />
      <RideCard actions={actions} flow={flow} progress={progress} />
    </View>
  );
}
