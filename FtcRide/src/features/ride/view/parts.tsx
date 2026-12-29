import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../../../shared/theme';
import { RoundButton } from '../../../shared/ui/RoundButton';
import { VehicleImage } from '../../../shared/ui/VehicleImage';
import type { RideOption } from '../../booking/model/types';
import type { VehicleId } from '../../rideMap/config/assetConfig';
import type { DemoDriver } from '../config/demoData';

export function Plate({ plate }: { readonly plate: string }) {
  return (
    <View style={styles.plate}>
      <Text style={styles.plateText}>{plate}</Text>
    </View>
  );
}

export function Avatar({ driver }: { readonly driver: DemoDriver }) {
  return (
    <View style={styles.avatar}>
      <Text style={styles.initials}>{driver.initials}</Text>
    </View>
  );
}

const showUnavailable = () =>
  Alert.alert('Not available in demo', 'Messages and calls are switched off.');

interface DriverRowProps {
  readonly driver: DemoDriver;
  readonly option: RideOption;
}

export function DriverRow({ driver, option }: DriverRowProps) {
  return (
    <View style={styles.row}>
      <Avatar driver={driver} />
      <View style={styles.grow}>
        <Text style={styles.strong}>{driver.fullName}</Text>
        <Text style={styles.muted}>{option.vehicleLabel}</Text>
      </View>
      <RoundButton
        icon="chat"
        label={`Message ${driver.firstName}`}
        onPress={showUnavailable}
      />
      <RoundButton
        icon="phone"
        label={`Call ${driver.firstName}`}
        onPress={showUnavailable}
      />
    </View>
  );
}

interface VehicleProgressProps {
  readonly vehicleId: VehicleId;
  /** From 0 to 1. */
  readonly fraction: number;
}

const VEHICLE_WIDTH = 62;
const END_SIZE = 16;

/** The booked vehicle driving along a line to the pickup. */
export function VehicleProgress(props: VehicleProgressProps) {
  const { vehicleId, fraction } = props;
  const [width, setWidth] = useState(0);
  const travel = Math.max(width - END_SIZE - VEHICLE_WIDTH, 0);
  const left = Math.min(Math.max(fraction, 0), 1) * travel;
  return (
    <View
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={styles.progress}
    >
      <View style={styles.line} />
      <View style={[styles.passed, { width: left + VEHICLE_WIDTH / 2 }]} />
      <View style={styles.end} />
      <View style={[styles.vehicle, { left }]}>
        <VehicleImage vehicleId={vehicleId} width={VEHICLE_WIDTH} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    borderColor: COLORS.dark,
    borderRadius: 10,
    borderWidth: 2,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  plateText: { ...FONTS.display, color: COLORS.text, fontSize: 16 },
  avatar: {
    alignItems: 'center',
    backgroundColor: COLORS.dark,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  initials: { ...FONTS.strong, color: COLORS.lime, fontSize: 14 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
  strong: { ...FONTS.strong, color: COLORS.text, fontSize: 14 },
  muted: { ...FONTS.body, color: COLORS.mutedText, fontSize: 12 },
  progress: { height: 54 },
  line: {
    backgroundColor: COLORS.track,
    borderRadius: 3,
    bottom: 5,
    height: 5,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  passed: {
    backgroundColor: COLORS.dark,
    borderRadius: 3,
    bottom: 5,
    height: 5,
    position: 'absolute',
  },
  end: {
    backgroundColor: COLORS.lime,
    borderColor: COLORS.dark,
    borderRadius: END_SIZE / 2,
    borderWidth: 3,
    bottom: 0,
    height: END_SIZE,
    position: 'absolute',
    right: 0,
    width: END_SIZE,
  },
  vehicle: { bottom: 4, position: 'absolute' },
});
