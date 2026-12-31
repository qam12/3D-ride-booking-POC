import { useCallback, useMemo, useState } from 'react';
import { Animated } from 'react-native';
import { useSharedValue, Worklets } from 'react-native-worklets-core';
import type { ScreenPoint } from '../view/camera/project';

/** Where to draw something above the vehicle, from the top centre in dp. */
export interface VehicleMarkerPosition {
  readonly offset: Animated.ValueXY;
  readonly opacity: Animated.Value;
}

const FADE_MS = 250;
const SMALLEST_MOVE = 0.5;

/** Follows the vehicle on screen without updating React state. */
export function useVehicleMarker() {
  const [marker] = useState<VehicleMarkerPosition>(() => ({
    offset: new Animated.ValueXY(),
    opacity: new Animated.Value(0),
  }));
  const isShown = useSharedValue(false);
  const lastX = useSharedValue(0);
  const lastY = useSharedValue(0);

  const move = useMemo(
    () =>
      Worklets.createRunOnJS((x: number, y: number) =>
        marker.offset.setValue({ x, y }),
      ),
    [marker],
  );
  const show = useMemo(
    () =>
      Worklets.createRunOnJS((isVisible: boolean) => {
        if (isVisible) {
          Animated.timing(marker.opacity, {
            toValue: 1,
            duration: FADE_MS,
            useNativeDriver: true,
          }).start();
        } else {
          marker.opacity.setValue(0);
        }
      }),
    [marker],
  );

  /** Runs on the render thread, once per frame. */
  const trackMarker = useCallback(
    (point: ScreenPoint | null, viewHeight: number) => {
      'worklet';
      const isVisible = point !== null && viewHeight > 0;
      if (point !== null && isVisible) {
        const x = point.x * viewHeight;
        const y = (point.y + 0.5) * viewHeight;
        const moved = Math.max(
          Math.abs(x - lastX.value),
          Math.abs(y - lastY.value),
        );
        if (!isShown.value || moved > SMALLEST_MOVE) {
          lastX.value = x;
          lastY.value = y;
          move(x, y);
        }
      }
      if (isVisible !== isShown.value) {
        isShown.value = isVisible;
        show(isVisible);
      }
    },
    [isShown, lastX, lastY, move, show],
  );

  return { marker, trackMarker };
}
