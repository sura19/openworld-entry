// world-map.js — the vale itself: island elevation, biomes, the river, the lake,
// the Lantern Road network, and the ground queries every other system asks
// (is this water? is this steep? how far is the road?).

export const WORLD_W = 3840;
export const WORLD_H = 2880;
export const SEA_LEVEL = 0.16;

// Deterministic value noise so the vale is the same island on every visit.
function hashGrid(ix, iy) {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function smoothNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hashGrid(ix, iy), b = hashGrid(ix + 1, iy);
  const c = hashGrid(ix, iy + 1), d = hashGrid(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
export function fbm(x, y) {
  return smoothNoise(x, y) * 0.55 + smoothNoise(x * 2.13 + 7, y * 2.13 + 3) * 0.3
    + smoothNoise(x * 4.7 + 13, y * 4.7 + 9) * 0.15;
}
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

// Authored hills: the Observatory peak in the north-east, the windmill hill,
// the pine ridge in the north-west, gentle farmland in the south.
const HILLS = [
  { x: 3050, y: 620, r: 780, h: 0.62 }, { x: 2550, y: 420, r: 620, h: 0.4 },
  { x: 1500, y: 1480, r: 560, h: 0.3 }, { x: 880, y: 820, r: 700, h: 0.34 },
  { x: 3350, y: 1350, r: 560, h: 0.3 }, { x: 2050, y: 2350, r: 700, h: 0.16 },
  { x: 700, y: 1500, r: 520, h: 0.2 },
];
// Flat pads under settlements and landmarks so buildings sit on level ground.
export const PADS = [
  { x: 980, y: 2020, r: 430, h: 0.3 },   // Tanjung Pelita village + market
  { x: 540, y: 2420, r: 300, h: 0.26 },  // lighthouse point
  { x: 720, y: 2280, r: 260, h: 0.22 },  // harbour
  { x: 1500, y: 1460, r: 300, h: 0.52 }, // windmill hilltop
  { x: 920, y: 920, r: 320, h: 0.44 },   // pine shrine clearing
  { x: 2720, y: 1960, r: 380, h: 0.3 },  // lake village
  { x: 3050, y: 640, r: 340, h: 0.86 },  // observatory summit
  { x: 3360, y: 1380, r: 300, h: 0.5 },  // old tower ruins
  { x: 1850, y: 700, r: 300, h: 0.55 },  // waterfall basin rim
  { x: 2120, y: 1720, r: 260, h: 0.34 }, // stone bridge ends
];

// The river runs from the waterfall, under the stone bridge, into Mirror Lake,
// and out to the southern sea. The lake is a broad depression in the east.
export const RIVER = [
  [1850, 640], [1960, 920], [1900, 1240], [2060, 1520], [2120, 1720],
  [2280, 1980], [2480, 2160], [2620, 2400], [2560, 2720],
];
export const LAKE = { x: 2920, y: 2050, rx: 520, ry: 400 };

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t, cy = ay + dy * t;
  return { d: Math.hypot(px - cx, py - cy), t, cx, cy };
}
export function distToPolyline(px, py, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const r = distToSegment(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
    if (r.d < best) best = r.d;
  }
  return best;
}

export function elevationAt(x, y) {
  // Island falloff: the vale is ringed by sea on every side.
  const nx = (x - WORLD_W / 2) / (WORLD_W / 2), ny = (y - WORLD_H / 2) / (WORLD_H / 2);
  const rim = Math.max(0, 1 - Math.pow(Math.hypot(nx, ny * 1.08), 2.6));
  let e = 0.05 + rim * 0.34 + (fbm(x / 620, y / 620) - 0.5) * 0.34;
  for (const hill of HILLS) {
    const d = Math.hypot(x - hill.x, y - hill.y) / hill.r;
    if (d < 1) e += hill.h * (Math.cos(d * Math.PI) * 0.5 + 0.5);
  }
  // Mirror Lake basin.
  const ld = Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry);
  if (ld < 1.25) e -= 0.42 * Math.max(0, 1 - ld / 1.25);
  // River channel carve.
  const rd = distToPolyline(x, y, RIVER);
  if (rd < 130) e -= 0.34 * Math.max(0, 1 - rd / 130);
  // Settlement pads flatten last so villages are always dry and level.
  for (const pad of PADS) {
    const d = Math.hypot(x - pad.x, y - pad.y);
    if (d < pad.r) {
      const k = Math.cos((d / pad.r) * Math.PI) * 0.5 + 0.5;
      e = e * (1 - k * 0.92) + pad.h * k * 0.92;
    }
  }
  return e;
}
export function moistureAt(x, y) { return fbm(x / 900 + 31, y / 900 + 17); }
export function isWaterAt(x, y) { return elevationAt(x, y) < SEA_LEVEL; }
export function slopeAt(x, y) {
  const s = 26;
  return Math.abs(elevationAt(x + s, y) - elevationAt(x - s, y))
    + Math.abs(elevationAt(x, y + s) - elevationAt(x, y - s));
}
export function biomeAt(x, y) {
  const e = elevationAt(x, y);
  if (e < SEA_LEVEL - 0.05) return 'deep-sea';
  if (e < SEA_LEVEL) return 'shallows';
  if (e < SEA_LEVEL + 0.035) return 'beach';
  if (e > 0.78) return 'snow';
  if (e > 0.6) return 'rock';
  const m = moistureAt(x, y);
  if (e > 0.42 && m > 0.42) return 'pinewood';
  if (m > 0.56) return 'forest';
  if (m < 0.4) return 'meadow';
  return 'grass';
}

// The Lantern Road: one signed route linking every landmark, so a traveller
// can always follow the lamps instead of bushwhacking.
export const ROADS = [
  [[720, 2280], [980, 2020], [1240, 1880], [1500, 1620], [1500, 1460]],           // harbour → village → windmill
  [[980, 2020], [760, 2240], [560, 2400]],                                          // village → lighthouse
  [[1500, 1460], [1300, 1180], [1050, 1000], [920, 920]],                           // windmill → pine shrine
  [[1500, 1460], [1780, 1560], [2120, 1720], [2400, 1860], [2720, 1960]],           // windmill → bridge → lake village
  [[2720, 1960], [2920, 1560], [3050, 1000], [3050, 660]],                          // lake village → observatory
  [[2720, 1960], [3060, 1720], [3360, 1400]],                                       // lake village → old tower
  [[920, 920], [1350, 760], [1850, 700], [2400, 620], [3050, 660]],                 // shrine → waterfall → observatory
  [[980, 2020], [1500, 2180], [2050, 2320], [2560, 2440], [2720, 2120]],            // south farm road → lake
];
export function distToRoad(x, y) {
  let best = Infinity;
  for (const road of ROADS) best = Math.min(best, distToPolyline(x, y, road));
  return best;
}
export function onRoad(x, y) { return distToRoad(x, y) < 34; }
