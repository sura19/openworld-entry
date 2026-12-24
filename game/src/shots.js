// shots.js — deterministic staging for the entry screenshots (?shot=cover,
// map, boat, beacons). Each scene is the real game, posed: same world, same
// systems, a chosen place, hour and chapter so the sheet shows the vale at
// its most complete. No shot mode, no change: normal play starts in the
// village at dawn with Chapter 1.

import { BEACONS, VIEWPOINTS } from './landmarks.js';

export function stageShot(state, name) {
  const p = state.player;
  if (name === 'cover') {
    // Morning in Tanjung Pelita: market, houses, Elder Mara, the cart, and
    // the Lantern Road running north to the windmill.
    state.clock = 0.34;
    state.userZoom = 0.82;
    p.x = 1120; p.y = 2210; p.dirAngle = -2.25; p.face = -1;
    state.vehicles.cart.x = 1040; state.vehicles.cart.y = 2245; state.vehicles.cart.angle = -0.65;
    state.questIndex = 1;
    state.seeds = 3; state.viewpoints = 1;
    VIEWPOINTS[3].found = true;
    state.banner = null;
  } else if (name === 'map') {
    state.clock = 0.42;
    p.x = 1500; p.y = 1560; p.dirAngle = 0.4;
    state.questIndex = 3;
    BEACONS[0].lit = true;
    state.seeds = 7; state.viewpoints = 2;
    VIEWPOINTS[0].found = true; VIEWPOINTS[3].found = true;
    state.mapOpen = true;
  } else if (name === 'boat') {
    // Midday sail on Mirror Lake toward the pearl buoy, Danau Village and
    // the observatory peak beyond.
    state.clock = 0.5;
    state.mode = 'boat';
    p.x = 2775; p.y = 2290; p.dirAngle = -0.72; p.vx = 210; p.vy = -190;
    state.vehicles.boat.x = p.x; state.vehicles.boat.y = p.y; state.vehicles.boat.angle = -0.72;
    state.input.walkTarget = { x: 3060, y: 2020 };
    state.questIndex = 4;
    BEACONS.forEach((b) => { b.lit = true; });
    state.seeds = 12; state.viewpoints = 3;
    state.toast = { text: 'Mirror Lake', sub: '', until: state.time + 999 };
  } else if (name === 'beacons') {
    // Dusk at the lit Bridge Beacon: stone bridge, river, road and the
    // quest diamond pulling onward — the vale at its most golden.
    state.clock = 0.76;
    state.userZoom = 0.92;
    p.x = 2245; p.y = 1405; p.dirAngle = 0.72; p.face = 1;
    state.vehicles.cart.x = 2055; state.vehicles.cart.y = 1615; state.vehicles.cart.angle = 0.45;
    state.questIndex = 3;
    BEACONS[0].lit = true; BEACONS[1].lit = true;
    state.seeds = 9; state.viewpoints = 2;
    state.distanceTravelled = 1840;
  }
  state.camera.x = p.x; state.camera.y = p.y - 30;
  state.shotMode = name;
}
