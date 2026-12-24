// landmarks.js — the named places of Aruna Vale and everything placed in it:
// villages, houses, forests, beacons, viewpoints, glowseeds and road signs.
// Placement is seeded and checked against the terrain, so nothing stands in
// the sea or on a cliff, and the vale is identical on every visit.

import { WORLD_W, WORLD_H, elevationAt, biomeAt, distToRoad, seededRandom } from './world-map.js';

export const LANDMARKS = [
  { id: 'village', name: 'Tanjung Pelita', kind: 'village', x: 980, y: 2020, blurb: 'Lantern-makers’ village, heart of the vale' },
  { id: 'market', name: 'Pelita Market', kind: 'market', x: 1180, y: 1900, blurb: 'Starfruit, sailcloth and hot ginger tea' },
  { id: 'harbour', name: 'Sinar Harbour', kind: 'harbour', x: 720, y: 2280, blurb: 'Fishing boats and the lake ferry' },
  { id: 'lighthouse', name: 'Sinar Lighthouse', kind: 'lighthouse', x: 540, y: 2420, blurb: 'Its lamp guides every boat home' },
  { id: 'windmill', name: 'Kincir Windmill', kind: 'windmill', x: 1500, y: 1460, blurb: 'Grinds the vale’s rice since grandmother’s day' },
  { id: 'shrine', name: 'Pine Shrine', kind: 'shrine', x: 920, y: 920, blurb: 'A quiet clearing of old pines and starfruit' },
  { id: 'bridge', name: 'Stone Bridge', kind: 'bridge', x: 2120, y: 1720, blurb: 'Nine arches over the Aruna River' },
  { id: 'waterfall', name: 'Tirai Falls', kind: 'waterfall', x: 1850, y: 700, blurb: 'The river’s white curtain' },
  { id: 'lakevillage', name: 'Danau Village', kind: 'village', x: 2720, y: 1960, blurb: 'Stilt houses on Mirror Lake' },
  { id: 'observatory', name: 'Bintang Observatory', kind: 'observatory', x: 3050, y: 640, blurb: 'Where the vale reads the stars' },
  { id: 'tower', name: 'Old Watchtower', kind: 'tower', x: 3360, y: 1380, blurb: 'A ruin older than the Lantern Road' },
];
export function landmarkById(id) { return LANDMARKS.find((l) => l.id === id); }

// Three beacons ring the vale; lighting all three is the heart of the quest.
export const BEACONS = [
  { id: 'beacon-west', name: 'West Beacon', x: 640, y: 1180, lit: false },
  { id: 'beacon-bridge', name: 'Bridge Beacon', x: 2330, y: 1490, lit: false },
  { id: 'beacon-east', name: 'East Beacon', x: 3340, y: 1780, lit: false },
];
export const VIEWPOINTS = [
  { name: 'Windmill View', x: 1560, y: 1380, found: false },
  { name: 'Falls View', x: 1780, y: 780, found: false },
  { name: 'Summit View', x: 2980, y: 720, found: false },
  { name: 'Lighthouse View', x: 600, y: 2340, found: false },
  { name: 'Tower View', x: 3300, y: 1460, found: false },
  { name: 'Lake View', x: 2620, y: 1880, found: false },
];

const ROOFS = ['#b5523c', '#c96f3b', '#8a5a44', '#a03d33', '#d08a4a', '#7d4a5a'];
const WALLS = ['#f2e3c2', '#ecd9b8', '#e8cfa8', '#f6ecd4', '#dfc39c'];

function house(rand, x, y, w, label) {
  return {
    x, y, w, h: w * (0.72 + rand() * 0.2),
    roof: ROOFS[(rand() * ROOFS.length) | 0],
    wall: WALLS[(rand() * WALLS.length) | 0],
    flip: rand() < 0.5, label: label || '', chimney: rand() < 0.6,
    seed: rand() * 100,
  };
}

export function buildSettlements() {
  const rand = seededRandom(20261224);
  const houses = [];
  // Tanjung Pelita: two lanes of houses around the market green.
  const villageSpots = [
    [820, 1880], [900, 1840], [1010, 1830], [1120, 1840], [800, 2000], [860, 2130],
    [960, 2160], [1080, 2140], [1150, 2020], [760, 2130], [1030, 1960, 'Lantern Workshop'],
    [1180, 1900, 'Market Hall'], [920, 1930, 'Elder Mara’s House'], [1240, 1980],
  ];
  for (const [x, y, label] of villageSpots) houses.push(house(rand, x, y, 108 + rand() * 34, label));
  // Danau Village: stilt houses along the lake shore.
  const lakeSpots = [[2580, 1860], [2660, 1820], [2760, 1840], [2840, 1900], [2560, 1980], [2620, 2080], [2820, 2060, 'Ferry House']];
  for (const [x, y, label] of lakeSpots) houses.push(house(rand, x, y, 96 + rand() * 26, label));
  // Farms and lone cottages along the roads.
  const farmSpots = [[1700, 2220, 'Rice Farm'], [2050, 2380], [1420, 1720], [2380, 1760], [1200, 1300], [3150, 1650]];
  for (const [x, y, label] of farmSpots) houses.push(house(rand, x, y, 92 + rand() * 24, label));
  return houses;
}

export function buildForest(houses) {
  const rand = seededRandom(777001);
  const trees = [];
  let guard = 0;
  while (trees.length < 720 && guard++ < 30000) {
    const x = 120 + rand() * (WORLD_W - 240), y = 120 + rand() * (WORLD_H - 240);
    const biome = biomeAt(x, y);
    if (!['forest', 'pinewood', 'grass', 'meadow'].includes(biome)) continue;
    const density = biome === 'forest' || biome === 'pinewood' ? 0.92 : 0.34;
    if (rand() > density) continue;
    if (distToRoad(x, y) < 58) continue;
    if (LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < 120)) continue;
    if (BEACONS.some((b) => Math.hypot(x - b.x, y - b.y) < 175)) continue;
    if (houses.some((h) => Math.hypot(x - h.x, y - h.y) < 105)) continue;
    if (trees.some((t) => Math.abs(t.x - x) < 34 && Math.abs(t.y - y) < 34)) continue;
    trees.push({
      x, y, pine: biome === 'pinewood' || rand() < 0.3,
      size: 0.75 + rand() * 0.65, seed: rand() * 100,
      hue: rand(),
    });
  }
  // Starfruit trees glow in the pine shrine clearing — a quest gathers five.
  const starfruit = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    starfruit.push({ x: 920 + Math.cos(a) * (150 + (i % 3) * 55), y: 920 + Math.sin(a) * (130 + (i % 2) * 60), picked: false, seed: i * 13.7 });
  }
  return { trees, starfruit };
}

export function buildCollectibles() {
  const rand = seededRandom(424242);
  const seeds = [];
  let guard = 0;
  while (seeds.length < 24 && guard++ < 20000) {
    const x = 200 + rand() * (WORLD_W - 400), y = 200 + rand() * (WORLD_H - 400);
    const e = elevationAt(x, y);
    if (e < 0.2 || e > 0.72) continue;
    if (seeds.some((s) => Math.hypot(s.x - x, s.y - y) < 260)) continue;
    seeds.push({ x, y, taken: false, seed: rand() * 100 });
  }
  return seeds;
}

// Signposts at road junctions name the way onward, like a real trail.
export const SIGNS = [
  { x: 1010, y: 1970, lines: ['← Sinar Lighthouse', 'Windmill →'] },
  { x: 1530, y: 1520, lines: ['← Pine Shrine', 'Stone Bridge →'] },
  { x: 2020, y: 1590, lines: ['Danau Village →', '← Windmill'] },
  { x: 2750, y: 1900, lines: ['↑ Observatory', 'Old Watchtower →'] },
  { x: 950, y: 980, lines: ['Tirai Falls →', '↓ Tanjung Pelita'] },
  { x: 760, y: 2220, lines: ['Sinar Harbour', 'Tanjung Pelita →'] },
];

// Solid circles the walker and cart cannot pass through.
export function buildColliders(houses, trees) {
  const circles = [];
  for (const h of houses) circles.push({ x: h.x, y: h.y + 6, r: h.w * 0.42 });
  for (const t of trees) circles.push({ x: t.x, y: t.y, r: 13 * t.size });
  for (const l of LANDMARKS) {
    if (['lighthouse', 'windmill', 'observatory', 'tower'].includes(l.kind)) {
      circles.push({ x: l.x, y: l.y, r: 52 });
    }
  }
  for (const b of BEACONS) circles.push({ x: b.x, y: b.y, r: 34 });
  return circles;
}
