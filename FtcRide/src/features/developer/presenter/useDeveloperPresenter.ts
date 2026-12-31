import { useMemo, useState } from 'react';
import type { RouteId } from '../../../model/routes/routes.data';
import { DEFAULT_ROUTE_ID } from '../../../model/routes/routes.data';
import type { VehicleId } from '../../rideMap/config/assetConfig';
import type { CameraView } from '../../rideMap/config/cameraConfig';
import { DEMO_SPEED } from '../../rideMap/config/vehicleConfig';
import type { LegId } from '../../rideMap/model/rideRoute';
import type { SceneRequest } from '../../rideMap/presenter/rideFrame';

/** Kept away from real ride numbers, so events never mix. */
const FIRST_RUN_NUMBER = 1_000_000;

export function useDeveloperPresenter() {
  const [run, setRun] = useState(FIRST_RUN_NUMBER);
  const [vehicleId, setVehicleId] = useState<VehicleId>('car');
  const [view, setView] = useState<CameraView>('chase');
  const [routeId, setRouteId] = useState<RouteId>(DEFAULT_ROUTE_ID);
  const [showsPath, setShowsPath] = useState(false);
  const [leg, setLeg] = useState<LegId>('trip');
  const [isPlaying, setPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(DEMO_SPEED);

  const scene = useMemo<SceneRequest>(
    () => ({
      rideNumber: run,
      vehicleId,
      routeId,
      showsPath,
      view,
      leg,
      isDriving: isPlaying,
      isVisible: true,
      playbackSpeed,
      showsPin: leg === 'approach',
    }),
    [isPlaying, leg, playbackSpeed, routeId, run, showsPath, vehicleId, view],
  );

  return {
    scene,
    setLeg,
    setPlaybackSpeed,
    setVehicleId,
    setView,
    setRoute: (id: RouteId) => {
      setRouteId(id);
      setRun(current => current + 1);
    },
    togglePath: () => setShowsPath(isShown => !isShown),
    restart: () => setRun(current => current + 1),
    togglePlay: () => setPlaying(current => !current),
  };
}

export type DeveloperPresenter = ReturnType<typeof useDeveloperPresenter>;
