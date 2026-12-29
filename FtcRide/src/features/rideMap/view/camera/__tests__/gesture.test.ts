import { readGesture } from '../gesture';

const touch = (pageX: number, pageY: number) => ({ pageX, pageY });

it('pans with one finger', () => {
  expect(readGesture([touch(0, 0)], [touch(5, -3)])).toEqual({
    dx: 5,
    dy: -3,
    scale: 1,
  });
});

it('zooms with two fingers without panning', () => {
  const previous = [touch(0, 0), touch(100, 0)];
  const current = [touch(-50, 0), touch(150, 0)];
  expect(readGesture(previous, current)).toEqual({ dx: 0, dy: 0, scale: 2 });
});

it('ignores the moment a finger is added or lifted', () => {
  expect(readGesture([touch(0, 0)], [touch(0, 0), touch(9, 9)])).toBeNull();
  expect(readGesture([touch(0, 0)], [])).toBeNull();
});
