import cleanMap from '../../../../app-assets/ftc-map-light.glb';
import originalMap from '../../../../source-assets/ftc-karachi.glb';

export type MapStyleId = 'original' | 'clean';

export interface MapStyle {
  readonly label: string;
  readonly source: number;
  readonly skyColor: string;
  /** Linear red, green and blue for the ground past the map's edge. */
  readonly groundColor: readonly [number, number, number];
  readonly sunIntensityLux: number;
  readonly sunColorKelvin: number;
  readonly ambientIntensityLux: number;
}

export const MAP_STYLES: Readonly<Record<MapStyleId, MapStyle>> = {
  clean: {
    label: 'Clean',
    source: cleanMap,
    skyColor: '#eceae6',
    groundColor: [0.863, 0.847, 0.807],
    sunIntensityLux: 62_000,
    sunColorKelvin: 6_200,
    ambientIntensityLux: 26_000,
  },
  original: {
    label: 'Original',
    source: originalMap,
    skyColor: '#a9c1de',
    groundColor: [0.366, 0.301, 0.205],
    sunIntensityLux: 90_000,
    sunColorKelvin: 5_600,
    ambientIntensityLux: 30_000,
  },
};

export const DEFAULT_MAP_STYLE: MapStyleId = 'original';
