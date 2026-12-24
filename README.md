# Aruna Vale — The Lantern Road

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/sura19/openworld-entry/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/sura19/openworld-entry/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world game in one sea-ringed vale, built for make.fun's
best open world game bounty. Walk, ride the lantern cart, and sail Mirror
Lake along the Lantern Road — a signed, lamp-lit route linking eleven named
landmarks: Tanjung Pelita village and its market, Sinar Harbour and
Lighthouse, Kincir Windmill, the Pine Shrine, the Stone Bridge over the
Aruna River, Tirai Falls, Danau Village, the Old Watchtower, and Bintang
Observatory on the snowy summit.

## The quest: six chapters

1. **Lantern Oil** — ask Elder Mara in Tanjung Pelita for the lighthouse oil.
2. **Light for Sinar** — carry it down the Lantern Road to the lighthouse.
3. **Starfruit for the Festival** — gather 5 glowing starfruit at the Pine Shrine.
4. **Wake the Beacons** — light the West, Bridge and East beacons.
5. **The Mirror Pearl** — sail Mirror Lake and dive at the glowing buoy.
6. **The Observatory Bell** — set the pearl, ring the bell, open the festival.

Then free-roam: 24 hidden glowseeds, 6 viewpoints, 10 named villagers to
talk to, sheep, deer, birds, rice fields, and a full day–dusk–night cycle
with lantern light, a rotating lighthouse beam and firework finales.

## Controls

- **WASD / arrows** — move (walk, drive the cart, sail the boat)
- **Shift** — sprint (stamina) · **E** — talk / interact / ride / sail / step ashore
- **M** — full map of the vale (the minimap is always on)
- **Mouse** — click to walk to a point, right-click to drop a waypoint pin,
  wheel to zoom · **N** — sound on/off

The cart is fast on the road and slow on grass, so choosing a route matters.
The boat sails water only. Cliffs and deep water block the walker; bridges
carry the road over the river and the lake inlet.

## Running it

Serve `game/` with any static file server and open `index.html` in desktop
Chrome. No build step, no library, no network request: every pixel and sound
is drawn and synthesised by the game's own code (canvas + WebAudio).

`main.ts` (Node 22, standard library only) is the hand-in program: it copies
`game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored `vendor/makefun-game.ts` from the kit.

## Source layout

- `game/src/world-map.js` — island elevation, biomes, river, lake, road network
- `game/src/landmarks.js` — named places, villages, forests, beacons, collectibles
- `game/src/quests.js` — the six-chapter Lantern Road quest chain
- `game/src/player.js` — walking, stamina, lantern cart, sailboat, collision
- `game/src/npcs.js` — villagers with dialogue, sheep, deer, birds
- `game/src/camera.js` — weighted follow camera with look-ahead
- `game/src/render-terrain.js` — painted terrain, living water, daylight
- `game/src/render-entities.js` — trees, houses, landmarks, people, vehicles
- `game/src/hud.js` — quest card, compass, clock, prompts, dialogue, banners
- `game/src/minimap.js` — minimap and the full parchment map
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised wind, birdsong, chimes and the bell
- `game/src/shots.js` — deterministic staging for the entry screenshots
- `game/src/main.js` — boot, game loop, interactions, frame composition

MIT licensed. All names, art and sounds are original to this entry.
