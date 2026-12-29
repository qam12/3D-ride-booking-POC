import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../../../shared/theme';
import { Button } from '../../../shared/ui/Button';
import type { VehicleId } from '../config/assetConfig';
import type { MapStyleId } from '../config/mapStyles';
import { MAP_FADE_MS } from '../config/sceneConfig';
import type { RideMapPresenter } from '../presenter/useRideMapPresenter';
import { CameraTouchLayer } from './camera/CameraTouchLayer';
import { RideScene } from './RideScene';

interface RideMapProps {
  readonly map: RideMapPresenter;
  readonly vehicleId: VehicleId;
  readonly isVisible: boolean;
  readonly styleId: MapStyleId;
}

/** Covers the map until it is ready, then fades away. */
function MapPlaceholder({
  map,
  isVisible,
}: Pick<RideMapProps, 'map' | 'isVisible'>) {
  const [opacity] = useState(() => new Animated.Value(1));
  const isMapShown = isVisible && map.loadState === 'ready';
  useEffect(() => {
    if (!isMapShown) {
      opacity.setValue(1);
      return undefined;
    }
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: MAP_FADE_MS,
      useNativeDriver: true,
    });
    fade.start();
    return () => fade.stop();
  }, [isMapShown, opacity]);

  return (
    <Animated.View
      pointerEvents={isMapShown ? 'none' : 'auto'}
      style={[styles.placeholder, { opacity }]}
    >
      {map.loadState === 'failed' ? (
        <>
          <Text style={styles.message}>The 3D map could not be loaded.</Text>
          <Button label="Try again" onPress={map.retry} />
        </>
      ) : (
        !isMapShown && <Text style={styles.message}>Preparing the map…</Text>
      )}
    </Animated.View>
  );
}

/** The one 3D map. It stays alive and is only paused while hidden. */
export function RideMap({ map, vehicleId, isVisible, styleId }: RideMapProps) {
  return (
    <View style={styles.map}>
      {map.loadState !== 'waiting' && (
        <RideScene
          key={map.attempt}
          advanceFrame={map.advanceFrame}
          canPause={map.canPause}
          onLoadedChange={map.onLoadedChange}
          setResume={map.setResume}
          shouldPause={map.shouldPause}
          styleId={styleId}
          vehicleId={vehicleId}
        />
      )}
      <CameraTouchLayer
        onGesture={map.applyGesture}
        onHeightChange={map.setViewHeight}
        onTouchingChange={map.setTouching}
      />
      <MapPlaceholder isVisible={isVisible} map={map} />
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.mapBackdrop,
  },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    backgroundColor: COLORS.mapBackdrop,
    gap: 16,
    paddingTop: 200,
  },
  message: { ...FONTS.body, color: COLORS.mutedText, fontSize: 15 },
});
