import { BAKED_ROUTES } from './routes.baked';
import type { RouteId } from './routes.data';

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

/** Fits the trip, seen from above, into a box of the given height. */
export function sketchRoute(id: RouteId, height: number): Sketch {
  const { points: line, pickupIndex } = BAKED_ROUTES[id];
  const points = line.slice(pickupIndex).map(([x, , z]) => ({ x, y: -z }));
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
