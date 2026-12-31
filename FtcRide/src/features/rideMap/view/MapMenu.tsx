import React from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CARD_SHADOW,
  COLORS,
  FLOATING_BUTTON,
  FONTS,
  SCREEN_MARGIN,
  TOP_INSET,
} from '../../../shared/theme';
import { MAP_CREDIT } from '../../booking/config/bookingConfig';
import type { MapStyleId } from '../config/mapStyles';
import { MAP_STYLES } from '../config/mapStyles';
import type { MapDimension, MapOptions } from '../presenter/useMapOptions';

interface MapMenuProps {
  readonly options: MapOptions;
  /** Only the booking screen has a 2D map as well. */
  readonly hasDimensions: boolean;
  readonly onOpenAbout?: () => void;
}

const STYLE_IDS: readonly MapStyleId[] = ['clean', 'original'];
const DIMENSIONS: readonly MapDimension[] = ['2D', '3D'];
const PREVIEWS: Readonly<Record<MapStyleId, ImageSourcePropType>> = {
  clean: require('../assets/style_clean.png'),
  original: require('../assets/style_original.png'),
};

/** The menu under the layers button. A tap outside closes it. */
export function MapMenu(props: MapMenuProps) {
  const { options, hasDimensions, onOpenAbout } = props;
  if (!options.isMenuOpen) {
    return null;
  }
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        accessibilityLabel="Close map menu"
        onPress={options.closeMenu}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.menu}>
        {hasDimensions && (
          <>
            <Text style={styles.title}>Map view</Text>
            <View style={styles.dimensions}>
              {DIMENSIONS.map(dimension => {
                const isSelected = dimension === options.dimension;
                return (
                  <Pressable
                    key={dimension}
                    accessibilityLabel={`${dimension} map`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => options.setDimension(dimension)}
                    style={[styles.dimension, isSelected && styles.selected]}
                  >
                    <Text style={styles.label}>{dimension}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
        <Text style={styles.title}>3D map style</Text>
        <View style={styles.row}>
          {STYLE_IDS.map(id => {
            const isSelected = id === options.styleId;
            const { label } = MAP_STYLES[id];
            return (
              <Pressable
                key={id}
                accessibilityLabel={`${label} map style`}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => options.setStyleId(id)}
                style={styles.option}
              >
                <Image
                  source={PREVIEWS[id]}
                  style={[styles.preview, isSelected && styles.selectedPreview]}
                />
                <Text style={isSelected ? styles.label : styles.plainLabel}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.footer}>
          <Text style={styles.credit}>{MAP_CREDIT}</Text>
          {onOpenAbout && (
            <Pressable
              accessibilityLabel="About this demo"
              accessibilityRole="button"
              hitSlop={12}
              onPress={onOpenAbout}
            >
              <Text style={styles.about}>About</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  menu: {
    ...CARD_SHADOW,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    gap: 10,
    padding: 14,
    position: 'absolute',
    right: SCREEN_MARGIN,
    top: TOP_INSET + FLOATING_BUTTON + 8,
    width: 226,
  },
  title: { ...FONTS.strong, color: COLORS.text, fontSize: 13 },
  row: { flexDirection: 'row', gap: 10 },
  dimensions: {
    backgroundColor: COLORS.panel,
    borderRadius: 14,
    flexDirection: 'row',
    padding: 3,
  },
  dimension: {
    alignItems: 'center',
    borderRadius: 11,
    flex: 1,
    paddingVertical: 9,
  },
  selected: { backgroundColor: COLORS.lime },
  option: { alignItems: 'center', flex: 1, gap: 5 },
  preview: {
    borderColor: COLORS.border,
    borderRadius: 14,
    borderWidth: 2.5,
    height: 66,
    width: '100%',
  },
  selectedPreview: { borderColor: COLORS.dark },
  label: { ...FONTS.strong, color: COLORS.text, fontSize: 12 },
  plainLabel: { ...FONTS.body, color: COLORS.text, fontSize: 12 },
  footer: { flexDirection: 'row', justifyContent: 'space-between' },
  credit: { ...FONTS.body, color: COLORS.mutedText, fontSize: 9 },
  about: { ...FONTS.strong, color: COLORS.text, fontSize: 12 },
});
