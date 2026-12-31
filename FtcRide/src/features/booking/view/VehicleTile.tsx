import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../../../shared/theme';
import { VehicleImage } from '../../../shared/ui/VehicleImage';
import type { RideOption } from '../model/types';

interface VehicleTileProps {
  readonly option: RideOption;
  /** How long the driver needs to the pickup. */
  readonly pickupTime: string;
  readonly isSelected: boolean;
  readonly onSelect: () => void;
}

export function VehicleTile(props: VehicleTileProps) {
  const { option, pickupTime, isSelected, onSelect } = props;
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
        <VehicleImage vehicleId={option.id} width={142} />
      </View>
      <Text style={styles.name}>{option.name}</Text>
      <Text style={styles.detail}>{`${seats}, ${pickupTime} away`}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: COLORS.panel,
    borderRadius: 26,
    flex: 1,
    height: 132,
    justifyContent: 'flex-end',
    paddingBottom: 14,
    paddingHorizontal: 16,
  },
  selected: { backgroundColor: COLORS.lime },
  // Rises a little above the tile.
  image: { position: 'absolute', right: 0, top: -24 },
  name: { ...FONTS.display, color: COLORS.text, fontSize: 21, lineHeight: 25 },
  detail: { ...FONTS.body, color: COLORS.text, fontSize: 12.5, lineHeight: 17 },
});
