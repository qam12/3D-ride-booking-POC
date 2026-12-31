import React, { useCallback, useMemo, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { useBookingPresenter } from './src/features/booking/presenter/useBookingPresenter';
import { BookingScreen } from './src/features/booking/view/BookingScreen';
import { useDeveloperPresenter } from './src/features/developer/presenter/useDeveloperPresenter';
import { DeveloperScreen } from './src/features/developer/view/DeveloperScreen';
import { AboutScreen } from './src/features/info/view/AboutScreen';
import { sceneForPhase } from './src/features/ride/presenter/sceneForPhase';
import { useRidePresenter } from './src/features/ride/presenter/useRidePresenter';
import { RideScreen } from './src/features/ride/view/RideScreen';
import { useMapOptions } from './src/features/rideMap/presenter/useMapOptions';
import { useRideMapPresenter } from './src/features/rideMap/presenter/useRideMapPresenter';
import { MapMenu } from './src/features/rideMap/view/MapMenu';
import { RideMap } from './src/features/rideMap/view/RideMap';

type Page = 'main' | 'about' | 'developer';

function App() {
  const [page, setPage] = useState<Page>('main');
  const ride = useRidePresenter();
  const booking = useBookingPresenter(ride.request);
  const developer = useDeveloperPresenter();
  const mapOptions = useMapOptions();
  const isFlat = mapOptions.dimension === '2D';

  const { phase, rideNumber, request } = ride.flow;
  const bookedVehicle = request?.option.id ?? booking.selected.id;
  const routeId = request?.routeId ?? booking.routeId;
  const rideScene = useMemo(
    () =>
      sceneForPhase(phase, rideNumber, bookedVehicle, routeId, isFlat),
    [bookedVehicle, isFlat, phase, rideNumber, routeId],
  );
  const isDeveloping = page === 'developer';
  const scene = isDeveloping ? developer.scene : rideScene;
  const map = useRideMapPresenter(scene, ride.reachedStop);

  const { reset } = booking;
  const { finish } = ride.actions;
  const actions = useMemo(
    () => ({
      ...ride.actions,
      finish: () => {
        reset();
        finish();
      },
    }),
    [finish, reset, ride.actions],
  );
  const openAbout = useCallback(() => {
    mapOptions.closeMenu();
    setPage('about');
  }, [mapOptions]);
  const goToMain = useCallback(() => setPage('main'), []);

  return (
    <View style={styles.app}>
      <StatusBar
        backgroundColor="transparent"
        barStyle="dark-content"
        translucent
      />
      <RideMap
        isVisible={scene.isVisible}
        map={map}
        styleId={mapOptions.styleId}
        vehicleId={scene.vehicleId}
      />
      {isDeveloping && (
        <DeveloperScreen
          developer={developer}
          frameStats={map.frameStats}
          onClose={goToMain}
        />
      )}
      {!isDeveloping && phase === 'idle' && (
        <BookingScreen
          booking={booking}
          mapOptions={mapOptions}
          showsFlatMap={isFlat || !map.hasLoaded}
        />
      )}
      {!isDeveloping && phase !== 'idle' && (
        <RideScreen
          actions={actions}
          flow={ride.flow}
          mapOptions={mapOptions}
          marker={map.marker}
          progress={map.progress}
        />
      )}
      {!isDeveloping && (
        <MapMenu
          hasDimensions={phase === 'idle'}
          onOpenAbout={phase === 'idle' ? openAbout : undefined}
          options={mapOptions}
        />
      )}
      {page === 'about' && (
        <AboutScreen
          onClose={goToMain}
          onOpenDeveloper={() => setPage('developer')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ app: { flex: 1 } });

export default App;
