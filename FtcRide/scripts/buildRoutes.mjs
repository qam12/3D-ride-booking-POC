// Builds source-assets/approach.json and trip.json. Never touches route.json.
// Usage: node scripts/buildRoutes.mjs [folder with ftc.osm and roads.json]
//
// ftc.osm proves that the roads connect and which way traffic flows.
// roads.json holds the smoothed lines and heights that the 3D map was built
// from ftc.osm with, so the routes lie exactly on the 3D roads.
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const mapFolder = process.argv[2] ?? join(homedir(), 'Documents/ftc-karachi');

/** The roads in driving order. */
const WAYS = [
  '26160522', // Korangi Road, northbound
  '1223257867', // ramp up to the flyover
  '1223256741', // FTC Flyover
  '96587948', // branch to the outer loop
  '483149615', // outer loop around Visual Park
  '96587957', // slip road onto Shahrah-e-Faisal
];
/** The slip road runs into this carriageway: Shahrah-e-Faisal, airport-bound. */
const MAIN_ROAD = '1218320320';
const PICKUP = { lat: 24.85536056440521, lon: 67.05140800650307 };
const DROP_OFF = { lat: 24.859460064012616, lon: 67.05239185100581 };

const APPROACH_METERS = 200;
const SPACING_METERS = 2;
const FINE_STEP_METERS = 0.5;
/** Rounds small kinks where roads join; an odd number of fine steps. */
const SMOOTHING_STEPS = 17;
const LANE_WIDTH_METERS = 3.5;
const LANE_CHANGE_METERS = 45;
/** The two roads are one flat surface along this last stretch. */
const MERGE_METERS = 45;
const METERS_PER_DEGREE_LAT = 110_574;
const METERS_PER_DEGREE_LON_AT_EQUATOR = 111_320;

const roadsFile = JSON.parse(readFileSync(join(mapFolder, 'roads.json'), 'utf8'));
const { origin } = roadsFile;
const metersPerDegreeLon =
  METERS_PER_DEGREE_LON_AT_EQUATOR * Math.cos((origin.lat * Math.PI) / 180);

const toMeters = ({ lat, lon }) => ({
  x: (lon - origin.lon) * metersPerDegreeLon,
  y: (lat - origin.lat) * METERS_PER_DEGREE_LAT,
});
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = t => {
  const clamped = Math.min(Math.max(t, 0), 1);
  return clamped * clamped * (3 - 2 * clamped);
};
const round = (value, digits) => Number(value.toFixed(digits));

// --- Connections and directions, from ftc.osm ---

function readOsmWay(osm, id) {
  const body = osm.match(new RegExp(`<way id="${id}"[^>]*>([\\s\\S]*?)</way>`))?.[1];
  if (!body) throw new Error(`Road ${id} is not in ftc.osm.`);
  return {
    nodes: [...body.matchAll(/<nd ref="(\d+)"/g)].map(match => match[1]),
    isOneWay: /<tag k="oneway" v="yes"/.test(body),
  };
}

function checkConnections(osm) {
  WAYS.map(id => ({ id, ...readOsmWay(osm, id) })).forEach((way, i, ways) => {
    if (!way.isOneWay) throw new Error(`Road ${way.id} is not one-way.`);
    const next = ways[i + 1];
    if (!next) return;
    const joint = way.nodes[way.nodes.length - 1];
    if (joint !== next.nodes[0]) {
      throw new Error(`Road ${way.id} does not lead into ${next.id}.`);
    }
    console.log(`  ${way.id} -> ${next.id}  share node ${joint}`);
  });
}

// --- One continuous line with the distance along it ---

function withDistances(points) {
  let along = 0;
  return points.map((point, i) => {
    along += i > 0 ? distance(points[i - 1], point) : 0;
    return { ...point, along };
  });
}

function joinRoads() {
  const points = [];
  for (const id of WAYS) {
    const parts = roadsFile.roads.filter(road => road.way === id);
    if (parts.length !== 1) throw new Error(`Road ${id} is not one piece.`);
    const [road] = parts;
    for (const { x, y, z } of road.points) {
      const last = points[points.length - 1];
      if (!last || distance(last, { x, y }) > 0.02) {
        points.push({ x, y, z, way: id, bridge: road.bridge, lanes: road.lanes });
      }
    }
  }
  return withDistances(points);
}

function sampleAt(line, along) {
  const found = line.findIndex(point => point.along >= along);
  const end = found < 0 ? line.length - 1 : Math.max(found, 1);
  const [a, b] = [line[end - 1], line[end]];
  const t = Math.min(Math.max((along - a.along) / (b.along - a.along), 0), 1);
  return { ...a, x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), along };
}

function resample(line, from, to, step) {
  const count = Math.max(Math.round((to - from) / step), 1);
  return Array.from({ length: count + 1 }, (_, i) =>
    sampleAt(line, mix(from, to, i / count)),
  );
}

function smooth(line) {
  const half = (SMOOTHING_STEPS - 1) / 2;
  return line.map((point, i) => {
    const reach = Math.min(half, i, line.length - 1 - i);
    const window = line.slice(i - reach, i + reach + 1);
    const average = key => window.reduce((sum, p) => sum + p[key], 0) / window.length;
    return { ...point, x: average('x'), y: average('y') };
  });
}

/** Distance along the line of the place nearest to a point. */
function nearestAlong(line, target) {
  return line.reduce((best, point) =>
    distance(point, target) < distance(best, target) ? point : best,
  ).along;
}

// --- Lane position: the middle of the road, the kerb at the pickup, and the
// left lane of the main road at the end ---

function shiftLeft(line, offsetAt) {
  return line.map((point, i) => {
    const from = line[Math.max(i - 1, 0)];
    const to = line[Math.min(i + 1, line.length - 1)];
    const length = distance(from, to);
    const offset = offsetAt(point);
    return {
      ...point,
      x: point.x - ((to.y - from.y) / length) * offset,
      y: point.y + ((to.x - from.x) / length) * offset,
    };
  });
}

function pullToKerb(line, pickupAlong) {
  const { lanes } = sampleAt(line, pickupAlong);
  const kerbLane = ((lanes - 1) / 2) * LANE_WIDTH_METERS;
  return shiftLeft(line, ({ along }) =>
    kerbLane * smoothstep(1 - Math.abs(along - pickupAlong) / LANE_CHANGE_METERS),
  );
}

function mainRoadLeftLane() {
  const { points, width_m: width, lanes } = roadsFile.roads.find(
    road => road.way === MAIN_ROAD,
  );
  const total = withDistances(points).at(-1).along;
  const middle = resample(withDistances(points), 0, total, FINE_STEP_METERS);
  return withDistances(
    shiftLeft(middle, () => (width / 2) * (1 - 1 / lanes)).map(point => ({
      ...point,
      way: MAIN_ROAD,
      bridge: false,
    })),
  );
}

/** Eases from the slip road into the main road's left lane, up to the stop. */
function mergeAndStop(line, dropOff) {
  const lane = mainRoadLeftLane();
  const stop = sampleAt(lane, nearestAlong(lane, dropOff));
  const endAlong = nearestAlong(line, stop);
  return line
    .filter(({ along }) => along <= endAlong)
    .map(point => {
      const share = smoothstep(1 - (endAlong - point.along) / MERGE_METERS);
      if (share === 0) return point;
      const target = sampleAt(lane, stop.along - (endAlong - point.along));
      return {
        ...point,
        x: mix(point.x, target.x, share),
        y: mix(point.y, target.y, share),
        way: share > 0.5 ? MAIN_ROAD : point.way,
      };
    });
}

// --- Output, in the same format as route.json ---

function writeRoute(name, points) {
  const file = {
    origin,
    axes: 'x=east, y=north, z=up, metres',
    spacing_m: SPACING_METERS,
    points: points.map(({ x, y, z, way, bridge }) => ({
      lat: round(origin.lat + y / METERS_PER_DEGREE_LAT, 7),
      lon: round(origin.lon + x / metersPerDegreeLon, 7),
      x: round(x, 3),
      y: round(y, 3),
      z: round(z, 3),
      way,
      bridge,
    })),
  };
  const path = fileURLToPath(new URL(`../source-assets/${name}`, import.meta.url));
  writeFileSync(path, `${JSON.stringify(file, null, 1)}\n`);
  const { along } = withDistances(points).at(-1);
  console.log(`  ${name}  ${points.length} points, ${along.toFixed(1)} m`);
}

console.log('Connections in ftc.osm');
checkConnections(readFileSync(join(mapFolder, 'ftc.osm'), 'utf8'));

const roads = joinRoads();
const middle = withDistances(
  smooth(resample(roads, 0, roads.at(-1).along, FINE_STEP_METERS)),
);
const pickupAlong = nearestAlong(middle, toMeters(PICKUP));
const driven = mergeAndStop(pullToKerb(middle, pickupAlong), toMeters(DROP_OFF));
/** Splits one driven line, so the trip starts exactly where the approach ends. */
const cut = (from, to) => {
  const part = withDistances(
    driven.filter(point => point.along >= from && point.along <= to),
  );
  return resample(part, 0, part.at(-1).along, SPACING_METERS);
};
console.log('Routes');
writeRoute('approach.json', cut(pickupAlong - APPROACH_METERS, pickupAlong));
writeRoute('trip.json', cut(pickupAlong, driven.at(-1).along));
console.log('Stops, from the requested coordinates');
[['pickup', PICKUP, pickupAlong], ['drop-off', DROP_OFF, driven.at(-1).along]].forEach(
  ([name, place, along]) =>
    console.log(`  ${name}  ${distance(toMeters(place), sampleAt(driven, along)).toFixed(2)} m`),
);
