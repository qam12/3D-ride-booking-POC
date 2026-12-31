/** A point or direction in GLB world space: metres, Y-up, north is -Z. */
export type Vec3 = readonly [x: number, y: number, z: number];

export interface Route {
  readonly points: readonly Vec3[];
  /** Distance from the start to each point, in metres. */
  readonly cumulativeDistances: readonly number[];
  readonly totalLength: number;
}

/** Distances from the model origin to each axle, in metres. Both are positive. */
export interface AxleOffsets {
  readonly front: number;
  readonly rear: number;
}

export interface VehiclePose {
  readonly position: Vec3;
  /** Rotation about +Y. Zero faces -Z (north). */
  readonly headingRadians: number;
  /** Rotation about the vehicle's +X. Positive is nose up. */
  readonly pitchRadians: number;
}
