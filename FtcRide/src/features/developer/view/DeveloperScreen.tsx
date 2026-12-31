import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../../shared/theme';
import { Button } from '../../../shared/ui/Button';
import type { FrameStats } from '../../rideMap/presenter/frameStats';
import type { DeveloperPresenter } from '../presenter/useDeveloperPresenter';

interface DeveloperScreenProps {
  readonly developer: DeveloperPresenter;
  readonly frameStats: FrameStats | null;
  readonly onClose: () => void;
}

interface ChoicesProps<T extends string | number> {
  readonly options: readonly { readonly label: string; readonly value: T }[];
  readonly selected: T;
  readonly onSelect: (value: T) => void;
}

function Choices<T extends string | number>(props: ChoicesProps<T>) {
  return (
    <View style={styles.row}>
      {props.options.map(({ label, value }) => (
        <Button
          key={label}
          isSelected={value === props.selected}
          variant={value === props.selected ? 'lime' : 'plain'}
          label={label}
          onPress={() => props.onSelect(value)}
          style={styles.choice}
        />
      ))}
    </View>
  );
}

const ROUTES = [
  { label: 'Korangi → FTC', value: 'korangi-ftc' },
  { label: 'Gora → Korangi', value: 'gora-korangi' },
] as const;
const VEHICLES = [
  { label: 'Car', value: 'car' },
  { label: 'Bike', value: 'bike' },
] as const;
const LEGS = [
  { label: 'Approach', value: 'approach' },
  { label: 'Trip', value: 'trip' },
] as const;
const VIEWS = [
  { label: 'Whole', value: 'overview' },
  { label: 'Chase', value: 'chase' },
  { label: 'Pickup', value: 'pickup' },
  { label: 'Meet', value: 'meet' },
  { label: 'Arrived', value: 'arrived' },
] as const;
const SPEEDS = [
  { label: '1x', value: 1 },
  { label: '1.5x', value: 1.5 },
  { label: '4x', value: 4 },
] as const;

function formatStats(stats: FrameStats | null): string {
  if (!stats) {
    return 'Measuring…';
  }
  const { currentFps, averageFps, lowestFps } = stats;
  return `${Math.round(currentFps)} FPS • average ${Math.round(
    averageFps,
  )} • lowest ${Math.round(lowestFps)}`;
}

/** Test controls, kept out of the ride screens. */
export function DeveloperScreen(props: DeveloperScreenProps) {
  const { developer, frameStats, onClose } = props;
  const { scene } = developer;
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onClose();
        return true;
      },
    );
    return () => subscription.remove();
  }, [onClose]);

  return (
    <View style={styles.panel}>
      <Text style={styles.stats}>{formatStats(frameStats)}</Text>
      <Choices
        onSelect={developer.setRoute}
        options={ROUTES}
        selected={scene.routeId}
      />
      <Choices
        onSelect={developer.setVehicleId}
        options={VEHICLES}
        selected={scene.vehicleId}
      />
      <Choices
        onSelect={developer.setLeg}
        options={LEGS}
        selected={scene.leg}
      />
      <Choices
        onSelect={developer.setView}
        options={VIEWS}
        selected={scene.view}
      />
      <Choices
        onSelect={developer.setPlaybackSpeed}
        options={SPEEDS}
        selected={scene.playbackSpeed}
      />
      <View style={styles.row}>
        <Button
          label={scene.isDriving ? 'Pause' : 'Play'}
          onPress={developer.togglePlay}
          style={styles.choice}
          variant="plain"
        />
        <Button
          isSelected={scene.showsPath}
          label="Path"
          onPress={developer.togglePath}
          style={styles.choice}
          variant={scene.showsPath ? 'lime' : 'plain'}
        />
        <Button
          label="Restart"
          onPress={developer.restart}
          style={styles.choice}
          variant="plain"
        />
        <Button
          label="Close"
          onPress={onClose}
          style={styles.choice}
          variant="plain"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    bottom: 0,
    gap: 6,
    left: 0,
    padding: 12,
    position: 'absolute',
    right: 0,
  },
  row: { flexDirection: 'row', gap: 6 },
  choice: { borderRadius: 12, flex: 1, minHeight: 38 },
  stats: { color: COLORS.text, fontSize: 14, textAlign: 'center' },
});
