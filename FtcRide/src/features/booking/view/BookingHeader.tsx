import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ROUTE_PLACES } from '../../../model/routes/places';
import type { RouteId } from '../../../model/routes/routes.data';
import {
  CARD_SHADOW,
  COLORS,
  FONTS,
  SCREEN_MARGIN,
  TOP_INSET,
} from '../../../shared/theme';
import { Icon } from '../../../shared/ui/Icon';
import { RoundButton } from '../../../shared/ui/RoundButton';
import { ROUTE_CARD_HEIGHT } from './layout';

interface BookingHeaderProps {
  readonly routeId: RouteId;
  readonly onOpenSearch: () => void;
  readonly isMenuOpen: boolean;
  readonly onToggleMenu: () => void;
}

/** The dots on the line between pickup and drop-off. */
const LINK_DOTS = [0, 1, 2];

/** The selected route, which opens the search, beside the map options. */
export function BookingHeader(props: BookingHeaderProps) {
  const { from, to } = ROUTE_PLACES[props.routeId];
  return (
    <View pointerEvents="box-none" style={styles.header}>
      <Pressable
        accessibilityHint="Opens the search"
        accessibilityLabel={`From ${from.title} to ${to.title}`}
        accessibilityRole="button"
        onPress={props.onOpenSearch}
        style={styles.card}
      >
        <View style={styles.link}>
          <View style={styles.start} />
          {LINK_DOTS.map(dot => (
            <View key={dot} style={styles.dot} />
          ))}
          <View style={styles.end} />
        </View>
        <View style={styles.places}>
          <Text
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            numberOfLines={1}
            style={styles.place}
          >
            {from.title}
          </Text>
          <Text
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            numberOfLines={1}
            style={styles.place}
          >
            {to.title}
          </Text>
        </View>
        <View style={styles.search}>
          <Icon name="search" size={22} />
        </View>
      </Pressable>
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
  card: {
    ...CARD_SHADOW,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    flex: 1,
    flexDirection: 'row',
    height: ROUTE_CARD_HEIGHT,
    paddingLeft: 14,
    paddingRight: 10,
  },
  link: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'space-between',
    width: 14,
  },
  start: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.dark,
    borderRadius: 6,
    borderWidth: 2.5,
    height: 12,
    width: 12,
  },
  dot: {
    backgroundColor: COLORS.dark,
    borderRadius: 1,
    height: 2.5,
    width: 2,
  },
  end: {
    backgroundColor: COLORS.dark,
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  places: { flex: 1, gap: 10, marginLeft: 9, marginRight: 4 },
  place: { ...FONTS.strong, color: COLORS.text, fontSize: 14, lineHeight: 22 },
  search: {
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
