import React from 'react';
import type { LayoutRectangle } from 'react-native';
import { Animated, StyleSheet } from 'react-native';
import { TRIP_MAP } from '../config/bookingConfig';
import { placeMap } from '../model/mapPlacement';
import {
  FOOTER_HEIGHT,
  HEADER_BOTTOM,
  SHEET_PEEK,
  SHEET_RADIUS,
} from './layout';

interface TripMapProps {
  readonly screen: Pick<LayoutRectangle, 'width' | 'height'>;
  readonly sheetHeight: number;
  /** 0 when the sheet is open, 1 when it is closed. */
  readonly closing: Animated.Value;
}

const ROUTE_MARGIN = 18;
const SIDE_MARGIN = 32;

function placementAbove(
  sheetHeight: number,
  { width, height }: TripMapProps['screen'],
) {
  const sheetTop = height - FOOTER_HEIGHT - sheetHeight;
  const top = HEADER_BOTTOM + ROUTE_MARGIN;
  return placeMap(
    TRIP_MAP.sizeMeters,
    TRIP_MAP.route,
    {
      left: SIDE_MARGIN,
      top,
      width: width - SIDE_MARGIN * 2,
      height: Math.max(sheetTop - ROUTE_MARGIN - top, 1),
    },
    {
      left: 0,
      top: 0,
      width,
      height: sheetTop + SHEET_RADIUS,
    },
  );
}

/** A still image that zooms with the sheet, so the route is never hidden. */
export function TripMap({ screen, sheetHeight, closing }: TripMapProps) {
  const open = placementAbove(sheetHeight, screen);
  const closed = placementAbove(SHEET_PEEK, screen);
  const size = TRIP_MAP.sizeMeters * closed.scale;
  const between = (from: number, to: number) =>
    closing.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const shrink = open.scale / closed.scale;
  // Scaling happens around the centre, so the offset is made up for here.
  const inset = (size * (1 - shrink)) / 2;

  return (
    <Animated.Image
      accessibilityLabel="Map of the trip around the FTC Flyover"
      source={require('../assets/trip_map.png')}
      style={[
        styles.map,
        {
          height: size,
          width: size,
          transform: [
            { translateX: between(open.left - inset, closed.left) },
            { translateY: between(open.top - inset, closed.top) },
            { scale: between(shrink, 1) },
          ],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  map: { left: 0, position: 'absolute', top: 0 },
});
