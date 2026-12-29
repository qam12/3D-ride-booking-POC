import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../../../shared/theme';
import { VehicleImage } from '../../../shared/ui/VehicleImage';
import { TRIP } from '../config/bookingConfig';
import type { RideOption } from '../model/types';

interface VehicleTileProps {
  readonly option: RideOption;
  readonly isSelected: boolean;
  readonly onSelect: () => void;
}

export function VehicleTile(props: VehicleTileProps) {
  const { option, isSelected, onSelect } = props;
  const seats = option.seats === 1 ? '1 seat' : `${option.seats} seats`;
  return (
    <Pressable
      accessibilityLabel={option.name}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      onPress={onSelect}
      style={[styles.tile, isSelected && styles.selected]}
    >
      <View style={styles.image}>
        <VehicleImage vehicleId={option.id} width={112} />
      </View>
      <Text style={styles.name}>{option.name}</Text>
      <Text style={styles.detail}>{`${seats}, ${TRIP.pickupTime} away`}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: COLORS.panel,
    borderRadius: 20,
    flex: 1,
    paddingBottom: 12,
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  selected: { backgroundColor: COLORS.lime },
  image: { alignItems: 'flex-end' },
  name: { ...FONTS.display, color: COLORS.text, fontSize: 19, lineHeight: 22 },
  detail: { ...FONTS.body, color: COLORS.text, fontSize: 12, lineHeight: 16 },
});
