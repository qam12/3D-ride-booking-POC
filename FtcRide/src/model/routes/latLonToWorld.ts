/** The place the 3D map is centred on, and its scale, from its map files. */
const MAP_ORIGIN = { lat: 24.8578, lon: 67.0505 } as const;
const MAP_SCALE = 1;
/** The values the 3D map was built with, so both use the same metres. */
const METERS_PER_DEGREE_LAT = 110_574;
const METERS_PER_DEGREE_LON_AT_EQUATOR = 111_320;
const METERS_PER_DEGREE_LON =
  METERS_PER_DEGREE_LON_AT_EQUATOR * Math.cos((MAP_ORIGIN.lat * Math.PI) / 180);

/** A place on the 3D map, seen from above. East is +X and north is -Z. */
export interface GroundPoint {
  readonly x: number;
  readonly z: number;
}

/** The only conversion from coordinates to the 3D map. */
export function latLonToWorld(lat: number, lon: number): GroundPoint {
  const east = (lon - MAP_ORIGIN.lon) * METERS_PER_DEGREE_LON;
  const north = (lat - MAP_ORIGIN.lat) * METERS_PER_DEGREE_LAT;
  return { x: east * MAP_SCALE, z: -north * MAP_SCALE };
}
