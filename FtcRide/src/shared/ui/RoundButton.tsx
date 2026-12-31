import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { CARD_SHADOW, COLORS, FLOATING_BUTTON } from '../theme';
import type { IconName } from './Icon';
import { Icon } from './Icon';

interface RoundButtonProps {
  readonly icon: IconName;
  readonly label: string;
  readonly onPress: () => void;
  /** Floating buttons sit on the map, the others inside a card. */
  readonly isFloating?: boolean;
  readonly isActive?: boolean;
  readonly isLarge?: boolean;
}

export function RoundButton(props: RoundButtonProps) {
  const { icon, label, onPress, isFloating = false, isActive = false } = props;
  const { isLarge = isFloating } = props;
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ expanded: isActive }}
      hitSlop={4}
      onPress={onPress}
      style={[
        styles.button,
        isLarge && styles.large,
        isFloating && styles.floating,
        isActive && styles.active,
      ]}
    >
      <Icon name={icon} size={isLarge ? 24 : 20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderRadius: FLOATING_BUTTON / 2,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  large: { height: FLOATING_BUTTON, width: FLOATING_BUTTON },
  floating: { ...CARD_SHADOW, backgroundColor: COLORS.surface },
  active: { backgroundColor: COLORS.lime },
});
