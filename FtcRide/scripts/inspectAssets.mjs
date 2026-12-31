// Reports the facts Stage 1 needs about the source assets. Read-only.
// Usage: node scripts/inspectAssets.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROAD_NAME, bounds, buildSurfaceIndex, hitsAt, loadGlb } from './glb.mjs';

const assetPath = name =>
  fileURLToPath(new URL(`../source-assets/${name}`, import.meta.url));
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
[map, loadGlb('suzuki_alto.glb'), loadGlb('honda_cg125_with_rider.glb')].forEach(reportModel);
reportRoute(map, 'route.json');
