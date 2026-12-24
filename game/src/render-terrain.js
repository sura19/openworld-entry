// render-terrain.js — paints the vale once onto an offscreen canvas (sea,
// beaches, meadows, pinewood, rock, snow, rice fields, the Lantern Road and
// its bridges), then each frame adds living water, light and weather.

import { WORLD_W, WORLD_H, SEA_LEVEL, elevationAt, biomeAt, moistureAt, fbm, ROADS, RIVER, seededRandom } from './world-map.js';

const BIOME_COLORS = {
  'deep-sea': [26, 84, 118], 'shallows': [62, 150, 168], 'beach': [232, 211, 160],
  'meadow': [168, 196, 110], 'grass': [116, 176, 92], 'forest': [74, 140, 78],
  'pinewood': [52, 112, 76], 'rock': [140, 132, 124], 'snow': [240, 244, 248],
};
function shade(rgb, k) {
  return `rgb(${Math.min(255, rgb[0] * k) | 0},${Math.min(255, rgb[1] * k) | 0},${Math.min(255, rgb[2] * k) | 0})`;
}

function biomeFromElevation(e, x, y) {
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

export function paintTerrain() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W; canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');
  const cell = 8;
  const cols = Math.ceil(WORLD_W / cell), rows = Math.ceil(WORLD_H / cell);
  const grid = new Float32Array((cols + 1) * (rows + 1));
  for (let gy = 0; gy <= rows; gy++) {
    for (let gx = 0; gx <= cols; gx++) {
      grid[gy * (cols + 1) + gx] = elevationAt(gx * cell + cell / 2, gy * cell + cell / 2);
    }
  }
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const x = gx * cell, y = gy * cell;
      const e = grid[gy * (cols + 1) + gx];
      const biome = biomeFromElevation(e, x + cell / 2, y + cell / 2);
      let base = BIOME_COLORS[biome];
      if (e < SEA_LEVEL) {
        const depth = Math.max(0, Math.min(1, (SEA_LEVEL - e) / 0.22));
        const deep = BIOME_COLORS['deep-sea'], shallow = BIOME_COLORS['shallows'];
        base = shallow.map((v, i) => v + (deep[i] - v) * depth);
      }
      // Slope shading gives hills and cliffs their readable relief.
      const slope = grid[gy * (cols + 1) + gx + 3] - e;
      const dither = 0.94 + fbm(x / 90, y / 90) * 0.12;
      const k = dither + Math.max(-0.22, Math.min(0.22, -slope * 1.6));
      ctx.fillStyle = shade(base, k);
      ctx.fillRect(x, y, cell + 1, cell + 1);
      if (biome === 'beach' && fbm(x / 60 + 5, y / 60) > 0.62) {
        ctx.fillStyle = 'rgba(255,250,230,0.5)';
        ctx.fillRect(x, y + cell - 3, cell, 3);
      }
    }
  }
  paintRiceFields(ctx);
  paintMeadowFlowers(ctx);
  paintRoads(ctx);
  paintShoreFoam(ctx);
  return canvas;
}

function paintRiceFields(ctx) {
  const rand = seededRandom(1357);
  const fields = [[1620, 2280], [1820, 2400], [1980, 2240], [1500, 2400], [2200, 2380]];
  for (const [fx, fy] of fields) {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const x = fx + col * 118, y = fy + row * 74;
        if (elevationAt(x + 50, y + 30) < SEA_LEVEL + 0.03) continue;
        const wet = rand() < 0.45;
        ctx.fillStyle = wet ? '#7fb8a4' : (rand() < 0.5 ? '#b7d977' : '#9ccb62');
        ctx.beginPath();
        ctx.roundRect(x, y, 108, 64, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(90,120,60,0.55)';
        ctx.lineWidth = 3; ctx.stroke();
        if (wet) {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          for (let i = 0; i < 4; i++) ctx.fillRect(x + 12 + rand() * 80, y + 10 + rand() * 44, 16, 2);
        }
      }
    }
  }
}

function paintMeadowFlowers(ctx) {
  const rand = seededRandom(2468);
  const petals = ['#ffffff', '#ffd94d', '#ff9ecb', '#c9a7ff'];
  for (let i = 0; i < 2600; i++) {
    const x = rand() * WORLD_W, y = rand() * WORLD_H;
    const biome = biomeAt(x, y);
    if (biome !== 'meadow' && biome !== 'grass') continue;
    ctx.fillStyle = petals[(rand() * petals.length) | 0];
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  // Grass tufts for texture at walking scale.
  ctx.strokeStyle = 'rgba(46,96,44,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3200; i++) {
    const x = rand() * WORLD_W, y = rand() * WORLD_H;
    const biome = biomeAt(x, y);
    if (!['grass', 'meadow', 'forest'].includes(biome)) continue;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 8);
    ctx.moveTo(x + 4, y); ctx.lineTo(x + 7, y - 9);
    ctx.stroke();
  }
}

function strokeRoad(ctx, road, width, style, dash) {
  ctx.strokeStyle = style; ctx.lineWidth = width;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []);
  ctx.beginPath();
  road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
}
function paintRoads(ctx) {
  for (const road of ROADS) {
    strokeRoad(ctx, road, 52, 'rgba(120,90,58,0.85)');
    strokeRoad(ctx, road, 42, '#d9b77c');
    strokeRoad(ctx, road, 34, '#e6c98f');
    strokeRoad(ctx, road, 4, 'rgba(255,244,214,0.75)', [26, 30]);
  }
  // Where the road crosses water it becomes a plank bridge with rails.
  const rand = seededRandom(99);
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 26);
      for (let s = 0; s <= steps; s++) {
        const x = ax + (bx - ax) * (s / steps), y = ay + (by - ay) * (s / steps);
        if (elevationAt(x, y) >= SEA_LEVEL) continue;
        const angle = Math.atan2(by - ay, bx - ax);
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
        ctx.fillStyle = rand() < 0.5 ? '#9a6b42' : '#8a5f38';
        ctx.fillRect(-14, -30, 28, 60);
        ctx.fillStyle = '#6e4a2a';
        ctx.fillRect(-14, -34, 28, 6); ctx.fillRect(-14, 28, 28, 6);
        ctx.restore();
      }
    }
  }
  // Lantern posts line the road — the reason it is called the Lantern Road.
  ctx.fillStyle = '#5a4230';
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      for (let d = 90; d < len; d += 190) {
        const x = ax + (bx - ax) * (d / len), y = ay + (by - ay) * (d / len);
        if (elevationAt(x, y) < SEA_LEVEL) continue;
        const side = ((d / 190) | 0) % 2 ? 1 : -1;
        const px = x + (-(by - ay) / len) * 40 * side, py = y + ((bx - ax) / len) * 40 * side;
        ctx.fillRect(px - 3, py - 34, 6, 34);
        ctx.fillStyle = '#ffd98a';
        ctx.beginPath(); ctx.arc(px, py - 40, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#5a4230';
      }
    }
  }
}

function paintShoreFoam(ctx) {
  const rand = seededRandom(5150);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 900; i++) {
    const x = rand() * WORLD_W, y = rand() * WORLD_H;
    const e = elevationAt(x, y);
    if (e < SEA_LEVEL - 0.03 || e > SEA_LEVEL + 0.015) continue;
    ctx.beginPath();
    ctx.arc(x, y, 9 + rand() * 16, rand() * 3, rand() * 3 + 2.2);
    ctx.stroke();
  }
}

// Animated water: drifting sparkle and river flow lines in the visible view.
export function drawLivingWater(ctx, state, view) {
  const t = state.time;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2.4;
  const rand = seededRandom(808);
  for (let i = 0; i < 240; i++) {
    const x = view.x + rand() * view.w, y = view.y + rand() * view.h;
    if (elevationAt(x, y) >= SEA_LEVEL) continue;
    const wob = Math.sin(t * 1.6 + i * 1.7) * 7;
    ctx.beginPath();
    ctx.moveTo(x + wob, y);
    ctx.lineTo(x + wob + 22 + (i % 5) * 5, y);
    ctx.stroke();
  }
  // River current chevrons flowing toward the lake.
  ctx.strokeStyle = 'rgba(220,245,255,0.65)';
  ctx.lineWidth = 3;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    for (let d = (t * 60 + i * 70) % 120; d < len; d += 120) {
      const x = ax + (bx - ax) * (d / len), y = ay + (by - ay) * (d / len);
      if (x < view.x - 60 || y < view.y - 60 || x > view.x + view.w + 60 || y > view.y + view.h + 60) continue;
      const a = Math.atan2(by - ay, bx - ax);
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a - 0.6) * 16, y - Math.sin(a - 0.6) * 16);
      ctx.lineTo(x, y);
      ctx.lineTo(x - Math.cos(a + 0.6) * 16, y - Math.sin(a + 0.6) * 16);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Daylight 0..1 from the clock; dawn and dusk paint the vale gold.
export function daylightAt(clock) {
  const sun = Math.sin((clock - 0.25) * Math.PI * 2);
  return Math.max(0, Math.min(1, sun * 1.5 + 0.55));
}
export function drawDaylight(ctx, state, w, h) {
  const clock = state.clock;
  const sun = Math.sin((clock - 0.25) * Math.PI * 2);
  if (sun < 0.25) {
    const night = Math.min(0.52, (0.25 - sun) * 0.75);
    ctx.fillStyle = `rgba(16,24,58,${night})`;
    ctx.fillRect(0, 0, w, h);
  }
  const golden = Math.max(0, 1 - Math.abs(sun - 0.12) * 4.2);
  if (golden > 0.02) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, `rgba(255,150,70,${golden * 0.2})`);
    grad.addColorStop(1, `rgba(255,90,90,${golden * 0.1})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.75);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(10,18,28,0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}
