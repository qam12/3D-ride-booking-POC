import { useCallback, useEffect, useMemo, useReducer } from 'react';
import type { RideRequest } from '../../booking/presenter/useBookingPresenter';
import { SEARCH_MS } from '../config/rideConfig';
import { advanceFlow, NO_RIDE } from '../model/rideFlow';

export function useRidePresenter() {
  const [flow, send] = useReducer(advanceFlow, NO_RIDE);
  const { phase, rideNumber } = flow;

  useEffect(() => {
    if (phase !== 'finding') {
      return undefined;
    }
    const timer = setTimeout(() => send({ type: 'driverFound' }), SEARCH_MS);
    return () => clearTimeout(timer);
  }, [phase, rideNumber]);

  const request = useCallback(
    (rideRequest: RideRequest) =>
      send({ type: 'requested', request: rideRequest }),
    [],
  );
  const reachedStop = useCallback(
    () => send({ type: 'reachedStop', now: Date.now() }),
    [],
  );
  const actions = useMemo(
    () => ({
      acceptOffer: () => send({ type: 'offerAccepted' }),
      startWalking: () => send({ type: 'walking' }),
      enterVehicle: () => send({ type: 'inVehicle' }),
      cancel: () => send({ type: 'cancelled' }),
      finish: () => send({ type: 'finished' }),
    }),
    [],
  );

  return { flow, request, reachedStop, actions };
}

export type RideActions = ReturnType<typeof useRidePresenter>['actions'];
