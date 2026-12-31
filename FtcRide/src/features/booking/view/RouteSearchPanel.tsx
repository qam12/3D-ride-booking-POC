import React, { useEffect } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { RouteId } from '../../../model/routes/routes.data';
import { ROUTE_IDS } from '../../../model/routes/routes.data';
import {
  COLORS,
  FONTS,
  SCREEN_MARGIN,
  TOP_INSET,
} from '../../../shared/theme';
import { RoundButton } from '../../../shared/ui/RoundButton';
import type { RouteSearch } from '../presenter/useRouteSearch';
import { RouteInputs } from './RouteInputs';
import { NoPlaceFound, PlaceRow, RouteOption } from './RouteResults';
import { useKeyboardHeight } from './useKeyboardHeight';

interface RouteSearchPanelProps {
  readonly routeId: RouteId;
  readonly search: RouteSearch;
}

/** "Where to?": both rides as suggestions, and a search for their places. */
export function RouteSearchPanel({ routeId, search }: RouteSearchPanelProps) {
  const { close, choose, isSearching, matches } = search;
  const keyboardHeight = useKeyboardHeight();
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        close();
        return true;
      },
    );
    return () => subscription.remove();
  }, [close]);

  return (
    <View style={styles.panel} testID="route-search">
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>
          Where to?
        </Text>
        <RoundButton
          icon="close"
          isLarge
          label="Close search"
          onPress={close}
        />
      </View>
      <RouteInputs routeId={routeId} search={search} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: keyboardHeight + BOTTOM_SPACE }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {matches.map(match => (
          <PlaceRow key={match.routeId} match={match} onChoose={choose} />
        ))}
        {isSearching && matches.length === 0 && <NoPlaceFound />}
        <Text style={styles.subtitle}>
          {isSearching ? 'Or pick a full route' : 'Suggested routes'}
        </Text>
        <View style={styles.routes}>
          {ROUTE_IDS.map(id => (
            <RouteOption
              key={id}
              isSelected={id === routeId}
              onChoose={choose}
              routeId={id}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const BOTTOM_SPACE = 24;

const styles = StyleSheet.create({
  panel: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.surface,
    // Above the footer, which is raised over the sheet.
    elevation: 20,
    paddingHorizontal: SCREEN_MARGIN,
    paddingTop: TOP_INSET,
  },
  heading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingLeft: 6,
  },
  title: {
    ...FONTS.display,
    color: COLORS.text,
    fontSize: 34,
    letterSpacing: -1,
    lineHeight: 42,
  },
  subtitle: {
    ...FONTS.body,
    color: COLORS.mutedText,
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 9,
    marginTop: 24,
    paddingLeft: 6,
  },
  routes: { gap: 10 },
});
