import { clampSheetOffset, shouldSheetOpen } from '../sheet';

const TRAVEL = 300;

it('keeps the sheet between open and closed', () => {
  expect(clampSheetOffset(-20, TRAVEL)).toBe(0);
  expect(clampSheetOffset(120, TRAVEL)).toBe(120);
  expect(clampSheetOffset(900, TRAVEL)).toBe(TRAVEL);
});

it('settles at the nearest end after a slow drag', () => {
  expect(shouldSheetOpen(100, 0, TRAVEL)).toBe(true);
  expect(shouldSheetOpen(200, 0, TRAVEL)).toBe(false);
});

it('follows a flick even when the drag was short', () => {
  expect(shouldSheetOpen(20, 1.2, TRAVEL)).toBe(false);
  expect(shouldSheetOpen(280, -1.2, TRAVEL)).toBe(true);
});
