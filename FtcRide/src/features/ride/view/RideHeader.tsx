import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SCREEN_MARGIN, TOP_INSET } from '../../../shared/theme';
import { RoundButton } from '../../../shared/ui/RoundButton';
import type { RidePhase } from '../model/rideFlow';
import { canCancel } from '../model/rideFlow';

interface RideHeaderProps {
  readonly phase: RidePhase;
  readonly isMenuOpen: boolean;
  readonly onCancel: () => void;
  readonly onToggleMenu: () => void;
}

export function RideHeader(props: RideHeaderProps) {
  return (
    <View pointerEvents="box-none" style={styles.header}>
      {canCancel(props.phase) ? (
        <RoundButton
          icon="close"
          isFloating
          label="Cancel ride"
          onPress={props.onCancel}
        />
      ) : (
        <View />
      )}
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
    justifyContent: 'space-between',
    left: SCREEN_MARGIN,
    position: 'absolute',
    right: SCREEN_MARGIN,
    top: TOP_INSET,
  },
});
