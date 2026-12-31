import type { Vec3 } from '../../../model/types';
import { projectToScreen } from '../project';

const EYE: Vec3 = [0, 10, 10];
const TARGET: Vec3 = [0, 0, 0];
const at = (point: Vec3) => {
  const found = projectToScreen(EYE, TARGET, point);
  if (!found) {
    throw new Error('The point is behind the camera.');
  }
  return found;
};

it('shows the point it looks at in the centre', () => {
  expect(at(TARGET).x).toBeCloseTo(0);
  expect(at(TARGET).y).toBeCloseTo(0);
});

it('keeps left, right, up and down', () => {
  expect(at([2, 0, 0]).x).toBeGreaterThan(0);
  expect(at([-2, 0, 0]).x).toBeLessThan(0);
  expect(at([0, 2, 0]).y).toBeLessThan(0);
  expect(at([0, 0, 2]).y).toBeGreaterThan(0);
});

it('matches the 26 mm lens at the edge of the screen', () => {
  const forward: Vec3 = [0, 0, -26];
  expect(projectToScreen([0, 0, 0], forward, [0, 12, -26])?.y).toBeCloseTo(
    -0.5,
  );
});

it('finds nothing behind the camera', () => {
  expect(projectToScreen(EYE, TARGET, [0, 20, 20])).toBeNull();
});
