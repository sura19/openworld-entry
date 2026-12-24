// main.js — Aruna Vale: boot, the game loop, interactions and the frame.
// An open world in one vale: walk, ride the lantern cart, sail Mirror Lake,
// follow the Lantern Road through six quest chapters, light the beacons,
// gather glowseeds, find viewpoints, and ring the observatory bell.

import { WORLD_W, WORLD_H, elevationAt, SEA_LEVEL } from './world-map.js';
import { LANDMARKS, BEACONS, VIEWPOINTS, SIGNS, buildSettlements, buildForest, buildCollectibles, buildColliders } from './landmarks.js';
import { QUESTS, currentQuest, advanceQuest, questTarget, questDistance } from './quests.js';
import { VILLAGERS, makeAnimals, updateVillagers, updateAnimals, nearestVillager } from './npcs.js';
import { makeInput, wasPressed, endInputFrame } from './input.js';
import { makeCamera, updateCamera, screenToWorld, worldToScreen } from './camera.js';
import { makePlayer, makeVehicles, updatePlayer, nearestVehicle, boardOrLeave } from './player.js';
import { paintTerrain, drawLivingWater, drawDaylight, daylightAt } from './render-terrain.js';
import {
  drawTree, drawStarfruitTree, drawHouse, drawLandmark, drawBeacon, drawSign,
  drawGlowseed, drawViewpoint, drawPerson, drawVillager, drawCart, drawBoat,
  drawSheep, drawDeer, drawBirds, drawPearlBuoy, setLabelView, claimLabel, deferLabel, flushLabels,
} from './render-entities.js';
import { buildMapBase, drawFullMap } from './minimap.js';
import { drawHud, nearestLandmarkName } from './hud.js';
import { makeAudio, startAudio, playChime, playPickup, playBell, playSplash, updateAmbience, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const houses = buildSettlements();
const { trees, starfruitTrees } = (() => {
  const f = buildForest(houses);
  return { trees: f.trees, starfruitTrees: f.starfruit };
})();

const state = {
  time: 0, clock: 0.32, darkness: 0,
  player: makePlayer(), vehicles: makeVehicles(), mode: 'foot',
  camera: makeCamera(), input: makeInput(canvas), audio: makeAudio(),
  villagers: VILLAGERS.map((v) => ({ ...v, tx: v.x, ty: v.y, graze: Math.random() * 3, face: 1, walkPhase: 0 })),
  animals: makeAnimals(),
  houses, trees, starfruitTrees,
  glowseeds: buildCollectibles(),
  colliders: buildColliders(houses, trees),
  questIndex: 0, starfruit: 0, seeds: 0, viewpoints: 0,
  pearlTaken: false, bellRung: false, finale: false,
  mapOpen: false, dialogue: null, prompt: null, toast: null, banner: null,
  distanceTravelled: 0, userZoom: 1, visited: new Set(), fireworks: [],
  shotMode: null,
};

const terrain = paintTerrain();
buildMapBase(terrain);

const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(state, params.get('shot'));
statusEl.textContent = 'Aruna Vale. Chapter 1: ask Elder Mara in Tanjung Pelita for the lighthouse oil.';

function toast(text, sub, seconds) {
  state.toast = { text, sub: sub || '', until: state.time + (seconds || 4.5) };
}
function banner(title, text) {
  state.banner = { title, text, until: state.time + 6 };
}
function completeChapter(message) {
  playChime(state.audio);
  const next = advanceQuest(state);
  banner(next.title, message ? `${message} ${next.text}` : next.text);
  statusEl.textContent = `${next.title}. ${next.text}`;
}

// What pressing E would do right now — also the prompt the HUD shows.
function currentInteraction() {
  const p = state.player;
  const quest = currentQuest(state);
  if (state.dialogue) return { label: 'E · talk', act: advanceDialogue };
  const npc = nearestVillager(state, 92);
  if (npc && state.mode === 'foot') {
    return { label: `E · talk to ${npc.name}`, act: () => talkTo(npc) };
  }
  if (state.mode !== 'foot') {
    if (quest.id === 'pearl' && state.mode === 'boat' && !state.pearlTaken
      && Math.hypot(p.x - 2980, p.y - 2080) < 120) {
      return { label: 'E · dive for the Mirror Pearl', act: takePearl };
    }
    return { label: state.mode === 'cart' ? 'E · hop off the cart' : 'E · step ashore', act: () => toast(boardOrLeave(state) || '', '') };
  }
  const vehicle = nearestVehicle(state, 96);
  if (vehicle) return { label: `E · ${vehicle.kind === 'cart' ? 'ride the Lantern Cart' : 'sail the Mirror Sailboat'}`, act: () => toast(boardOrLeave(state) || '', '') };
  if (quest.id === 'lighthouse' && Math.hypot(p.x - 540, p.y - 2420) < 150) {
    return { label: 'E · fill the lighthouse lamp', act: fillLamp };
  }
  for (const tree of state.starfruitTrees) {
    if (!tree.picked && Math.hypot(p.x - tree.x, p.y - tree.y) < 84) {
      return { label: 'E · pick a glowing starfruit', act: () => pickStarfruit(tree) };
    }
  }
  for (const b of BEACONS) {
    if (!b.lit && Math.hypot(p.x - b.x, p.y - b.y) < 104) {
      return { label: `E · light the ${b.name}`, act: () => lightBeacon(b) };
    }
  }
  if (quest.id === 'bell' && Math.hypot(p.x - 3152, p.y - 640) < 150) {
    return { label: 'E · set the pearl and ring the bell', act: ringBell };
  }
  return null;
}

function talkTo(npc) {
  state.dialogue = { npc, line: 0 };
  if (npc.name === 'Elder Mara' && currentQuest(state).id === 'oil') {
    state.dialogue.onClose = () => completeChapter('Elder Mara presses the warm oil flask into your hands.');
  }
}
function advanceDialogue() {
  const d = state.dialogue;
  if (d.line < d.npc.lines.length - 1) { d.line++; return; }
  state.dialogue = null;
  if (d.onClose) d.onClose();
}
function fillLamp() {
  completeChapter('The lamp drinks the oil and blooms into light. Keeper Bimo waves from the rocks.');
}
function pickStarfruit(tree) {
  tree.picked = true;
  state.starfruit++;
  playPickup(state.audio);
  if (state.starfruit >= 5 && currentQuest(state).id === 'starfruit') {
    completeChapter('Five starfruit glow in your satchel like captured stars.');
  } else {
    toast(`Starfruit ${state.starfruit}/5`, 'The festival pies will shine this year.', 3);
  }
}
function lightBeacon(beacon) {
  beacon.lit = true;
  playChime(state.audio);
  const lit = BEACONS.filter((b) => b.lit).length;
  if (lit === 3 && currentQuest(state).id === 'beacons') {
    completeChapter('Three columns of fire stand over the vale. The road can be seen from the sea.');
  } else {
    toast(`${beacon.name} lit!`, `${lit} of 3 beacons wake over Aruna Vale.`, 4.5);
  }
}
function takePearl() {
  state.pearlTaken = true;
  playSplash(state.audio);
  completeChapter('The Mirror Pearl is cool and bright in your palm.');
}
function ringBell() {
  state.bellRung = true;
  state.finale = true;
  state.clock = Math.max(state.clock, 0.78);
  playBell(state.audio);
  completeChapter('The bell sings over the vale and the Lantern Festival begins!');
  for (let i = 0; i < 7; i++) launchFirework(i * 0.55);
}
function launchFirework(delay) {
  const colors = ['#ffd94d', '#ff7a5e', '#8fce6e', '#6ec9ff', '#ff9ecb'];
  const cx = state.player.x + (Math.random() - 0.5) * 900;
  const cy = state.player.y - 380 - Math.random() * 220;
  const parts = [];
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, sp = 90 + Math.random() * 150;
    parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.6 + Math.random() });
  }
  state.fireworks.push({ at: state.time + delay, color: colors[(Math.random() * colors.length) | 0], parts });
}

function updateDiscoveries() {
  const p = state.player;
  for (const seed of state.glowseeds) {
    if (!seed.taken && Math.hypot(p.x - seed.x, p.y - seed.y) < 46) {
      seed.taken = true; state.seeds++;
      playPickup(state.audio);
      toast(`Glowseed found! ${state.seeds}/24`, 'It hums softly in your pocket.', 3);
    }
  }
  for (const v of VIEWPOINTS) {
    if (!v.found && Math.hypot(p.x - v.x, p.y - v.y) < 78) {
      v.found = true; state.viewpoints++;
      playChime(state.audio);
      toast(`⚑ ${v.name} discovered! ${state.viewpoints}/6`, 'The vale spreads out like a painting.', 4.5);
    }
  }
  const near = nearestLandmarkName(state);
  if (near && !state.visited.has(near.id) && !state.shotMode) {
    state.visited.add(near.id);
    toast(near.name, near.blurb, 4.5);
  }
}

function handleInput() {
  const input = state.input;
  if (input.keys.size || input.click) startAudio(state.audio);
  if (wasPressed(input, 'm') || (wasPressed(input, 'escape') && state.mapOpen)) {
    state.mapOpen = !state.mapOpen;
  }
  if (wasPressed(input, 'n')) toast(toggleMute(state.audio) ? 'Sound off' : 'Sound on', '', 2);
  if (input.zoomDelta) {
    state.userZoom = Math.max(0.62, Math.min(1.5, state.userZoom - input.zoomDelta * 0.1));
  }
  if (input.click && !state.mapOpen) {
    const world = screenToWorld(state.camera, input.click.x, input.click.y, canvas.width, canvas.height);
    if (input.click.button === 2) {
      state.input.pin = world;
      toast('Waypoint pin dropped', 'It shows on your map and minimap.', 2.5);
    } else if (state.mode === 'foot' || true) {
      state.input.walkTarget = world;
    }
  }
  const interaction = currentInteraction();
  state.prompt = interaction ? interaction.label : null;
  if (wasPressed(input, 'e') && interaction && !state.mapOpen) interaction.act();
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  resize();
  const w = canvas.width, h = canvas.height;

  handleInput();
  if (!state.mapOpen && !state.dialogue) {
    updatePlayer(state, dt);
  } else {
    state.player.vx *= 0.8; state.player.vy *= 0.8; state.player.speedNow = 0;
  }
  if (!state.shotMode) { updateVillagers(state, dt); updateAnimals(state, dt); }
  updateDiscoveries();
  state.time += dt;
  if (!state.shotMode) state.clock = (state.clock + dt / 480) % 1;
  state.darkness = 1 - daylightAt(state.clock);
  updateCamera(state.camera, state, dt, w, h);
  updateAmbience(state.audio, dt, daylightAt(state.clock));
  endInputFrame(state.input);
  render(w, h);
}

function resize() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}

function render(w, h) {
  const cam = state.camera;
  ctx.fillStyle = '#1a546e';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  const view = {
    x: cam.x - w / 2 / cam.zoom - 80, y: cam.y - h / 2 / cam.zoom - 80,
    w: w / cam.zoom + 160, h: h / cam.zoom + 160,
  };
  ctx.drawImage(terrain, 0, 0);
  drawLivingWater(ctx, state, view);

  // Reserve screen space for the quest marker plate (drawn later by the
  // HUD, geometry mirrored from hud.js) so world labels yield to it, then
  // claim landmark banners and the traveller's plate ahead of lesser
  // labels. claimLabel() in render-entities.js does the rest per label.
  const reserved = [];
  const qTarget = questTarget(state);
  if (qTarget && !state.mapOpen) {
    const qs = worldToScreen(cam, qTarget.x, qTarget.y, w, h);
    ctx.font = 'bold 16px system-ui, sans-serif';
    const qtw = ctx.measureText(`${qTarget.label} · ${questDistance(state)} m`).width + 20;
    const onScreen = qs.x > 70 && qs.x < w - 70 && qs.y > 90 && qs.y < h - 120;
    let qx = qs.x, qy = qs.y - 78;
    if (!onScreen) {
      const angle = Math.atan2(qs.y - h / 2, qs.x - w / 2);
      qx = w / 2 + Math.cos(angle) * (w / 2 - 86);
      qy = h / 2 + Math.sin(angle) * (h / 2 - 96) + 22;
    } else if (qy < 76 || (state.toast && state.time < state.toast.until && qy < 212 && Math.abs(qx - w / 2) < 300)) {
      qy = qs.y + 20;
    }
    qx = Math.max(qtw / 2 + 8, Math.min(w - qtw / 2 - 8, qx));
    qy = Math.max(76, Math.min(h - 196, qy));
    reserved.push({ x: qx - qtw / 2 - 4, y: qy - 10, w: qtw + 8, h: 47 });
  }
  setLabelView(cam, w, h, {
    toast: !!(state.toast && state.time < state.toast.until),
    prompt: !!state.prompt,
    reserved,
  });
  ctx.font = 'bold 19px system-ui, sans-serif';
  for (const l of LANDMARKS) {
    if (l.kind === 'village' || !nearPlayer(l, 1150)) continue;
    const ly = l.y - (l.kind === 'lighthouse' ? 286 : l.kind === 'windmill' ? 286 : l.kind === 'observatory' ? 196 : 168);
    claimLabel(`landmark:${l.name}`, l.x, ly, ctx.measureText(l.name).width + 24, 30);
  }
  ctx.font = 'bold 15px system-ui, sans-serif';
  claimLabel('you', state.player.x, state.player.y - 118,
    ctx.measureText('You · road-walker').width + 18, 25);

  // Everything standing in the vale, far to near.
  const drawables = [];
  const add = (y, fn) => drawables.push({ y, fn });
  for (const s of state.glowseeds) if (inView(s, view)) add(s.y, () => drawGlowseed(ctx, s, state.time));
  for (const v of VIEWPOINTS) if (inView(v, view)) add(v.y, () => drawViewpoint(ctx, v, state.time));
  for (const sign of SIGNS) if (inView(sign, view)) add(sign.y, () => drawSign(ctx, sign, nearPlayer(sign, 620)));
  for (const t of state.trees) if (inView(t, view)) add(t.y, () => drawTree(ctx, t, state.time));
  for (const t of state.starfruitTrees) if (inView(t, view)) add(t.y, () => drawStarfruitTree(ctx, t, state.time));
  for (const house of state.houses) if (inView(house, view)) add(house.y + 30, () => drawHouse(ctx, house, state.time, state.darkness, nearPlayer(house, 430)));
  for (const l of LANDMARKS) if (inView(l, view, 420)) add(l.y + 40, () => drawLandmark(ctx, l, state, nearPlayer(l, 1150)));
  for (const b of BEACONS) if (inView(b, view, 300)) add(b.y + 20, () => drawBeacon(ctx, b, state.time, state.darkness));
  add(2080, () => drawPearlBuoy(ctx, state.time, state.pearlTaken, state.questIndex !== 4));
  for (const s of state.animals.sheep) if (inView(s, view)) add(s.y, () => drawSheep(ctx, s, state.time));
  for (const d of state.animals.deer) if (inView(d, view)) add(d.y, () => drawDeer(ctx, d, state.time));
  for (const npc of state.villagers) if (inView(npc, view)) add(npc.y, () => drawVillager(ctx, npc, state.time, nearPlayer(npc, 430)));
  if (state.mode !== 'cart') add(state.vehicles.cart.y, () => drawCart(ctx, state.vehicles.cart, state, false));
  if (state.mode !== 'boat') add(state.vehicles.boat.y, () => drawBoat(ctx, state.vehicles.boat, state, false));
  if (state.mode === 'cart') add(state.player.y + 6, () => drawCart(ctx, state.vehicles.cart, state, true));
  else if (state.mode === 'boat') add(state.player.y + 6, () => drawBoat(ctx, state.vehicles.boat, state, true));
  else add(state.player.y, () => drawTraveller());
  if (state.input.walkTarget) add(state.input.walkTarget.y, () => drawWalkTarget());
  if (state.input.pin) add(state.input.pin.y, () => drawPin());
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  flushLabels();
  drawBirds(ctx, state.animals.birds.filter((b) => inView(b, view)), state.time);
  drawFireworks();
  ctx.restore();

  drawDaylight(ctx, state, w, h);
  if (state.mapOpen) drawFullMap(ctx, state, w, h);
  else drawHud(ctx, state, w, h);
}

function nearPlayer(obj, range) {
  return Math.hypot(obj.x - state.player.x, obj.y - state.player.y) < range;
}
function inView(obj, view, pad) {
  const p = pad || 140;
  return obj.x > view.x - p && obj.x < view.x + view.w + p
    && obj.y > view.y - p && obj.y < view.y + view.h + p;
}
function drawTraveller() {
  const p = state.player;
  // A warm lantern in hand, brighter as dusk falls.
  const lx = p.x + p.face * 24, ly = p.y - 30 + Math.sin(p.walkPhase) * 3;
  const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 90 + state.darkness * 130);
  g.addColorStop(0, `rgba(255,205,110,${0.32 + state.darkness * 0.4})`);
  g.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(lx, ly, 90 + state.darkness * 130, 0, Math.PI * 2); ctx.fill();
  drawPerson(ctx, p, {
    coat: '#c2543a', skin: '#d9a06b', hat: 'straw', face: p.face,
    walkPhase: p.walkPhase, moving: p.speedNow > 24, scale: 1.08,
  });
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.ellipse(lx, ly, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,36,44,0.72)';
  const label = 'You · road-walker';
  const tw = ctx.measureText(label).width + 18;
  if (!claimLabel('you', p.x, p.y - 118, tw, 25)) return;
  deferLabel(() => {
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,36,44,0.8)';
    ctx.beginPath(); ctx.roundRect(p.x - tw / 2, p.y - 118, tw, 25, 8); ctx.fill();
    ctx.fillStyle = '#ffe9bd'; ctx.fillText(label, p.x, p.y - 101);
  });
}
function drawWalkTarget() {
  const t = state.input.walkTarget;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
  const r = 16 + Math.sin(state.time * 6) * 4;
  ctx.beginPath(); ctx.ellipse(t.x, t.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
}
function drawPin() {
  const pin = state.input.pin;
  ctx.fillStyle = '#ff5e7a';
  ctx.beginPath(); ctx.arc(pin.x, pin.y - 34, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(pin.x - 9, pin.y - 26); ctx.lineTo(pin.x + 9, pin.y - 26); ctx.lineTo(pin.x, pin.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(pin.x, pin.y - 34, 6, 0, Math.PI * 2); ctx.fill();
}
function drawFireworks() {
  state.fireworks = state.fireworks.filter((f) => state.time < f.at + 2.8);
  for (const f of state.fireworks) {
    if (state.time < f.at) continue;
    const age = state.time - f.at;
    ctx.fillStyle = f.color;
    for (const part of f.parts) {
      const x = part.x + part.vx * age, y = part.y + part.vy * age + 60 * age * age;
      ctx.globalAlpha = Math.max(0, 1 - age / part.life);
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (state.finale && Math.random() < 0.012) launchFirework(0);
}

// A tiny self-check the maker runs headlessly (?test=1): drives the real
// systems through a scripted route and reports into the status line.
if (params.get('test')) {
  setTimeout(() => {
    const log = [];
    const p = state.player;
    log.push(`start ${p.x},${p.y} quest=${currentQuest(state).id}`);
    talkTo(state.villagers[0]);
    while (state.dialogue) advanceDialogue();
    log.push(`after Mara quest=${currentQuest(state).id}`);
    p.x = 1060; p.y = 2100;
    log.push(boardOrLeave(state));
    log.push(`mode=${state.mode}`);
    p.x = 540; p.y = 2420;
    fillLamp();
    log.push(`after lamp quest=${currentQuest(state).id}`);
    boardOrLeave(state);
    log.push(`mode after hop-off=${state.mode} at ${Math.round(p.x)},${Math.round(p.y)}`);
    for (const t of state.starfruitTrees.slice(0, 5)) pickStarfruit(t);
    log.push(`after starfruit quest=${currentQuest(state).id}`);
    for (const b of BEACONS) lightBeacon(b);
    log.push(`after beacons quest=${currentQuest(state).id}`);
    p.x = 2860; p.y = 1980;
    log.push(boardOrLeave(state));
    p.x = 2980; p.y = 2080;
    takePearl();
    log.push(`after pearl quest=${currentQuest(state).id}`);
    ringBell();
    log.push(`finale=${state.finale} quest=${currentQuest(state).id}`);
    log.push(`water-at-lake=${elevationAt(2980, 2080) < SEA_LEVEL} world=${WORLD_W}x${WORLD_H} quests=${QUESTS.length}`);
    // Real keyboard path: hold D to walk east, tap M for the map, tap E.
    state.mode = 'foot'; state.finale = false;
    p.x = 980; p.y = 2080; p.vx = 0; p.vy = 0;
    const startX = p.x;
    dispatchEvent(new KeyboardEvent('keydown', { key: 'd' }));
    setTimeout(() => {
      dispatchEvent(new KeyboardEvent('keyup', { key: 'd' }));
      log.push(`walked-east=${Math.round(p.x - startX)}`);
      dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }));
      setTimeout(() => {
        log.push(`map-open=${state.mapOpen}`);
        dispatchEvent(new KeyboardEvent('keyup', { key: 'm' }));
        dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }));
        dispatchEvent(new KeyboardEvent('keyup', { key: 'm' }));
        dispatchEvent(new KeyboardEvent('keydown', { key: 'e' }));
        setTimeout(() => {
          log.push(`map-closed=${!state.mapOpen}`);
          statusEl.textContent = `TEST-OK ${log.join(' | ')}`;
          document.title = 'TEST-OK';
        }, 250);
      }, 250);
    }, 900);
  }, 600);
}

requestAnimationFrame(frame);
