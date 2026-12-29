import tripJson from '../../../../source-assets/trip.json';

/** One straight piece of the small route drawing, in dp. */
export interface SketchPiece {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly angleRadians: number;
}

export interface Sketch {
  readonly pieces: readonly SketchPiece[];
  readonly width: number;
  readonly height: number;
}

const PIECES = 40;
const { points } = tripJson;

/** Fits the trip, seen from above, into a box of the given height. */
export function sketchTrip(height: number): Sketch {
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  const left = Math.min(...xs);
  const top = Math.max(...ys);
  const scale = height / (top - Math.min(...ys));
  const corners = Array.from({ length: PIECES + 1 }, (_, i) => {
    const point = points[Math.round((i / PIECES) * (points.length - 1))];
    return { x: (point.x - left) * scale, y: (top - point.y) * scale };
  });
  return {
    pieces: corners.slice(1).map((to, i) => {
      const from = corners[i];
      return {
        x: (from.x + to.x) / 2,
        y: (from.y + to.y) / 2,
        length: Math.hypot(to.x - from.x, to.y - from.y),
        angleRadians: Math.atan2(to.y - from.y, to.x - from.x),
      };
    }),
    width: (Math.max(...xs) - left) * scale,
    height,
  };
}

const ROAD_NAMES: Readonly<Record<string, string>> = {
  '26160522': 'On Korangi Road',
  '1223257867': 'Going up to the flyover',
  '1223256741': 'On the flyover',
  '96587948': 'On the flyover',
  '483149615': 'On the loop',
  '96587957': 'Joining Shahrah-e-Faisal',
  '1218320320': 'On Shahrah-e-Faisal',
};

/** The road at a place on the trip, from 0 to 1. */
export function roadAt(fraction: number): string {
  const last = points.length - 1;
  const index = Math.min(Math.max(Math.round(fraction * last), 0), last);
  return ROAD_NAMES[points[index].way] ?? 'On the way';
}
