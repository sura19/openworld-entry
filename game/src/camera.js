// camera.js — a following camera with weight: it eases after the traveller,
// looks ahead in the direction of travel so landmarks pull you forward, and
// never shows beyond the sea-ringed edge of the vale.

import { WORLD_W, WORLD_H } from './world-map.js';

export function makeCamera() {
  return { x: 980, y: 2020, zoom: 1, shake: 0 };
}
export function updateCamera(cam, state, dt, viewW, viewH) {
  const p = state.player;
  const lookAhead = state.mode === 'cart' ? 0.85 : state.mode === 'boat' ? 0.7 : 0.42;
  const tx = p.x + p.vx * lookAhead, ty = p.y + p.vy * lookAhead - 30;
  const ease = 1 - Math.exp(-dt * 3.2);
  cam.x += (tx - cam.x) * ease;
  cam.y += (ty - cam.y) * ease;
  const targetZoom = state.mode === 'boat' ? 0.82 : state.mode === 'cart' ? 0.9 : 1;
  cam.zoom += ((state.userZoom || 1) * targetZoom - cam.zoom) * (1 - Math.exp(-dt * 2.4));
  const halfW = viewW / 2 / cam.zoom, halfH = viewH / 2 / cam.zoom;
  cam.x = clamp(cam.x, Math.min(halfW, WORLD_W / 2), Math.max(WORLD_W - halfW, WORLD_W / 2));
  cam.y = clamp(cam.y, Math.min(halfH, WORLD_H / 2), Math.max(WORLD_H - halfH, WORLD_H / 2));
  cam.shake = Math.max(0, cam.shake - dt * 2.2);
}
export function screenToWorld(cam, sx, sy, viewW, viewH) {
  return {
    x: cam.x + (sx - viewW / 2) / cam.zoom,
    y: cam.y + (sy - viewH / 2) / cam.zoom,
  };
}
export function worldToScreen(cam, wx, wy, viewW, viewH) {
  return {
    x: (wx - cam.x) * cam.zoom + viewW / 2,
    y: (wy - cam.y) * cam.zoom + viewH / 2,
  };
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
