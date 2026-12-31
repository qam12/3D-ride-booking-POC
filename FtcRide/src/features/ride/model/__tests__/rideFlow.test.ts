import { DEFAULT_ROUTE_ID } from '../../../../model/routes/routes.data';
import { RIDE_OPTIONS } from '../../../booking/config/bookingConfig';
import { FREE_WAIT_MS } from '../../config/rideConfig';
import type { RideEvent, RideFlow } from '../rideFlow';
import { advanceFlow, NO_RIDE } from '../rideFlow';

const [bike] = RIDE_OPTIONS;
const request = { routeId: DEFAULT_ROUTE_ID, option: bike, fare: 100 };
const NOW = 1_000_000;

const play = (events: readonly RideEvent[], from: RideFlow = NO_RIDE) =>
  events.reduce(advanceFlow, from);

const TO_WAITING: readonly RideEvent[] = [
  { type: 'requested', request },
  { type: 'driverFound' },
  { type: 'offerAccepted' },
  { type: 'reachedStop', now: NOW },
  { type: 'walking' },
];

it('goes through every step and ends where it began', () => {
  const events: readonly RideEvent[] = [
    ...TO_WAITING,
    { type: 'inVehicle' },
    { type: 'reachedStop', now: NOW },
    { type: 'finished' },
  ];
  const phases = events.map((_, i) => play(events.slice(0, i + 1)).phase);
  expect(phases).toEqual([
    'finding',
    'finding',
    'approaching',
    'driverHere',
    'waiting',
    'onTrip',
    'arrived',
    'idle',
  ]);
  expect(play(events)).toEqual({ ...NO_RIDE, rideNumber: 1 });
});

it('starts only after the offer is accepted', () => {
  const offered = play([
    { type: 'requested', request },
    { type: 'driverFound' },
    { type: 'driverFound' },
    { type: 'reachedStop', now: NOW },
  ]);
  expect(offered.phase).toBe('finding');
  expect(offered.offer?.driver.fullName).toBeTruthy();
  expect(play([{ type: 'offerAccepted' }], offered).phase).toBe('approaching');
});

it('sets one deadline on arrival and keeps it while walking', () => {
  expect(play(TO_WAITING).freeWaitEndsAt).toBe(NOW + FREE_WAIT_MS);
});

it.each([1, 2, 3, 4, 5])('can be cancelled after step %d', steps => {
  const flow = play([...TO_WAITING.slice(0, steps), { type: 'cancelled' }]);
  expect(flow).toEqual({ ...NO_RIDE, rideNumber: 1 });
});

it('cannot be cancelled once the trip has started', () => {
  const flow = play([
    ...TO_WAITING,
    { type: 'inVehicle' },
    { type: 'cancelled' },
  ]);
  expect(flow.phase).toBe('onTrip');
});

it('ignores events that do not fit', () => {
  expect(play([{ type: 'driverFound' }, { type: 'finished' }])).toBe(NO_RIDE);
});
