import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, FONTS } from '../../../shared/theme';
import { MAP_CREDIT, TRIP_FACTS } from '../config/bookingConfig';
import type { BookingPresenter } from '../presenter/useBookingPresenter';
import { FareRuler } from './FareRuler';
import {
  FOOTER_HEIGHT,
  HANDLE_HEIGHT,
  SHEET_PEEK,
  SHEET_RADIUS,
} from './layout';
import { useSheetDrag } from './useSheetDrag';
import { VehicleTile } from './VehicleTile';

interface BookingSheetProps {
  readonly booking: BookingPresenter;
  readonly closing: Animated.Value;
  readonly height: number;
  readonly maxHeight: number;
  readonly isOpen: boolean;
  readonly onHeightChange: (height: number) => void;
  readonly onOpenChange: (isOpen: boolean) => void;
}

export function BookingSheet(props: BookingSheetProps) {
  const { booking, closing, height, isOpen } = props;
  const travel = Math.max(height - SHEET_PEEK, 0);
  const drag = useSheetDrag(closing, travel, props.onOpenChange);
  const list = useRef<ScrollView>(null);

  useEffect(() => {
    if (!isOpen) {
      list.current?.scrollTo({ y: 0, animated: false });
    }
  }, [isOpen]);

  const translateY = closing.interpolate({
    inputRange: [0, 1],
    outputRange: [0, travel],
  });
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.container, { transform: [{ translateY }] }]}
    >
      <Text style={styles.credit}>{MAP_CREDIT}</Text>
      <View
        onLayout={event =>
          props.onHeightChange(event.nativeEvent.layout.height)
        }
        style={[styles.sheet, { maxHeight: props.maxHeight }]}
      >
        <View {...drag.headerHandlers}>
          <Pressable
            accessibilityLabel="Ride options"
            accessibilityRole="button"
            accessibilityState={{ expanded: isOpen }}
            onPress={drag.toggle}
            style={styles.handleArea}
          >
            <View style={styles.handle} />
          </Pressable>
        </View>
        <View {...drag.listHandlers} style={styles.list}>
          <ScrollView
            contentContainerStyle={styles.options}
            onScroll={event =>
              drag.setListScroll(event.nativeEvent.contentOffset.y)
            }
            overScrollMode="never"
            ref={list}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.tiles}>
              {booking.options.map(option => (
                <VehicleTile
                  key={option.id}
                  isSelected={option.id === booking.selected.id}
                  onSelect={() => booking.selectOption(option.id)}
                  option={option}
                  pickupTime={TRIP_FACTS[booking.routeId].pickupTime}
                />
              ))}
            </View>
            <FareRuler
              fare={booking.fares[booking.selected.id]}
              onChange={booking.setSelectedFare}
              option={booking.selected}
            />
          </ScrollView>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    bottom: FOOTER_HEIGHT,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  credit: {
    ...FONTS.body,
    color: COLORS.dark,
    fontSize: 9,
    marginBottom: 5,
    marginLeft: 14,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: SHEET_RADIUS,
    borderTopRightRadius: SHEET_RADIUS,
    elevation: 12,
    overflow: 'hidden',
  },
  handleArea: {
    alignItems: 'center',
    height: HANDLE_HEIGHT,
    paddingTop: 8,
  },
  handle: {
    backgroundColor: COLORS.track,
    borderRadius: 2,
    height: 4,
    width: 36,
  },
  list: { flexShrink: 1 },
  // The top leaves room for the vehicles, which rise above their tiles.
  options: { gap: 14, paddingHorizontal: 16, paddingTop: 14 },
  tiles: { flexDirection: 'row', gap: 10 },
});
