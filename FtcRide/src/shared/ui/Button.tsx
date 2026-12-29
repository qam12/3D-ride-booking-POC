import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable, StyleSheet, Text } from 'react-native';
import { COLORS, FONTS } from '../theme';

interface ButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: 'lime' | 'dark' | 'plain';
  readonly isSelected?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  /** Shown after the label. */
  readonly children?: React.ReactNode;
}

export function Button(props: ButtonProps) {
  const { label, onPress, variant = 'dark', isSelected, children } = props;
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={[styles.button, styles[variant], props.style]}
    >
      <Text style={[styles.label, variant === 'dark' && styles.darkLabel]}>
        {label}
      </Text>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 27,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: 18,
  },
  lime: { backgroundColor: COLORS.lime },
  dark: { backgroundColor: COLORS.dark },
  plain: { backgroundColor: COLORS.panel },
  label: { ...FONTS.strong, color: COLORS.text, fontSize: 16 },
  darkLabel: { color: COLORS.onDark },
});
