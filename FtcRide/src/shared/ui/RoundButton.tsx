import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { CARD_SHADOW, COLORS } from '../theme';
import type { IconName } from './Icon';
import { Icon } from './Icon';

interface RoundButtonProps {
  readonly icon: IconName;
  readonly label: string;
  readonly onPress: () => void;
  /** Floating buttons sit on the map, the others inside a card. */
  readonly isFloating?: boolean;
  readonly isActive?: boolean;
}

export function RoundButton(props: RoundButtonProps) {
  const { icon, label, onPress, isFloating = false, isActive = false } = props;
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ expanded: isActive }}
      hitSlop={4}
      onPress={onPress}
      style={[
        styles.button,
        isFloating && styles.floating,
        isActive && styles.active,
      ]}
    >
      <Icon name={icon} size={isFloating ? 22 : 20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderRadius: 23,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  floating: {
    ...CARD_SHADOW,
    backgroundColor: COLORS.surface,
    height: 46,
    width: 46,
  },
  active: { backgroundColor: COLORS.lime },
});
