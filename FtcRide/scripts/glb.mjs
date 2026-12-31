// Reads GLB files and finds the surfaces above a place on the ground.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const assetPath = name =>
  fileURLToPath(new URL(`../source-assets/${name}`, import.meta.url));
export const ROAD_NAME = /^(Road|Ramp|Bridge)_/;
const GLB_HEADER_BYTES = 12;
const CHUNK_HEADER_BYTES = 8;
const COMPONENTS = { SCALAR: 1, VEC3: 3 };
const READERS = {
  5123: { size: 2, read: 'readUInt16LE' },
  5125: { size: 4, read: 'readUInt32LE' },
  5126: { size: 4, read: 'readFloatLE' },
};
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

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

export function loadGlb(name) {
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

export function bounds(triangles) {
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

export function buildSurfaceIndex(triangles) {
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

/** Below this a surface is a wall, a barrier or an underside. */
const MIN_UPWARD_SHARE = 0.7;

/** How much a triangle faces up: 1 is flat, 0 is a wall, -1 is a ceiling. */
function upwardShare(a, b, c) {
  const [ux, uy, uz] = b.map((value, axis) => value - a[axis]);
  const [vx, vy, vz] = c.map((value, axis) => value - a[axis]);
  const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  return normal[1] / Math.hypot(...normal);
}

/** Every surface above or below a place, with its height. */
export function hitsAt(cells, x, z) {
  const key = `${Math.floor(x / CELL_METERS)},${Math.floor(z / CELL_METERS)}`;
  const hits = [];
  for (const { name, v: [a, b, c] } of cells.get(key) ?? []) {
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const w = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue;
    hits.push({
      name,
      y: u * a[1] + w * b[1] + (1 - u - w) * c[1],
      facesUp: upwardShare(a, b, c) > MIN_UPWARD_SHARE,
    });
  }
  return hits;
}
