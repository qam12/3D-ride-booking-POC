import React, { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { MapOptions } from '../../rideMap/presenter/useMapOptions';
import type { BookingPresenter } from '../presenter/useBookingPresenter';
import { BookingFooter } from './BookingFooter';
import { BookingHeader } from './BookingHeader';
import { BookingSheet } from './BookingSheet';
import { FOOTER_HEIGHT, HEADER_BOTTOM, MIN_MAP_WINDOW } from './layout';
import { RouteSearchPanel } from './RouteSearchPanel';
import { TripMap } from './TripMap';

interface BookingScreenProps {
  readonly booking: BookingPresenter;
  readonly mapOptions: MapOptions;
  /** The 2D map also covers for the 3D one until that has loaded. */
  readonly showsFlatMap: boolean;
}

export function BookingScreen(props: BookingScreenProps) {
  const { booking, mapOptions, showsFlatMap } = props;
  const [screen, setScreen] = useState({ width: 0, height: 0 });
  const [sheetHeight, setSheetHeight] = useState(0);
  const [isSheetOpen, setSheetOpen] = useState(true);
  const [closing] = useState(() => new Animated.Value(0));
  const isMeasured = screen.height > 0 && sheetHeight > 0;
  const maxSheetHeight =
    screen.height - FOOTER_HEIGHT - HEADER_BOTTOM - MIN_MAP_WINDOW;

  return (
    <View
      onLayout={({ nativeEvent: { layout } }) =>
        setScreen({ width: layout.width, height: layout.height })
      }
      pointerEvents="box-none"
      style={styles.screen}
      testID="booking-screen"
    >
      {showsFlatMap && isMeasured && (
        <TripMap
          closing={closing}
          routeId={booking.routeId}
          screen={screen}
          sheetHeight={sheetHeight}
        />
      )}
      <BookingHeader
        isMenuOpen={mapOptions.isMenuOpen}
        onOpenSearch={booking.search.open}
        onToggleMenu={mapOptions.toggleMenu}
        routeId={booking.routeId}
      />
      {screen.height > 0 && (
        <BookingSheet
          booking={booking}
          closing={closing}
          height={sheetHeight}
          isOpen={isSheetOpen}
          maxHeight={maxSheetHeight}
          onHeightChange={setSheetHeight}
          onOpenChange={setSheetOpen}
        />
      )}
      <BookingFooter booking={booking} />
      {booking.search.isOpen && (
        <RouteSearchPanel routeId={booking.routeId} search={booking.search} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
});
