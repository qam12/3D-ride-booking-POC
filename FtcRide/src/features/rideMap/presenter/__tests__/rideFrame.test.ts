import { RIBBON } from '../../config/overlayConfig';
import { ORBIT } from '../../config/cameraConfig';
import { RIDE_WORLDS } from '../../model/rideRoute';
import type { Vec3 } from '../../model/types';
import { ribbonMatrix, ribbonStretch } from '../overlays';
import type { RideFrame, RideInput } from '../rideFrame';
import { advanceRide, createInput, INITIAL_FRAME_STATE } from '../rideFrame';

const WORLD = RIDE_WORLDS['korangi-ftc'];
const OTHER_WORLD = RIDE_WORLDS['gora-korangi'];
const TIMETABLES = WORLD.timetables;
const FRAME = 1 / 60;
const DRIVE: RideInput = {
  ...createInput('car'),
  rideNumber: 1,
  view: 'chase',
  isDriving: true,
  isVisible: true,
  viewHeight: 700,
};
const gap = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function play(
  input: RideInput,
  seconds: number,
  from = INITIAL_FRAME_STATE,
  onFrame?: (frame: RideFrame) => void,
): RideFrame {
  let frame = advanceRide(from, input, FRAME, WORLD);
  onFrame?.(frame);
  for (let time = FRAME; time < seconds; time += FRAME) {
    frame = advanceRide(frame.state, input, FRAME, WORLD);
    onFrame?.(frame);
  }
  return frame;
}

it('drives each leg to its stop', () => {
  const pickup = play(DRIVE, TIMETABLES.approach.durationSeconds + 1);
  expect(pickup.hasArrived).toBe(true);
  expect(pickup.distance).toBeCloseTo(TIMETABLES.approach.leg.end, 2);
  const trip = { ...DRIVE, leg: 'trip' } as const;
  const start = play(trip, 0.02, pickup.state);
  expect(start.hasArrived).toBe(false);
  expect(start.distance).toBeCloseTo(TIMETABLES.trip.leg.start, 1);
});

it('does not report the trip as finished when only the leg changes', () => {
  const pickup = play(DRIVE, TIMETABLES.approach.durationSeconds + 1);
  const stopped = play({ ...DRIVE, isDriving: false }, 1, pickup.state);
  expect(stopped.state.leg).toBe('approach');
  const trip = play({ ...DRIVE, leg: 'trip' }, 1, stopped.state);
  expect([trip.state.leg, trip.hasArrived]).toEqual(['trip', false]);
});

it('starts again for a new ride and jumps no further than one step', () => {
  const before = play(DRIVE, 10);
  const next = advanceRide(
    before.state,
    { ...DRIVE, rideNumber: 2 },
    60,
    WORLD,
  );
  expect(next.distance - TIMETABLES.approach.leg.start).toBeLessThan(1);
  expect(next.secondsLeft).toBeCloseTo(
    TIMETABLES.approach.durationSeconds - 0.25,
  );
});

it('stands still while not driving', () => {
  expect(play({ ...DRIVE, isDriving: false }, 3).distance).toBe(
    TIMETABLES.approach.leg.start,
  );
});

it('moves the camera to a new view without a jump', () => {
  const finding = play({ ...DRIVE, view: 'pickup', isDriving: false }, 2);
  let previous = finding.eye;
  const start = previous;
  let largestStep = 0;
  const end = play(DRIVE, 4, finding.state, frame => {
    largestStep = Math.max(largestStep, gap(frame.eye, previous));
    previous = frame.eye;
  });
  expect(largestStep).toBeLessThan(gap(start, end.eye) * 0.05);
});

it.each(['approach', 'trip'] as const)(
  'follows the %s without shaking',
  leg => {
    const eyes: Vec3[] = [];
    play(
      { ...DRIVE, leg },
      TIMETABLES[leg].durationSeconds,
      INITIAL_FRAME_STATE,
      frame => eyes.push(frame.eye),
    );
    const steps = eyes.slice(1).map((eye, i) => gap(eye, eyes[i]));
    const jumps = steps.slice(1).map((step, i) => Math.abs(step - steps[i]));
    expect(Math.max(...steps)).toBeLessThan(0.35);
    expect(Math.max(...jumps)).toBeLessThan(0.05);
  },
);

it('returns to following 3 seconds after a drag', () => {
  const start = play(DRIVE, 1);
  const dragged = { ...DRIVE, dragX: 200, zoom: 1.4 };
  const turned = play(dragged, 1, start.state);
  expect(turned.state.yaw).not.toBe(0);
  expect(turned.state.zoom).toBeCloseTo(1.4);
  const returned = play(
    dragged,
    ORBIT.returnAfterSeconds + 2,
    turned.state,
  ).state;
  expect(returned.yaw).toBeCloseTo(0, 2);
  expect(returned.zoom).toBeCloseTo(1, 2);
});

describe('overview', () => {
  const overview: RideInput = { ...createInput('car'), isVisible: true };

  it('is still until it is touched, and again after it has settled', () => {
    const start = play(overview, 1);
    expect([start.isStill, start.showsRoute]).toEqual([true, true]);
    const touched = { ...overview, dragX: 100, isTouching: true };
    expect(play(touched, 1, start.state).isStill).toBe(false);
    const released = { ...touched, isTouching: false };
    const settled = ORBIT.returnAfterSeconds + ORBIT.settleSeconds + 1;
    expect(play(released, settled, start.state).isStill).toBe(true);
  });

  it('moves smoothly to the other route, then rests again', () => {
    const start = play(overview, 1);
    const other: RideInput = { ...overview, routeId: 'gora-korangi' };
    const first = advanceRide(start.state, other, FRAME, OTHER_WORLD);
    expect(gap(first.eye, start.eye)).toBeLessThan(5);
    expect([first.routeId, first.isStill]).toEqual(['gora-korangi', false]);
    expect(first.distance).toBe(OTHER_WORLD.timetables.approach.leg.start);
    let { state } = first;
    for (let time = 0; time < 3; time += FRAME) {
      ({ state } = advanceRide(state, other, FRAME, OTHER_WORLD));
    }
    expect(advanceRide(state, other, FRAME, OTHER_WORLD).isStill).toBe(true);
  });

  it('flies into a new ride instead of jumping', () => {
    const start = play(overview, 1);
    const ride: RideInput = {
      ...overview,
      rideNumber: 1,
      view: 'pickup',
      viewHeight: 700,
    };
    const first = advanceRide(start.state, ride, FRAME, WORLD);
    expect(gap(first.eye, start.eye)).toBeLessThan(5);
    expect(play(ride, 3, start.state).eye[1]).toBeLessThan(60);
  });
});

describe('ribbon', () => {
  it('starts ahead of the vehicle and reaches 60 m', () => {
    expect(ribbonStretch(100, 500, 10)).toEqual({
      start: 100 + RIBBON.gapMeters,
      length: RIBBON.lengthMeters,
      opacity: 1,
    });
  });

  it('shortens near the stop, then disappears', () => {
    expect(ribbonStretch(480, 500, 10)?.length).toBeCloseTo(17.5);
    expect(ribbonStretch(498, 500, 10)).toBeNull();
    const arrived = play(DRIVE, TIMETABLES.approach.durationSeconds + 1);
    expect(arrived.ribbon).toBeNull();
  });

  it('maps the lit stretch onto the whole texture', () => {
    const matrix = ribbonMatrix({ start: 100, length: 50, opacity: 1 });
    const row = (distance: number) => matrix[4] * distance + matrix[5];
    expect(row(100)).toBeCloseTo(0);
    expect(row(150)).toBeCloseTo(1);
    expect(ribbonMatrix(null)[4]).toBe(0);
  });

  it('is only shown while driving', () => {
    expect(play({ ...DRIVE, isDriving: false }, 2).ribbon).toBeNull();
    expect(play(DRIVE, 3).ribbon).not.toBeNull();
  });
});

it('marks the vehicle only once the camera has reached the waiting car', () => {
  const pickup = play(DRIVE, TIMETABLES.approach.durationSeconds + 1);
  expect(pickup.marker).toBeNull();
  const meet = { ...DRIVE, view: 'meet', isDriving: false } as const;
  expect(play(meet, 0.1, pickup.state).marker).toBeNull();
  const met = play(meet, 3, pickup.state);
  expect(met.marker).not.toBeNull();
  const wait = play({ ...meet, view: 'wait' }, 0.02, met.state);
  expect(wait.marker?.x).toBeCloseTo(met.marker?.x ?? 0, 2);
  expect(wait.marker?.y).toBeCloseTo(met.marker?.y ?? 0, 2);
  const trip = { ...DRIVE, leg: 'trip' } as const;
  expect(play(trip, 3, wait.state).marker).toBeNull();
});
