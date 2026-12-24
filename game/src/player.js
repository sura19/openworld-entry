// player.js — the traveller: walking with weight and stamina, riding the
// lantern cart (fast on the road, slow on grass), and sailing the lake boat
// (water only). One body, three ways to cross the vale.

import { WORLD_W, WORLD_H, elevationAt, SEA_LEVEL, onRoad, slopeAt } from './world-map.js';
import { moveAxis } from './input.js';

export function makePlayer() {
  return {
    x: 980, y: 2080, vx: 0, vy: 0, face: 1, dirAngle: Math.PI / 2,
    walkPhase: 0, stamina: 1, speedNow: 0, coat: '#c2543a',
  };
}
export function makeVehicles() {
  return {
    cart: { kind: 'cart', x: 1060, y: 2100, angle: -0.4, name: 'Lantern Cart' },
    boat: { kind: 'boat', x: 2900, y: 1990, angle: 2.6, name: 'Mirror Sailboat' },
  };
}

function blocked(state, x, y, mode) {
  if (x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60) return true;
  const e = elevationAt(x, y);
  if (mode === 'boat') return e > SEA_LEVEL + 0.015;
  if (e < SEA_LEVEL + 0.005) return true;              // no wading into the sea
  if (slopeAt(x, y) > 0.34) return true;               // cliffs need the road
  for (const c of state.colliders) {
    if (Math.abs(c.x - x) < c.r + 14 && Math.abs(c.y - y) < c.r + 14
      && Math.hypot(c.x - x, c.y - y) < c.r + 12) return true;
  }
  return false;
}

export function updatePlayer(state, dt) {
  const p = state.player, input = state.input;
  const axis = moveAxis(input);
  let tx = axis.x, ty = axis.y;
  // Click-to-walk: steer toward the clicked point until any key is pressed.
  if (!tx && !ty && input.walkTarget) {
    const dx = input.walkTarget.x - p.x, dy = input.walkTarget.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 18) input.walkTarget = null;
    else { tx = dx / d; ty = dy / d; }
  } else if (tx || ty) input.walkTarget = null;

  const sprinting = (input.keys.has('shift')) && state.mode === 'foot' && p.stamina > 0.02 && (tx || ty);
  let topSpeed = 235;
  if (state.mode === 'foot') topSpeed = sprinting ? 385 : 235;
  if (state.mode === 'cart') topSpeed = onRoad(p.x, p.y) ? 560 : 300;
  if (state.mode === 'boat') topSpeed = 430;
  const e = elevationAt(p.x, p.y);
  if (state.mode === 'foot' && e > 0.55) topSpeed *= 0.72;      // uphill effort
  if (state.mode === 'foot' && onRoad(p.x, p.y)) topSpeed *= 1.12;

  // Acceleration with weight: the traveller leans into motion, never teleports.
  const accel = state.mode === 'boat' ? 1.6 : state.mode === 'cart' ? 2.2 : 7;
  p.vx += (tx * topSpeed - p.vx) * Math.min(1, dt * accel);
  p.vy += (ty * topSpeed - p.vy) * Math.min(1, dt * accel);
  if (!tx && !ty) { p.vx *= Math.exp(-dt * 6); p.vy *= Math.exp(-dt * 6); }

  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  if (!blocked(state, nx, p.y, state.mode)) p.x = nx; else p.vx *= 0.25;
  if (!blocked(state, p.x, ny, state.mode)) p.y = ny; else p.vy *= 0.25;

  p.speedNow = Math.hypot(p.vx, p.vy);
  if (p.speedNow > 24) {
    p.dirAngle = Math.atan2(p.vy, p.vx);
    if (Math.abs(p.vx) > 12) p.face = p.vx >= 0 ? 1 : -1;
    p.walkPhase += dt * (4 + p.speedNow / 34);
  }
  if (sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.24);
  else p.stamina = Math.min(1, p.stamina + dt * 0.16);

  // The ridden vehicle travels with its rider; the parked one stays put.
  const vehicle = state.vehicles[state.mode];
  if (vehicle) {
    vehicle.x = p.x; vehicle.y = p.y;
    if (p.speedNow > 30) vehicle.angle = p.dirAngle;
  }
  state.distanceTravelled += p.speedNow * dt / 6;
}

export function nearestVehicle(state, range) {
  if (state.mode !== 'foot') return null;
  for (const v of Object.values(state.vehicles)) {
    if (Math.hypot(v.x - state.player.x, v.y - state.player.y) < range) return v;
  }
  return null;
}
export function boardOrLeave(state) {
  if (state.mode !== 'foot') {
    // Step off onto the nearest dry, gentle ground beside the vehicle.
    const p = state.player;
    for (let r = 46; r < 150; r += 22) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
        const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
        if (!blocked(state, x, y, 'foot')) {
          const left = state.mode;
          p.x = x; p.y = y; p.vx = 0; p.vy = 0;
          state.mode = 'foot';
          return `You hop off the ${left === 'cart' ? 'lantern cart' : 'sailboat'}.`;
        }
      }
    }
    return 'No dry shore here — sail closer to land first.';
  }
  const v = nearestVehicle(state, 96);
  if (!v) return null;
  state.mode = v.kind;
  state.player.x = v.x; state.player.y = v.y;
  state.player.vx = 0; state.player.vy = 0;
  return v.kind === 'cart'
    ? 'You climb onto the lantern cart. Roads are fast!'
    : 'You cast off in the Mirror sailboat. WASD to sail.';
}
