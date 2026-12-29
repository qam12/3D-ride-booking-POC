import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  CARD_SHADOW,
  COLORS,
  FONTS,
  SCREEN_MARGIN,
  TOP_INSET,
} from '../../../shared/theme';
import { RoundButton } from '../../../shared/ui/RoundButton';
import { TRIP } from '../config/bookingConfig';

interface BookingHeaderProps {
  readonly isMenuOpen: boolean;
  readonly onToggleMenu: () => void;
}

export function BookingHeader(props: BookingHeaderProps) {
  return (
    <View pointerEvents="box-none" style={styles.header}>
      <View style={styles.pill}>
        <Text style={styles.place}>{TRIP.pickup}</Text>
        <View style={styles.link}>
          <View style={styles.start} />
          <View style={styles.line} />
          <View style={styles.end} />
        </View>
        <Text style={styles.place}>{TRIP.dropOff}</Text>
      </View>
      <RoundButton
        icon="layers"
        isActive={props.isMenuOpen}
        isFloating
        label="Map options"
        onPress={props.onToggleMenu}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    gap: 8,
    left: SCREEN_MARGIN,
    position: 'absolute',
    right: SCREEN_MARGIN,
    top: TOP_INSET,
  },
  pill: {
    ...CARD_SHADOW,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 23,
    flex: 1,
    flexDirection: 'row',
    height: 46,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  place: { ...FONTS.strong, color: COLORS.text, fontSize: 13 },
  link: { alignItems: 'center', flexDirection: 'row' },
  start: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.dark,
    borderRadius: 5,
    borderWidth: 2,
    height: 10,
    width: 10,
  },
  line: { backgroundColor: COLORS.dark, height: 2, width: 18 },
  end: {
    backgroundColor: COLORS.dark,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
});
