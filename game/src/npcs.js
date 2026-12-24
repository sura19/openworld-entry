// npcs.js — the people and animals of Aruna Vale: named villagers who wander
// their home ground and talk, plus sheep, deer, birds and jumping fish.

export const VILLAGERS = [
  { name: 'Elder Mara', role: 'keeper of the Lantern Road', x: 920, y: 1960, home: [920, 1960], coat: '#7d4a8a', skin: '#c98d64', hat: 'scarf',
    lines: ['Ah, you came. The lighthouse lamp is thirsty again, child.',
      'Take this oil down the Lantern Road. Ride the cart — the road is kind to wheels.',
      'And when the beacons wake, the whole vale will see its way home.'] },
  { name: 'Keeper Bimo', role: 'lighthouse keeper', x: 600, y: 2380, home: [600, 2380], coat: '#31597a', skin: '#a9714b', hat: 'cap',
    lines: ['Oil! Just in time — tonight the fishing fleet comes home.',
      'You have the look of a road-walker. The Pine Shrine starfruit are ripe, you know.'] },
  { name: 'Sari', role: 'market trader', x: 1180, y: 1940, home: [1180, 1940], coat: '#c2543a', skin: '#d9a06b', hat: 'bun',
    lines: ['Starfruit! Ginger tea! Sailcloth, best in the vale!',
      'Press M for your map, traveller. The road signs never lie.'] },
  { name: 'Darto', role: 'cartwright', x: 1040, y: 2080, home: [1040, 2080], coat: '#5a6e3c', skin: '#b57e52', hat: 'cap',
    lines: ['That lantern cart? Take her. E to climb on, E to hop off.',
      'She flies on the road and grumbles on the grass. Choose your route!'] },
  { name: 'Nenek Wulan', role: 'shrine gardener', x: 880, y: 980, home: [880, 980], coat: '#3f7a6a', skin: '#c98d64', hat: 'scarf',
    lines: ['The starfruit glow when they are ready. Pick five, gently now.',
      'The pines remember every festival. This year will be the brightest.'] },
  { name: 'Raka', role: 'ferry hand', x: 2680, y: 2020, home: [2680, 2020], coat: '#2e6e8e', skin: '#a9714b', hat: 'cap',
    lines: ['The pearl buoy glows in the middle of Mirror Lake.',
      'Take the sailboat from the Danau dock — E to board, mind the shallows.'] },
  { name: 'Professor Laras', role: 'astronomer', x: 3000, y: 700, home: [3000, 700], coat: '#4a3a7a', skin: '#d9a06b', hat: 'bun',
    lines: ['The bell only sings when the pearl is set in its crown.',
      'From up here you can see every beacon in the vale. Beautiful, no?'] },
  { name: 'Joko', role: 'rice farmer', x: 1720, y: 2260, home: [1720, 2260], coat: '#8a7a3c', skin: '#b57e52', hat: 'straw',
    lines: ['South road is smooth all the way to the lake.',
      'Sheep escaped again. If you see them, they owe me rent.'] },
  { name: 'Tania', role: 'fisher', x: 740, y: 2220, home: [740, 2220], coat: '#3a7a8a', skin: '#c98d64', hat: 'straw',
    lines: ['Fish jump at dawn near the harbour. Best show in the vale.',
      'Sinar lamp kept us off the rocks last storm. Bless that light.'] },
  { name: 'Pipit', role: 'young explorer', x: 1520, y: 1540, home: [1520, 1540], coat: '#d08a2e', skin: '#d9a06b', hat: 'cap',
    lines: ['I found three glowseeds already! They hide everywhere.',
      'Climb to a viewpoint — the vale looks like a painting from above.'] },
];

export function makeAnimals() {
  const sheep = [];
  for (let i = 0; i < 9; i++) {
    sheep.push({ x: 1650 + (i % 3) * 90 + i * 7, y: 2140 + Math.floor(i / 3) * 80, tx: 0, ty: 0, seed: i * 3.1, graze: Math.random() * 4 });
  }
  const deer = [
    { x: 1150, y: 1150, tx: 1150, ty: 1150, seed: 1.7, graze: 2 },
    { x: 1260, y: 1080, tx: 1260, ty: 1080, seed: 4.2, graze: 1 },
    { x: 2450, y: 1100, tx: 2450, ty: 1100, seed: 2.9, graze: 3 },
  ];
  const birds = [];
  for (let i = 0; i < 14; i++) {
    birds.push({ x: Math.random() * 3840, y: Math.random() * 2880, vx: 26 + Math.random() * 22, vy: (Math.random() - 0.5) * 14, seed: i * 1.37 });
  }
  return { sheep, deer, birds };
}

function wander(body, dt, radius, speed, rand) {
  body.graze -= dt;
  if (body.graze <= 0) {
    body.graze = 2 + rand() * 4;
    body.tx = body.home[0] + (rand() - 0.5) * radius * 2;
    body.ty = body.home[1] + (rand() - 0.5) * radius * 2;
  }
  const dx = body.tx - body.x, dy = body.ty - body.y;
  const d = Math.hypot(dx, dy);
  body.moving = d > 8;
  if (body.moving) {
    body.x += (dx / d) * speed * dt;
    body.y += (dy / d) * speed * dt;
    body.face = dx >= 0 ? 1 : -1;
  }
}

export function updateVillagers(state, dt) {
  for (const npc of state.villagers) {
    if (state.dialogue && state.dialogue.npc === npc) { npc.moving = false; continue; }
    wander(npc, dt, 95, 34, Math.random);
    npc.walkPhase = (npc.walkPhase || 0) + (npc.moving ? dt * 7 : 0);
  }
}
export function updateAnimals(state, dt) {
  for (const s of state.animals.sheep) {
    if (!s.home) s.home = [1700, 2200];
    wander(s, dt, 260, 26, Math.random);
  }
  for (const d of state.animals.deer) {
    if (!d.home) d.home = [d.x, d.y];
    wander(d, dt, 200, 44, Math.random);
  }
  for (const b of state.animals.birds) {
    b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(state.time * 0.7 + b.seed) * 9 * dt;
    if (b.x > 3950) { b.x = -80; b.y = Math.random() * 2880; }
  }
}
export function nearestVillager(state, range) {
  let best = null, bestD = range;
  for (const npc of state.villagers) {
    const d = Math.hypot(npc.x - state.player.x, npc.y - state.player.y);
    if (d < bestD) { bestD = d; best = npc; }
  }
  return best;
}
