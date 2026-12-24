// hud.js — everything drawn over the world: title and quest card, compass,
// clock, stamina, collection counters, interaction prompt, dialogue,
// discovery toasts, chapter banners and the festival finale.

import { currentQuest, questTarget, questProgressText, questDistance } from './quests.js';
import { LANDMARKS } from './landmarks.js';
import { drawMinimap, drawQuestDiamond } from './minimap.js';
import { worldToScreen } from './camera.js';

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(20,32,42,${alpha || 0.88})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      line = word; lines++;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y + lines * lineHeight); lines++; }
  return lines;
}

export function drawHud(ctx, state, w, h) {
  // Title + quest card, top-left.
  const quest = currentQuest(state);
  const target = questTarget(state);
  const dist = questDistance(state);
  panel(ctx, 18, 16, 430, 164);
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('ARUNA VALE', 38, 54);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#cfe3ee';
  ctx.fillText('the Lantern Road · an open-world tale', 38, 76);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(quest.title, 38, 106);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#e8f0f4';
  wrapText(ctx, quest.text, 38, 128, 392, 20);
  const progress = questProgressText(state);
  if (progress || (target && dist !== null)) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94d';
    const bits = [];
    if (progress) bits.push(progress);
    if (target && dist !== null) bits.push(`◆ ${target.label} · ${dist} m`);
    ctx.fillText(bits.join('   '), 38, 170);
  }

  drawCompass(ctx, state, w);
  drawClock(ctx, state, w);
  drawMinimap(ctx, state, w - 252, 16, 234);

  // Bottom-left: controls, always readable.
  panel(ctx, 18, h - 96, 492, 80, 0.85);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText('WASD move · Shift sprint · E interact / ride / sail', 36, h - 62);
  ctx.fillStyle = '#cfe3ee';
  ctx.fillText('M map · click walk-to · right-click pin · wheel zoom · N sound', 36, h - 36);

  // Bottom-right: stamina, speed, collections.
  panel(ctx, w - 348, h - 96, 330, 80, 0.85);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9bd';
  const modeLabel = state.mode === 'cart' ? 'Lantern Cart' : state.mode === 'boat' ? 'Sailboat' : 'On foot';
  ctx.fillText(`${modeLabel} · ${Math.round(state.player.speedNow / 10)} km/h`, w - 330, h - 64);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(w - 330, h - 54, 200, 12, 6); ctx.fill();
  ctx.fillStyle = state.player.stamina > 0.25 ? '#8fce6e' : '#ff9e5e';
  ctx.beginPath(); ctx.roundRect(w - 330, h - 54, 200 * state.player.stamina, 12, 6); ctx.fill();
  ctx.fillStyle = '#cfe3ee';
  ctx.fillText('stamina', w - 122, h - 43);
  ctx.fillStyle = '#b8ffc9';
  ctx.fillText(`✦ glowseeds ${state.seeds}/24`, w - 330, h - 24);
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'right';
  ctx.fillText(`⚑ viewpoints ${state.viewpoints}/6`, w - 34, h - 24);
  ctx.textAlign = 'left';

  drawQuestMarker(ctx, state, w, h);
  if (state.prompt) drawPrompt(ctx, state.prompt, w, h);
  if (state.toast && state.time < state.toast.until) drawToast(ctx, state.toast, w, h);
  if (state.banner && state.time < state.banner.until) drawBanner(ctx, state.banner, w, h);
  if (state.dialogue) drawDialogue(ctx, state, w, h);
  if (state.finale) drawFinale(ctx, state, w, h);
}

function drawCompass(ctx, state, w) {
  const cx = w / 2, y = 20, width = 360;
  panel(ctx, cx - width / 2, y, width, 44, 0.88);
  const heading = state.player.dirAngle;
  const dirs = [['E', 0], ['SE', Math.PI / 4], ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4],
    ['W', Math.PI], ['NW', -3 * Math.PI / 4], ['N', -Math.PI / 2], ['NE', -Math.PI / 4]];
  ctx.textAlign = 'center';
  for (const [label, angle] of dirs) {
    let rel = angle - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.15) continue;
    const x = cx + rel * 150;
    ctx.font = label.length === 1 ? 'bold 21px Georgia, serif' : 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = label === 'N' ? '#ff9e7a' : '#e8f0f4';
    ctx.fillText(label, x, y + 29);
  }
  // Quest bearing tick on the compass.
  const target = questTarget(state);
  if (target) {
    const bearing = Math.atan2(target.y - state.player.y, target.x - state.player.x);
    let rel = bearing - heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const x = cx + Math.max(-1.15, Math.min(1.15, rel)) * 150;
    drawQuestDiamond(ctx, x, y + 22, state.time, 9);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(cx - 7, y + 44); ctx.lineTo(cx + 7, y + 44); ctx.lineTo(cx, y + 34); ctx.closePath(); ctx.fill();
}

function drawClock(ctx, state, w) {
  const x = w - 252, y = 16 + 234 * 0.75 + 10;
  panel(ctx, x, y, 234, 42, 0.85);
  const hours = Math.floor(state.clock * 24);
  const mins = Math.floor((state.clock * 24 - hours) * 60);
  const phase = state.clock < 0.27 ? 'dawn' : state.clock < 0.45 ? 'morning'
    : state.clock < 0.58 ? 'midday' : state.clock < 0.74 ? 'afternoon'
    : state.clock < 0.82 ? 'dusk' : 'night';
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9bd';
  const icon = phase === 'night' ? '☾' : phase === 'dusk' || phase === 'dawn' ? '◐' : '☀';
  ctx.fillText(`${icon} ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')} · ${phase}`, x + 16, y + 27);
  ctx.fillStyle = '#cfe3ee';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(state.distanceTravelled)} m`, x + 218, y + 27);
}

// The quest diamond floats over its target in the world, or clamps to the
// screen edge with its distance when the target is far away.
function drawQuestMarker(ctx, state, w, h) {
  const target = questTarget(state);
  if (!target) return;
  const s = worldToScreen(state.camera, target.x, target.y, w, h);
  const dist = questDistance(state);
  const onScreen = s.x > 70 && s.x < w - 70 && s.y > 90 && s.y < h - 120;
  if (onScreen) {
    const bob = Math.sin(state.time * 3.2) * 6;
    drawQuestDiamond(ctx, s.x, s.y - 96 + bob, state.time, 17);
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    const label = `${target.label} · ${dist} m`;
    const tw = ctx.measureText(label).width + 20;
    const lx = Math.max(tw / 2 + 8, Math.min(w - tw / 2 - 8, s.x));
    let ly = s.y - 72 + bob;
    const toastUp = state.toast && state.time < state.toast.until;
    if (ly < 76 || (toastUp && ly < 212 && Math.abs(lx - w / 2) < 300)) ly = s.y + 20;
    ly = Math.max(76, Math.min(h - 196, ly));
    ctx.fillStyle = 'rgba(24,36,44,0.88)';
    ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly, tw, 27, 8); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(label, lx, ly + 19);
  } else {
    const cx = w / 2, cy = h / 2;
    const angle = Math.atan2(s.y - cy, s.x - cx);
    const ex = cx + Math.cos(angle) * (w / 2 - 86);
    const ey = cy + Math.sin(angle) * (h / 2 - 96);
    drawQuestDiamond(ctx, ex, ey, state.time, 16);
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,36,44,0.82)';
    const label = `${target.label} · ${dist} m`;
    const tw = ctx.measureText(label).width + 20;
    const lx = Math.max(tw / 2 + 8, Math.min(w - tw / 2 - 8, ex));
    const ly = Math.max(76, Math.min(h - 196, ey + 22));
    ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly, tw, 27, 8); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(label, lx, ly + 19);
  }
}

function drawPrompt(ctx, prompt, w, h) {
  ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(prompt).width + 44;
  panel(ctx, w / 2 - tw / 2, h - 168, tw, 46, 0.85);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(prompt, w / 2, h - 138);
}
function drawToast(ctx, toast, w, h) {
  const remain = toast.until - performance.now() / 1000;
  ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(toast.text).width + 56;
  panel(ctx, w / 2 - tw / 2, 128, tw, 52, 0.85);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(toast.text, w / 2, 162);
  if (toast.sub) {
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#e8f0f4';
    ctx.fillText(toast.sub, w / 2, 196);
  }
}
function drawBanner(ctx, banner, w, h) {
  const age = banner.until - performance.now() / 1000;
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px Georgia, serif';
  const tw = Math.max(ctx.measureText(banner.title).width, 420) + 90;
  panel(ctx, w / 2 - tw / 2, h * 0.3, tw, 118, 0.88);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(banner.title, w / 2, h * 0.3 + 54);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#e8f0f4';
  wrapText(ctx, banner.text, w / 2, h * 0.3 + 86, tw - 70, 23);
}
function drawDialogue(ctx, state, w, h) {
  const d = state.dialogue;
  panel(ctx, w / 2 - 380, h - 262, 760, 132, 0.92);
  ctx.textAlign = 'left';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${d.npc.name} · ${d.npc.role}`, w / 2 - 344, h - 222);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  wrapText(ctx, `“${d.npc.lines[d.line]}”`, w / 2 - 344, h - 190, 688, 26);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#9fc4d8';
  ctx.fillText(d.line < d.npc.lines.length - 1 ? 'E · next' : 'E · close', w / 2 - 344, h - 146);
}
function drawFinale(ctx, state, w, h) {
  panel(ctx, w / 2 - 360, h * 0.22, 720, 190, 0.9);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('✦ The Lantern Festival ✦', w / 2, h * 0.22 + 66);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Every beacon burns, the bell has sung, and the whole vale', w / 2, h * 0.22 + 106);
  ctx.fillText('can see its way home along the Lantern Road.', w / 2, h * 0.22 + 134);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#b8ffc9';
  ctx.fillText(`Glowseeds ${state.seeds}/24 · Viewpoints ${state.viewpoints}/6 · ${Math.round(state.distanceTravelled)} m travelled — keep exploring!`, w / 2, h * 0.22 + 168);
}

// A soft name card when you first arrive somewhere new.
export function nearestLandmarkName(state) {
  let best = null, bestD = 340;
  for (const l of LANDMARKS) {
    const d = Math.hypot(l.x - state.player.x, l.y - state.player.y);
    if (d < bestD) { bestD = d; best = l; }
  }
  return best;
}
