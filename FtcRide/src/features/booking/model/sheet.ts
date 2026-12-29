/** Drag speed, in dp per millisecond, that counts as a flick. */
const FLICK_SPEED = 0.5;

/** How far the sheet is pushed down: 0 is open, `travel` is closed. */
export function clampSheetOffset(offset: number, travel: number): number {
  return Math.min(Math.max(offset, 0), Math.max(travel, 0));
}

/** Decides where the sheet settles once the finger lifts. */
export function shouldSheetOpen(
  offset: number,
  velocity: number,
  travel: number,
): boolean {
  if (Math.abs(velocity) > FLICK_SPEED) {
    return velocity < 0;
  }
  return offset < travel / 2;
}
