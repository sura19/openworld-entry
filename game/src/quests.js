// quests.js — "The Lantern Road", a six-chapter quest chain that walks the
// player across the whole vale: village → lighthouse → pine shrine → the
// three beacons → a pearl from Mirror Lake → the observatory bell at dusk.

import { LANDMARKS, BEACONS, landmarkById } from './landmarks.js';

export const QUESTS = [
  {
    id: 'oil', title: 'Chapter 1 · Lantern Oil',
    text: 'Ask Elder Mara in Tanjung Pelita for the lighthouse oil.',
    target: () => ({ x: 920, y: 1960, label: 'Elder Mara' }),
  },
  {
    id: 'lighthouse', title: 'Chapter 2 · Light for Sinar',
    text: 'Carry the oil down the Lantern Road to Sinar Lighthouse. The cart is faster!',
    target: () => ({ ...pick(landmarkById('lighthouse')), label: 'Sinar Lighthouse' }),
  },
  {
    id: 'starfruit', title: 'Chapter 3 · Starfruit for the Festival',
    text: 'Gather 5 glowing starfruit from the trees around the Pine Shrine.',
    target: () => ({ ...pick(landmarkById('shrine')), label: 'Pine Shrine' }),
  },
  {
    id: 'beacons', title: 'Chapter 4 · Wake the Beacons',
    text: 'Light the West, Bridge and East beacons so the whole vale can see the road.',
    target: (s) => {
      const next = BEACONS.filter((b) => !b.lit)
        .sort((a, b) => dist(s.player, a) - dist(s.player, b))[0];
      return next ? { x: next.x, y: next.y, label: next.name } : { x: 0, y: 0, label: '' };
    },
  },
  {
    id: 'pearl', title: 'Chapter 5 · The Mirror Pearl',
    text: 'Sail the boat on Mirror Lake and dive for the pearl at the glowing buoy.',
    target: () => ({ x: 2980, y: 2080, label: 'Pearl Buoy' }),
  },
  {
    id: 'bell', title: 'Chapter 6 · The Observatory Bell',
    text: 'Bring the pearl to Bintang Observatory and ring the bell to open the festival.',
    target: () => ({ ...pick(landmarkById('observatory')), label: 'Bintang Observatory' }),
  },
  {
    id: 'done', title: 'The Lantern Festival',
    text: 'The vale is lit! Free-roam: find 24 glowseeds and 6 viewpoints.',
    target: () => null,
  },
];
function pick(l) { return { x: l.x, y: l.y }; }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

export function currentQuest(state) { return QUESTS[state.questIndex]; }
export function questTarget(state) {
  const q = currentQuest(state);
  return q ? q.target(state) : null;
}
export function questProgressText(state) {
  const q = currentQuest(state);
  if (!q) return '';
  if (q.id === 'starfruit') return `Starfruit ${state.starfruit}/5`;
  if (q.id === 'beacons') return `Beacons lit ${BEACONS.filter((b) => b.lit).length}/3`;
  if (q.id === 'done') return `Glowseeds ${state.seeds}/24 · Viewpoints ${state.viewpoints}/6`;
  return '';
}

// Advance the chain when its condition is met; returns a banner to show.
export function advanceQuest(state) {
  state.questIndex = Math.min(state.questIndex + 1, QUESTS.length - 1);
  const q = currentQuest(state);
  return { title: q.title, text: q.text };
}
export function questDistance(state) {
  const t = questTarget(state);
  if (!t) return null;
  return Math.round(dist(state.player, t) / 6);
}
export { LANDMARKS };
