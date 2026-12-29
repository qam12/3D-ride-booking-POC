import type { RideRequest } from '../../booking/presenter/useBookingPresenter';
import type { DemoDriver } from '../config/demoData';
import { DEMO_DRIVERS, DEMO_PINS, DEMO_PLATES } from '../config/demoData';
import { FREE_WAIT_MS } from '../config/rideConfig';

export type RidePhase =
  | 'idle'
  | 'finding'
  | 'approaching'
  | 'driverHere'
  | 'waiting'
  | 'onTrip'
  | 'arrived';

export interface DriverOffer {
  readonly driver: DemoDriver;
  readonly plate: string;
  readonly pin: string;
}

export interface RideFlow {
  readonly phase: RidePhase;
  /** Goes up with every request, so late events of an old ride are ignored. */
  readonly rideNumber: number;
  readonly request: RideRequest | null;
  readonly offer: DriverOffer | null;
  /** When the free wait ends, as a clock time in milliseconds. */
  readonly freeWaitEndsAt: number | null;
}

export type RideEvent =
  | { readonly type: 'requested'; readonly request: RideRequest }
  | { readonly type: 'driverFound' }
  | { readonly type: 'offerAccepted' }
  | { readonly type: 'reachedStop'; readonly now: number }
  | { readonly type: 'walking' }
  | { readonly type: 'inVehicle' }
  | { readonly type: 'cancelled' }
  | { readonly type: 'finished' };

export const NO_RIDE: RideFlow = {
  phase: 'idle',
  rideNumber: 0,
  request: null,
  offer: null,
  freeWaitEndsAt: null,
};

const CANCELLABLE: readonly RidePhase[] = [
  'finding',
  'approaching',
  'driverHere',
  'waiting',
];

export const canCancel = (phase: RidePhase) => CANCELLABLE.includes(phase);

function offerFor(rideNumber: number, request: RideRequest): DriverOffer {
  const index = rideNumber % DEMO_DRIVERS.length;
  return {
    driver: DEMO_DRIVERS[index],
    plate: DEMO_PLATES[request.option.id][index],
    pin: DEMO_PINS[index],
  };
}

/** Moves the ride on. Events that do not fit the current phase do nothing. */
export function advanceFlow(flow: RideFlow, event: RideEvent): RideFlow {
  const { phase, request } = flow;
  switch (event.type) {
    case 'requested':
      return phase === 'idle'
        ? {
            ...NO_RIDE,
            phase: 'finding',
            rideNumber: flow.rideNumber + 1,
            request: event.request,
          }
        : flow;
    case 'driverFound':
      // The ride waits here until the passenger accepts the offer.
      return phase === 'finding' && request && !flow.offer
        ? { ...flow, offer: offerFor(flow.rideNumber, request) }
        : flow;
    case 'offerAccepted':
      return phase === 'finding' && flow.offer
        ? { ...flow, phase: 'approaching' }
        : flow;
    case 'reachedStop':
      if (phase === 'approaching') {
        return {
          ...flow,
          phase: 'driverHere',
          freeWaitEndsAt: event.now + FREE_WAIT_MS,
        };
      }
      return phase === 'onTrip' ? { ...flow, phase: 'arrived' } : flow;
    case 'walking':
      return phase === 'driverHere' ? { ...flow, phase: 'waiting' } : flow;
    case 'inVehicle':
      return phase === 'waiting'
        ? { ...flow, phase: 'onTrip', freeWaitEndsAt: null }
        : flow;
    case 'cancelled':
      return canCancel(phase)
        ? { ...NO_RIDE, rideNumber: flow.rideNumber }
        : flow;
    case 'finished':
      return phase === 'arrived'
        ? { ...NO_RIDE, rideNumber: flow.rideNumber }
        : flow;
    default:
      return flow;
  }
}
