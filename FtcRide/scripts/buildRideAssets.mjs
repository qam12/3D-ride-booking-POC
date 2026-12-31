// Builds the two generated models in app-assets/. The originals in
// source-assets/ are only read.
//   ftc-map-light.glb  the map in the app's off-white colours, no textures
//   ride-overlays.glb  lines along both routes, pins, pickup ring, vehicle shadow
// Usage: npm run assets
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { BAKED_ROUTES } from '../src/model/routes/routes.baked.ts';

const projectPath = name => fileURLToPath(new URL(`../${name}`, import.meta.url));
const readJson = name => JSON.parse(readFileSync(projectPath(name), 'utf8'));

const RIBBON_WIDTH_METERS = 3;
const RIBBON_LIFT_METERS = 0.05;
const BLUE = '#3080ff';
const LIME = '#b4e636';
/** The driving line, for the developer screen. */
const PATH = { colour: '#ff2bd6', width: 0.3, lift: 0.12, dotEvery: 5, dotRadius: 0.45, dotSides: 10 };
const NEAR_BLACK = '#14170f';
/** The route as seen from high above, on the booking screen. */
const ROUTE_LINE = { width: 8, outline: 13, lift: 1.5 };

// --- GLB writing ---

const JSON_CHUNK = 0x4e4f534a;
const BINARY_CHUNK = 0x004e4942;
const padTo4 = (buffer, fill) =>
  Buffer.concat([buffer, Buffer.alloc((4 - (buffer.length % 4)) % 4, fill)]);

function writeGlb(name, gltf, parts) {
  const chunk = (type, data) => {
    const header = Buffer.alloc(8);
    header.writeUInt32LE(data.length, 0);
    header.writeUInt32LE(type, 4);
    return Buffer.concat([header, data]);
  };
  const binary = Buffer.concat(parts);
  const json = JSON.stringify({ ...gltf, buffers: [{ byteLength: binary.length }] });
  const body = Buffer.concat([
    chunk(JSON_CHUNK, padTo4(Buffer.from(json), ' ')),
    chunk(BINARY_CHUNK, padTo4(binary, 0)),
  ]);
  const header = Buffer.alloc(12);
  header.write('glTF', 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + body.length, 8);
  writeFileSync(projectPath(`app-assets/${name}`), Buffer.concat([header, body]));
  console.log(`  ${name}  ${((header.length + body.length) / 1e6).toFixed(2)} MB`);
}

const toLinear = channel =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
const linearColor = (hex, alpha = 1) => [
  ...[1, 3, 5].map(i => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255)),
  alpha,
];

// --- The map: new colours, and no textures or texture coordinates ---

function buildLightMap() {
  const palette = readJson('scripts/mapPalette.json');
  const file = readFileSync(projectPath('source-assets/ftc-karachi.glb'));
  const jsonLength = file.readUInt32LE(12);
  const source = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  const binary = file.subarray(28 + jsonLength);
  const parts = [];
  const bufferViews = [];
  const accessors = [];
  const moved = new Map();
  let offset = 0;

  const moveAccessor = index => {
    if (moved.has(index)) return moved.get(index);
    const accessor = source.accessors[index];
    const view = source.bufferViews[accessor.bufferView];
    const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const end = (view.byteOffset ?? 0) + view.byteLength;
    const part = padTo4(Buffer.from(binary.subarray(start, end)), 0);
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: part.length, target: view.target });
    parts.push(part);
    offset += part.length;
    accessors.push({ ...accessor, byteOffset: 0, bufferView: bufferViews.length - 1 });
    moved.set(index, accessors.length - 1);
    return accessors.length - 1;
  };

  const meshes = source.meshes.map(mesh => ({
    ...mesh,
    primitives: mesh.primitives.map(primitive => ({
      material: primitive.material,
      attributes: {
        POSITION: moveAccessor(primitive.attributes.POSITION),
        NORMAL: moveAccessor(primitive.attributes.NORMAL),
      },
      indices: moveAccessor(primitive.indices),
    })),
  }));
  const materials = source.materials.map(({ name, doubleSided }) => {
    if (!palette[name]) throw new Error(`mapPalette.json has no colour for ${name}.`);
    return {
      name,
      doubleSided,
      pbrMetallicRoughness: {
        baseColorFactor: linearColor(palette[name]),
        metallicFactor: 0,
        roughnessFactor: 0.95,
      },
    };
  });
  const { asset, scene, scenes, nodes } = source;
  writeGlb('ftc-map-light.glb', { asset, scene, scenes, nodes, meshes, materials, accessors, bufferViews }, parts);
}

// --- Small PNG textures ---

function png(width, height, pixelAt) {
  const rows = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = pixelAt((x + 0.5) / width, (y + 0.5) / height);
      pixel.forEach((value, c) => rows.writeUInt8(Math.round(value * 255), y * (1 + width * 4) + 1 + x * 4 + c));
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const smoothstep = (from, to, value) => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

/**
 * Across: soft edges. Along: clear near the vehicle, bright further ahead and
 * a short fade at the tip. The first and last rows are fully transparent, and
 * the sampler repeats them, so nothing shows outside the lit stretch.
 */
const ribbonTexture = () =>
  png(32, 256, (across, along) => {
    const edges = smoothstep(0, 0.2, across) * smoothstep(1, 0.8, across);
    const length = smoothstep(0.01, 0.45, along) * smoothstep(0.99, 0.75, along);
    return [...rgb(BLUE), edges * length * 0.95];
  });

const shadowTexture = () =>
  png(64, 64, (u, v) => {
    const radius = Math.hypot(u - 0.5, v - 0.5) * 2;
    return [0.1, 0.1, 0.12, smoothstep(1, 0.25, radius) * 0.5];
  });

// --- Overlay shapes, in GLB axes: Y up, north is -Z ---

/** One thin line with dots, so the driving line can be checked by eye. */
function pathShape(points) {
  const shape = stripShape(points, PATH.width, PATH.lift);
  points.filter((_, i) => i % PATH.dotEvery === 0).forEach(([x, y, z]) => {
    const dot = discShape(PATH.dotSides);
    const first = shape.positions.length;
    shape.positions.push(...dot.positions.map(p => [x + p[0] * PATH.dotRadius, y + PATH.lift + 0.02, z + p[2] * PATH.dotRadius]));
    shape.normals.push(...dot.normals);
    shape.indices.push(...dot.indices.map(index => first + index));
  });
  return { positions: shape.positions, normals: shape.normals, indices: shape.indices };
}

/** A flat strip along a line. */
function stripShape(points, width, lift) {
  const shape = { positions: [], normals: [], uvs: [], indices: [] };
  let along = 0;
  points.forEach((point, i) => {
    const from = points[Math.max(i - 1, 0)];
    const to = points[Math.min(i + 1, points.length - 1)];
    const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const right = [-(to[2] - from[2]) / length, (to[0] - from[0]) / length];
    if (i > 0) along += Math.hypot(...point.map((value, axis) => value - points[i - 1][axis]));
    [-1, 1].forEach(side => {
      const reach = (side * width) / 2;
      shape.positions.push([point[0] + right[0] * reach, point[1] + lift, point[2] + right[1] * reach]);
      shape.normals.push([0, 1, 0]);
      // V is the distance in metres. The app scales it to the lit stretch.
      shape.uvs.push([(side + 1) / 2, along]);
    });
    if (i > 0) {
      const k = i * 2;
      shape.indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  });
  return shape;
}

/** A flat disc with its centre at the origin. */
function discShape(sides = 48) {
  const rim = Array.from({ length: sides }, (_, i) => (i / sides) * Math.PI * 2);
  return {
    positions: [[0, 0, 0], ...rim.map(angle => [Math.cos(angle), 0, Math.sin(angle)])],
    normals: Array(sides + 1).fill([0, 1, 0]),
    indices: rim.flatMap((_, i) => [0, ((i + 1) % sides) + 1, i + 1]),
  };
}

function ringShape() {
  const SEGMENTS = 64;
  const shape = { positions: [], normals: [], indices: [] };
  for (let i = 0; i <= SEGMENTS; i++) {
    const angle = (i / SEGMENTS) * Math.PI * 2;
    [0.93, 1].forEach(radius => {
      shape.positions.push([Math.cos(angle) * radius, 0, Math.sin(angle) * radius]);
      shape.normals.push([0, 1, 0]);
    });
    if (i > 0) {
      const k = i * 2;
      shape.indices.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  return shape;
}

/** A surface of revolution from [radius, height] pairs. */
function lathe(profile) {
  const SIDES = 20;
  const shape = { positions: [], normals: [], indices: [] };
  profile.forEach(([radius, height, normalOut, normalUp]) => {
    for (let i = 0; i <= SIDES; i++) {
      const angle = (i / SIDES) * Math.PI * 2;
      shape.positions.push([Math.cos(angle) * radius, height, Math.sin(angle) * radius]);
      shape.normals.push([Math.cos(angle) * normalOut, normalUp, Math.sin(angle) * normalOut]);
    }
  });
  for (let row = 0; row < profile.length - 1; row++) {
    for (let i = 0; i < SIDES; i++) {
      const a = row * (SIDES + 1) + i;
      const b = a + SIDES + 1;
      shape.indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return shape;
}

function pinShape() {
  const HEAD = { radius: 0.42, height: 2.9 };
  const STEPS = 12;
  const head = Array.from({ length: STEPS + 1 }, (_, i) => {
    const angle = -Math.PI / 2 + (i / STEPS) * Math.PI;
    return [Math.cos(angle) * HEAD.radius, HEAD.height + Math.sin(angle) * HEAD.radius, Math.cos(angle), Math.sin(angle)];
  });
  const pole = [[0.45, 0, 0, 1], [0.45, 0.06, 0.7, 0.7], [0.06, 0.08, 0.7, 0.7], [0.06, HEAD.height - 0.3, 1, 0]];
  return lathe([...pole, ...head]);
}

const shadowShape = () => ({
  positions: [[-0.5, 0, -0.5], [0.5, 0, -0.5], [-0.5, 0, 0.5], [0.5, 0, 0.5]],
  normals: Array(4).fill([0, 1, 0]),
  uvs: [[0, 0], [1, 0], [0, 1], [1, 1]],
  indices: [0, 2, 1, 1, 2, 3],
});

/** A large flat square; the app gives it the colour of the map style. */
const groundShape = () => {
  const HALF_SIZE_METERS = 4000;
  const { positions, normals, indices } = shadowShape();
  return { positions: positions.map(p => p.map(v => v * 2 * HALF_SIZE_METERS)), normals, indices };
};

function buildOverlays() {
  const parts = [];
  const bufferViews = [];
  const accessors = [];
  let offset = 0;
  const addBytes = (bytes, target) => {
    const part = padTo4(bytes, 0);
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, ...(target && { target }) });
    parts.push(part);
    offset += part.length;
    return bufferViews.length - 1;
  };
  const addVectors = (vectors, type) => {
    const bounds = pick => vectors[0].map((_, axis) => pick(...vectors.map(v => Math.fround(v[axis]))));
    accessors.push({
      bufferView: addBytes(Buffer.from(new Float32Array(vectors.flat()).buffer), 34962),
      componentType: 5126,
      count: vectors.length,
      type,
      min: bounds(Math.min),
      max: bounds(Math.max),
    });
    return accessors.length - 1;
  };
  const addIndices = indices => {
    accessors.push({
      bufferView: addBytes(Buffer.from(new Uint16Array(indices).buffer), 34963),
      componentType: 5123,
      count: indices.length,
      type: 'SCALAR',
    });
    return accessors.length - 1;
  };
  const shapes = {
    Ring: ringShape(),
    Pin: pinShape(),
    Shadow: shadowShape(),
    Disc: discShape(),
    EndPin: pinShape(),
    Ground: groundShape(),
    ...Object.fromEntries(Object.entries(BAKED_ROUTES).flatMap(([id, { points, pickupIndex }]) => {
      const trip = points.slice(pickupIndex);
      return [
        [`Ribbon-${id}`, stripShape(points, RIBBON_WIDTH_METERS, RIBBON_LIFT_METERS)],
        [`RouteOutline-${id}`, stripShape(trip, ROUTE_LINE.outline, ROUTE_LINE.lift)],
        [`RouteLine-${id}`, stripShape(trip, ROUTE_LINE.width, ROUTE_LINE.lift + 0.5)],
        [`Path-${id}`, pathShape(points)],
      ];
    })),
  };
  const unlit = (name, pbr) => ({
    name,
    alphaMode: 'BLEND',
    doubleSided: true,
    extensions: { KHR_materials_unlit: {} },
    pbrMetallicRoughness: { metallicFactor: 0, ...pbr },
  });
  const lit = (name, colour) => ({
    name,
    doubleSided: true,
    pbrMetallicRoughness: { baseColorFactor: linearColor(colour), metallicFactor: 0, roughnessFactor: 0.6 },
  });
  const opaque = (name, colour) => ({ ...unlit(name, { baseColorFactor: linearColor(colour) }), alphaMode: 'OPAQUE' });
  const materials = [
    unlit('Ring', { baseColorFactor: linearColor(LIME) }),
    lit('Pin', LIME),
    unlit('Shadow', { baseColorTexture: { index: 1 } }),
    unlit('Disc', { baseColorFactor: linearColor(LIME, 0.3) }),
    lit('EndPin', NEAR_BLACK),
    { ...lit('Ground', '#ffffff'), pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 } },
    ...Object.keys(BAKED_ROUTES).flatMap(id => [
      unlit(`Ribbon-${id}`, { baseColorTexture: { index: 0 } }),
      opaque(`RouteOutline-${id}`, NEAR_BLACK),
      opaque(`RouteLine-${id}`, LIME),
      opaque(`Path-${id}`, PATH.colour),
    ]),
  ];
  const meshes = Object.entries(shapes).map(([name, shape]) => ({
    name,
    primitives: [{
      material: materials.findIndex(material => material.name === name),
      attributes: {
        POSITION: addVectors(shape.positions, 'VEC3'),
        NORMAL: addVectors(shape.normals, 'VEC3'),
        ...(shape.uvs && { TEXCOORD_0: addVectors(shape.uvs, 'VEC2') }),
      },
      indices: addIndices(shape.indices),
    }],
  }));
  const images = [ribbonTexture(), shadowTexture()].map(bytes => ({ mimeType: 'image/png', bufferView: addBytes(bytes) }));
  const CLAMP = 33071;
  const LINEAR = 9729;
  writeGlb('ride-overlays.glb', {
    asset: { version: '2.0', generator: 'buildRideAssets.mjs' },
    extensionsUsed: ['KHR_materials_unlit'],
    scene: 0,
    scenes: [{ nodes: meshes.map((_, i) => i) }],
    nodes: meshes.map(({ name }, mesh) => ({ name, mesh })),
    meshes,
    materials,
    samplers: [{ magFilter: LINEAR, minFilter: LINEAR, wrapS: CLAMP, wrapT: CLAMP }],
    textures: images.map((_, source) => ({ source, sampler: 0 })),
    images,
    accessors,
    bufferViews,
  }, parts);
}

console.log('app-assets');
buildLightMap();
buildOverlays();
