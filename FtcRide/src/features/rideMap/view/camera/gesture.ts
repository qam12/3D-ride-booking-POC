export interface TouchPoint {
  readonly pageX: number;
  readonly pageY: number;
}

export interface Gesture {
  readonly dx: number;
  readonly dy: number;
  /** Above 1 when the fingers move apart. */
  readonly scale: number;
}

const MIN_PINCH_SPAN = 10;

function spanBetween([first, second]: readonly TouchPoint[]): number {
  const span = Math.hypot(
    second.pageX - first.pageX,
    second.pageY - first.pageY,
  );
  return Math.max(span, MIN_PINCH_SPAN);
}

/** One finger pans and two fingers zoom. Returns null when nothing changed. */
export function readGesture(
  previous: readonly TouchPoint[],
  current: readonly TouchPoint[],
): Gesture | null {
  if (current.length === 0 || previous.length !== current.length) {
    return null;
  }
  if (current.length > 1) {
    return {
      dx: 0,
      dy: 0,
      scale: spanBetween(current) / spanBetween(previous),
    };
  }
  const dx = current[0].pageX - previous[0].pageX;
  const dy = current[0].pageY - previous[0].pageY;
  return dx === 0 && dy === 0 ? null : { dx, dy, scale: 1 };
}
