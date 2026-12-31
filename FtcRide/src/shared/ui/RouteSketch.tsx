import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../theme';
import type { RouteId } from '../../model/routes/routes.data';
import type { SketchPiece } from '../../model/routes/routeSketch';
import { sketchRoute } from '../../model/routes/routeSketch';

interface RouteSketchProps {
  readonly routeId: RouteId;
  readonly height: number;
  /** The part already driven, from 0 to 1. */
  readonly fraction: number;
  /** `lime` for the live trip, `dark` for drawings without a vehicle. */
  readonly tone: 'lime' | 'dark';
}

const THICKNESS = 6;
const OUTLINE = 10;
const MARKER = 15;

function placeOf(piece: SketchPiece, thickness: number, color: string) {
  // Longer than the gap, so that the round ends overlap in bends.
  const width = piece.length + thickness * 0.8;
  return {
    backgroundColor: color,
    borderRadius: thickness / 2,
    height: thickness,
    left: piece.x - width / 2,
    top: piece.y - thickness / 2,
    transform: [{ rotate: `${piece.angleRadians}rad` }],
    width,
  };
}

/** The shape of the trip, drawn from the real route. */
export function RouteSketch(props: RouteSketchProps) {
  const { routeId, height, fraction, tone } = props;
  const sketch = useMemo(
    () => sketchRoute(routeId, height),
    [height, routeId],
  );
  const { pieces } = sketch;
  const done = Math.round(fraction * pieces.length);
  const driven = pieces.slice(0, done);
  const at = pieces[Math.min(done, pieces.length - 1)];
  const end = pieces[pieces.length - 1];
  return (
    <View style={{ height, width: sketch.width }}>
      {pieces.slice(done).map((piece, i) => (
        <View
          key={`left-${i}`}
          style={[styles.piece, placeOf(piece, THICKNESS, COLORS.tick)]}
        />
      ))}
      {driven.map((piece, i) => (
        <View
          key={`outline-${i}`}
          style={[
            styles.piece,
            placeOf(piece, tone === 'lime' ? OUTLINE : THICKNESS, COLORS.dark),
          ]}
        />
      ))}
      {tone === 'lime' &&
        driven.map((piece, i) => (
          <View
            key={`lime-${i}`}
            style={[styles.piece, placeOf(piece, THICKNESS, COLORS.lime)]}
          />
        ))}
      {tone === 'lime' && (
        <View style={[styles.end, { left: end.x - 4, top: end.y - 4 }]} />
      )}
      {fraction > 0 && (
        <View
          style={[
            styles.marker,
            { left: at.x - MARKER / 2, top: at.y - MARKER / 2 },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute' },
  end: {
    backgroundColor: COLORS.dark,
    borderRadius: 4,
    height: 8,
    position: 'absolute',
    width: 8,
  },
  marker: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.dark,
    borderRadius: MARKER / 2,
    borderWidth: 3.5,
    height: MARKER,
    position: 'absolute',
    width: MARKER,
  },
});
