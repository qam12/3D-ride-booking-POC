// Reports the facts Stage 1 needs about the source assets. Read-only.
// Usage: node scripts/inspectAssets.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const assetPath = name =>
  fileURLToPath(new URL(`../source-assets/${name}`, import.meta.url));
const GLB_HEADER_BYTES = 12;
const CHUNK_HEADER_BYTES = 8;
const COMPONENTS = { SCALAR: 1, VEC3: 3 };
const READERS = {
  5123: { size: 2, read: 'readUInt16LE' },
  5125: { size: 4, read: 'readUInt32LE' },
  5126: { size: 4, read: 'readFloatLE' },
};
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const ROAD_NAME = /^(Road|Ramp|Bridge)_/;

// --- GLB parsing (matrices are column-major, as in glTF) ---

function multiply(a, b) {
  return IDENTITY.map((_, i) => {
    const row = i % 4;
    const column = i - row;
    return [0, 1, 2, 3].reduce(
      (sum, k) => sum + a[k * 4 + row] * b[column + k],
      0,
    );
  });
}

function localMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

const transform = (m, [x, y, z]) =>
  [0, 1, 2].map(r => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);

function readAccessor(gltf, binary, index) {
  const accessor = gltf.accessors[index];
  const view = gltf.bufferViews[accessor.bufferView];
  const reader = READERS[accessor.componentType];
  const width = COMPONENTS[accessor.type];
  const stride = view.byteStride ?? reader.size * width;
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  return Array.from({ length: accessor.count }, (_, i) =>
    Array.from({ length: width }, (_unused, c) =>
      binary[reader.read](start + i * stride + c * reader.size),
    ),
  );
}

function loadGlb(name) {
  const file = readFileSync(assetPath(name));
  const jsonLength = file.readUInt32LE(GLB_HEADER_BYTES);
  const jsonStart = GLB_HEADER_BYTES + CHUNK_HEADER_BYTES;
  const jsonEnd = jsonStart + jsonLength;
  const gltf = JSON.parse(file.subarray(jsonStart, jsonEnd).toString());
  const binary = file.subarray(jsonEnd + CHUNK_HEADER_BYTES);
  const nodes = [];
  const triangles = [];

  const visit = (index, parent) => {
    const node = gltf.nodes[index];
    const world = multiply(parent, localMatrix(node));
    nodes.push({ name: node.name, origin: world.slice(12, 15), scale: node.scale ?? [1, 1, 1] });
    for (const primitive of gltf.meshes[node.mesh]?.primitives ?? []) {
      const vertices = readAccessor(gltf, binary, primitive.attributes.POSITION)
        .map(vertex => transform(world, vertex));
      const indices = readAccessor(gltf, binary, primitive.indices).flat();
      for (let i = 0; i < indices.length; i += 3) {
        triangles.push({ name: node.name, v: [0, 1, 2].map(k => vertices[indices[i + k]]) });
      }
    }
    (node.children ?? []).forEach(child => visit(child, world));
  };
  gltf.scenes[gltf.scene ?? 0].nodes.forEach(root => visit(root, IDENTITY));
  return { name, bytes: file.length, nodes, triangles };
}

function bounds(triangles) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const { v } of triangles) {
    for (const vertex of v) {
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], vertex[axis]);
        max[axis] = Math.max(max[axis], vertex[axis]);
      }
    }
  }
  return { min, max };
}

// --- Vertical ray casts, using a grid to stay fast ---

const CELL_METERS = 10;

function buildSurfaceIndex(triangles) {
  const cells = new Map();
  for (const triangle of triangles) {
    const { min, max } = bounds([triangle]);
    for (let cx = Math.floor(min[0] / CELL_METERS); cx <= Math.floor(max[0] / CELL_METERS); cx++) {
      for (let cz = Math.floor(min[2] / CELL_METERS); cz <= Math.floor(max[2] / CELL_METERS); cz++) {
        const key = `${cx},${cz}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(triangle);
      }
    }
  }
  return cells;
}

function hitsAt(cells, x, z) {
  const key = `${Math.floor(x / CELL_METERS)},${Math.floor(z / CELL_METERS)}`;
  const hits = [];
  for (const { name, v: [a, b, c] } of cells.get(key) ?? []) {
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const w = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue;
    hits.push({ name, y: u * a[1] + w * b[1] + (1 - u - w) * c[1] });
  }
  return hits;
}

// --- Reports ---

const fixed = values => values.map(value => value.toFixed(2)).join(', ');

function reportModel({ name, bytes, nodes, triangles }) {
  const { min, max } = bounds(triangles);
  console.log(`\n${name}`);
  console.log(`  file size   ${(bytes / 1e6).toFixed(2)} MB`);
  console.log(`  triangles   ${triangles.length}`);
  console.log(`  size x,y,z  ${fixed(max.map((value, axis) => value - min[axis]))} m`);
  console.log(`  min / max   ${fixed(min)} / ${fixed(max)}`);
  console.log(`  node scale  ${nodes.every(node => node.scale.every(s => s === 1)) ? 'all 1' : 'NOT all 1'}`);
  nodes.filter(node => /^Wheel/.test(node.name))
    .forEach(node => console.log(`  ${node.name.padEnd(12)}${fixed(node.origin)}`));
}

/** Distance to the road edge on one side; side is +1 (right) or -1 (left). */
function roadMargin(cells, point, right, side) {
  const STEP = 0.25;
  const LIMIT = 30;
  const HEIGHT_TOLERANCE = 0.3;
  let margin = 0;
  while (margin < LIMIT) {
    const offset = side * (margin + STEP);
    const hits = hitsAt(cells, point[0] + right[0] * offset, point[2] + right[1] * offset);
    if (!hits.some(hit => Math.abs(hit.y - point[1]) < HEIGHT_TOLERANCE)) break;
    margin += STEP;
  }
  return margin;
}

function reportRoute(map, name) {
  const HALF_CAR = 0.75;
  const OBSTACLE = { min: 0.2, max: 1.5 };
  const route = JSON.parse(readFileSync(assetPath(name), 'utf8'));
  const points = route.points.map(p => [p.x, p.z, -p.y]);
  const roads = buildSurfaceIndex(map.triangles.filter(t => ROAD_NAME.test(t.name)));
  const everything = buildSurfaceIndex(map.triangles);
  const gaps = [];
  const obstacles = [];
  const margins = new Map();

  points.forEach((point, i) => {
    const from = points[Math.max(i - 1, 0)];
    const to = points[Math.min(i + 1, points.length - 1)];
    const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const right = [-(to[2] - from[2]) / length, (to[0] - from[0]) / length];
    const nearest = hitsAt(roads, point[0], point[2])
      .sort((a, b) => Math.abs(a.y - point[1]) - Math.abs(b.y - point[1]))[0];
    if (!nearest) {
      console.log(`  NO ROAD under point ${i}`);
      return;
    }
    gaps.push(Math.abs(nearest.y - point[1]));
    const row = margins.get(nearest.name) ?? { count: 0, left: [], right: [] };
    row.count++;
    row.left.push(roadMargin(roads, point, right, -1));
    row.right.push(roadMargin(roads, point, right, 1));
    margins.set(nearest.name, row);
    for (const offset of [-HALF_CAR, 0, HALF_CAR]) {
      hitsAt(everything, point[0] + right[0] * offset, point[2] + right[1] * offset)
        .filter(hit => hit.y > point[1] + OBSTACLE.min && hit.y < point[1] + OBSTACLE.max)
        .forEach(hit => obstacles.push(`${i}:${hit.name}`));
    }
  });

  const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  console.log(`\n${name}  axes: ${route.axes}`);
  console.log(`  points on road  ${gaps.length} of ${points.length}`);
  console.log(`  worst gap       ${(Math.max(...gaps) * 100).toFixed(1)} cm`);
  console.log(`  obstacles       ${[...new Set(obstacles)].join(' ') || 'none'}`);
  console.log('  road surface to the left / right of the line (median, min), metres');
  for (const [road, row] of margins) {
    console.log(`  ${road.padEnd(26)}${String(row.count).padStart(4)} pts  L ${median(row.left)} (${Math.min(...row.left)})  R ${median(row.right)} (${Math.min(...row.right)})`);
  }
}

const map = loadGlb('ftc-karachi.glb');
[map, loadGlb('suzuki_alto.glb'), loadGlb('honda_cg125.glb')].forEach(reportModel);
['route.json', 'approach.json', 'trip.json'].forEach(name => reportRoute(map, name));
