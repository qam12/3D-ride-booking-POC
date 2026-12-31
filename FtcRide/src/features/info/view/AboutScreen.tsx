import React, { useEffect, useRef } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, FONTS, TOP_INSET } from '../../../shared/theme';
import { Button } from '../../../shared/ui/Button';

interface AboutScreenProps {
  readonly onClose: () => void;
  readonly onOpenDeveloper: () => void;
}

/** Tapping the title this many times opens the developer screen. */
const DEVELOPER_TAPS = 7;

const NOTES = [
  {
    title: 'Demo data',
    text: 'Drivers, ratings, number plates, PINs and fares are invented. The photo above the vehicle is a sample. No ride is booked and nothing is charged.',
  },
  {
    title: 'The ride',
    text: 'The vehicle follows a fixed route around the FTC Flyover. Distances and arrival times come from that route and the simulated speed. The ride plays 1.5 times faster than real time.',
  },
  {
    title: 'Map data',
    text: '© OpenStreetMap contributors. The 3D map and the booking map are both based on this data.',
  },
] as const;

export function AboutScreen({ onClose, onOpenDeveloper }: AboutScreenProps) {
  const taps = useRef(0);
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

  const countTap = () => {
    taps.current += 1;
    if (taps.current >= DEVELOPER_TAPS) {
      onOpenDeveloper();
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityLabel="About FtcRide" onPress={countTap}>
          <Text style={styles.title}>About FtcRide</Text>
        </Pressable>
        {NOTES.map(({ title, text }) => (
          <View key={title} style={styles.card}>
            <Text style={styles.heading}>{title}</Text>
            <Text style={styles.text}>{text}</Text>
          </View>
        ))}
      </ScrollView>
      <Button label="Close" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.surface,
    padding: 16,
    paddingTop: TOP_INSET,
  },
  content: { gap: 12, paddingBottom: 16 },
  title: {
    ...FONTS.display,
    color: COLORS.text,
    fontSize: 30,
    paddingVertical: 12,
  },
  card: {
    backgroundColor: COLORS.panel,
    borderRadius: 20,
    gap: 6,
    padding: 16,
  },
  heading: { ...FONTS.strong, color: COLORS.text, fontSize: 16 },
  text: {
    ...FONTS.body,
    color: COLORS.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
