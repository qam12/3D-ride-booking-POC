import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../../../shared/theme';
import { Button } from '../../../shared/ui/Button';
import { Icon } from '../../../shared/ui/Icon';
import type { BookingPresenter } from '../presenter/useBookingPresenter';
import { FOOTER_HEIGHT } from './layout';

interface FooterProps {
  readonly booking: BookingPresenter;
}

export function BookingFooter({ booking }: FooterProps) {
  return (
    <View style={styles.footer}>
      <Button
        label={`Find a ${booking.selected.name.toLowerCase()}`}
        onPress={booking.findDrivers}
        style={styles.button}
        variant="lime"
      >
        <View style={styles.arrow}>
          <Icon name="arrow" size={20} />
        </View>
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: COLORS.surface,
    bottom: 0,
    // Keeps the footer above the sheet, which slides down behind it.
    elevation: 13,
    height: FOOTER_HEIGHT,
    left: 0,
    paddingHorizontal: 16,
    paddingTop: 8,
    position: 'absolute',
    right: 0,
  },
  button: { justifyContent: 'space-between', minHeight: 58, paddingRight: 7 },
  arrow: {
    alignItems: 'center',
    backgroundColor: COLORS.dark,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
