import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ROUTE_PLACES } from '../../../model/routes/places';
import type { RouteId } from '../../../model/routes/routes.data';
import type { RouteEnd } from '../../../model/routes/search';
import { COLORS, FONTS } from '../../../shared/theme';
import type { RouteSearch } from '../presenter/useRouteSearch';

interface RouteInputProps {
  readonly end: RouteEnd;
  readonly placeTitle: string;
  readonly search: RouteSearch;
}

const LABELS: Readonly<Record<RouteEnd, string>> = { from: 'From', to: 'To' };
const HINTS: Readonly<Record<RouteEnd, string>> = {
  from: 'Search pickup',
  to: 'Search destination',
};

function RouteInput({ end, placeTitle, search }: RouteInputProps) {
  const input = useRef<TextInput>(null);
  const isActive = search.activeEnd === end;
  return (
    <Pressable
      accessible={false}
      onPress={() => input.current?.focus()}
      style={[styles.row, isActive && styles.active]}
    >
      <Text style={styles.label}>{LABELS[end]}</Text>
      <TextInput
        accessibilityLabel={LABELS[end]}
        autoCorrect={false}
        onChangeText={search.setText}
        onFocus={() => search.edit(end)}
        onSubmitEditing={search.chooseFirst}
        placeholder={HINTS[end]}
        placeholderTextColor={COLORS.mutedText}
        ref={input}
        returnKeyType="search"
        selectionColor={COLORS.dark}
        style={styles.input}
        submitBehavior="submit"
        underlineColorAndroid="transparent"
        value={isActive ? search.text : placeTitle}
      />
    </Pressable>
  );
}

interface RouteInputsProps {
  readonly routeId: RouteId;
  readonly search: RouteSearch;
}

/** The box with the pickup and the drop-off. */
export function RouteInputs({ routeId, search }: RouteInputsProps) {
  const { from, to } = ROUTE_PLACES[routeId];
  return (
    <View style={styles.box}>
      <RouteInput end="from" placeTitle={from.title} search={search} />
      <RouteInput end="to" placeTitle={to.title} search={search} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: COLORS.panel,
    borderRadius: 26,
    gap: 2,
    padding: 6,
  },
  row: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: 20,
    borderWidth: 2.5,
    flexDirection: 'row',
    height: 54,
    paddingHorizontal: 14,
  },
  active: { backgroundColor: COLORS.surface, borderColor: COLORS.dark },
  label: { ...FONTS.body, color: COLORS.mutedText, fontSize: 14, width: 50 },
  input: {
    ...FONTS.strong,
    color: COLORS.text,
    flex: 1,
    fontSize: 17,
    height: '100%',
    padding: 0,
  },
});
