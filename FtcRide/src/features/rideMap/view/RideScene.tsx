import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import type {
  Entity,
  FilamentModel,
  MaterialInstance,
  RenderCallback,
  TransformManager,
} from 'react-native-filament';
import {
  EnvironmentalLight,
  FilamentScene,
  FilamentView,
  Light,
  Skybox,
  useFilamentContext,
  useModel,
} from 'react-native-filament';
import { useSharedValue, Worklets } from 'react-native-worklets-core';
import type { RouteId } from '../../../model/routes/routes.data';
import type { VehicleId } from '../config/assetConfig';
import { VEHICLE_ASSETS } from '../config/assetConfig';
import { LENS } from '../config/cameraConfig';
import { OVERLAYS_SOURCE, VEHICLE_SOURCES } from '../config/modelSources';
import {
  GROUND_HEIGHT,
  PIN_SCALE,
  PICKUP_RING,
  SHADOW_LIFT_METERS,
  SHADOW_SIZE,
} from '../config/overlayConfig';
import type { MapStyleId } from '../config/mapStyles';
import { MAP_STYLES } from '../config/mapStyles';
import { LIGHTING } from '../config/sceneConfig';
import { ribbonMatrix } from '../presenter/overlays';
import type { RideFrame } from '../presenter/rideFrame';

interface RideSceneProps {
  readonly vehicleId: VehicleId;
  readonly styleId: MapStyleId;
  /** Worklets that run once per frame on the render thread. */
  readonly advanceFrame: (elapsedSeconds: number) => RideFrame;
  readonly shouldPause: (isStill: boolean) => boolean;
  readonly canPause: () => boolean;
  readonly setResume: (resume: (() => void) | null) => void;
  readonly onLoadedChange: (isLoaded: boolean) => void;
}

/** Far below the map, for shapes that should not be seen. */
const OUT_OF_SIGHT = -500;

interface SceneLightingProps {
  readonly styleId: MapStyleId;
}

const SceneLighting = React.memo(function Lighting({
  styleId,
}: SceneLightingProps) {
  const style = MAP_STYLES[styleId];
  return (
    <React.Fragment key={styleId}>
      <Skybox colorInHex={style.skyColor} />
      <EnvironmentalLight
        source={LIGHTING.ambientSource}
        intensity={style.ambientIntensityLux}
      />
      <Light
        type="directional"
        intensity={style.sunIntensityLux}
        colorKelvin={style.sunColorKelvin}
        direction={LIGHTING.sunDirection}
        castShadows={false}
      />
    </React.Fragment>
  );
});

const rootEntityOf = (model: FilamentModel) =>
  model.state === 'loaded' ? model.rootEntity : null;

interface SwappableModelProps {
  readonly source: number;
  readonly onChange: (entity: Entity | null) => void;
}

/** Mounted with a key, so changing the model releases the previous one. */
function SwappableModel({ source, onChange }: SwappableModelProps) {
  const entity = rootEntityOf(useModel(source));
  useEffect(() => {
    onChange(entity);
    return () => onChange(null);
  }, [entity, onChange]);
  return null;
}

/** Everything drawn along one route. The other route's shapes stay hidden. */
interface RouteShapes {
  readonly id: RouteId;
  readonly ribbonMaterial: MaterialInstance;
  readonly outline: Entity;
  readonly line: Entity;
  readonly path: Entity;
}

function placeRoute(
  shapes: RouteShapes,
  frame: RideFrame,
  transformManager: TransformManager,
) {
  'worklet';
  const isActive = shapes.id === frame.routeId;
  const lineY = isActive && frame.showsRoute ? 0 : OUT_OF_SIGHT;
  const pathY = isActive && frame.showsPath ? 0 : OUT_OF_SIGHT;
  const ribbon = isActive ? frame.ribbon : null;
  transformManager.setEntityPosition(shapes.outline, [0, lineY, 0], false);
  transformManager.setEntityPosition(shapes.line, [0, lineY, 0], false);
  transformManager.setEntityPosition(shapes.path, [0, pathY, 0], false);
  if (ribbon !== null) {
    shapes.ribbonMaterial.changeAlpha(ribbon.opacity);
  }
  shapes.ribbonMaterial.setMat3fParameter(
    'baseColorUvMatrix',
    ribbonMatrix(ribbon),
  );
}

function useOverlays() {
  const { renderableManager } = useFilamentContext();
  const model = useModel(OVERLAYS_SOURCE);
  return useMemo(() => {
    if (model.state !== 'loaded') {
      return null;
    }
    const entity = (name: string) => {
      const found = model.asset.getFirstEntityByName(name);
      if (!found) {
        throw new Error(`ride-overlays.glb has no ${name}.`);
      }
      return found;
    };
    const material = (name: string) =>
      renderableManager.getMaterialInstanceAt(entity(name), 0);
    const routeShapes = (id: RouteId): RouteShapes => ({
      id,
      ribbonMaterial: material(`Ribbon-${id}`),
      outline: entity(`RouteOutline-${id}`),
      line: entity(`RouteLine-${id}`),
      path: entity(`Path-${id}`),
    });
    return {
      ring: entity('Ring'),
      ringMaterial: material('Ring'),
      pin: entity('Pin'),
      shadow: entity('Shadow'),
      disc: entity('Disc'),
      endPin: entity('EndPin'),
      ground: entity('Ground'),
      groundMaterial: material('Ground'),
      korangi: routeShapes('korangi-ftc'),
      gora: routeShapes('gora-korangi'),
    };
  }, [model, renderableManager]);
}

function SceneContent(props: RideSceneProps) {
  const { vehicleId, styleId, advanceFrame, shouldPause } = props;
  const { canPause, setResume, onLoadedChange } = props;
  const { camera, choreographer, transformManager, view } =
    useFilamentContext();
  const overlays = useOverlays();
  const [map, setMap] = useState<Entity | null>(null);
  const [vehicle, setVehicle] = useState<Entity | null>(null);

  useEffect(() => {
    if (overlays !== null) {
      const [red, green, blue] = MAP_STYLES[styleId].groundColor;
      transformManager.setEntityPosition(
        overlays.ground,
        [0, GROUND_HEIGHT, 0],
        false,
      );
      overlays.groundMaterial.setFloat4Parameter('baseColorFactor', [
        red,
        green,
        blue,
        1,
      ]);
    }
  }, [overlays, styleId, transformManager]);

  const isLoaded = map !== null && overlays !== null;
  useEffect(() => {
    onLoadedChange(isLoaded);
  }, [isLoaded, onLoadedChange]);

  useEffect(() => {
    setResume(() => choreographer.start());
    return () => setResume(null);
  }, [choreographer, setResume]);
  const requestPause = useMemo(
    () =>
      Worklets.createRunOnJS(() => {
        if (canPause()) {
          choreographer.stop();
        }
      }),
    [canPause, choreographer],
  );

  const lensAspect = useSharedValue(0);
  const renderCallback: RenderCallback = useCallback(
    ({ timeSinceLastFrame }) => {
      'worklet';
      const aspect = view.getAspectRatio();
      if (aspect > 0 && aspect !== lensAspect.value) {
        lensAspect.value = aspect;
        camera.setLensProjection(
          LENS.focalLengthMillimeters,
          aspect,
          LENS.nearMeters,
          LENS.farMeters,
        );
      }

      const frame = advanceFrame(timeSinceLastFrame);
      const { pose, eye, target, ring, showsPin, showsRoute } = frame;
      const { pickup, dropOff } = frame;
      camera.lookAt(
        [eye[0], eye[1], eye[2]],
        [target[0], target[1], target[2]],
        [0, 1, 0],
      );

      // Each call after the first is applied on top of the one before it.
      const { position, headingRadians, pitchRadians } = pose;
      if (vehicle !== null) {
        const { scale, yawOffsetRadians, groundOffsetMeters } =
          VEHICLE_ASSETS[vehicleId].correction;
        const y = position[1] + groundOffsetMeters;
        transformManager.setEntityScale(vehicle, [scale, scale, scale], false);
        transformManager.setEntityRotation(
          vehicle,
          yawOffsetRadians,
          [0, 1, 0],
          true,
        );
        transformManager.setEntityRotation(
          vehicle,
          pitchRadians,
          [1, 0, 0],
          true,
        );
        transformManager.setEntityRotation(
          vehicle,
          headingRadians,
          [0, 1, 0],
          true,
        );
        transformManager.setEntityPosition(
          vehicle,
          [position[0], y, position[2]],
          true,
        );
      }

      if (overlays !== null) {
        const { shadow, pin } = overlays;
        const { width, length } = SHADOW_SIZE[vehicleId];
        transformManager.setEntityScale(shadow, [width, 1, length], false);
        transformManager.setEntityRotation(
          shadow,
          pitchRadians,
          [1, 0, 0],
          true,
        );
        transformManager.setEntityRotation(
          shadow,
          headingRadians,
          [0, 1, 0],
          true,
        );
        transformManager.setEntityPosition(
          shadow,
          [position[0], position[1] + SHADOW_LIFT_METERS, position[2]],
          true,
        );
        let pinScale: number = PIN_SCALE.road;
        if (showsRoute) {
          pinScale = PIN_SCALE.overview;
        } else if (ring !== null) {
          pinScale = PIN_SCALE.pickup;
        }
        const pinY = showsPin || showsRoute ? pickup[1] : OUT_OF_SIGHT;
        transformManager.setEntityScale(
          pin,
          [pinScale, pinScale, pinScale],
          false,
        );
        transformManager.setEntityPosition(
          pin,
          [pickup[0], pinY, pickup[2]],
          true,
        );
        transformManager.setEntityScale(
          overlays.endPin,
          [PIN_SCALE.overview, PIN_SCALE.overview, PIN_SCALE.overview],
          false,
        );
        const routeY = showsRoute ? 0 : OUT_OF_SIGHT;
        transformManager.setEntityPosition(
          overlays.endPin,
          [dropOff[0], dropOff[1] + routeY, dropOff[2]],
          true,
        );
        placeRoute(overlays.korangi, frame, transformManager);
        placeRoute(overlays.gora, frame, transformManager);
        const radius = ring === null ? 1 : ring.radius;
        const ringY =
          ring === null ? OUT_OF_SIGHT : pickup[1] + PICKUP_RING.height;
        transformManager.setEntityScale(
          overlays.ring,
          [radius, 1, radius],
          false,
        );
        transformManager.setEntityPosition(
          overlays.ring,
          [pickup[0], ringY, pickup[2]],
          true,
        );
        const { discRadius } = PICKUP_RING;
        transformManager.setEntityScale(
          overlays.disc,
          [discRadius, 1, discRadius],
          false,
        );
        transformManager.setEntityPosition(
          overlays.disc,
          [pickup[0], ringY, pickup[2]],
          true,
        );
        if (ring !== null) {
          overlays.ringMaterial.changeAlpha(ring.opacity);
        }
      }

      if (shouldPause(frame.isStill)) {
        requestPause();
      }
    },
    [
      advanceFrame,
      camera,
      lensAspect,
      overlays,
      requestPause,
      shouldPause,
      transformManager,
      vehicle,
      vehicleId,
      view,
    ],
  );

  return (
    <>
      <SwappableModel
        key={styleId}
        onChange={setMap}
        source={MAP_STYLES[styleId].source}
      />
      <SwappableModel
        key={vehicleId}
        onChange={setVehicle}
        source={VEHICLE_SOURCES[vehicleId]}
      />
      <FilamentView
        enableTransparentRendering={false}
        renderCallback={renderCallback}
        style={styles.view}
      >
        <SceneLighting styleId={styleId} />
      </FilamentView>
    </>
  );
}

/** The one 3D scene behind every ride screen. */
export const RideScene = React.memo(function Scene(props: RideSceneProps) {
  return (
    <FilamentScene shadowing={false}>
      <SceneContent {...props} />
    </FilamentScene>
  );
});

const styles = StyleSheet.create({ view: { flex: 1 } });
