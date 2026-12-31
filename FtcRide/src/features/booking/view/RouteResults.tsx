import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ROUTE_PLACES } from '../../../model/routes/places';
import type { RouteId } from '../../../model/routes/routes.data';
import type { PlaceMatch } from '../../../model/routes/search';
import { COLORS, FONTS } from '../../../shared/theme';
import { Icon } from '../../../shared/ui/Icon';
import { RouteSketch } from '../../../shared/ui/RouteSketch';
import { TRIP_FACTS } from '../config/bookingConfig';

interface PlaceRowProps {
  readonly match: PlaceMatch;
  readonly onChoose: (routeId: RouteId) => void;
}

/** One place that matches the typed text. */
export function PlaceRow({ match, onChoose }: PlaceRowProps) {
  const { title, detail } = match.place;
  return (
    <Pressable
      accessibilityLabel={`${title}, ${detail}`}
      accessibilityRole="button"
      onPress={() => onChoose(match.routeId)}
      style={styles.place}
    >
      <View style={styles.pin}>
        <Icon name="pin" size={24} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
    </Pressable>
  );
}

export function NoPlaceFound() {
  return (
    <View accessibilityLiveRegion="polite" style={styles.nothing}>
      <Text style={styles.nothingTitle}>No place found here</Text>
      <Text style={styles.nothingText}>
        Rides run around FTC Flyover for now. Try a route below.
      </Text>
    </View>
  );
}

interface RouteOptionProps {
  readonly routeId: RouteId;
  readonly isSelected: boolean;
  readonly onChoose: (routeId: RouteId) => void;
}

const SKETCH_HEIGHT = 74;

/** A whole ride, with the shape of its road. */
export function RouteOption(props: RouteOptionProps) {
  const { routeId, isSelected, onChoose } = props;
  const { from, to } = ROUTE_PLACES[routeId];
  const { distance, tripTime } = TRIP_FACTS[routeId];
  return (
    <Pressable
      accessibilityLabel={`${from.title} to ${to.title}, ${distance}, ${tripTime}`}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      onPress={() => onChoose(routeId)}
      style={[styles.route, isSelected && styles.selected]}
    >
      <View style={styles.sketch}>
        <RouteSketch
          fraction={1}
          height={SKETCH_HEIGHT}
          routeId={routeId}
          tone="dark"
        />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title}>{from.title}</Text>
        <Text style={styles.to}>{`to ${to.title}`}</Text>
        <Text style={[styles.facts, isSelected && styles.selectedFacts]}>
          {`${distance}, ${tripTime}`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  texts: { flex: 1 },
  title: { ...FONTS.strong, color: COLORS.text, fontSize: 17, lineHeight: 23 },
  detail: {
    ...FONTS.body,
    color: COLORS.mutedText,
    fontSize: 14,
    lineHeight: 19,
  },
  place: {
    alignItems: 'center',
    borderBottomColor: COLORS.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 14,
    minHeight: 68,
    paddingHorizontal: 6,
    paddingVertical: 11,
  },
  pin: {
    alignItems: 'center',
    backgroundColor: COLORS.lime,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  nothing: { paddingHorizontal: 6, paddingTop: 10 },
  nothingTitle: {
    ...FONTS.strong,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 22,
  },
  nothingText: {
    ...FONTS.body,
    color: COLORS.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  route: {
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderRadius: 26,
    flexDirection: 'row',
    minHeight: 112,
    paddingRight: 16,
    paddingVertical: 14,
  },
  selected: { backgroundColor: COLORS.lime },
  sketch: { alignItems: 'center', width: 80 },
  to: { ...FONTS.body, color: COLORS.text, fontSize: 17, lineHeight: 23 },
  facts: {
    ...FONTS.body,
    color: COLORS.mutedText,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
  },
  selectedFacts: { color: COLORS.text },
});
