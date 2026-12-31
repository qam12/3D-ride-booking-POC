import { addFrame, isWindowComplete } from '../frameStats';
import { ribbonMatrix } from '../overlays';
import { rideWorld } from '../renderThreadWorld';
import { advanceRide, copyInput } from '../rideFrame';
import { projectToScreen } from '../../view/camera/project';

/**
 * Lists functions a worklet uses that are not worklets themselves. Those crash
 * on Filament's render thread, although they work on the JS thread.
 */
function findUnsafeCalls(value: unknown, path: string): string[] {
  if (typeof value !== 'function') {
    return [];
  }
  const closure: unknown = Reflect.get(value, '__closure');
  if (typeof closure !== 'object' || closure === null) {
    return [path];
  }
  return Object.entries(closure).flatMap(([name, captured]) =>
    findUnsafeCalls(captured, `${path} > ${name}`),
  );
}

it.each([
  ['advanceRide', advanceRide],
  ['addFrame', addFrame],
  ['isWindowComplete', isWindowComplete],
  ['ribbonMatrix', ribbonMatrix],
  ['copyInput', copyInput],
  ['rideWorld', rideWorld],
  ['projectToScreen', projectToScreen],
])('%s only calls worklets', (name, worklet) => {
  expect(findUnsafeCalls(worklet, name)).toEqual([]);
});

it('detects a function that is not a worklet', () => {
  expect(findUnsafeCalls(() => 0, 'plain')).toEqual(['plain']);
});
