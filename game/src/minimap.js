// minimap.js — the always-on minimap and the full parchment map (M) that
// matches the world: same island, same Lantern Road, every landmark named,
// the quest marker, your pin, and the beacons as they wake.

import { WORLD_W, WORLD_H, ROADS, RIVER } from './world-map.js';
import { LANDMARKS, BEACONS, VIEWPOINTS } from './landmarks.js';
import { questTarget } from './quests.js';

let mapBase = null;
export function buildMapBase(terrain) {
  mapBase = document.createElement('canvas');
  mapBase.width = 960; mapBase.height = 720;
  const ctx = mapBase.getContext('2d');
  ctx.drawImage(terrain, 0, 0, 960, 720);
  ctx.fillStyle = 'rgba(246,236,212,0.18)';
  ctx.fillRect(0, 0, 960, 720);
}
function sx(x, w) { return (x / WORLD_W) * w; }
function sy(y, h) { return (y / WORLD_H) * h; }

function drawRoadsOnMap(ctx, w, h, width) {
  ctx.strokeStyle = '#8a6238'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.lineWidth = width;
    ctx.beginPath();
    road.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x, w), sy(y, h)) : ctx.moveTo(sx(x, w), sy(y, h))));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(90,170,210,0.9)';
  ctx.lineWidth = width * 0.9;
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x, w), sy(y, h)) : ctx.moveTo(sx(x, w), sy(y, h))));
  ctx.stroke();
}

export function drawMinimap(ctx, state, x, y, size) {
  const w = size, h = size * 0.75;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.clip();
  if (mapBase) ctx.drawImage(mapBase, x, y, w, h);
  ctx.translate(x, y);
  drawRoadsOnMap(ctx, w, h, 2.4);
  for (const l of LANDMARKS) {
    ctx.fillStyle = '#fff3d6';
    ctx.strokeStyle = '#5f4226'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx(l.x, w), sy(l.y, h), 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  for (const b of BEACONS) {
    ctx.fillStyle = b.lit ? '#ffb84d' : '#6e6252';
    ctx.beginPath(); ctx.arc(sx(b.x, w), sy(b.y, h), 4.4, 0, Math.PI * 2); ctx.fill();
  }
  const target = questTarget(state);
  if (target) drawQuestDiamond(ctx, sx(target.x, w), sy(target.y, h), state.time, 8);
  if (state.input.pin) {
    ctx.fillStyle = '#ff5e7a';
    ctx.beginPath(); ctx.arc(sx(state.input.pin.x, w), sy(state.input.pin.y, h), 5, 0, Math.PI * 2); ctx.fill();
  }
  // Player arrow.
  const px = sx(state.player.x, w), py = sy(state.player.y, h);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.dirAngle);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#22303c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -6); ctx.lineTo(-4, 0); ctx.lineTo(-7, 6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,233,189,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  const caption = 'ARUNA VALE';
  const captionW = ctx.measureText(caption).width + 18;
  ctx.fillStyle = 'rgba(24,36,44,0.82)';
  ctx.beginPath(); ctx.roundRect(x + 8, y + h - 30, captionW, 23, 7); ctx.fill();
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText(caption, x + 17, y + h - 14);
}

export function drawQuestDiamond(ctx, x, y, time, r) {
  const pulse = r + Math.sin(time * 4) * 2;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffd94d'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.4;
  ctx.fillRect(-pulse / 1.4, -pulse / 1.4, pulse * 1.42, pulse * 1.42);
  ctx.strokeRect(-pulse / 1.4, -pulse / 1.4, pulse * 1.42, pulse * 1.42);
  ctx.restore();
  ctx.fillStyle = '#5a3a00';
  ctx.font = `bold ${r + 4}px system-ui, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('!', x, y + r * 0.55);
}

export function drawFullMap(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(14,24,34,0.96)';
  ctx.fillRect(0, 0, w, h);
  const mw = Math.min(w - 90, (h - 210) * (4 / 3)), mh = mw * 0.75;
  const mx = (w - mw) / 2, my = (h - mh) / 2 + 26;
  ctx.fillStyle = '#f2e3c2';
  ctx.beginPath(); ctx.roundRect(mx - 16, my - 16, mw + 32, mh + 32, 18); ctx.fill();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 4; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.clip();
  if (mapBase) ctx.drawImage(mapBase, mx, my, mw, mh);
  ctx.translate(mx, my);
  drawRoadsOnMap(ctx, mw, mh, 4.5);
  // Dotted route from the traveller to the quest target.
  const target = questTarget(state);
  if (target) {
    ctx.strokeStyle = 'rgba(194,84,58,0.9)'; ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]); ctx.lineDashOffset = -state.time * 40;
    ctx.beginPath();
    ctx.moveTo(sx(state.player.x, mw), sy(state.player.y, mh));
    ctx.lineTo(sx(target.x, mw), sy(target.y, mh));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const v of VIEWPOINTS) {
    if (!v.found) continue;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(sx(v.x, mw), sy(v.y, mh), 5, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of BEACONS) {
    const bx = sx(b.x, mw), by = sy(b.y, mh);
    ctx.fillStyle = b.lit ? '#ffb84d' : '#8a7a5e';
    ctx.beginPath();
    ctx.moveTo(bx, by - 13); ctx.lineTo(bx + 9, by + 8); ctx.lineTo(bx - 9, by + 8);
    ctx.closePath(); ctx.fill();
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#3a2c1c';
    const [dx, dy] = b.id === 'beacon-bridge' ? [92, -16] : b.id === 'beacon-east' ? [34, 27] : [0, 27];
    ctx.fillText(b.lit ? `${b.name} ✓` : b.name, bx + dx, by + dy);
  }
  for (const l of LANDMARKS) {
    const lx = sx(l.x, mw), ly = sy(l.y, mh);
    ctx.fillStyle = '#fff8ec'; ctx.strokeStyle = '#5f4226'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(lx, ly, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c2543a';
    ctx.beginPath(); ctx.arc(lx, ly, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(l.name).width + 16;
    const plateOffsets = {
      'Pelita Market': [24, -54], 'Tanjung Pelita': [0, 14],
      'Sinar Harbour': [-18, -66], 'Sinar Lighthouse': [6, 12],
    };
    const [odx, ody] = plateOffsets[l.name] || [0, -38];
    ctx.fillStyle = 'rgba(246,236,212,0.92)';
    ctx.beginPath(); ctx.roundRect(lx + odx - tw / 2, ly + ody, tw, 27, 8); ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    ctx.fillText(l.name, lx + odx, ly + ody + 20);
  }
  if (target) drawQuestDiamond(ctx, sx(target.x, mw), sy(target.y, mh), state.time, 15);
  if (state.input.pin) {
    ctx.fillStyle = '#ff5e7a';
    ctx.beginPath(); ctx.arc(sx(state.input.pin.x, mw), sy(state.input.pin.y, mh), 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#8a1f38'; ctx.fillText('your pin', sx(state.input.pin.x, mw), sy(state.input.pin.y, mh) - 14);
  }
  const px = sx(state.player.x, mw), py = sy(state.player.y, mh);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.dirAngle);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#22303c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-12, -10); ctx.lineTo(-7, 0); ctx.lineTo(-12, 10); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillStyle = '#22303c'; ctx.fillText('YOU', px - 24, py - 14);
  ctx.restore();
  // Title and legend.
  ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText('Map of Aruna Vale — the Lantern Road', w / 2, my - 34);
  ctx.font = 'bold 18px system-ui, sans-serif';
  const legend = target
    ? `◆ quest: ${target.label}   ·   ▲ beacon   ·   ● landmark   ·   M or Esc to close`
    : '▲ beacon   ·   ● landmark   ·   M or Esc to close';
  const legendW = ctx.measureText(legend).width + 44;
  const legendY = my + mh + 28;
  ctx.fillStyle = 'rgba(20,32,42,0.88)';
  ctx.beginPath(); ctx.roundRect(w / 2 - legendW / 2, legendY, legendW, 38, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#e8e2d4';
  ctx.fillText(legend, w / 2, legendY + 26);
  // Compass rose.
  const cx = mx + 56, cy = my + 62;
  ctx.fillStyle = 'rgba(246,236,212,0.92)';
  ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c2543a';
  ctx.beginPath(); ctx.moveTo(cx, cy - 34); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx - 9, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5f4226';
  ctx.beginPath(); ctx.moveTo(cx, cy + 34); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx - 9, cy); ctx.closePath(); ctx.fill();
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('N', cx, cy - 44);
}
