import { useCallback, useState } from 'react';
import type { RouteId } from '../../../model/routes/routes.data';
import { DEFAULT_ROUTE_ID } from '../../../model/routes/routes.data';
import type { VehicleId } from '../../rideMap/config/assetConfig';
import { RIDE_OPTIONS } from '../config/bookingConfig';
import { allowedFare, recommendedFares } from '../model/fare';
import type { Fares, RideOption } from '../model/types';
import type { RouteSearch } from './useRouteSearch';
import { useRouteSearch } from './useRouteSearch';

export interface BookingPresenter {
  readonly routeId: RouteId;
  readonly search: RouteSearch;
  readonly options: readonly RideOption[];
  readonly selected: RideOption;
  readonly fares: Fares;
  readonly selectOption: (id: VehicleId) => void;
  readonly setSelectedFare: (fare: number) => void;
  readonly findDrivers: () => void;
  readonly reset: () => void;
}

export interface RideRequest {
  /** Fixed here, so the route cannot change during the ride. */
  readonly routeId: RouteId;
  readonly option: RideOption;
  readonly fare: number;
}

export function useBookingPresenter(
  onFindDrivers: (request: RideRequest) => void,
): BookingPresenter {
  const [selectedRouteId, setSelectedRouteId] =
    useState<RouteId>(DEFAULT_ROUTE_ID);
  const search = useRouteSearch(setSelectedRouteId);
  const [selected, setSelected] = useState(RIDE_OPTIONS[0]);
  const [fares, setFares] = useState(() => recommendedFares(RIDE_OPTIONS));

  const selectOption = useCallback((id: VehicleId) => {
    const option = RIDE_OPTIONS.find(candidate => candidate.id === id);
    if (option) {
      setSelected(option);
    }
  }, []);

  const setSelectedFare = useCallback(
    (fare: number) =>
      setFares(current => ({
        ...current,
        [selected.id]: allowedFare(fare, selected),
      })),
    [selected],
  );

  const findDrivers = useCallback(
    () =>
      onFindDrivers({
        routeId: selectedRouteId,
        option: selected,
        fare: fares[selected.id],
      }),
    [fares, onFindDrivers, selected, selectedRouteId],
  );

  /** The next ride starts afresh, but on the same route. */
  const reset = useCallback(() => {
    setSelected(RIDE_OPTIONS[0]);
    setFares(recommendedFares(RIDE_OPTIONS));
  }, []);

  return {
    routeId: selectedRouteId,
    search,
    options: RIDE_OPTIONS,
    selected,
    fares,
    selectOption,
    setSelectedFare,
    findDrivers,
    reset,
  };
}
