import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { formatFare } from '../../../shared/format';
import { COLORS, FONTS } from '../../../shared/theme';
import { FARE_STEP, fareAt, fareNote, rulerPosition } from '../model/fare';
import type { RideOption } from '../model/types';

interface FareRulerProps {
  readonly fare: number;
  readonly option: RideOption;
  readonly onChange: (fare: number) => void;
}

const TICKS = Array.from({ length: 29 }, (_, i) => i);
const TICKS_PER_LONG_ONE = 4;
const THUMB_WIDTH = 14;

/** The fare, and a ruler to drag it with. */
export function FareRuler({ fare, option, onChange }: FareRulerProps) {
  const [width, setWidth] = useState(0);
  const latest = useRef({ width, option, onChange });
  latest.current = { width, option, onChange };

  const { panHandlers } = useMemo(() => {
    let startX = 0;
    const moveTo = (x: number) => {
      const { width: length, option: current } = latest.current;
      if (length > 0) {
        latest.current.onChange(fareAt(x / length, current));
      }
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: event => {
        startX = event.nativeEvent.locationX;
        moveTo(startX);
      },
      onPanResponderMove: (_, { dx }) => moveTo(startX + dx),
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  const position = rulerPosition(fare, option);
  return (
    <View>
      <View style={styles.heading}>
        <Text style={styles.fare}>{formatFare(fare)}</Text>
        <View>
          <Text style={styles.note}>{fareNote(fare, option)}</Text>
          <Text style={styles.detail}>for this trip</Text>
        </View>
      </View>
      <View
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        accessibilityLabel="Fare"
        accessibilityRole="adjustable"
        accessibilityValue={{ text: formatFare(fare) }}
        accessible
        onAccessibilityAction={({ nativeEvent: { actionName } }) =>
          onChange(fare + (actionName === 'increment' ? FARE_STEP : -FARE_STEP))
        }
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
        style={styles.ruler}
        {...panHandlers}
      >
        <View pointerEvents="none" style={styles.ticks}>
          {TICKS.map(tick => (
            <View
              key={tick}
              style={[
                styles.tick,
                tick % TICKS_PER_LONG_ONE === 0 && styles.longTick,
                tick / (TICKS.length - 1) <= position && styles.passedTick,
              ]}
            />
          ))}
        </View>
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: position * (width - THUMB_WIDTH) }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fare: {
    ...FONTS.display,
    color: COLORS.text,
    fontSize: 40,
    letterSpacing: -1,
    lineHeight: 46,
  },
  note: {
    ...FONTS.strong,
    color: COLORS.text,
    fontSize: 13,
    textAlign: 'right',
  },
  detail: {
    ...FONTS.body,
    color: COLORS.mutedText,
    fontSize: 13,
    textAlign: 'right',
  },
  ruler: { height: 48, justifyContent: 'center' },
  ticks: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: THUMB_WIDTH / 2 - 1,
  },
  tick: {
    backgroundColor: COLORS.tick,
    borderRadius: 1,
    height: 8,
    width: 2,
  },
  longTick: { height: 16 },
  passedTick: { backgroundColor: COLORS.dark },
  thumb: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.dark,
    borderRadius: THUMB_WIDTH / 2,
    borderWidth: 2.5,
    height: 34,
    position: 'absolute',
    width: THUMB_WIDTH,
  },
});
