import React, { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { CARD_SHADOW, COLORS, FONTS } from '../../../shared/theme';
import { Icon } from '../../../shared/ui/Icon';
import type { MapStyleId } from '../../rideMap/config/mapStyles';
import type { VehicleMarkerPosition } from '../../rideMap/presenter/useVehicleMarker';

interface VehicleMarkerProps {
  readonly plate: string;
  readonly styleId: MapStyleId;
  readonly position: VehicleMarkerPosition;
}

const PHOTO = require('../assets/sample_photo.png');
const WIDTH = 240;
const HEIGHT = 210;
const ARROWS = [0, 1, 2, 3, 4];
const ARROW_SIZE = 28;
const ARROW_SPACING = 13;
const DIM = 0.25;
/** In steps of one arrow: each lights up in one and fades over four. */
const FADE_STEPS = 4;
const CYCLE_STEPS = ARROWS.length + FADE_STEPS;
const STEP_MS = 160;

/** Arrows that light up one after another, towards the vehicle. */
function Arrows() {
  const [step] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(step, {
        toValue: CYCLE_STEPS,
        duration: CYCLE_STEPS * STEP_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [step]);

  return (
    <View style={styles.arrows}>
      {ARROWS.map(index => {
        const opacity = step.interpolate({
          inputRange: [index, index + 1, index + 1 + FADE_STEPS],
          outputRange: [DIM, 1, DIM],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View key={index} style={[styles.arrow, { opacity }]}>
            <Icon name="chevron" size={ARROW_SIZE} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Photo, number plate and arrows that point out the waiting vehicle. */
export function VehicleMarker(props: VehicleMarkerProps) {
  const { plate, styleId, position } = props;
  const { offset, opacity } = position;
  return (
    <Animated.View
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        styles.anchor,
        { transform: [{ translateX: offset.x }, { translateY: offset.y }] },
      ]}
      testID="vehicle-marker"
    >
      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.frame}>
          <Image source={PHOTO} style={styles.photo} />
        </View>
        <View style={styles.pointer} />
        <Text style={[styles.plate, PLATE_LOOK[styleId]]}>{plate}</Text>
        <Arrows />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    height: HEIGHT,
    left: '50%',
    marginLeft: -WIDTH / 2,
    position: 'absolute',
    // The lower edge, not the upper one, sits at the marked point.
    top: -HEIGHT,
    width: WIDTH,
  },
  content: { alignItems: 'center', flex: 1, justifyContent: 'flex-end' },
  // The shadow keeps the white border visible on the pale map.
  frame: {
    ...CARD_SHADOW,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 4,
  },
  photo: { borderRadius: 18, height: 76, width: 76 },
  pointer: {
    borderLeftColor: 'transparent',
    borderLeftWidth: 10,
    borderRightColor: 'transparent',
    borderRightWidth: 10,
    borderTopColor: COLORS.surface,
    borderTopWidth: 10,
    marginTop: -1,
  },
  plate: {
    ...FONTS.display,
    fontSize: 30,
    letterSpacing: -0.5,
    lineHeight: 38,
    paddingHorizontal: 4,
  },
  onDarkMap: {
    color: COLORS.onDark,
    textShadowColor: 'rgba(0, 0, 0, 0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  onPaleMap: { color: COLORS.dark },
  // Leaves room for the lowest arrow, which is taller than its row.
  arrows: { alignItems: 'center', paddingBottom: 12 },
  arrow: { height: ARROW_SPACING, overflow: 'visible' },
});

/** Readable on the coloured road of one map and the pale one of the other. */
const PLATE_LOOK = {
  original: styles.onDarkMap,
  clean: styles.onPaleMap,
} as const;
