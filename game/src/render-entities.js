// render-entities.js — everything that stands or walks in the vale, drawn
// with code: trees, houses, the lighthouse, windmill, shrine, observatory,
// market stalls, villagers, the traveller, cart, sailboat and animals.
// Drawables are y-sorted so nearer things overlap farther ones.

import { LANDMARKS, BEACONS, SIGNS, VIEWPOINTS } from './landmarks.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,40,30,0.28)';
  ctx.beginPath(); ctx.ellipse(x + rx * 0.35, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

// Label guard: world labels (name plates over houses, villagers, landmarks,
// vehicles) are only drawn when the whole plate fits inside the viewport,
// clear of the HUD panels, and clear of every plate already claimed this
// frame. A label that would be clipped by the screen edge, hidden under
// the compass/quest card/controls, or stacked on another label is skipped
// for that frame instead of being drawn half-covered. Landmark banners and
// the traveller's plate are claimed first (see main.js) so lesser labels
// yield to them; claiming the same key twice returns true so the owner of
// a pre-claimed plate still draws it.
let labelView = null;
let placedLabels = [];
let deferredLabels = [];
export function setLabelView(cam, w, h, opts) {
  labelView = { cam, w, h, toast: !!(opts && opts.toast), prompt: !!(opts && opts.prompt) };
  placedLabels = ((opts && opts.reserved) || []).map((r) => ({ key: null, ...r }));
  deferredLabels = [];
}
// Plates are claimed in draw order but painted after every entity, so a
// roof, tree or villager standing in front cannot cover half a label.
export function deferLabel(fn) { deferredLabels.push(fn); }
export function flushLabels() {
  const queue = deferredLabels;
  deferredLabels = [];
  for (const fn of queue) fn();
}
export function claimLabel(key, cx, topY, tw, th) {
  if (!labelView) return true;
  if (placedLabels.some((r) => r.key === key)) return true;
  const { cam, w, h } = labelView;
  const sx = (cx - cam.x) * cam.zoom + w / 2;
  const sy = (topY - cam.y) * cam.zoom + h / 2;
  const rect = { key, x: sx - (tw * cam.zoom) / 2, y: sy, w: tw * cam.zoom, h: (th || 26) * cam.zoom };
  if (rect.x < 6 || rect.y < 6 || rect.x + rect.w > w - 6 || rect.y + rect.h > h - 6) return false;
  const hud = [
    [14, 12, 438, 172], // quest card
    [w / 2 - 186, 16, 372, 52], // compass
    [w - 258, 12, 246, 252], // minimap + clock
    [14, h - 100, 500, 88], // controls
    [w - 352, h - 100, 338, 88], // stamina + collections
  ];
  if (labelView.prompt) hud.push([w / 2 - 250, h - 174, 500, 54]);
  if (labelView.toast) hud.push([w / 2 - 290, 120, 580, 86]);
  const hits = (r) => rect.x < r.x + r.w + 4 && rect.x + rect.w > r.x - 4
    && rect.y < r.y + r.h + 4 && rect.y + rect.h > r.y - 4;
  if (hud.some(([x, y, hw, hh]) => hits({ x, y, w: hw, h: hh }))) return false;
  if (placedLabels.some(hits)) return false;
  placedLabels.push(rect);
  return true;
}

export function drawTree(ctx, t, time) {
  const s = t.size, sway = Math.sin(time * 0.9 + t.seed) * 2.2;
  shadow(ctx, t.x, t.y + 4, 30 * s, 10 * s);
  ctx.fillStyle = '#6e4a2e';
  ctx.fillRect(t.x - 4 * s, t.y - 26 * s, 8 * s, 28 * s);
  if (t.pine) {
    const greens = ['#2e6e4a', '#358257', '#3f9663'];
    for (let i = 0; i < 3; i++) {
      const w = (52 - i * 12) * s, y = t.y - (26 + i * 30) * s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(t.x - w / 2 + sway * i * 0.4, y);
      ctx.lineTo(t.x + sway * (i + 1) * 0.4, y - 44 * s);
      ctx.lineTo(t.x + w / 2 + sway * i * 0.4, y);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const greens = ['#4d8f43', '#5da34e', '#74b85c', '#8fce6e'];
    const blobs = [[0, -62, 34], [-26, -46, 25], [26, -46, 25], [-12, -80, 24], [14, -82, 22]];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = greens[(i + ((t.hue * 4) | 0)) % 4];
      ctx.beginPath(); ctx.arc(t.x + dx * s + sway, t.y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,220,0.35)';
    ctx.beginPath(); ctx.arc(t.x - 14 * s + sway, t.y - 78 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawStarfruitTree(ctx, t, time) {
  drawTree(ctx, { x: t.x, y: t.y, pine: false, size: 1.05, seed: t.seed, hue: 0.3 }, time);
  if (t.picked) return;
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + t.seed;
    const x = t.x + Math.cos(a) * 30, y = t.y - 62 + Math.sin(a) * 22;
    glow(ctx, x, y, 26 + Math.sin(time * 3 + i) * 5, 'rgba(255,215,110,0.55)');
    ctx.fillStyle = '#ffd94d';
    ctx.save(); ctx.translate(x, y); ctx.rotate(time * 0.8 + i);
    ctx.beginPath();
    for (let p = 0; p < 5; p++) {
      const aa = (p / 5) * Math.PI * 2;
      ctx.lineTo(Math.cos(aa) * 8, Math.sin(aa) * 8);
      ctx.lineTo(Math.cos(aa + 0.63) * 3.6, Math.sin(aa + 0.63) * 3.6);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

export function drawHouse(ctx, h, time, dark, showLabel) {
  const w = h.w, hh = h.h;
  shadow(ctx, h.x, h.y + hh * 0.34, w * 0.58, 16);
  ctx.fillStyle = h.wall;
  ctx.fillRect(h.x - w / 2, h.y - hh * 0.42, w, hh * 0.76);
  ctx.strokeStyle = 'rgba(120,86,52,0.6)'; ctx.lineWidth = 3;
  ctx.strokeRect(h.x - w / 2, h.y - hh * 0.42, w, hh * 0.76);
  // Timber frame lines.
  ctx.strokeStyle = 'rgba(110,74,42,0.45)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(h.x - w / 2, h.y - hh * 0.05); ctx.lineTo(h.x + w / 2, h.y - hh * 0.05);
  ctx.moveTo(h.x - w / 6, h.y - hh * 0.42); ctx.lineTo(h.x - w / 6, h.y + hh * 0.34);
  ctx.moveTo(h.x + w / 6, h.y - hh * 0.42); ctx.lineTo(h.x + w / 6, h.y + hh * 0.34);
  ctx.stroke();
  // Roof with ridge and eaves.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - w * 0.62, h.y - hh * 0.4);
  ctx.lineTo(h.x, h.y - hh * 1.02);
  ctx.lineTo(h.x + w * 0.62, h.y - hh * 0.4);
  ctx.lineTo(h.x + w * 0.5, h.y - hh * 0.3);
  ctx.lineTo(h.x - w * 0.5, h.y - hh * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,30,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.moveTo(h.x - w * 0.6, h.y - hh * 0.42); ctx.lineTo(h.x, h.y - hh * 1.0); ctx.stroke();
  if (h.chimney) {
    ctx.fillStyle = '#9a8a7c';
    ctx.fillRect(h.x + w * 0.24, h.y - hh * 0.98, 14, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 3; i++) {
      const puff = ((time * 0.35 + h.seed + i * 0.33) % 1);
      ctx.beginPath();
      ctx.arc(h.x + w * 0.24 + 7 + puff * 16, h.y - hh * 0.98 - puff * 42, 6 + puff * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Door and glowing windows.
  ctx.fillStyle = '#6e4a2a';
  const doorX = h.flip ? h.x + w * 0.18 : h.x - w * 0.3;
  ctx.fillRect(doorX, h.y - hh * 0.02, 24, hh * 0.36);
  ctx.fillStyle = dark > 0.25 ? '#ffd98a' : '#7fb8c9';
  ctx.fillRect(h.x - w * 0.38, h.y - hh * 0.3, 22, 20);
  ctx.fillRect(h.x + w * 0.24, h.y - hh * 0.3, 22, 20);
  if (dark > 0.25) { glow(ctx, h.x - w * 0.27, h.y - hh * 0.2, 44, 'rgba(255,205,110,0.4)'); glow(ctx, h.x + w * 0.35, h.y - hh * 0.2, 44, 'rgba(255,205,110,0.4)'); }
  if (h.label && showLabel !== false) {
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(h.label).width + 18;
    if (!claimLabel(`house:${h.x},${h.y}`, h.x, h.y + hh * 0.4, tw, 26)) return;
    deferLabel(() => {
      ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(46,32,20,0.82)';
      ctx.beginPath(); ctx.roundRect(h.x - tw / 2, h.y + hh * 0.4, tw, 26, 7); ctx.fill();
      ctx.fillStyle = '#ffe9bd';
      ctx.fillText(h.label, h.x, h.y + hh * 0.4 + 18);
    });
  }
}

function drawLighthouse(ctx, l, time, dark) {
  shadow(ctx, l.x, l.y + 30, 62, 18);
  for (let i = 0; i < 5; i++) {
    const w = 58 - i * 5, y = l.y + 26 - i * 44;
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c2543a';
    ctx.beginPath();
    ctx.moveTo(l.x - w / 2, y); ctx.lineTo(l.x - w / 2 + 3, y - 44);
    ctx.lineTo(l.x + w / 2 - 3, y - 44); ctx.lineTo(l.x + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#33424f';
  ctx.fillRect(l.x - 26, l.y - 218, 52, 26);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(l.x, l.y - 205, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.beginPath(); ctx.moveTo(l.x - 32, l.y - 218); ctx.lineTo(l.x, l.y - 252); ctx.lineTo(l.x + 32, l.y - 218); ctx.closePath(); ctx.fill();
  // Rotating beam, strongest at dusk and night.
  const beam = 0.25 + dark * 0.75;
  const a = time * 0.55;
  for (const dir of [a, a + Math.PI]) {
    const grad = ctx.createLinearGradient(l.x, l.y - 205, l.x + Math.cos(dir) * 560, l.y - 205 + Math.sin(dir) * 560);
    grad.addColorStop(0, `rgba(255,230,150,${0.34 * beam})`);
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y - 205);
    ctx.lineTo(l.x + Math.cos(dir - 0.09) * 560, l.y - 205 + Math.sin(dir - 0.09) * 560);
    ctx.lineTo(l.x + Math.cos(dir + 0.09) * 560, l.y - 205 + Math.sin(dir + 0.09) * 560);
    ctx.closePath(); ctx.fill();
  }
  glow(ctx, l.x, l.y - 205, 90, 'rgba(255,220,130,0.5)');
}

function drawWindmill(ctx, l, time) {
  shadow(ctx, l.x, l.y + 34, 66, 18);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(l.x - 42, l.y + 30); ctx.lineTo(l.x - 26, l.y - 130);
  ctx.lineTo(l.x + 26, l.y - 130); ctx.lineTo(l.x + 42, l.y + 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,58,0.6)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#b5523c';
  ctx.beginPath(); ctx.moveTo(l.x - 36, l.y - 128); ctx.lineTo(l.x, l.y - 178); ctx.lineTo(l.x + 36, l.y - 128); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4a2a'; ctx.fillRect(l.x - 13, l.y - 16, 26, 46);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(l.x - 10, l.y - 96, 20, 20);
  // Four turning sails.
  ctx.save(); ctx.translate(l.x, l.y - 138); ctx.rotate(time * 0.5);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -118); ctx.stroke();
    ctx.fillStyle = 'rgba(250,244,224,0.92)';
    ctx.fillRect(3, -116, 34, 88);
    ctx.strokeStyle = 'rgba(122,90,56,0.7)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(3, -116, 34, 88);
  }
  ctx.restore();
  ctx.fillStyle = '#5a4230';
  ctx.beginPath(); ctx.arc(l.x, l.y - 138, 10, 0, Math.PI * 2); ctx.fill();
}

function drawObservatory(ctx, l, time, dark, bellRung) {
  shadow(ctx, l.x, l.y + 36, 84, 20);
  ctx.fillStyle = '#d9d2c2';
  ctx.fillRect(l.x - 58, l.y - 92, 116, 126);
  ctx.strokeStyle = 'rgba(100,90,70,0.6)'; ctx.lineWidth = 3;
  ctx.strokeRect(l.x - 58, l.y - 92, 116, 126);
  ctx.fillStyle = '#5a6e8a';
  ctx.beginPath(); ctx.arc(l.x, l.y - 92, 62, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#42546e'; ctx.stroke();
  // Telescope poking from the dome slit.
  ctx.save(); ctx.translate(l.x + 8, l.y - 128); ctx.rotate(-0.62);
  ctx.fillStyle = '#c9a44d'; ctx.fillRect(0, -9, 92, 18);
  ctx.fillStyle = '#8a6e2e'; ctx.fillRect(78, -12, 16, 24);
  ctx.restore();
  ctx.fillStyle = '#6e4a2a'; ctx.fillRect(l.x - 15, l.y - 34, 30, 68);
  ctx.fillStyle = dark > 0.25 ? '#ffd98a' : '#7fb8c9';
  ctx.fillRect(l.x - 44, l.y - 70, 22, 24); ctx.fillRect(l.x + 24, l.y - 70, 22, 24);
  // The festival bell in its little tower beside the dome.
  ctx.fillStyle = '#8a7a5e'; ctx.fillRect(l.x + 76, l.y - 96, 10, 130); ctx.fillRect(l.x + 118, l.y - 96, 10, 130);
  ctx.fillStyle = '#b5523c';
  ctx.beginPath(); ctx.moveTo(l.x + 66, l.y - 96); ctx.lineTo(l.x + 102, l.y - 132); ctx.lineTo(l.x + 138, l.y - 96); ctx.closePath(); ctx.fill();
  const swing = bellRung ? Math.sin(time * 4) * 0.22 : 0;
  ctx.save(); ctx.translate(l.x + 102, l.y - 96); ctx.rotate(swing);
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath();
  ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-24, 26, -26, 44);
  ctx.lineTo(26, 44); ctx.quadraticCurveTo(24, 26, 6, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8862e'; ctx.fillRect(-28, 42, 56, 8);
  ctx.restore();
  if (bellRung) glow(ctx, l.x + 102, l.y - 60, 110, 'rgba(255,215,110,0.45)');
}

function drawShrine(ctx, l, time) {
  shadow(ctx, l.x, l.y + 26, 78, 18);
  ctx.fillStyle = '#c9bda6';
  ctx.beginPath(); ctx.ellipse(l.x, l.y + 18, 86, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a03d33';
  ctx.fillRect(l.x - 58, l.y - 96, 13, 112); ctx.fillRect(l.x + 45, l.y - 96, 13, 112);
  ctx.beginPath();
  ctx.moveTo(l.x - 84, l.y - 104); ctx.quadraticCurveTo(l.x, l.y - 132, l.x + 84, l.y - 104);
  ctx.lineTo(l.x + 84, l.y - 88); ctx.quadraticCurveTo(l.x, l.y - 112, l.x - 84, l.y - 88);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(l.x - 62, l.y - 76, 124, 10);
  // Hanging prayer lanterns.
  for (let i = -2; i <= 2; i++) {
    const x = l.x + i * 30, y = l.y - 62 + Math.sin(time * 1.4 + i) * 3;
    glow(ctx, x, y, 34, 'rgba(255,190,100,0.5)');
    ctx.fillStyle = i % 2 ? '#ff9e5e' : '#ffd94d';
    ctx.beginPath(); ctx.ellipse(x, y, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#8a7a5e'; ctx.fillRect(l.x - 26, l.y - 22, 52, 34);
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(l.x, l.y - 30, 9, 0, Math.PI * 2); ctx.fill();
}

function drawMarket(ctx, l, time) {
  const stalls = [[-110, 30, '#c2543a'], [0, 55, '#3f7a8a'], [110, 30, '#d08a2e'], [-55, -35, '#7d4a8a'], [60, -35, '#5a8a3c']];
  for (const [dx, dy, color] of stalls) {
    const x = l.x + dx, y = l.y + dy;
    shadow(ctx, x, y + 26, 58, 13);
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(x - 46, y - 6, 92, 32);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f6ecd4' : color;
      ctx.beginPath();
      ctx.moveTo(x - 56 + i * 19, y - 34);
      ctx.lineTo(x - 46 + i * 19, y - 62);
      ctx.lineTo(x - 27 + i * 19, y - 62);
      ctx.lineTo(x - 37 + i * 19, y - 34);
      ctx.closePath(); ctx.fill();
    }
    const goods = ['#ffd94d', '#ff7a5e', '#8fce6e', '#ff9ecb'];
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = goods[(i + dx) % 4 < 0 ? 0 : (i + Math.abs(dx)) % 4];
      ctx.beginPath(); ctx.arc(x - 36 + i * 12, y + 2 + Math.sin(time * 2 + i) * 1.5, 6.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Bunting across the market green.
  ctx.strokeStyle = 'rgba(90,66,44,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(l.x - 150, l.y - 96); ctx.quadraticCurveTo(l.x, l.y - 52, l.x + 150, l.y - 96); ctx.stroke();
  const flags = ['#ff7a5e', '#ffd94d', '#5da34e', '#4d9ec9', '#ff9ecb'];
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const x = l.x - 150 + t * 300, y = l.y - 96 + Math.sin(t * Math.PI) * 40;
    ctx.fillStyle = flags[i % 5];
    ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 20); ctx.closePath(); ctx.fill();
  }
}

function drawHarbour(ctx, l, time) {
  // Wooden jetty into the water with moored fishing boats.
  ctx.fillStyle = '#8a6a44';
  ctx.save(); ctx.translate(l.x - 40, l.y + 60); ctx.rotate(0.5);
  ctx.fillRect(-16, 0, 32, 190);
  ctx.fillStyle = '#6e5436';
  for (let i = 0; i < 8; i++) ctx.fillRect(-16, i * 24, 32, 4);
  ctx.restore();
  const boats = [[-120, 130, '#3f7a8a'], [-30, 190, '#c2543a'], [70, 150, '#d08a2e']];
  for (const [dx, dy, color] of boats) {
    const x = l.x + dx, y = l.y + dy + Math.sin(time * 1.3 + dx) * 4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - 44, y); ctx.lineTo(x + 44, y); ctx.lineTo(x + 30, y + 22); ctx.lineTo(x - 30, y + 22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 58); ctx.stroke();
    ctx.fillStyle = 'rgba(250,244,224,0.95)';
    ctx.beginPath(); ctx.moveTo(x + 3, y - 56); ctx.lineTo(x + 3, y - 6); ctx.lineTo(x + 34, y - 6); ctx.closePath(); ctx.fill();
  }
  // Crates and barrels on the quay.
  ctx.fillStyle = '#a87e50';
  ctx.fillRect(l.x + 40, l.y + 18, 34, 34); ctx.fillRect(l.x + 80, l.y + 26, 28, 28);
  ctx.fillStyle = '#7a5a38';
  ctx.beginPath(); ctx.ellipse(l.x - 60, l.y + 30, 16, 20, 0, 0, Math.PI * 2); ctx.fill();
}

function drawTower(ctx, l) {
  shadow(ctx, l.x, l.y + 36, 70, 18);
  ctx.fillStyle = '#9a9184';
  ctx.beginPath();
  ctx.moveTo(l.x - 46, l.y + 32); ctx.lineTo(l.x - 38, l.y - 150);
  ctx.lineTo(l.x + 30, l.y - 168); ctx.lineTo(l.x + 46, l.y + 32);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,74,64,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(l.x - 44 + i * 2, l.y + 6 - i * 28); ctx.lineTo(l.x + 44 - i * 2, l.y + 2 - i * 28); ctx.stroke();
  }
  ctx.fillStyle = '#2e2a24';
  ctx.fillRect(l.x - 12, l.y - 120, 24, 38);
  ctx.fillRect(l.x - 14, l.y - 20, 28, 52);
  // Ivy and a tattered banner.
  ctx.fillStyle = 'rgba(74,140,78,0.8)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.arc(l.x - 36 + (i % 3) * 16, l.y - 30 - i * 13, 13, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#7d4a8a';
  ctx.beginPath();
  ctx.moveTo(l.x + 28, l.y - 166); ctx.lineTo(l.x + 78, l.y - 152); ctx.lineTo(l.x + 28, l.y - 128);
  ctx.closePath(); ctx.fill();
}

function drawWaterfall(ctx, l, time) {
  // Cliff face, falling white water, mist and a rainbow arc.
  ctx.fillStyle = '#8a8478';
  ctx.beginPath();
  ctx.moveTo(l.x - 130, l.y + 90); ctx.lineTo(l.x - 90, l.y - 120);
  ctx.lineTo(l.x + 90, l.y - 120); ctx.lineTo(l.x + 130, l.y + 90);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const x = l.x - 44 + i * 22;
    ctx.fillRect(x, l.y - 118, 13, 196);
  }
  ctx.strokeStyle = 'rgba(190,230,250,0.9)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = l.x - 50 + i * 17, off = (time * 190 + i * 43) % 190;
    ctx.beginPath(); ctx.moveTo(x, l.y - 118 + off); ctx.lineTo(x, l.y - 92 + off); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(l.x - 60 + i * 24, l.y + 86 + Math.sin(time * 2.4 + i) * 4, 30, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const bands = ['rgba(255,110,110,0.4)', 'rgba(255,190,80,0.4)', 'rgba(120,220,130,0.4)', 'rgba(110,170,255,0.4)'];
  bands.forEach((c, i) => {
    ctx.strokeStyle = c; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(l.x + 30, l.y + 92, 118 - i * 8, Math.PI * 1.05, Math.PI * 1.72); ctx.stroke();
  });
}

function drawBridgeArches(ctx, l) {
  ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(0.45); ctx.translate(-l.x, -l.y);
  ctx.fillStyle = '#a89c88';
  ctx.fillRect(l.x - 130, l.y - 16, 260, 20);
  ctx.strokeStyle = 'rgba(90,80,64,0.7)'; ctx.lineWidth = 3;
  ctx.strokeRect(l.x - 130, l.y - 16, 260, 20);
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = '#968a74';
    ctx.fillRect(l.x + i * 92 - 13, l.y + 4, 26, 46);
  }
  ctx.fillStyle = '#7a6e58';
  for (let i = 0; i < 9; i++) ctx.fillRect(l.x - 128 + i * 30, l.y - 34, 7, 20);
  ctx.fillRect(l.x - 132, l.y - 38, 264, 7);
  ctx.restore();
}

export function drawLandmark(ctx, l, state, showName) {
  const time = state.time, dark = state.darkness;
  if (l.kind === 'lighthouse') drawLighthouse(ctx, l, time, dark);
  else if (l.kind === 'windmill') drawWindmill(ctx, l, time);
  else if (l.kind === 'observatory') drawObservatory(ctx, l, time, dark, state.bellRung);
  else if (l.kind === 'shrine') drawShrine(ctx, l, time);
  else if (l.kind === 'market') drawMarket(ctx, l, time);
  else if (l.kind === 'harbour') drawHarbour(ctx, l, time);
  else if (l.kind === 'tower') drawTower(ctx, l);
  else if (l.kind === 'waterfall') drawWaterfall(ctx, l, time);
  else if (l.kind === 'bridge') drawBridgeArches(ctx, l);
  // Name banner over every landmark so screenshots read as a real place.
  if (!['village'].includes(l.kind) && showName !== false) {
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(l.name).width + 24;
    const y = l.y - (l.kind === 'lighthouse' ? 286 : l.kind === 'windmill' ? 286 : l.kind === 'observatory' ? 196 : 168);
    if (!claimLabel(`landmark:${l.name}`, l.x, y, tw, 30)) return;
    deferLabel(() => {
      ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(24,36,44,0.82)';
      ctx.beginPath(); ctx.roundRect(l.x - tw / 2, y, tw, 30, 9); ctx.fill();
      ctx.fillStyle = '#ffe9bd';
      ctx.fillText(l.name, l.x, y + 21);
    });
  }
}

export function drawBeacon(ctx, b, time, dark) {
  shadow(ctx, b.x, b.y + 20, 46, 13);
  ctx.fillStyle = '#8a7a5e';
  ctx.beginPath();
  ctx.moveTo(b.x - 30, b.y + 18); ctx.lineTo(b.x - 14, b.y - 78);
  ctx.lineTo(b.x + 14, b.y - 78); ctx.lineTo(b.x + 30, b.y + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4230';
  ctx.fillRect(b.x - 30, b.y - 96, 60, 20);
  if (b.lit) {
    const flicker = Math.sin(time * 9 + b.x) * 5;
    glow(ctx, b.x, b.y - 116, 130 + flicker * 2, 'rgba(255,170,70,0.55)');
    ctx.fillStyle = '#ff8a3c';
    ctx.beginPath();
    ctx.moveTo(b.x - 20, b.y - 96);
    ctx.quadraticCurveTo(b.x - 6, b.y - 140 - flicker, b.x, b.y - 158 - flicker);
    ctx.quadraticCurveTo(b.x + 10, b.y - 136, b.x + 20, b.y - 96);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(b.x - 10, b.y - 96);
    ctx.quadraticCurveTo(b.x, b.y - 128 - flicker, b.x + 10, b.y - 96);
    ctx.closePath(); ctx.fill();
    // Light column so a lit beacon is visible across the vale.
    const grad = ctx.createLinearGradient(b.x, b.y - 150, b.x, b.y - 520);
    grad.addColorStop(0, `rgba(255,190,90,${0.28 + dark * 0.3})`);
    grad.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(b.x - 13, b.y - 520, 26, 380);
  } else {
    ctx.fillStyle = '#4a3a28';
    ctx.beginPath(); ctx.ellipse(b.x, b.y - 98, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,36,44,0.75)';
  const label = b.lit ? `${b.name} · LIT` : b.name;
  const tw = ctx.measureText(label).width + 20;
  if (!claimLabel(`beacon:${b.id}`, b.x, b.y + 26, tw, 26)) return;
  deferLabel(() => {
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,36,44,0.8)';
    ctx.beginPath(); ctx.roundRect(b.x - tw / 2, b.y + 26, tw, 26, 8); ctx.fill();
    ctx.fillStyle = b.lit ? '#ffd98a' : '#e8e2d4';
    ctx.fillText(label, b.x, b.y + 44);
  });
}

export function drawSign(ctx, sign, showLabel) {
  ctx.fillStyle = '#6e4a2a';
  ctx.fillRect(sign.x - 4, sign.y - 52, 8, 56);
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  if (showLabel === false) return;
  const blockW = Math.max(...sign.lines.map((line) => ctx.measureText(line).width)) + 22;
  if (!claimLabel(`sign:${sign.x},${sign.y}`, sign.x, sign.y - 96, blockW, sign.lines.length * 30)) return;
  deferLabel(() => {
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    sign.lines.forEach((line, i) => {
      const tw = ctx.measureText(line).width + 22;
      ctx.fillStyle = '#8a6238';
      ctx.beginPath(); ctx.roundRect(sign.x - tw / 2, sign.y - 96 + i * 30, tw, 27, 5); ctx.fill();
      ctx.strokeStyle = '#5f4226'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff3d6';
      ctx.fillText(line, sign.x, sign.y - 78 + i * 30);
    });
  });
}

export function drawGlowseed(ctx, s, time) {
  if (s.taken) return;
  const bob = Math.sin(time * 2.6 + s.seed) * 5;
  glow(ctx, s.x, s.y - 22 + bob, 42, 'rgba(160,255,190,0.5)');
  ctx.fillStyle = '#b8ffc9';
  ctx.beginPath(); ctx.ellipse(s.x, s.y - 22 + bob, 7, 11, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5da34e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(s.x, s.y - 12 + bob); ctx.quadraticCurveTo(s.x + 4, s.y, s.x, s.y + 8); ctx.stroke();
}

export function drawViewpoint(ctx, v, time) {
  ctx.strokeStyle = v.found ? 'rgba(255,217,77,0.9)' : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([9, 8]);
  ctx.beginPath(); ctx.ellipse(v.x, v.y, 52, 20, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#6e4a2a'; ctx.fillRect(v.x - 3, v.y - 58, 6, 58);
  ctx.fillStyle = v.found ? '#ffd94d' : '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(v.x + 3, v.y - 58); ctx.lineTo(v.x + 40, v.y - 48 + Math.sin(time * 3) * 3); ctx.lineTo(v.x + 3, v.y - 38);
  ctx.closePath(); ctx.fill();
  if (v.found) {
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,36,44,0.75)';
    const tw = ctx.measureText(v.name).width + 18;
    if (!claimLabel(`viewpoint:${v.name}`, v.x, v.y + 24, tw, 25)) return;
    deferLabel(() => {
      ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(24,36,44,0.8)';
      ctx.beginPath(); ctx.roundRect(v.x - tw / 2, v.y + 24, tw, 25, 8); ctx.fill();
      ctx.fillStyle = '#ffe9bd'; ctx.fillText(v.name, v.x, v.y + 41);
    });
  }
}

// One little person, used for villagers and the traveller alike.
export function drawPerson(ctx, body, opts) {
  const { coat, skin, hat, face, walkPhase, moving, scale } = opts;
  const s = scale || 1;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 4 : Math.sin(walkPhase * 0.3) * 1;
  shadow(ctx, body.x, body.y + 4, 17 * s, 6 * s);
  const swing = moving ? Math.sin(walkPhase) * 11 : 0;
  ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(body.x - 5 * s, body.y - 20 * s);
  ctx.lineTo(body.x - 5 * s + swing * s, body.y + 2);
  ctx.moveTo(body.x + 5 * s, body.y - 20 * s);
  ctx.lineTo(body.x + 5 * s - swing * s, body.y + 2);
  ctx.stroke();
  // Coat with a belt and a satchel.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(body.x - 14 * s, body.y - 18 * s - bob);
  ctx.lineTo(body.x - 11 * s, body.y - 46 * s - bob);
  ctx.quadraticCurveTo(body.x, body.y - 54 * s - bob, body.x + 11 * s, body.y - 46 * s - bob);
  ctx.lineTo(body.x + 14 * s, body.y - 18 * s - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(body.x - 13 * s, body.y - 28 * s - bob, 26 * s, 5 * s);
  // Arms swinging opposite the legs.
  ctx.strokeStyle = coat; ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(body.x - 11 * s, body.y - 44 * s - bob);
  ctx.lineTo(body.x - 17 * s - swing * 0.7 * s, body.y - 24 * s - bob);
  ctx.moveTo(body.x + 11 * s, body.y - 44 * s - bob);
  ctx.lineTo(body.x + 17 * s + swing * 0.7 * s, body.y - 24 * s - bob);
  ctx.stroke();
  // Head, hair or hat, and a face that looks where it walks.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(body.x, body.y - 60 * s - bob, 12.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2018';
  ctx.beginPath(); ctx.arc(body.x + face * 4.5 * s, body.y - 59 * s - bob, 1.9 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(body.x + face * 10 * s, body.y - 59 * s - bob, 1.9 * s, 0, Math.PI * 2); ctx.fill();
  if (hat === 'straw') {
    ctx.fillStyle = '#e3c878';
    ctx.beginPath(); ctx.ellipse(body.x, body.y - 68 * s - bob, 21 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(body.x, body.y - 68 * s - bob, 11 * s, Math.PI, 0); ctx.fill();
  } else if (hat === 'scarf') {
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.arc(body.x, body.y - 63 * s - bob, 13.5 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(body.x - 14 * s, body.y - 64 * s - bob, 6 * s, 20 * s);
  } else if (hat === 'bun') {
    ctx.fillStyle = '#2e2018';
    ctx.beginPath(); ctx.arc(body.x, body.y - 66 * s - bob, 12 * s, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(body.x - face * 9 * s, body.y - 74 * s - bob, 6 * s, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#31597a';
    ctx.beginPath(); ctx.arc(body.x, body.y - 64 * s - bob, 13 * s, Math.PI, 0); ctx.fill();
    ctx.fillRect(body.x + (face > 0 ? 4 : -20) * s, body.y - 66 * s - bob, 16 * s, 4.5 * s);
  }
}

export function drawVillager(ctx, npc, time, showLabel) {
  drawPerson(ctx, npc, {
    coat: npc.coat, skin: npc.skin, hat: npc.hat, face: npc.face || 1,
    walkPhase: npc.walkPhase || time, moving: npc.moving, scale: 1,
  });
  if (showLabel === false) return;
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  const label = `${npc.name} · ${npc.role}`;
  const tw = ctx.measureText(label).width + 18;
  if (!claimLabel(`npc:${npc.name}`, npc.x, npc.y - 112, tw, 25)) return;
  deferLabel(() => {
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,36,44,0.8)';
    ctx.beginPath(); ctx.roundRect(npc.x - tw / 2, npc.y - 112, tw, 25, 8); ctx.fill();
    ctx.fillStyle = '#ffe9bd';
    ctx.fillText(label, npc.x, npc.y - 95);
  });
}

export function drawCart(ctx, cart, state, ridden) {
  const time = state.time;
  ctx.save(); ctx.translate(cart.x, cart.y); ctx.rotate(cart.angle);
  shadow(ctx, 0, 14, 62, 16);
  // Wheels with spokes, turning with speed.
  const spin = state.distanceTravelled * 2.4;
  for (const wy of [-30, 30]) {
    ctx.save(); ctx.translate(-6, wy);
    ctx.fillStyle = '#5a4230';
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      const a = spin + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke();
    }
    ctx.restore();
  }
  // Wooden bed, rails, crates and the namesake lanterns.
  ctx.fillStyle = '#9a6b42';
  ctx.beginPath(); ctx.roundRect(-52, -34, 104, 68, 10); ctx.fill();
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#b5523c'; ctx.fillRect(-44, -26, 34, 24);
  ctx.fillStyle = '#3f7a8a'; ctx.fillRect(-44, 4, 34, 24);
  ctx.fillStyle = '#d08a2e'; ctx.fillRect(-6, -24, 26, 48);
  ctx.strokeStyle = 'rgba(70,44,24,0.6)'; ctx.lineWidth = 2.5;
  ctx.strokeRect(-44, -26, 34, 24); ctx.strokeRect(-44, 4, 34, 24); ctx.strokeRect(-6, -24, 26, 48);
  for (const ly of [-40, 40]) {
    ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(48, ly * 0.7); ctx.lineTo(62, ly); ctx.stroke();
    glow(ctx, 66, ly, 52, 'rgba(255,205,110,0.55)');
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.ellipse(66, ly, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  if (ridden) {
    drawPerson(ctx, { x: cart.x - Math.cos(cart.angle) * 26, y: cart.y - Math.sin(cart.angle) * 26 - 16 },
      { coat: '#c2543a', skin: '#d9a06b', hat: 'straw', face: Math.cos(cart.angle) >= 0 ? 1 : -1, walkPhase: 0, moving: false, scale: 1.02 });
  }
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,36,44,0.72)';
  const label = ridden ? 'Lantern Cart · E to hop off' : 'Lantern Cart · E to ride';
  const tw = ctx.measureText(label).width + 18;
  if (!claimLabel('cart', cart.x, cart.y + 44, tw, 25)) return;
  deferLabel(() => {
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,36,44,0.8)';
    ctx.beginPath(); ctx.roundRect(cart.x - tw / 2, cart.y + 44, tw, 25, 8); ctx.fill();
    ctx.fillStyle = '#ffe9bd'; ctx.fillText(label, cart.x, cart.y + 61);
  });
}

export function drawBoat(ctx, boat, state, ridden) {
  const time = state.time;
  const bob = Math.sin(time * 1.7) * 3.5;
  ctx.save(); ctx.translate(boat.x, boat.y + bob); ctx.rotate(boat.angle);
  // Wake and hull.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(-58, 0, 46, 15, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8a5a38';
  ctx.beginPath();
  ctx.moveTo(-62, -24); ctx.quadraticCurveTo(30, -34, 78, 0);
  ctx.quadraticCurveTo(30, 34, -62, 24); ctx.quadraticCurveTo(-76, 0, -62, -24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5f3d22'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.moveTo(-52, -16); ctx.quadraticCurveTo(26, -24, 62, 0);
  ctx.quadraticCurveTo(26, 24, -52, 16); ctx.quadraticCurveTo(-62, 0, -52, -16);
  ctx.closePath(); ctx.fill();
  // Mast and a striped sail bellied by the wind.
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -118); ctx.stroke();
  const belly = 26 + Math.sin(time * 1.4) * 6;
  ctx.fillStyle = '#f6ecd4';
  ctx.beginPath();
  ctx.moveTo(10, -114); ctx.quadraticCurveTo(10 + belly, -62, 10, -12);
  ctx.lineTo(-44, -12); ctx.quadraticCurveTo(-20, -62, 10, -114);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c2543a';
  ctx.beginPath();
  ctx.moveTo(2, -92); ctx.quadraticCurveTo(24, -62, 2, -34);
  ctx.lineTo(-26, -34); ctx.quadraticCurveTo(-14, -62, 2, -92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(6, -118); ctx.lineTo(42, -108 + Math.sin(time * 5) * 3); ctx.lineTo(6, -98);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  if (ridden) {
    drawPerson(ctx, { x: boat.x - Math.cos(boat.angle) * 30, y: boat.y - Math.sin(boat.angle) * 30 - 14 + bob },
      { coat: '#c2543a', skin: '#d9a06b', hat: 'straw', face: Math.cos(boat.angle) >= 0 ? 1 : -1, walkPhase: 0, moving: false, scale: 1.02 });
  }
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,36,44,0.72)';
  const label = ridden ? 'Mirror Sailboat · E to step ashore' : 'Mirror Sailboat · E to sail';
  const tw = ctx.measureText(label).width + 18;
  if (!claimLabel('boat', boat.x, boat.y + 48, tw, 25)) return;
  deferLabel(() => {
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,36,44,0.8)';
    ctx.beginPath(); ctx.roundRect(boat.x - tw / 2, boat.y + 48, tw, 25, 8); ctx.fill();
    ctx.fillStyle = '#ffe9bd'; ctx.fillText(label, boat.x, boat.y + 65);
  });
}

export function drawSheep(ctx, s, time) {
  const graze = Math.sin(time * 0.8 + s.seed) > 0.2;
  shadow(ctx, s.x, s.y + 8, 26, 8);
  ctx.fillStyle = '#f4efe2';
  for (const [dx, dy, r] of [[-16, -14, 15], [0, -20, 18], [16, -14, 15], [0, -8, 17]]) {
    ctx.beginPath(); ctx.arc(s.x + dx, s.y + dy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#4a3a30';
  const headY = graze ? s.y + 2 : s.y - 18;
  ctx.beginPath(); ctx.ellipse(s.x + (s.face || 1) * 26, headY, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(s.x - 14, s.y - 2); ctx.lineTo(s.x - 14, s.y + 10);
  ctx.moveTo(s.x + 14, s.y - 2); ctx.lineTo(s.x + 14, s.y + 10);
  ctx.stroke();
}
export function drawDeer(ctx, d, time) {
  shadow(ctx, d.x, d.y + 12, 30, 9);
  ctx.fillStyle = '#b57e52';
  ctx.beginPath(); ctx.ellipse(d.x, d.y - 22, 30, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4e8d4';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(d.x - 16 + i * 8, d.y - 28 + (i % 2) * 7, 3.4, 0, Math.PI * 2); ctx.fill(); }
  const f = d.face || 1;
  ctx.strokeStyle = '#b57e52'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(d.x + f * 24, d.y - 30); ctx.lineTo(d.x + f * 38, d.y - 52); ctx.stroke();
  ctx.fillStyle = '#c98d64';
  ctx.beginPath(); ctx.ellipse(d.x + f * 44, d.y - 56, 12, 8, f * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(d.x + f * 40, d.y - 62); ctx.lineTo(d.x + f * 34, d.y - 84);
  ctx.moveTo(d.x + f * 36, d.y - 74); ctx.lineTo(d.x + f * 26, d.y - 80);
  ctx.moveTo(d.x + f * 46, d.y - 62); ctx.lineTo(d.x + f * 48, d.y - 86);
  ctx.stroke();
  ctx.strokeStyle = '#a9714b'; ctx.lineWidth = 5.5;
  const step = d.moving ? Math.sin(time * 9 + d.seed) * 8 : 0;
  ctx.beginPath();
  ctx.moveTo(d.x - 18, d.y - 10); ctx.lineTo(d.x - 18 + step, d.y + 14);
  ctx.moveTo(d.x + 18, d.y - 10); ctx.lineTo(d.x + 18 - step, d.y + 14);
  ctx.stroke();
}
export function drawBirds(ctx, birds, time) {
  ctx.strokeStyle = 'rgba(30,44,54,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const b of birds) {
    const flap = Math.sin(time * 9 + b.seed * 4) * 8;
    ctx.beginPath();
    ctx.moveTo(b.x - 15, b.y - flap);
    ctx.quadraticCurveTo(b.x - 5, b.y + 3, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 5, b.y + 3, b.x + 15, b.y - flap);
    ctx.stroke();
  }
}

// The pearl buoy glowing in the middle of Mirror Lake.
export function drawPearlBuoy(ctx, time, taken, showLabel) {
  const x = 2980, y = 2080 + Math.sin(time * 1.8) * 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y + 12, 40 + Math.sin(time * 2) * 6, 13, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c2543a';
  ctx.beginPath(); ctx.moveTo(x - 20, y + 10); ctx.lineTo(x, y - 26); ctx.lineTo(x + 20, y + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6ecd4'; ctx.fillRect(x - 13, y - 8, 26, 8);
  if (!taken) {
    glow(ctx, x, y - 44, 74, 'rgba(255,240,200,0.65)');
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath(); ctx.arc(x, y - 44 + Math.sin(time * 2.6) * 4, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,200,220,0.8)';
    ctx.beginPath(); ctx.arc(x - 4, y - 49 + Math.sin(time * 2.6) * 4, 5, 0, Math.PI * 2); ctx.fill();
  }
  if (showLabel === false) return;
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  const label = taken ? 'Pearl Buoy' : 'Pearl Buoy · sail close, press E';
  const tw = ctx.measureText(label).width + 18;
  if (!claimLabel('pearl-buoy', x, y + 26, tw, 25)) return;
  deferLabel(() => {
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,36,44,0.8)';
    ctx.beginPath(); ctx.roundRect(x - tw / 2, y + 26, tw, 25, 8); ctx.fill();
    ctx.fillStyle = '#ffe9bd'; ctx.fillText(label, x, y + 43);
  });
}

export { LANDMARKS, BEACONS, SIGNS, VIEWPOINTS };
