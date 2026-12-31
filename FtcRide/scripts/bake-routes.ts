/// <reference types="node" />
// Turns the route points into one 3D driving line per route, with a point every
// metre, and saves them as src/model/routes/routes.baked.ts.
// Usage: npm run bake [folder with roads.json]
//
// roads.json comes from the build of the 3D map. It is only used for the road
// behind each pickup, where the driver comes from.
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { GroundPoint } from '../src/model/routes/latLonToWorld.ts';
import { latLonToWorld } from '../src/model/routes/latLonToWorld.ts';
import type { RouteId } from '../src/model/routes/routes.data.ts';
import {
  ROUTE_IDS,
  ROUTE_PINS,
  ROUTE_POINTS,
} from '../src/model/routes/routes.data.ts';
import { ROAD_NAME, buildSurfaceIndex, hitsAt, loadGlb } from './glb.mjs';

/** Pakistan drives on the left. From the middle of the one-way road. */
const LEFT_OFFSET_METERS = 1.5;
const APPROACH_METERS = 180;
const SPACING_METERS = 1;
const FINE_STEP_METERS = 0.25;
/** Rounds the corners between the points. */
const SMOOTHING_METERS = 9;
const SMOOTHING_PASSES = 2;
const HEIGHT_SMOOTHING_METERS = 5;
const MAX_HEIGHT_STEP_METERS = 0.12;
const HALF_VEHICLE_METERS = 0.75;
const OBSTACLE_HEIGHT = { min: 0.2, max: 1.6 };
const KERB_SEARCH = { step: 0.1, limit: 20, sameLevel: 0.3 };
const PIN_BEHIND_KERB_METERS = 0.8;

/** The road each driver comes along before the pickup. */
const APPROACH_ROADS: Readonly<Record<RouteId, string>> = {
  'korangi-ftc': '26160522',
  'gora-korangi': '526760854',
};

type Point3 = readonly [x: number, y: number, z: number];
type Surfaces = ReturnType<typeof buildSurfaceIndex>;

interface Hit {
  readonly name: string;
  readonly y: number;
  readonly facesUp: boolean;
}

interface RoadsFile {
  readonly roads: readonly {
    readonly way: string;
    readonly points: readonly { readonly x: number; readonly y: number }[];
  }[];
}

const mapFolder = process.argv[2] ?? join(homedir(), 'Documents/ftc-karachi');
const roadsFile = JSON.parse(
  readFileSync(join(mapFolder, 'roads.json'), 'utf8'),
) as RoadsFile;

const between = (a: GroundPoint, b: GroundPoint) =>
  Math.hypot(b.x - a.x, b.z - a.z);
const average = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
const lengthOf = (line: readonly GroundPoint[]) =>
  line.slice(1).reduce((sum, point, i) => sum + between(line[i], point), 0);

function nearestIndex(line: readonly GroundPoint[], target: GroundPoint) {
  return line.reduce(
    (best, point, i) =>
      between(point, target) < between(line[best], target) ? i : best,
    0,
  );
}

function resample(line: readonly GroundPoint[], step: number): GroundPoint[] {
  const total = lengthOf(line);
  const count = Math.round(total / step);
  const result = [line[0]];
  let segment = 0;
  let passed = 0;
  for (let i = 1; i < count; i++) {
    const wanted = (i / count) * total;
    let length = between(line[segment], line[segment + 1]);
    while (passed + length < wanted) {
      passed += length;
      segment++;
      length = between(line[segment], line[segment + 1]);
    }
    const share = (wanted - passed) / length;
    const [from, to] = [line[segment], line[segment + 1]];
    result.push({
      x: from.x + (to.x - from.x) * share,
      z: from.z + (to.z - from.z) * share,
    });
  }
  return [...result, line[line.length - 1]];
}

/** Values around an index, with an equal reach to both sides. */
function around<T>(values: readonly T[], index: number, half: number) {
  const reach = Math.min(half, index, values.length - 1 - index);
  return values.slice(index - reach, index + reach + 1);
}

function roundCorners(line: readonly GroundPoint[]): readonly GroundPoint[] {
  const half = Math.round(SMOOTHING_METERS / FINE_STEP_METERS / 2);
  let result = line;
  for (let pass = 0; pass < SMOOTHING_PASSES; pass++) {
    const previous = result;
    result = previous.map((_, i) => {
      const window = around(previous, i, half);
      return {
        x: average(window.map(point => point.x)),
        z: average(window.map(point => point.z)),
      };
    });
  }
  return result;
}

/** The direction to the left of the line at a point. */
function leftOf(line: readonly GroundPoint[], index: number): GroundPoint {
  const from = line[Math.max(index - 1, 0)];
  const to = line[Math.min(index + 1, line.length - 1)];
  const length = between(from, to);
  return { x: (to.z - from.z) / length, z: -(to.x - from.x) / length };
}

const moveBy = (point: GroundPoint, way: GroundPoint, meters: number) => ({
  x: point.x + way.x * meters,
  z: point.z + way.z * meters,
});

/** The same road, in the same direction, up to the first route point. */
function roadBehind(id: RouteId, start: GroundPoint): GroundPoint[] {
  const road = roadsFile.roads.find(({ way }) => way === APPROACH_ROADS[id]);
  if (!road) {
    throw new Error(`roads.json has no road ${APPROACH_ROADS[id]}.`);
  }
  const line = resample(
    road.points.map(({ x, y }) => ({ x, z: -y })),
    SPACING_METERS,
  );
  const end = nearestIndex(line, start);
  const from = end - APPROACH_METERS / SPACING_METERS;
  if (from < 0) {
    throw new Error(`The road behind ${id} is too short.`);
  }
  return line.slice(from, end - Math.round(SMOOTHING_METERS / 2));
}

/** Goes on straight, if needed, until the line is level with the drop-off. */
function reachDropOff(line: readonly GroundPoint[], dropOff: GroundPoint) {
  const [from, end] = line.slice(-2);
  const length = between(from, end);
  const ahead = { x: (end.x - from.x) / length, z: (end.z - from.z) / length };
  const missing =
    (dropOff.x - end.x) * ahead.x + (dropOff.z - end.z) * ahead.z;
  return missing > SPACING_METERS
    ? [...line, moveBy(end, ahead, missing)]
    : line;
}

const roadsAt = (roads: Surfaces, { x, z }: GroundPoint): Hit[] =>
  hitsAt(roads, x, z).filter((hit: Hit) => hit.facesUp);

/** Follows one road level: always the surface nearest to the last height. */
function findHeights(
  id: RouteId,
  line: readonly GroundPoint[],
  roads: Surfaces,
) {
  let height = 0;
  const found = line.map((point, i) => {
    const [surface] = roadsAt(roads, point).sort(
      (a, b) => Math.abs(a.y - height) - Math.abs(b.y - height),
    );
    if (!surface) {
      throw new Error(`${id} leaves the road at ${i} m.`);
    }
    if (Math.abs(surface.y - height) > MAX_HEIGHT_STEP_METERS) {
      throw new Error(`${id} jumps to another level at ${i} m.`);
    }
    height = surface.y;
    return surface;
  });
  const half = Math.round(HEIGHT_SMOOTHING_METERS / SPACING_METERS / 2);
  const heights = found.map((_, i) =>
    average(around(found, i, half).map(surface => surface.y)),
  );
  const worstGap = Math.max(
    ...found.map((surface, i) => Math.abs(surface.y - heights[i])),
  );
  return { heights, names: found.map(surface => surface.name), worstGap };
}

/** Metres of road at the same level, from a point towards one side. */
function roadBeside(
  roads: Surfaces,
  point: GroundPoint,
  height: number,
  way: GroundPoint,
) {
  const { step, limit, sameLevel } = KERB_SEARCH;
  let meters = 0;
  while (
    meters < limit &&
    roadsAt(roads, moveBy(point, way, meters + step)).some(
      hit => Math.abs(hit.y - height) < sameLevel,
    )
  ) {
    meters += step;
  }
  return meters;
}

const map = loadGlb('ftc-karachi.glb');
const roads = buildSurfaceIndex(
  map.triangles.filter((triangle: { name: string }) =>
    ROAD_NAME.test(triangle.name),
  ),
);
const everything = buildSurfaceIndex(map.triangles);

function bake(id: RouteId) {
  const pins = ROUTE_PINS[id];
  const dropOff = latLonToWorld(...pins.dropOff);
  const route = reachDropOff(
    ROUTE_POINTS[id].map(([lat, lon]) => latLonToWorld(lat, lon)),
    dropOff,
  );
  const middle = roundCorners(
    resample([...roadBehind(id, route[0]), ...route], FINE_STEP_METERS),
  );
  const line = resample(
    middle.map((point, i) =>
      moveBy(point, leftOf(middle, i), LEFT_OFFSET_METERS),
    ),
    SPACING_METERS,
  );
  const { heights, names, worstGap } = findHeights(id, line, roads);
  const points = line.map(
    ({ x, z }, i): Point3 => [round(x), round(heights[i]), round(z)],
  );

  const pickupIndex = nearestIndex(line, latLonToWorld(...pins.pickup));
  const pickupLeft = leftOf(line, pickupIndex);
  const kerb = roadBeside(
    roads,
    line[pickupIndex],
    heights[pickupIndex],
    pickupLeft,
  );
  const pickup = moveBy(
    line[pickupIndex],
    pickupLeft,
    kerb + PIN_BEHIND_KERB_METERS,
  );

  const margins = line.map((point, i) => {
    const left = leftOf(line, i);
    const right = { x: -left.x, z: -left.z };
    return [
      roadBeside(roads, point, heights[i], left),
      roadBeside(roads, point, heights[i], right),
    ];
  });
  const obstacles = line.flatMap((point, i) =>
    [-HALF_VEHICLE_METERS, 0, HALF_VEHICLE_METERS].flatMap(side => {
      const place = moveBy(point, leftOf(line, i), side);
      return (hitsAt(everything, place.x, place.z) as Hit[])
        .filter(
          hit =>
            hit.y > heights[i] + OBSTACLE_HEIGHT.min &&
            hit.y < heights[i] + OBSTACLE_HEIGHT.max,
        )
        .map(hit => `${hit.name} at ${i} m`);
    }),
  );
  console.log(
    `${id}: ${points.length} points, trip ${lengthOf(
      line.slice(pickupIndex),
    ).toFixed(1)} m, highest ${Math.max(...heights).toFixed(2)} m`,
  );
  console.log(
    `  all on the road, wheels within ${(worstGap * 100).toFixed(
      1,
    )} cm, road beside the line at least ${Math.min(
      ...margins.map(m => m[0]),
    ).toFixed(1)} m left, ${Math.min(...margins.map(m => m[1])).toFixed(
      1,
    )} m right`,
  );
  console.log(`  obstacles: ${[...new Set(obstacles)].join(', ') || 'none'}`);
  console.log(
    `  pickup pin ${(kerb + PIN_BEHIND_KERB_METERS).toFixed(
      1,
    )} m left of the vehicle, vehicle ends ${between(
      line[line.length - 1],
      dropOff,
    ).toFixed(1)} m from the drop-off pin`,
  );

  return {
    pickupIndex,
    pickupPin: [round(pickup.x), round(groundAt(pickup)), round(pickup.z)],
    dropOffPin: [round(dropOff.x), round(groundAt(dropOff)), round(dropOff.z)],
    roads: names.flatMap((name, i) =>
      i === 0 || names[i - 1] !== name ? [{ from: i, name }] : [],
    ),
    points,
  };
}

function round(value: number) {
  return Number(value.toFixed(3));
}

/** Pins stand on the ground, a kerb or a footpath, never on a tree. */
function groundAt({ x, z }: GroundPoint) {
  const HIGHEST_KERB = 0.6;
  const heights = (hitsAt(everything, x, z) as Hit[])
    .filter(hit => hit.facesUp && hit.y < HIGHEST_KERB)
    .map(hit => hit.y);
  return Math.max(0, ...heights);
}

const baked = Object.fromEntries(ROUTE_IDS.map(id => [id, bake(id)]));
const file = `// Made by scripts/bake-routes.ts. Do not edit.
import type { RouteId } from './routes.data';

type Point = readonly [x: number, y: number, z: number];

export interface BakedRoute {
  /** The point, one per metre, where the vehicle stops for the pickup. */
  readonly pickupIndex: number;
  readonly pickupPin: Point;
  readonly dropOffPin: Point;
  /** The road under the line, from each index on. */
  readonly roads: readonly { readonly from: number; readonly name: string }[];
  /** The driving line, from where the driver starts to the drop-off. */
  readonly points: readonly Point[];
}

export const BAKED_ROUTES: Readonly<Record<RouteId, BakedRoute>> = ${JSON.stringify(
  baked,
)};
`;
const target = fileURLToPath(
  new URL('../src/model/routes/routes.baked.ts', import.meta.url),
);
writeFileSync(target, file);
