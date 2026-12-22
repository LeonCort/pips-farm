/* ---------- Pips Island: the save, the rules, and the world of areas ----------
   A gathering game on the Pips engine. The world is one grid of squares (GS world units each), grouped into AREAS of
   3 by 3 squares. Each unlock raises a whole area out of the sea (Leon, 2026-11-23: every unlock is a big piece, not one square).
   Some areas grow the island Pip is on (a sign at the edge); some are across a strip of sea, another island, which Pip
   can see from the start and reaches by building a bridge. Each area has its own biome: what grows there and its colour.
   The engine draws the ground from ISLAND.d (how far a point is from the coast) and keeps Pip on land with ISLAND.clamp. */
const SHOW = /[?&]show=1\b/.test(location.search) || window.PIPS_SHOW === 1; /* the asset yard (show.js): its own save, everything built, an empty lawn on the meadow. PIPS_SHOW: a test page that cannot take a question mark in its address sets this */
const SHOW_YARD = { m0: 1, m1: 1 };
const SHOW_T = { tier: 0 }; /* the asset yard asks for a tree or rock of a given tier */
/* the whole island from the start (Leon, 2026-11-28: "option to unlock the full island from the get go"): isle.html?open=1,
   picked on the start page. Its own save, so the real island is never touched (fill below, after AREAS). */
/* the big island test (Leon 2026-12-14: "one large island, the home one, unlocked from the start", to find the right size
   and how full each part must be before the biome islands are planned). isle.html?big=7 (areas per side: 5, 7 or 9) and
   ?big=7x3 (how full: 1 as today, 2 fuller, 3 lush). A published test page sets window.PIPS_BIG = 1 and picks in big.js.
   Only the home island is kept; every other island is moved off the map (below, after AREAS). Its own save. */
const BIG = (() => {
  if (SHOW) return null; let n = 0, d = 2; const q = /[?&]big=(\d+)(?:x(\d))?/.exec(location.search);
  if (q) { n = +q[1]; d = +(q[2] || 2); } else if (window.PIPS_BIG) { n = 8; try { const s = JSON.parse(localStorage.getItem('pip-isle-big-as2') || '{}'); n = s.n || 8; d = s.d || 2; } catch (e) {} }
  if (!n) return null; return { n: n >= 5 && n <= 9 ? n : 7, d: Math.min(3, Math.max(1, d)) };
})();
const ISLE_OPEN = !SHOW && (!!BIG || /[?&]open=1\b/.test(location.search));
/* a test link that starts Pip at a spot (Leon 2026-12-13: "a link that takes me directly to the position"): isle.html?open=1&at=1.2,24 */
/* ?grotto=1 with ?open=1: the Whale Grotto (l8) rises at once, for test links of its art (only on the open island's own save) */
const ISLE_GROTTO = /[?&]grotto=1/.test(location.search) && /[?&]open=1/.test(location.search);
const ISLE_MINE = /[?&]mine=1/.test(location.search) && /[?&]open=1/.test(location.search) ? { t: 0 } : null; /* ?open=1&mine=1: start in the mine hall (test links) */
const ISLE_AT = (() => { const m = /[?&]at=(-?[\d.]+),(-?[\d.]+)/.exec(location.search); return m ? { x: +m[1], z: +m[2], done: 0 } : null; })();
/* ?try=<state>: a test link that starts from a ready-made moment (trial.js), on its own save, so the real island is never touched */
/* PIPS_TRY = 1: a published test page that cannot take a question mark keeps the picked state in localStorage instead */
const ISLE_TRY = (() => { if (SHOW || ISLE_OPEN) return null; const m = /[?&]try=([a-z0-9]+)/.exec(location.search); let t = m ? m[1] : null;
  try { if (t) localStorage.setItem('pip-isle-try-as', t); else if (window.PIPS_TRY === 1) t = localStorage.getItem('pip-isle-try-as') || 'mason'; } catch (e) {} return t; })();
const terrainMode = new URLSearchParams(location.search).get('terrain');
/* the wake-up island mode (wake.js): its own world, its own save 'pip-wake-1'; the original game is untouched */
const WAKE = new URLSearchParams(location.search).has('wake') || !!window.PIPS_WAKE;
const terrainPreview = terrainMode==='cottage' || terrainMode==='1' || terrainMode==='flat' || terrainMode==='canyon' || terrainMode==='bridge' || terrainMode==='falls' || terrainMode==='river' || terrainMode==='valley' || terrainMode==='compare' || terrainMode==='terraces' || terrainMode==='reach' || terrainMode==='discovery' || terrainMode==='northwest';
const cottageStreet=ISLE_OPEN && !BIG && !terrainPreview && /[?&]house=(original|new)(&|$)/.test(location.search);
const SAVE_KEY = cottageStreet ? 'pip-house-review' : terrainPreview ? 'pip-terrain-lab' : SHOW ? 'pip-isle-show' : BIG ? 'pip-isle-big' : ISLE_OPEN ? 'pip-isle-open' : ISLE_TRY ? 'pip-isle-try' : 'pip-isle-v2'; /* the island's own save; pips-avatar (how Pip looks) is shared with the farm */
const HERE = 'isle';
const MAP_V = BIG ? 'big4-' + BIG.n + '-' + BIG.d : 'areas-4'; /* the big island test: another size or fill is another map, so it starts over */ /* the map's version: a save made for another map starts over (areas-2 and areas-3 saves are moved over, below) */
const GS = 4; /* one square, in world units; an area is 3 by 3 squares (12 by 12) */
const GI0 = -21, GWN = BIG ? 67 : 55; /* the big island test reaches further east (Frost Peaks) */ /* squares from -18 (2026-12-13: was -15, the islands moved out) to 15 along x (i) and along z (j) (2026-11-27: was -9 to 9, the islands grew; 2026-11-30: j runs to 33, the mine moved south, cave.js) */
const gIdx = (i, j) => (i - GI0) * GWN + (j - GI0);
const gIn = (i, j) => i >= GI0 && i < GI0 + GWN && j >= GI0 && j < GI0 + GWN;
const gCell = (x) => Math.round(x / GS);
/* the areas: i, j = the square at the low corner of the 3 by 3 block. start: land from the beginning. bridge: reached over a
   bridge from another area (x0, z0 to x1, z1), and drawn from the start so it can be seen across the water. chest: a tool inside. */
/* the hidden worlds plug in here (secret.js says how) */
const ISLE_STEPS = [], ISLE_KEEPS = [], ISLE_KEYS = [], ISLE_GATE = {}, SECRET_FILL = {}, ISLE_ICON = {};
const NO_BASKET = true; /* nothing is carried on the island: Pip has no carrying frame on the back (engine/pip2.js) */
const AREAS = [
  { id: 'h0', i: -1, j: -1, biome: 'home', start: 1 },
  { id: 'h1', i: 2, j: -1, biome: 'rocks', cost: { log: 8, berry: 3 }, chest: 'pick' },
  { id: 'h2', i: -1, j: 2, biome: 'berry', cost: { log: 10, stone: 4, berry: 4 } },
  { id: 'h3', i: 2, j: 2, biome: 'rocks', cost: { log: 14, stone: 8, berry: 5 }, chest: 'bag', ruin: [2.3, 1.0, -0.25], stairs: [-0.8, 2.2] }, /* stairs: the way down to the mine (entr.js); the point is the middle of the stair cut */
  /* the home island grew (Leon 2026-12-13: "the starting island, and even the grid size, is too small"): five more squares
     wrap round the start's west and north, so the camp sits in the middle of a 3 x 3 home. The islands to the north and
     west moved 12 m out to make room; Coral, Ember, Sun Lagoon and the mine stayed where they were. */
  { id: 'h7', i: -7, j: -1, biome: 'rocks', cost: { log: 10, stone: 4, berry: 3 } }, /* the west shore: the docks, the farm boat and the cargo quay (2026-12-13 areas-4: moved out one area, h11 took its old place) */
  { id: 'h5', i: -1, j: -7, biome: 'home', cost: { log: 12, stone: 6, berry: 4 } }, /* the north gate: the bridge to the Meadow (areas-4: moved out, h9 took its old place) */
  { id: 'h6', i: 2, j: -4, biome: 'home', cost: { log: 14, stone: 6, berry: 6 } }, /* the wild grove */
  { id: 'h8', i: -7, j: 2, biome: 'berry', cost: { log: 14, stone: 8, berry: 6 } }, /* the reed edge: the bridge to the Marsh (areas-4: moved out, h12 took its old place) */
  { id: 'h4', i: -4, j: -4, biome: 'field', cost: { log: 16, stone: 8, berry: 8 } }, /* the first farm field (FARM_AREAS), with the home plot (plot.js) */
  { id: 'm0', chest: { coin: 8, berry: 6 }, i: -1, j: -11, biome: 'meadow', cost: { log: 18, stone: 10, berry: 6 }, finds: [['hive', -3.6, -2.0], ['hive', 3.7, -3.5], ['hive', 4.3, 4.9]], tall: [[-5.4, 1.5, 5.4, 3.9]], bridge: { from: 'h5', x0: 0, z0: -29.4, x1: 0, z1: -34.6 } },
  { id: 'm1', chest: { coin: 10, berry: 8, gear: 'coat' }, chestAt: [-0.4, 3.4], i: -4, j: -11, biome: 'meadow', cost: { log: 16, stone: 8, berry: 10 }, finds: [['hive', -2.0, -3.4], ['hive', -3.0, 2.6]], tall: [[1.5, -5.4, 3.9, 5.4]] },
  { id: 'm2', i: 2, j: -12, biome: 'orchard', cost: { log: 20, berry: 12, stone: 10 }, ruin: [0.4, 0, 0.2] },
  { id: 'm3', i: -1, j: -14, biome: 'meadow', cost: { log: 24, stone: 10, berry: 14, honey: 3 }, tall: [[-5.4, 1.5, 5.4, 3.9]] },
  { id: 'm4', chest: { coin: 15, honey: 2 }, chestAt: [3.2, 2.6], i: -4, j: -14, biome: 'meadow', cost: { log: 30, berry: 20, stone: 14, honey: 4 }, finds: [['hive', 3.4, -3.6], ['hive', -3.8, 3.2]], tall: [[3.4, -5.4, 5.4, -1.6]], ponds: [[-1.6, 0.6, 2.0]] },
  /* the stone island has no bridge: the only way there is the mine's tunnel under the sea, and the lift at its end (cave.js) */
  { id: 's0', i: -14, j: -11, biome: 'stone', cost: { log: 28, berry: 14, stone: 16 }, lift: [3.1, -0.3], mesas: [{ id: 's0a', dx: -2.8, dz: -2.6, w: 4.6, d: 4.0, h: 1.3, finds: [['iron', -0.8, -0.3], ['iron', 0.9, 0.1]] }] },
  { id: 's1', i: -14, j: -14, biome: 'stone', cost: { stone: 30, log: 20, crystal: 4 }, ruin: [0.8, -0.8, 0.3], mesas: [{ id: 's1a', dx: -2.7, dz: 2.6, w: 5.0, d: 4.6, h: 1.3, lx: 1.4, finds: [['iron', 1.2, 0.5]] }, { id: 's1b', par: 's1a', dx: -3.7, dz: 1.9, w: 2.8, d: 2.9, h: 1.2, finds: [['iron', 0, -0.1]] }] },
  { id: 's2', i: -14, j: -8, biome: 'clay', cost: { stone: 30, log: 20, berry: 12 }, finds: [['iron', -3.2, -2.2]] },
  /* the islands grew (Leon, 2026-11-27: every island at least five squares): the stone island runs on west */
  { id: 's3', chest: { coin: 18, iron: 2 }, chestAt: [-2.6, -0.6], i: -17, j: -11, biome: 'stone', cost: { stone: 40, log: 26, berry: 16, iron: 2 }, mesas: [{ id: 's3a', dx: 2.4, dz: 2.6, w: 4.8, d: 4.2, h: 1.3, finds: [['iron', -0.9, 0.2], ['iron', 1.0, -0.3]] }], finds: [['iron', -3.6, -3.4]] },
  { id: 's4', chest: { coin: 22, crystal: 5 }, chestAt: [3.6, 2.4], i: -17, j: -14, biome: 'clay', cost: { stone: 50, log: 30, crystal: 6, iron: 3 }, finds: [['iron', 3.0, -2.6], ['iron', -3.4, 2.8]], ponds: [[0.6, 0.8, 1.7]],
    /* the High Table (mesa.js): the tallest rock on the island, its ladder broken. A rope ladder of marsh reed opens it: the island's sealed place, for the visit after the marsh */
    mesas: [{ id: 's4a', dx: -2.9, dz: -2.7, w: 4.8, d: 4.0, h: 2.3, seal: { reed: 6, log: 14 }, chest: [{ coin: 40, iron: 4 }, 1.5, -1.0], finds: [['iron', -0.2, -1.3], ['iron', 1.4, 1.0], ['iron', -0.7, 1.1]] }] }, /* the west end of its top is kept for the giant's kite (sky.js) */
  /* the winter island, east of the orchard, over a bridge */
  { id: 'w0', i: 6, j: -12, biome: 'snow', cost: { log: 34, berry: 16, stone: 20 }, bridge: { from: 'm2', x0: 17.4, z0: -40, x1: 22.6, z1: -40 },
    ice: { dx: 0.5, dz: -0.4, nx: 7, nz: 6, stop: [[0, 2], [6, 2], [3, 0], [3, 5], [0, 3], [1, 4], [4, 3]], gem: [[3, 2]] } },
  { id: 'w1', i: 6, j: -15, biome: 'snow', cost: { log: 40, stone: 30, crystal: 8 }, ruin: [-2.5, 1.5, 0], finds: [['frostflower', -4.6, -0.4]] },
  { id: 'w2', chest: { coin: 20, crystal: 6 }, i: 9, j: -12, biome: 'snow', cost: { log: 44, stone: 34, berry: 20, crystal: 4 }, finds: [['frostflower', -4.2, -3.8], ['frostflower', 1.0, -2.2]] },
  { id: 'w3', chest: { coin: 25, crystal: 8 }, i: 9, j: -15, biome: 'snow', cost: { log: 50, stone: 40, crystal: 10 }, finds: [['frostflower', -4.2, 2.6], ['frostflower', 3.8, -3.8]] },
  { id: 'w4', chest: { coin: 35, crystal: 12 }, i: 9, j: -18, biome: 'snow', cost: { log: 60, stone: 44, crystal: 12 }, finds: [['frostflower', -4.2, 3.8], ['frostflower', 2.4, -0.6]] },
  /* the marsh island, west of the bakery over a bridge (marsh.js). holes: squares of the block that stay water. A channel
     runs through the first square from north to south: the only way over is the pole raft. The second has a pond. */
  { id: 'r0', i: -11, j: 2, biome: 'marsh', cost: { log: 30, stone: 18, berry: 14 }, holes: [[1, 0], [1, 1], [1, 2]], finds: [['reeds', -4.7, -3.4], ['reeds', -3.1, -0.4], ['reeds', -4.8, 1.6]], bridge: { from: 'h8', x0: -29.4, z0: 16.6, x1: -34.6, z1: 16.6 } },
  { id: 'r1', i: -14, j: 2, biome: 'marsh', cost: { log: 36, stone: 24, crystal: 4, reed: 2 }, holes: [[1, 1]], ruin: [4.3, -3.0, 0.1], finds: [['reeds', -2.7, -1.6], ['reeds', 2.8, 1.2], ['reeds', 0.8, 3.0], ['reeds', -1.2, -3.1]] },
  { id: 'r2', chest: { coin: 18, reed: 3, gear: 'boots' }, chestAt: [3.6, -3.6], i: -14, j: 5, biome: 'marsh', cost: { log: 40, stone: 26, berry: 18 }, holes: [[1, 1]], finds: [['reeds', -2.6, 0.4], ['reeds', 1.2, -2.6], ['reeds', -0.6, 3.6]] },
  { id: 'r3', chest: { coin: 22, crystal: 4 }, chestAt: [2.8, 0.2], i: -17, j: 2, biome: 'marsh', cost: { log: 46, stone: 30, crystal: 6, reed: 3 }, holes: [[0, 1]], finds: [['reeds', -1.4, -1.8], ['reeds', -1.2, 2.2]] },
  { id: 'r4', chest: { coin: 28, reed: 4 }, chestAt: [-3.4, -3.4], i: -17, j: 5, biome: 'marsh', cost: { log: 52, stone: 34, reed: 4 }, holes: [[1, 1], [2, 2]], finds: [['reeds', -2.7, 0.2], ['reeds', 0.2, -2.7], ['reeds', 2.6, 1.4], ['reeds', 1.0, 2.8]] },
  /* the coral beach, east of the village green over a bridge (coral.js). Its second square is an islet across a strait:
     the way there is a row of stepping stones that the tide covers and bares again (bridge.tide) */
  { id: 'c0', i: 6, j: 2, biome: 'coral', cost: { log: 44, stone: 30, reed: 3 }, finds: [['clam', 3.6, 3.8], ['clam', -3.8, 2.6]], bridge: { from: 'h3', x0: 17.4, z0: 7.5, x1: 22.6, z1: 7.5 } },
  { id: 'c1', i: 6, j: -2, biome: 'coral', cost: { stone: 40, log: 30, crystal: 10 }, ruin: [2.8, 0.6, -0.2], finds: [['clam', -3.5, -3.0], ['clam', 3.4, -2.2], ['clam', 0.5, -4.2], ['clam', -2.6, 1.8]], bridge: { from: 'c0', x0: 28, z0: 6.6, x1: 28, z1: 1.4, tide: 1 } },
  { id: 'c2', chest: { coin: 24, pearl: 1 }, i: 9, j: 2, biome: 'coral', cost: { log: 50, stone: 36, crystal: 8 }, finds: [['clam', 3.9, -3.6], ['clam', -2.4, 4.0]] },
  { id: 'c3', chest: { coin: 30, pearl: 2 }, chestAt: [-3.4, -0.4], i: 12, j: 2, biome: 'coral', cost: { stone: 50, log: 40, crystal: 12, pearl: 3 }, finds: [['clam', 4.2, 0.4], ['clam', 3.0, 4.0], ['clam', -1.0, -4.2]], ponds: [[0.2, 0.4, 2.3]] },
  { id: 'c4', chest: { coin: 36, crystal: 8 }, i: 9, j: -2, biome: 'coral', cost: { stone: 56, log: 44, pearl: 2 }, finds: [['clam', 4.0, -3.4], ['clam', 0.6, 4.2], ['clam', 4.2, 2.2]] },
  /* the ember island, south of the coral beach over a bridge that costs pearls (ember.js): one square under a volcano,
     cut in three by two streams of lava (EMBER below) */
  { id: 'e0', i: 6, j: 6, biome: 'ember', cost: { pearl: 4, log: 50, stone: 40 }, ruin: [-3.8, 4.2, 0.2], finds: [['cinder', 4.6, 0.6], ['cinder', 4.9, 3.4], ['cinder', 3.6, 5.0]], bridge: { from: 'c0', x0: 28, z0: 17.4, x1: 28, z1: 22.6 } },
  /* the rest of the ember island: ash fields round the volcano's foot (biome 'ash': set out by seed like any other land) */
  { id: 'e1', chest: { coin: 30, ember: 1, gear: 'lantern' }, i: 9, j: 6, biome: 'ash', cost: { log: 56, stone: 46, crystal: 10, ember: 2 }, finds: [['cinder', 3.2, -3.4], ['cinder', -3.0, 3.6]] },
  { id: 'e2', chest: { coin: 34, crystal: 10 }, i: 6, j: 9, biome: 'ash', cost: { stone: 60, log: 50, crystal: 12, ember: 2 }, finds: [['cinder', -3.6, 3.0], ['cinder', 2.6, 3.8]] },
  { id: 'e3', chest: { coin: 40, ember: 2 }, chestAt: [-3.2, 2.6], i: 9, j: 9, biome: 'ash', cost: { stone: 64, log: 54, ember: 2 }, finds: [['cinder', 3.4, 3.2], ['cinder', -3.4, -2.6], ['cinder', 0.4, 4.2]], ponds: [[0.4, 0, 1.8]] },
  { id: 'e4', chest: { coin: 50, ember: 2, pearl: 2 }, i: 12, j: 6, biome: 'ash', cost: { stone: 70, log: 60, ember: 3 }, finds: [['cinder', 3.8, -2.8], ['cinder', 2.4, 3.6], ['cinder', -3.0, -3.6]] },
  /* the cave under the hill: not bought, reached down the stairs in h3 (cave.js); from outside it is a rocky hill out at sea */
  { id: 'cave', i: 2, j: 25, biome: 'cave', cave: 1, secret: 1 },
  /* the mine runs on west under the sea (cave.js lays every room by hand, hence secret: 1): the ore gallery behind rubble, and
     the deep gallery with the lift at the far end of a long way round (three more rooms, at the end of this list) */
  { id: 'cave2', i: -1, j: 25, biome: 'cave', cave: 1, secret: 1, finds: [['copper', 2.6, -2.7], ['copper', 4.0, -1.4], ['copper', 0.6, -3.1], ['copper', -3.6, 2.6], ['copper', -2.4, 2.9], ['copper', -4.2, 0.8]] },
  { id: 'cave3', i: -4, j: 25, biome: 'cave', cave: 1, secret: 1, finds: [['glow', -0.8, -4.0], ['glow', 3.6, 3.4], ['glow', -3.9, 3.6], ['glow', -3.6, -3.6]] },
  /* the hidden worlds (Leon, 2026-11-28; secret.js): no sign, not on the map, each rises from the sea when its island's sealed
     place is opened with something from another island. ALWAYS add new areas at the end: every area's random layout hangs on its place in this list. */
  { id: 'm5', i: -4, j: -17, biome: 'meadow', secret: 1 }, /* the Garden of Giant Flowers, behind the Bee Queen's garden (giant.js) */
  { id: 's5', i: -20, j: -14, biome: 'stone', secret: 1 }, /* the Giant's Sky Garden, west of the High Table (sky.js) */
  { id: 'w5', i: 12, j: -15, biome: 'snow', season: 'summer', secret: 1 }, /* the Summer Hollow, behind the ice wall (hollow.js) */
  { id: 'r5', i: -14, j: 8, biome: 'marsh', secret: 1, ponds: [[-5.2, -4.8, 2.3], [-2.6, -4.8, 2.3], [0, -4.8, 2.3], [2.6, -4.8, 2.3], [5.2, -4.8, 2.3], [0.3, 3.9, 3.5]] }, /* Heron Isle and the Firefly Tree, across Lily Lake (heron.js): the first five ponds are the lake between the marsh and the isle, the last is the frogs' bay */
  { id: 'c5', i: 12, j: -2, biome: 'coral', secret: 1 }, /* the Sea Garden, under the lagoon (seagarden.js) */
  { id: 'e5', i: 12, j: 9, biome: 'ash', secret: 1 }, /* the Glass Forest, past the great lava river (glass.js) */
  /* the mine grew (Leon, 2026-11-28): a second row of rooms south of the first, all under one hill, and under the lake the
     Crystal Cathedral (cathedral.js). Laid by hand, never bought, not on the map. */
  { id: 'cave4', i: 2, j: 28, biome: 'cave', cave: 1, secret: 1 }, /* the crystal grotto, a dead end */
  { id: 'cave5', i: -1, j: 28, biome: 'cave', cave: 1, secret: 1 }, /* the lake room */
  { id: 'cave6', i: -4, j: 28, biome: 'cave', cave: 1, secret: 1 }, /* the glow cavern */
  { id: 'cave7', i: -1, j: 31, biome: 'cave', cave: 1, secret: 1 }, /* the Crystal Cathedral, under the lake */
  /* Sun Lagoon (Leon, 2026-11-30; sunlagoon.js): one shared lagoon of calm water right south of home, with islets in it.
     Gathering, exploring and the swimming are woven through every islet (Leon's rule): the Landing Beach is reached by a
     plank bridge from the bakery's square; its chest holds the swim ring. The Rock Pools are an islet joined to the
     Landing only by a spit of sand on its south side (holes: the channel), bought with shells that Pip dives for. */
  { id: 'l0', chest: { coin: 10, berry: 4, gear: 'ring' }, chestAt: [-3.0, 2.6], i: -1, j: 6, biome: 'lagoon', cost: { log: 16, stone: 8, berry: 6 }, bridge: { from: 'h2', x0: 1.2, z0: 17.4, x1: 1.2, z1: 22.6 } },
  { id: 'l1', chest: { coin: 14, shell: 3 }, chestAt: [3.2, 3.0], i: 2, j: 6, biome: 'pools', cost: { shell: 5, log: 14, stone: 6 }, holes: [[0, 0], [0, 1]], ponds: [[2.1, -2.6, 1.55], [3.9, 1.0, 1.15]] },
  /* Coconut Isle: south of the Rock Pools, joined to them at its north-east corner (holes: the bay). A current runs past its
     south shore, west round the open lagoon to the Landing's beach, and carries its coconuts there (sunlagoon.js) */
  { id: 'l2', chest: { coin: 18, shell: 4 }, chestAt: [2.4, 1.2], i: 2, j: 9, biome: 'lagoon', cost: { shell: 8, log: 18, berry: 8 }, holes: [[0, 0], [1, 0]] },
  /* the Mangroves, west of the Landing: tangled trees round a pool of still water (holes), the first sunken bell in it.
     The Kelp Bank, south of them: a hook of sand round a kelp forest, with two more bells (sunlagoon.js: SL_BELLS) */
  { id: 'l3', chest: { coin: 16, reed: 2 }, chestAt: [-3.4, -3.2], i: -4, j: 6, biome: 'mangrove', cost: { shell: 6, log: 20, berry: 10 }, holes: [[1, 1]] },
  { id: 'l4', chest: { coin: 20, shell: 5 }, chestAt: [3.4, -3.0], i: -4, j: 9, biome: 'lagoon', cost: { shell: 10, log: 24, stone: 12 }, holes: [[0, 1], [1, 1], [0, 2], [1, 2]] },
  /* the far row, past the current (step 5): Seal Cove over a plank bridge from Coconut Isle (the bridge crosses the current),
     where Sela the seal and her pups sun themselves; west of it the Blowhole Cliffs, a sea cliff with no way up but the
     blowhole in the cove below it (mesa blow: sunlagoon.js); west again Lookout Rock, a tall rock with a ladder */
  { id: 'l5', chest: { coin: 22, shell: 4 }, chestAt: [3.2, 2.8], i: 2, j: 13, biome: 'lagoon', cost: { shell: 12, log: 26, berry: 12 }, bridge: { from: 'l2', x0: 12.4, z0: 45.4, x1: 12.4, z1: 50.6 } },
  { id: 'l6', i: -1, j: 13, biome: 'pools', cost: { shell: 14, stone: 24, log: 20 }, holes: [[1, 0]], mesas: [{ id: 'l6a', dx: 0.2, dz: 1.9, w: 5.4, d: 3.6, h: 1.9, blow: 1, chest: [{ coin: 36, shell: 8, crystal: 4 }, 1.2, -0.4] }] },
  { id: 'l7', chest: { coin: 24, pearl: 2 }, chestAt: [3.4, 3.4], i: -4, j: 13, biome: 'lagoon', cost: { shell: 16, stone: 28, log: 26 }, mesas: [{ id: 'l7a', dx: -1.0, dz: -0.4, w: 3.6, d: 3.4, h: 2.4, lx: 0.6, finds: [] }] },
  /* the Whale Grotto (hidden world, sunlagoon.js): south of the sea cliff, risen once the Coral tide bell and all three
     sunken bells have rung. A great whale sleeps in its pool (holes); five giant shells on its beach are an organ */
  { id: 'l8', i: -1, j: 16, biome: 'pools', secret: 1, holes: [[0, 1], [1, 1], [0, 2], [1, 2]] },
  /* the home grew again (Leon 2026-12-13 evening, "F1": a village you lay out yourself and a big farm, Animal Crossing meets
     Stardew): home is 4 x 4 areas now. A row was added on the north and a column on the west; the shore areas (h5 the
     Meadow bridge, h7 the docks, h8 the Marsh bridge) moved out to the new edge, and these took their old places. The
     north-west quarter is the farm: h4 and the three fields hf1-hf3 (FARM_AREAS), bought one by one. The Meadow and Winter
     moved 12 m north again, the Stone and Marsh 12 m west. */
  { id: 'h9', i: -1, j: -4, biome: 'home', cost: { log: 10, stone: 4, berry: 3 } }, /* the north wood, with the kennel (was h5's place) */
  { id: 'h10', i: 2, j: -7, biome: 'home', cost: { log: 18, stone: 10, berry: 8 } }, /* the north-east wood */
  { id: 'h11', i: -4, j: -1, biome: 'rocks', cost: { log: 6, berry: 2 } }, /* the inner west, on the way to the docks (was h7's place) */
  { id: 'h12', i: -4, j: 2, biome: 'berry', cost: { log: 12, stone: 6, berry: 5 } }, /* the inner south-west (was h8's place) */
  { id: 'hf1', i: -7, j: -4, biome: 'field', cost: { log: 18, stone: 10, berry: 10 } }, /* the farm's west field */
  { id: 'hf2', i: -4, j: -7, biome: 'field', cost: { log: 18, stone: 10, berry: 10 } }, /* the farm's north field */
  { id: 'hf3', i: -7, j: -7, biome: 'field', cost: { log: 24, stone: 14, berry: 12 } } /* the farm's far corner field: the stone island's shortcut lands here */
];
/* the big island test (BIG above): every island but home is moved far off the map (so the files that dress them find their
   area and do nothing that shows), and rings of new areas grow round the 3 x 3 home until it is BIG.n areas across. Each
   ring part has a biome by where it lies: a forest to the north-west, orchards and meadows north-east, berries and rocks
   south-east, a sandy beach all along the south, a rocky coast east, mangroves west. Some hold a pond, tall grass, a hive
   or a chest, so there is something to find in every part. */
if (BIG) {
  AREAS.forEach((a) => { if ((a.id[0] === 'h' && Math.abs(Math.round((a.i + 1) / 3)) <= 1 && Math.abs(Math.round((a.j + 1) / 3)) <= 1) || a.cave) return; /* home's own 3 x 3 stays (2026-12-14: main's 4 x 4 home lost its outer row and column here) */ a.i += 400; a.secret = 1; a.gone = 1;
    if (a.bridge) { a.bridge.x0 += 400 * GS; a.bridge.x1 += 400 * GS; } }); /* bridges go with them */
  /* an even size (8: four 4 x 4 quarters, Leon 2026-12-14) cannot centre the 3 x 3 home: it sits one area west and north of the middle */
  const lo = -Math.floor((BIG.n - 1) / 2), hi = lo + BIG.n - 1, c = (lo + hi) / 2, h = (BIG.n - 1) / 2, H = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  BIG.lo = lo; BIG.hi = hi;
  const biome = (bx, bz) => {
    const edge = bx === lo || bx === hi || bz === lo || bz === hi, t = Math.floor(H(bx, bz) * 4);
    if (bz === hi) return 'lagoon'; /* the south shore: a long beach */
    if (edge && BIG.n >= 7) return bx === hi ? 'rocks' : bx === lo ? 'mangrove' : 'meadow';
    if (bx <= 0 && bz <= 0) return ['wood', 'wood', 'home', 'wood'][t];
    if (bx > 0 && bz <= 0) return ['orchard', 'meadow', 'meadow', 'wood'][t];
    if (bx > 0) return ['berry', 'rocks', 'clay', 'berry'][t];
    return ['wood', 'home', 'berry', 'wood'][t];
  };
  for (let bz = lo; bz <= hi; bz++) for (let bx = lo; bx <= hi; bx++) {
    if (Math.abs(bx) <= 1 && Math.abs(bz) <= 1) continue;
    if (Math.abs(bx - c) + Math.abs(bz - c) > 2 * h - 1) continue; /* the corners stay sea, so the island is not a square */
    const A = { id: 'b' + (bx - lo) + '_' + (bz - lo), i: -1 + 3 * bx, j: -1 + 3 * bz, biome: biome(bx, bz) }, u = H(bx + 0.5, bz), v = H(bx, bz + 0.5);
    AREAS.push(A);
  }
  /* the neighbour island (grey-box, Leon 2026-12-14): Frost Peaks, a 4 x 4 snow island one square of sea east of the big
     island, over a plank bridge from its east shore. Laid out as the template's four quarters: the Landing (south-west,
     the camp's chest and a hot spring), the Pine Slope (north-west, a lookout rock), the Frozen Lake (south-east, the ice
     field) and the Peak (north-east, three rock tables stacked, the top one holding the island's prize). Two corners stay
     sea so it reads as an island, not a block. It is a layout test: none of it has its own art yet. */
  const I0 = 3 * hi + 3, J0 = -13, from = 'b' + (hi - lo) + '_' + (0 - lo), F = {}; /* 8 x 8 areas (Leon 2026-12-14: 4 x 4 felt cramped once split in quarters): four 4 x 4 quarters */
  const x0 = (3 * hi + 1.5) * GS - 0.6;
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
    if (Math.abs(k - 3.5) + Math.abs(r - 3.5) > 6) continue; /* the corners stay sea */
    const u = H(k + 41.5, r), v = H(k, r + 41.5), peak = k >= 4 && r <= 3, A = { id: 'f' + k + '_' + r, i: I0 + 3 * k, j: J0 + 3 * r, biome: 'snow' };
    A.finds = [['frostflower', (u - 0.5) * 8, (v - 0.5) * 8]]; if (v > 0.6) A.finds.push(['frostflower', (v - 0.5) * -7, (u - 0.5) * 7]);
    if (H(r + 7, k) > 0.78 && !(k === 0 && r === 4)) A.chest = { coin: 6 + Math.round(u * 10), crystal: 1 + Math.round(v * 2) };
    F[k + '_' + r] = A; AREAS.push(A);
  }
  const at = (k, r, o) => Object.assign(F[k + '_' + r], o);
  at(0, 4, { chest: { coin: 6, berry: 4 }, chestAt: [2.4, 3.0], bridge: { from, x0, z0: 0, x1: x0 + GS + 1.2, z1: 0 } }); /* the camp: where the bridge comes in */
  at(2, 6, { ponds: [[0.4, -0.6, 2.2]] }); /* the hot spring */
  at(1, 1, { mesas: [{ id: 'flook', dx: 0.6, dz: -0.4, w: 3.6, d: 3.2, h: 2.2, finds: [['frostflower', 0, -0.4]] }] }); /* the lookout on the pine slope */
  at(6, 1, { mesas: [{ id: 'fpk1', dx: 0.2, dz: 0.4, w: 9.4, d: 8.6, h: 1.4, finds: [['frostflower', 3.4, 2.8]] },
    { id: 'fpk2', par: 'fpk1', dx: -0.2, dz: -0.6, w: 5.8, d: 5.0, h: 1.3 },
    { id: 'fpk3', par: 'fpk2', dx: -0.4, dz: -1.2, w: 3.0, d: 2.4, h: 1.2, chest: [{ coin: 30, crystal: 6 }, 0, -0.2] }] }); /* the peak */
  at(5, 5, { ice: { dx: 0.5, dz: -0.4, nx: 7, nz: 6, stop: [[0, 2], [6, 2], [3, 0], [3, 5], [0, 3], [1, 4], [4, 3]], gem: [[3, 2]] } }); /* the frozen lake */
  at(6, 6, { ponds: [[-0.8, 0.6, 2.6]] }); at(4, 6, { ponds: [[1.0, -1.0, 1.8]] }); /* more of the lake shore */
}
const FARM_AREAS = ['h4', 'hf1', 'hf2', 'hf3']; /* the farm quarter of home (steps to come: hoe, seeds, water, grow, ship) */
/* shortcuts (Leon, 2026-11-27): the first way to a far place may be long, but once Pip has reached it a short way back
   opens by itself. Each is a plank bridge between two areas that builds itself, free, when both are owned (isle.js).
   The stone island: the mine and its lift are the first way there; after that a bridge runs to the west meadow. */
/* the Bee Queen's walled garden in the far corner of the meadow (garden.js): the wall's box, the gate's place along the east wall, the hive and the chest inside */
const GARDEN = { A: 'm4', x0: -16.9, x1: -11.3, z0: -56.9, z1: -53.5, gate: -55.2, hive: [-15.6, -55.2], chest: [-12.6, -56.2], door: -14.4 }; /* door: the round hedge door in the north wall, to the Garden of Giant Flowers (giant.js) */
const SHORTS = BIG ? [] : [{ id: 'sm', need: ['s2', 'hf3'], bridge: { x0: -46.6, z0: -26.2, x1: -29.4, z1: -26.2 } }]; /* 2026-12-13 (areas-4): the home grew to 4 x 4, so the stone's shortcut lands in the farm's far corner field (hf3) */
/* the special finds (finds.js): what each find node gives, how many, and the tool level it needs */
const FINDS = ['honey', 'copper', 'iron', 'glow', 'reed', 'pearl', 'ember', 'frost', 'shell'];
const FIND_NODE = { hive: { t: 'honey', n: 1, tier: 1 }, copper: { t: 'copper', n: 2, tier: 1 }, iron: { t: 'iron', n: 2, tier: 2 }, glow: { t: 'glow', n: 1, tier: 3 }, reeds: { t: 'reed', n: 2, tier: 1, hand: 1 }, clam: { t: 'pearl', n: 1, tier: 1, hand: 1 }, cinder: { t: 'ember', n: 1, tier: 3 } };
/* the ember island (ember.js): the volcano in its corner, the two lava streams (the points each runs through), and where
   each can be cooled into a crossing (a, b: the ends of the slab; ring: where Pip stands to cool it; n: crystals it takes) */
const EMBER = { cone: [32.2, 23.8, 2.4], lava: [[[30.6, 25.6], [27.2, 27.2], [24, 27.6], [21.4, 29.8]], [[32.0, 26.2], [30.2, 29.5], [29.6, 34.6]]],
  cross: [{ id: 'a', a: [25.6, 26.3], b: [25.6, 28.5], ring: [25.6, 25.75], n: 6 }, { id: 'b', a: [28.9, 31.4], b: [31.1, 31.7], ring: [28.3, 31.35], n: 10 }], cool: {} };
/* the great lava river down the east edge of the ash fields (glass.js): the points it runs through, half its width, and
   the row of stepping stones it sets into (a to b) once Pip has thrown the frost flowers in (cool) */
EMBER.river = { pts: [[45.3, 34.5], [45.3, 36.8], [45.15, 38.8], [45.1, 41], [45.2, 43], [45.15, 44.8], [45.2, 46.9]], w: 0.85, a: [44.15, 41], b: [46.25, 41], cool: 0 };
/* how far a point is from the nearest lava (below 0: in it), not counting where a cooled slab lies */
function emberLava(x, z) {
  for (const c of EMBER.cross) if (EMBER.cool[c.id] && segD(x, z, c.a[0], c.a[1], c.b[0], c.b[1]) < 0.8) return 1;
  let d = 9; for (const L of EMBER.lava) for (let k = 0; k + 1 < L.length; k++) d = Math.min(d, segD(x, z, L[k][0], L[k][1], L[k + 1][0], L[k + 1][1]) - 0.75);
  const R = EMBER.river; if (x > 43 && z > 33 && !(R.cool && segD(x, z, R.a[0], R.a[1], R.b[0], R.b[1]) < 0.7)) for (let k = 0; k + 1 < R.pts.length; k++) d = Math.min(d, segD(x, z, R.pts[k][0], R.pts[k][1], R.pts[k + 1][0], R.pts[k + 1][1]) - R.w - 0.13);
  return d;
}
const TIDE = { low: true, u: 0 }; /* the coral beach's tide (coral.js): low = the stepping stones are bare */
FIND_NODE.hive.hand = 1;
FIND_NODE.frostflower = { t: 'frost', n: 1, tier: 1, hand: 1 }; /* frost flowers in the winter island's snow (hollow.js) */
/* the marsh raft (marsh.js): where it lies at the east bank and at the west bank, and where it is now (on: lying still, so Pip may step on) */
const RAFT = { e: [-38.95, 7.6], w: [-41.05, 16.4], x: -38.95, z: 7.6, on: true };
/* a square's chest: a tool (a word) or a treasure (what is inside). Every square holds something worth the price (Leon,
   2026-11-27): a friend, a wonder, a way on, or at least a treasure chest. It stands in the middle unless chestAt says where. */
const chestAt = (a) => (a.chestAt ? [a.cx + a.chestAt[0], a.cz + a.chestAt[1]] : [a.cx, a.cz - 0.4]);
const AREA_BY = {}; AREAS.forEach((a) => { AREA_BY[a.id] = a; a.cx = (a.i + 1) * GS; a.cz = (a.j + 1) * GS; });
/* what each biome looks like: a tint over the grass */
const BIOME_BEACH = { wood: '#8a7a55', mangrove: '#8f7f5a', lagoon: '#f8e8bf', pools: '#bdb4a2', ember: '#4a403a', ash: '#4a403a', coral: '#f6e7bd', marsh: '#8f8259', snow: '#c9dcf2', stone: '#a9a79c', clay: '#b9906e', cave: '#5d5249' }; /* the rim and the cliff under each island */
const BIOME_TINT = { wood: ['#3f7d3c', 0.2], mangrove: ['#4f8a4a', 0.5], lagoon: ['#f4e2b0', 0.9], pools: ['#cfc6b0', 0.6], home: null, rocks: ['#c9c58f', 0.18], berry: ['#7fbf5a', 0.15], meadow: ['#b4e05e', 0.24], field: ['#c8d873', 0.3], orchard: ['#d7e07a', 0.2], stone: ['#9fa592', 0.5], clay: ['#c9a27a', 0.38], cave: ['#5d5249', 0.82], snow: ['#cfe0f6', 1], marsh: ['#5f8f4c', 0.5], coral: ['#f1dfae', 0.92], ember: ['#403936', 0.93], ash: ['#4d4440', 0.9] };
/* the land: WALK = squares Pip may walk on (areas owned), LAND = squares drawn as land (owned, plus each island's first area
   so it can be seen across the sea). Both are read from the save right away, because the ground is drawn before the game starts. */
const WALK = new Uint8Array(GWN * GWN), LAND = new Uint8Array(GWN * GWN), AREA_AT = new Int16Array(GWN * GWN).fill(-1);
const HAS = {}; /* areas owned */
/* ?new=1 starts a new island (for testing) */
try { if (/[?&]new=1/.test(location.search)) localStorage.removeItem(SAVE_KEY); } catch (e) {}
/* a ?try save made for another state starts over, so each state is set up on a clean island (trial.js) */
try { if (ISLE_TRY) { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && (!s.isle || s.isle.tryAs !== ISLE_TRY)) localStorage.removeItem(SAVE_KEY); } } catch (e) {}
/* 2026-12-13 the home grew to 3 x 3 squares and the islands to the north and west moved out (areas-3). A save made on the
   areas-2 map keeps everything it has; it is given the five new home squares, since the Meadow and Marsh bridges now start on them. */
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  if (s && s.isle && s.isle.map === 'areas-2') { s.isle.map = 'areas-3'; s.isle.areas = s.isle.areas || {}; if (Object.keys(s.isle.areas).length > 1) ['h4', 'h5', 'h6', 'h7', 'h8'].forEach((k) => { s.isle.areas[k] = 1; }); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); }
  /* 2026-12-13 evening the home grew to 4 x 4 (areas-4): h5, h7 and h8 moved out to the new edge and h9, h11 and h12 took
     their old places. A save that owned one of them is given both, so nothing it had sinks and its bridges still start on land. */
  if (s && s.isle && s.isle.map === 'areas-3') { s.isle.map = MAP_V; const A = s.isle.areas = s.isle.areas || {}; [['h5', 'h9'], ['h7', 'h11'], ['h8', 'h12']].forEach(([o, n]) => { if (A[o]) A[n] = 1; }); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } } catch (e) {}
function areaSquares(a, f) { for (let i = a.i; i < a.i + 3; i++) for (let j = a.j; j < a.j + 3; j++) { if (a.holes && a.holes.some((h) => h[0] === i - a.i && h[1] === j - a.j)) continue; f(i, j); } }
function areaMark(a) { HAS[a.id] = 1; areaSquares(a, (i, j) => { WALK[gIdx(i, j)] = 1; if (!a.cave) LAND[gIdx(i, j)] = 1; }); if (typeof seaShoreDirty === 'function') seaShoreDirty(); }
AREAS.forEach((a, k) => { areaSquares(a, (i, j) => { AREA_AT[gIdx(i, j)] = k; if (a.bridge || a.lift) LAND[gIdx(i, j)] = 1; /* the mine is not land: from outside there is only sea there (Leon 2026-11-28: the mine must not be seen from the shores) */ }); });
if (SHOW) try { const s = fresh(), I = s.isle; AREAS.forEach((a) => { if (!a.cave) I.areas[a.id] = 1; }); I.ruins = { h3: 1, s1: 1, w1: 1 }; I.folk = { smith: 3, baker: 3, mason: 3, knitter: 3, miner: 3 };
  I.mon = { harbor: 1, windmill: 1, lighthouse: 1, tower: 1 }; I.keys = { rope: 2, map: 2, icepick: 2 }; I.done = 1; delete I.camp; I.bld = { tent: 1, fire: 1, tool: 3, dog: 2, torch: 2, coat: 1, boots: 1 }; /* the torch is owned, so the ways down to the mine can be tried (entr.js) */ I.tools.pick = 1; I.seen = { torch: 1, coat: 1, boots: 1 };
  localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) {}
/* the open island: every square that can be bought is bought (the hidden worlds still wait behind their sealed places), the
   bridges' keys are used, the mine's rubble is gone and its cart runs, and Pip has the torch and the scooter, so every place
   can be walked to, with every tool and piece of gear (below). The friends, monuments, island crafts, chests and wonders are all still there to do. It runs on every
   load, so squares added to the game later are bought here too; the rest of the save (stores, tools, friends) is kept. */
if (ISLE_OPEN) try {
  let s = null; try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
  if (!s || s.v !== 1 || !s.isle || s.isle.map !== MAP_V) s = fresh();
  if(cottageStreet){
    s=fresh();s.sound=false;s.isle.folk={mason:3,knitter:3,miner:3};
  }
  const I = s.isle; I.areas = I.areas || {}; AREAS.forEach((a) => { if (!a.cave && !a.secret) I.areas[a.id] = 1; });
  I.keys = I.keys || {}; ['rope', 'map', 'icepick'].forEach((k) => { I.keys[k] = 2; });
  I.mine = I.mine || {}; I.mine.g1 = 1; I.mine.g2 = 1; I.mine.cart = 1;
  /* Leon 2026-12-02: "unlock all tools so the player can unlock all monuments". Every tool and piece of gear is in the
     backpack from the start: the pickaxe and the big backpack (the camp chests), the copper, iron and star tool pairs (so
     every tree, rock, find and sealed place can be worked), and all the gear (torch, raincoat, snow boots, lantern, scooter,
     swim ring, diving mask, flippers). The axe and pick sharpening at the anvil is still there to buy. */
  I.tools = I.tools || {}; I.tools.pick = 1; I.tools.bag = 1;
  const GEAR_ALL = ['torch', 'coat', 'boots', 'lantern', 'scooter', 'ring', 'mask', 'flippers'];
  delete I.camp; I.bld = I.bld || {}; ['tent', 'fire', 'crate', 'kennel', 'stump'].forEach((k) => { I.bld[k] = Math.max(1, I.bld[k] || 0); }); /* the open island has the whole camp */ GEAR_ALL.concat(['tool2', 'tool3', 'tool4']).forEach((k) => { I.bld[k] = Math.max(2, I.bld[k] || 0); });
  I.seen = I.seen || {}; GEAR_ALL.forEach((k) => { I.seen[k] = 1; }); s.moved = true;
  localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) {}
(function () {
  let I = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1 && s.isle && s.isle.map === MAP_V) I = s.isle; } catch (e) {}
  AREAS.forEach((a) => { if (a.start || a.cave || (I && I.areas && I.areas[a.id])) areaMark(a); });
})();
const owned = (i, j) => gIn(i, j) && WALK[gIdx(i, j)] === 1;
const drawn = (i, j) => gIn(i, j) && LAND[gIdx(i, j)] === 1;
const areaAt = (x, z) => { const i = gCell(x), j = gCell(z); return gIn(i, j) && AREA_AT[gIdx(i, j)] >= 0 ? AREAS[AREA_AT[gIdx(i, j)]] : null; };
/* distance from a point to square (i, j) (0 inside it) */
function boxD(x, z, i, j) { const dx = Math.max(Math.abs(x - i * GS) - GS / 2, 0), dz = Math.max(Math.abs(z - j * GS) - GS / 2, 0); return Math.hypot(dx, dz); }
/* signed distance to the coast of a set of squares: below 0 on land (how far in), above 0 at sea (how far out) */
function gSdfBox(on, x, z) {
  const ci = gCell(x), cj = gCell(z); let d = 3;
  if (on(ci, cj)) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && !on(ci + a, cj + b)) d = Math.min(d, boxD(x, z, ci + a, cj + b)); return -d; }
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (on(ci + a, cj + b)) d = Math.min(d, boxD(x, z, ci + a, cj + b));
  return d;
}
/* ---------- a coast that is not a ruler line (Leon, 2026-11-27) ----------
   The land is still bought in squares, but where a square's edge faces open sea the coast now wanders: coves cut in (up to
   1.8 m), small capes reach out (up to 0.9 m), and a square may hold a pond (area.ponds: [dx, dz, r]). It is one fixed
   field over the world (COAST.F, a value every half metre, made once): metres to add to the square coast's distance.
   The field is 0 where the coast must stay as it was: next to another area (a square bought later must meet this one in a
   straight line, and its sign stands there), in the mine, and round everything that stands near a shore (COAST.keep). */
const COAST = { st: 0.5, x0: (GI0 - 0.5) * GS - 2, n: 0, F: null,
  /* things set by hand near a shore that the lists below do not know: [x, z, r] */
  keep: [[0, 0, 3.4], [54.6, 6.4, 2.6], [-76.6, -52, 8.2]] }; /* the Sky Garden keeps a square rim under its cloud bank (sky.js); the second: the diver's stand on the lagoon shore (seagarden.js) */
COAST.keep.push([12.8, 45.2, 2.0]); /* Coconut Isle's big palm on its south shore (sunlagoon.js: SL_PALM) */
for (let k = 0; k <= 6; k++) COAST.keep.push([46 + k * 2, -10, 1.7], [46 + k * 2, 2, 1.7], [58, -10 + k * 2, 1.7]); /* the Sea Garden's reef rim stands on a straight shore */
for (let k = 0; k < 8; k++) COAST.keep.push([52 + Math.cos(k * 0.7854) * 5.2, -56 + Math.sin(k * 0.7854) * 5.2, 1.5]); COAST.keep.push([47.2, -61, 1.4], [47.2, -51, 1.4]); /* the Summer Hollow's rim and its two west corners (hollow.js) */
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function coastMake() {
  const st = COAST.st, n = COAST.n = Math.ceil((GWN * GS + 4) / st) + 1, F = COAST.F = new Float32Array(n * n), K = COAST.keep.slice();
  AREAS.forEach((a) => { const P = (dx, dz, r) => K.push([a.cx + dx, a.cz + dz, r]);
    if (a.bridge) { const b = a.bridge; K.push([b.x0, b.z0, 3], [b.x1, b.z1, 3]); }
    (a.finds || []).forEach((f) => P(f[1], f[2], 1.9)); if (a.ruin) P(a.ruin[0], a.ruin[1], 2.8); if (a.lift) P(a.lift[0], a.lift[1], 3.2); if (a.stairs) P(a.stairs[0], a.stairs[1], 2.6); if (a.chest) { const c = chestAt(a); K.push([c[0], c[1], 1.8]); }
    (a.mesas || []).forEach((m) => { if (!m.par) P(m.dx, m.dz, Math.hypot(m.w, m.d) / 2 + 0.8); }); if (a.ice) P(a.ice.dx, a.ice.dz, Math.hypot(a.ice.nx, a.ice.nz) / 2 + 1.2); });
  SHORTS.forEach((S) => { const b = S.bridge; K.push([b.x0, b.z0, 3], [b.x1, b.z1, 3]); });
  K.push([FERRY.x - 1.5, FERRY.z, 4], [CARGO.x0 - 1, CARGO.z, 3], [TENT.x, TENT.z, 2.2], [RAFT.e[0], RAFT.e[1], 3.4], [RAFT.w[0], RAFT.w[1], 3.4], [EMBER.cone[0], EMBER.cone[1], EMBER.cone[2] + 2]); EMBER.lava.forEach((L) => L.forEach((q) => K.push([q[0], q[1], 2.2]))); EMBER.cross.forEach((c) => K.push([c.ring[0], c.ring[1], 2])); EMBER.river.pts.forEach((q) => K.push([q[0], q[1], 2]));
  Object.values(DOCKS).forEach((D) => K.push([D.x, D.z, 2.6]));
  for (let k = 0; k <= 4; k++) K.push([GARDEN.x0 + (GARDEN.x1 - GARDEN.x0) * k / 4, GARDEN.z0, 2.2], [GARDEN.x0, GARDEN.z0 + (GARDEN.z1 - GARDEN.z0) * k / 4, 2.2]);
  Object.values(LOOP_SITES).forEach((m) => K.push([m.x, m.z, 2.6], [m.x + m.sx, m.z + m.sz, 1.2], [m.x + m.mx, m.z + m.mz, 1.4])); Object.values(HAMLET_AT).forEach((H) => { H.h.forEach((h) => K.push([h[0], h[1], 1.7])); K.push([H.crate[0], H.crate[1], 2]); });
  TRAILS.forEach((L) => { for (let k = 0; k + 1 < L.length; k++) { const m = Math.max(1, Math.ceil(Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]) / 1.2)); for (let j = 0; j <= m; j++) K.push([L[k][0] + (L[k + 1][0] - L[k][0]) * j / m, L[k][1] + (L[k + 1][1] - L[k][1]) * j / m, 1.1]); } });
  const at = (i, j) => (gIn(i, j) ? AREA_AT[gIdx(i, j)] : -1);
  for (let q = 0; q < n; q++) for (let p = 0; p < n; p++) {
    const x = COAST.x0 + p * st, z = COAST.x0 + q * st, ci = gCell(x), cj = gCell(z); let A0 = -1, d0 = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = at(ci + a, cj + b); if (k < 0) continue; const d = boxD(x, z, ci + a, cj + b); if (d < d0) { d0 = d; A0 = k; } }
    if (A0 < 0 || AREAS[A0].cave) continue;
    let dO = 9; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = at(ci + a, cj + b); if (k >= 0 && k !== A0) dO = Math.min(dO, boxD(x, z, ci + a, cj + b)); }
    let amp = sstep(0.8, 3.2, dO); if (amp <= 0) continue;
    for (const [kx, kz, r] of K) { const d = Math.hypot(x - kx, z - kz); if (d < r + 1.8) { amp *= sstep(r, r + 1.8, d); if (amp <= 0) break; } }
    if (amp <= 0) continue;
    const w = Math.sin(x * 0.55 + Math.sin(z * 0.31) * 1.9 + 1.3) * Math.cos(z * 0.47 - Math.sin(x * 0.23) * 1.6) * 1.25 + Math.sin(x * 1.3 - z * 0.9 + 0.7) * 0.3 + Math.sin(z * 1.7 + x * 0.4) * 0.22, v = clamp(w, -1, 1);
    F[q * n + p] = (v > 0 ? v * 1.8 : v * 0.9) * amp;
  }
}
function coastW(x, z) {
  if (!COAST.F) coastMake();
  const n = COAST.n, fx = (x - COAST.x0) / COAST.st, fz = (z - COAST.x0) / COAST.st, i = Math.floor(fx), j = Math.floor(fz); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return 0;
  const u = fx - i, v = fz - j, F = COAST.F, o = j * n + i; return (F[o] * (1 - u) + F[o + 1] * u) * (1 - v) + (F[o + n] * (1 - u) + F[o + n + 1] * u) * v;
}
function gSdfOf(on, x, z) {
  let d = gSdfBox(on, x, z) + coastW(x, z);
  if (d < 0) { const ci = gCell(x), cj = gCell(z), k = gIn(ci, cj) ? AREA_AT[gIdx(ci, cj)] : -1, A = k >= 0 ? AREAS[k] : null;
    if (A && A.ponds) for (const [dx, dz, r] of A.ponds) { const ox = x - A.cx - dx, oz = z - A.cz - dz; d = Math.max(d, r + 0.28 * Math.sin(Math.atan2(oz, ox) * 3 + dx) - Math.hypot(ox, oz)); } }
  return d;
}
/* how far a point is inside the land there can ever be (every area bought): what grows or stands by seed asks this, so
   nothing lands in a cove or a pond */
const landSdf = (x, z) => gSdfOf((i, j) => gIn(i, j) && AREA_AT[gIdx(i, j)] >= 0, x, z);
const gSdf = (x, z) => gSdfOf(owned, x, z);
const drawSdf = (x, z) => gSdfOf(drawn, x, z);
/* Heron Isle (heron.js; here, because the coast and the walking rules need it before that file is read): where the heron
   waits on the marsh shore and where it lands on the isle (each: the heron, and the ring Pip stands on), the lily bud, the
   Firefly Tree, the giant lily pads Pip can walk on ([x, z, r]; the first five are the frog choir's), and the stretches of
   the isle's coast that must not wander */
const HERON = { shore: [-49.7, 29.4], ring0: [-48.4, 28.9], bud: [-48.9, 31.2], land: [-56.5, 34.4], ring1: [-55.2, 35.0], tree: [-52, 34.8], bay: [-51.7, 39.9, 4.0],
  pads: [[-54.43, 39.12, 0.8], [-53.55, 37.44, 0.8], [-51.7, 36.54, 0.8], [-49.94, 37.57, 0.8], [-48.87, 39.09, 0.8], [-54.15, 41.35, 1], [-52.92, 41.55, 1], [-51.7, 41.4, 1], [-50.47, 41.55, 1], [-49.25, 41.35, 1]],
  keep: [[-58, 31.2, 1.5], [-58, 33, 1.5], [-58, 34.6, 1.4], [-58, 38.6, 1.5], [-58, 40.6, 1.4], [-56.6, 42, 1.4], [-53.4, 42, 1.3], [-51.7, 42, 1.3], [-50, 42, 1.3], [-46, 31.2, 1.5], [-46, 33, 1.5], [-46, 34.9, 1.4], [-46, 38.3, 1.6], [-46, 40.8, 1.4], [-47.4, 42, 1.4]] };
COAST.keep.push(...HERON.keep);
for (let k = 0; k <= 4; k++) COAST.keep.push([-6 + k * 2, 66, 1.7], [2, 66 + k * 2, 1.7], [-6, 62 + k, 1.6]); for (let k = 0; k <= 6; k++) COAST.keep.push([6, 62 + k * 2, 1.7]); COAST.keep.push([4, 74, 1.7], [6, 74, 1.7]); /* the Whale Grotto's shelf (whale.js): rock walls stand along it, its pool is a clean corner */
/* where Pip may walk: owned areas, and the bridges built to them. m: keep that much further in from the coast (the pets do,
   isledog.js PET_M), while the planks of bridges and docks stay as they are */
function walkSdf(x, z, m) {
  let d = gSdf(x, z) + (m || 0);
  d = Math.min(d, segD(x, z, FERRY.x, FERRY.z, FERRY.x - 3.0, FERRY.z) - 0.55); /* the farm boat's dock: its pad is out on the planks (ferry.js) */
  for (const a of AREAS) if (a.bridge && HAS[a.id] && (!a.bridge.tide || TIDE.low)) { const b = a.bridge; d = Math.min(d, segD(x, z, b.x0, b.z0, b.x1, b.z1) - 0.72); }
  for (const S of SHORTS) if (S.on) { const b = S.bridge; d = Math.min(d, segD(x, z, b.x0, b.z0, b.x1, b.z1) - 0.72); }
  if (CARGO.on) d = Math.min(d, segD(x, z, CARGO.x0, CARGO.z, CARGO.x1 + 0.25, CARGO.z) - 0.5); /* the cargo quay's planks */
  for (const k in DOCK_ON) { const D = DOCKS[k]; d = Math.min(d, segD(x, z, D.x - D.out[0] * 0.5, D.z - D.out[1] * 0.5, D.x + D.out[0] * 1.55, D.z + D.out[1] * 1.55) - 0.5); } /* out along a dock's planks */
  if (HAS.r0) { d = Math.min(d, segD(x, z, RAFT.e[0] + 1.5, RAFT.e[1], RAFT.e[0] + 0.5, RAFT.e[1]) - 0.6, segD(x, z, RAFT.w[0] - 1.5, RAFT.w[1], RAFT.w[0] - 0.5, RAFT.w[1]) - 0.6); /* the raft's two jetties, and the raft while it lies still */
    if (RAFT.on) d = Math.min(d, Math.hypot(x - RAFT.x, z - RAFT.z) - 0.85); }
  if (HAS.r5 && z > 30) for (const q of HERON.pads) d = Math.min(d, Math.hypot(x - q[0], z - q[1]) - q[2]); /* the giant lily pads round Heron Isle */
  if (HAS.r5 && z > 35 && z < 42.6 && x > -56.6 && x < -46.8) d = Math.min(d, Math.max(Math.hypot(x - HERON.bay[0], z - HERON.bay[1]) - HERON.bay[2], z - 41.9)); /* the frogs' bay is shallow: Pip wades straight from frog to frog (Leon 2026-12-02: no bad pathing) */
  if (HAS.e0 && x > 21 && z > 21) d = Math.max(d, -emberLava(x, z) - 0.2, EMBER.cone[2] - Math.hypot(x - EMBER.cone[0], z - EMBER.cone[1]) - 0.2); /* lava and the volcano are no ground to walk on */
  return d;
}
/* keep a point where Pip may walk: slide it down the slope of walkSdf; if that finds nothing, pull it back toward Pip */
/* Sun Lagoon's water (sunlagoon.js): the calm water Pip may swim in once he has the swim ring. Two boxes: the lagoon
   itself, and a strip along the home island's south beach (so Pip can wade in from the bakery's shore). Below 0 inside. */
const SUN_L = { x0: -18.5, x1: 18.5, z0: 20, z1: 75.5, nx0: -6.5, nx1: 18.5, nz0: 16.2 };
function slSdf(x, z) { const L = SUN_L; return Math.min(Math.max(L.x0 - x, x - L.x1, L.z0 - z, z - L.z1), Math.max(L.nx0 - x, x - L.nx1, L.nz0 - z, z - L.z0 - 1)); }
const slCan = () => !inCave && typeof gearHas === 'function' && gearHas('ring'); /* Pip may swim */
const swimSdf = (x, z, m) => Math.min(walkSdf(x, z, m), slSdf(x, z) + 0.2); /* where Pip may be: land, or the lagoon */
/* sw: Pip himself (and the point he heads for) may swim; drops and pets never do */
function wClamp(v, m, sw) {
  const f = sw && slCan() ? swimSdf : walkSdf;
  let s = f(v.x, v.z, m); if (s < -0.2) return v;
  for (let k = 0; k < 10 && s >= -0.2; k++) { const e = 0.05, gx = f(v.x + e, v.z, m) - f(v.x - e, v.z, m), gz = f(v.x, v.z + e, m) - f(v.x, v.z - e, m), l = Math.hypot(gx, gz);
    if (l < 1e-5) break; const st = s + 0.24; v.x -= gx / l * st; v.z -= gz / l * st; s = f(v.x, v.z, m); }
  if (s >= -0.2 && typeof pip !== 'undefined' && pip) { const px = pip.position.x, pz = pip.position.z; for (let k = 0; k < 12 && s >= -0.2; k++) { v.x += (px - v.x) * 0.35; v.z += (pz - v.z) * 0.35; s = f(v.x, v.z, m); } }
  return v;
}
// The two mobile modes supply their own terrain and use the browser's native cadence.
const mobileIsland=terrainMode==='northwest' && /[?&](?:mode=westbay|opening=landing)(&|$)/.test(location.search);
const ISLAND = { ownTerrain:mobileIsland, a: 20, b: 18, wob: [], cape: null, plaza: 1.95, pavedRadius: 2.95, walk: 1.5, maskW: 2816, maskH: 2432, detW: 3072, detH: 3072, detN: 5, sea: BIG ? 420 : 232, maskSoft: 1, ring: { rx: 3, rz: 3, w: 0 }, /* no ring road: w 0 (pets still wander round it) */ roads: [[0, -1.9, 0, -5.9, 0.5, 1], [-1.9, 0, -3.1, -1.5, 0.38, 1], [1.4, -1.4, 2.7, -1.7, 0.36, 1],
    /* the settlement fills the whole first island (Leon, 2026-11-25): an east street to the smithy (h1), a south street to the bakery (h2), two cross streets that meet at the village green (h3) */
    [1.9, 0, 6, 0, 0.5, 1], [6, 0, 8.4, 2.2, 0.5, 1], [8.4, 2.2, 16.2, 2.2, 0.5, 1], [0, 1.9, 0, 6, 0.5, 1], [0, 6, 1.2, 8, 0.5, 1], [1.2, 8, 1.2, 16.2, 0.5, 1],
    [7.5, 1.5, 7.5, 11, 0.45, 1], [1.0, 7.5, 16.2, 7.5, 0.45, 1], [7.5, 7.5, 7.51, 7.5, 1.7, 2], [15.3, 2.2, 15.3, -0.7, 0.36, 1], [1.2, 15.1, -1.2, 15.1, 0.36, 1]],
  roadOk: (x, z) => { const i = gCell(x), j = gCell(z); return !!WALK[gIdx(i, j)]; },
  /* the settlement's streets show on owned land; an island's trails show on any of its land, risen or not (what has not risen lies under the sea), so nothing needs painting again when a square rises */
  roadShow: (x, z) => { const A = areaAt(x, z); return A && !A.cave && A.id[0] !== 'h' ? landSdf(x, z) < -0.06 : isleD(x, z) < 0.99 && !!WALK[gIdx(gCell(x), gCell(z))]; }, /* a road shows only on land that is owned */ trees: [],
  box: { x0: -5.4, x1: 5.4, z0: -5.4, z1: 5.4 }, /* pets keep inside this (the area Pip is in) */
  d: (x, z) => 1 + drawSdf(x, z) / 6, clamp: (v) => wClamp(v, 0, 1),
  gw: BIG ? 252 : 172, gh: 164, gx: BIG ? 36 : -24, gz: -4, /* (2026-12-13 areas-4: 24 m more west and north) */ /* (2026-12-13: 24 m wider to the west, the stone and marsh moved out) */ /* (2026-11-30: 16 m taller and 8 m further south, for Sun Lagoon's southern islets) */ /* the ground covers the whole world, the cave hill too */
  puddles: [[-2.2, 3.0, 0.9, 0.4], [2.8, -3.2, 0.8, 1.2], [2.9, 3.4, 0.7, 0.2], [-3.3, -0.9, 0.8, 1.5], [0.4, -3.6, 0.6, 0.9]], /* rain puddles in the start area (the farm's lie on its roads) */
  beachAt: (x, z) => { let a = areaAt(x, z); for (let k = 0; !a && k < 4; k++) a = areaAt(x + [1.5, -1.5, 0, 0][k], z + [0, 0, 1.5, -1.5][k]); return a ? BIOME_BEACH[a.biome] : null; },
  tint: (x, z, c) => { let a = areaAt(x, z); for (let k = 0; !a && k < 4; k++) a = areaAt(x + [1.2, -1.2, 0, 0][k], z + [0, 0, 1.2, -1.2][k]); /* a cape reaches past its square */ const t = a && BIOME_TINT[a.biome]; if (t) c.lerp(new T.Color(t[0]), t[1]); } };
/* the ways down to the mine (entr.js; Leon, 2026-11-28: a test of two real 3D shapes side by side). pit: steps cut into
   the ground between x - hw and x + hw, from the rim at z1 (south) down to the mouth in the wall at z0 (north), D deep.
   mound: a boulder with the mouth built into its south face. Here, because the ground's paving is painted, and the coast
   and what grows are laid out, before that file is read. */
const ENTR = { pit: { x: 11.2, z0: 13.3, z1: 16.1, hw: 0.8, D: 1.4 }, mound: { s: 0.8 } }; /* the mound stands on the stone island's lift spot (s0.lift) */
ISLAND.roads.push([ENTR.pit.x, ENTR.pit.z0 + 1.0, ENTR.pit.x, ENTR.pit.z1 + 0.45, 1.4, 2]);
COAST.keep.push([ENTR.pit.x, ENTR.pit.z1, 2.4]);
{ const A = AREA_BY.s0, x = A.cx + A.lift[0], z = A.cz + A.lift[1], s = ENTR.mound.s; ISLAND.roads.push([x, z + 0.3 * s, x, z + 2.3 * s, 0.72, 1]); }
ISLE_KEEPS.push((a, x, z) => a.id === 'h3' && Math.abs(x - ENTR.pit.x) < 2.3 && z > ENTR.pit.z0 - 2.4 && z < ENTR.pit.z1 + 1.8);
/* the settlement fills the whole first area (Leon, 2026-11-25): a cobbled plaza round the campfire in the middle, dirt roads to
   the bridge and to the two neighbour areas, and a home in each corner */
const FIRE = { x: 0, z: 0 }, TENT = { x: -3.3, z: -2.9 };
/* where the settlement's buildings stand (here, because the land is filled before the files that build them are read) */
const FORGE = { x: 14.0, z: -2.6 }, ANVIL = { x: 15.3, z: -2.1 }, SMITH_AT = { x: 15.3, z: -2.62 }, ANVIL_RING = { x: 15.3, z: -1.35 };
const OVEN = { x: -2.0, z: 14.0 }, BAKER_AT = { x: -1.1, z: 14.3 }, OVEN_RING = { x: -2.0, z: 15.1 };
const WELL = { x: 7.5, z: 7.5 };
const BOARD = { x: 10.2, z: 8.4 }; /* the friends board stands on the village green (h3) since 2026-12-13: the camp in h0 was too crowded */
/* the island loop (loop.js): the new friends' houses on the street north of the village green, the monuments (sx/sz: where
   their sign stands, mx/mz: their travel mat), the camp's travel mat by the fire, and where the miner sits in the cave */
const HOUSES = { mason: { x: 11, z: 4.9 }, knitter: { x: 14, z: 4.9 }, miner: { x: 17, z: 4.9 },
  fisher: { x: 4.2, z: 9.6, area: 'h2' }, diver: { x: 4.2, z: 12.4, area: 'h2' }, glass: { x: 4.2, z: 15.2, area: 'h2' } }; /* the three from the far islands live on the bakery's lane (Leon 2026-11-27: every island holds a friend the ending needs) */
// The comparison needs space for a 5.6 m eave span. Keep campaign lots intact.
if(cottageStreet) Object.assign(HOUSES.mason,{x:9.75,z:3.35});
const LOOP_SITES = { harbor: { x: -4.4, z: 9.4, sx: 1.7, sz: 1.3, mx: 1.6, mz: 2.6 }, windmill: { x: 2.6, z: -54, sx: -1.7, sz: 1.5, mx: -2.2, mz: 2.2 },
  lighthouse: { x: -55.4, z: -26.2, sx: 1.8, sz: 1.3, mx: 2.4, mz: -1.0 }, tower: { x: 30.6, z: -58, sx: -1.7, sz: 1.5, mx: -2.0, mz: -1.2 },
  /* the far islands' wonders (Leon 2026-11-27): a sluice wheel on the marsh channel, a tide bell on the coral beach, a great hearth by the volcano */
  sluice: { x: -48.7, z: 24.3, sx: 0.9, sz: 1.8, mx: 0.9, mz: -2.0 }, /* Leon 2026-11-28: out on the marsh's south side by r2's pool, not next to the settlement */ bell: { x: 40.0, z: 9.5, sx: -1.7, sz: 0.9, mx: 0.2, mz: -2.0 } /* Leon 2026-11-28: out on the coral's second square (c2), not by the bridge from the settlement */, hearth: { x: 36.5, z: 28.0, sx: -1.7, sz: 0.3, mx: -1.4, mz: -1.8 } /* Leon 2026-11-28: out on the ember isle's second square (e1) */,
  belfry: { x: 13.0, z: 9.7, sx: -1.9, sz: 1.0, mx: 0, mz: 0 } }; /* the bell tower on the village green: the last wonder, made of one find from every island */
/* the island villages (hamlets.js): once an island's monument stands, a few houses and neighbours move in beside it.
   Each house is [x, z, turn]; the crate is where the village stacks what it gathers. Nothing grows on these plots. */
const HAMLET_AT = {
  windmill: { h: [[-3.8, -55.0], [2.8, -48.4], [3.6, -45.8]], crate: [-1.7, -53.7], more: [[-5.6, -48.6], [10.2, -40.2], [-13.6, -46.6], [-8.8, -56.4]] },
  lighthouse: { h: [[-48.4, -32.8], [-54.6, -32.6], [-47.8, -30.2]], crate: [-50.6, -29.5], more: [[-53.4, -38.8], [-47.6, -48.2], [-60.6, -45], [-67.6, -46.8]] },
  tower: { h: [[31.6, -50.6], [25.4, -58.4], [28.6, -50.4]], crate: [29.4, -54.9], more: [[41.6, -41], [40.4, -52.6], [36, -60.4], [41.6, -65]] }
};
/* ---------- trails (Leon, 2026-11-27: "creating paths and making it more interesting and explorationable") ----------
   Every island has dirt trails that wind from where Pip arrives, past its wonder, out to its far squares. The village's
   cottages stand along them, spread over the whole island: the first three near the wonder, the later ones a square or
   two further out each time the village grows. Each trail is a row of points; it is drawn on any land of its island
   that has risen (ISLAND.roadShow), so a trail that runs off into the sea says: there is more land that way. */
const TRAILS = [
  /* meadow: the main street from the bridge to the windmill, west to the stone shortcut, east to the winter bridge, a loop through the pond square */
  [[0, -34.8], [1.4, -37.5], [1.6, -42], [0.4, -46.5], [-1, -50], [-0.5, -51.6]],
  [[1.2, -43.6], [-3, -44.6], [-7, -43.4], [-11.5, -41.6], [-15, -40], [-16.8, -37]],
  [[1.6, -42.4], [5.6, -41.4], [9, -42.6], [13, -41.4], [17.2, -40]],
  [[-1, -50], [-5.5, -50.9], [-8.2, -52.2], [-9.8, -54.4], [-10.9, -55.2]],
  [[-11.5, -41.6], [-11.6, -45], [-10.9, -48], [-10.7, -50.6], [-8.2, -52.2]],
  [[-0.5, -51.6], [0.2, -55], [0.4, -57.6]],
  /* stone: from the lift south to the lighthouse, north to the ruin, west round the mesas to the far squares */
  [[-48.9, -38.9], [-50.2, -37.6], [-50, -35.8], [-51.4, -31.6], [-53.4, -28.6]], /* from the mine mouth */
  [[-50.2, -37.6], [-51.4, -39.2], [-51.4, -41.8], [-50.2, -45], [-49.4, -49.6], [-49.6, -54.6]], /* round the boulder's west side */
  [[-50, -36], [-54.5, -35.6], [-57.6, -37.4], [-59, -41.4], [-62.6, -42.2], [-64.8, -45.4], [-65.6, -48.2], [-66.8, -51.5]], /* ends at the foot of the High Table's ladder */
  [[-53.4, -28.6], [-53.2, -25], [-55, -23.4], [-57.6, -23.5]],
  /* winter: round the frozen lake to the tower, along the south shore to the far squares, and a link between the two */
  [[23.2, -40.2], [23.4, -45], [23.8, -49.6], [26.4, -52.2], [29.4, -52.2], [32.2, -53.8], [34.5, -55.2], [37.6, -56.2]], [[27.8, -52.2], [27.4, -55.6], [27.6, -57.8], [28.8, -60.4], [29.4, -61.6]],
  [[23.2, -40.2], [27, -39.3], [32, -39.5], [36, -41], [38.4, -42.8], [37.6, -47], [38, -52], [37.6, -56.2], [38.4, -62.5], [39, -67]],
  [[37.6, -56.2], [39.4, -57.8], [41.8, -57.5], [43.2, -56.3], [46.6, -56], [49.6, -56]], /* to the ice wall, and on into the Summer Hollow behind it (hollow.js) */
  /* marsh: the east bank down to the raft, the west bank past the ruin, and on round the ponds */
  [[-34.8, 16.4], [-34.8, 13], [-34.8, 9.6], [-36.2, 7.5], [-37.3, 7.6]], [[-35.4, 8.4], [-35.6, 6.4]],
  [[-42.7, 16.4], [-44, 16.9], [-45.8, 15.6], [-46.2, 12], [-45.9, 9.4], [-47, 7.2], [-52, 7.4], [-56, 8], [-58.5, 8.4], [-63, 7.8], [-67, 7.8]],
  [[-56, 8], [-56.6, 13], [-56.4, 19], [-56.6, 24], [-55, 28], [-51, 28.6], [-48, 27.5]],
  [[-58.5, 8.4], [-59, 14], [-60.4, 17], [-60.6, 20.5], [-64, 19.6], [-66, 19.6]],
  /* coral: from the bridge to the stepping stones and the ember bridge, east past the bell to the lagoon; the islet's own trail */
  [[22.8, 7.5], [25, 8.2], [27.6, 8], [27.2, 12], [27.8, 16.8]],
  [[31.6, 8.4], [31.8, 6.4]], [[27.6, 8], [32, 8.4], [36, 9.4], [40, 8.8], [42.4, 9.8], [45, 12.6], [47.5, 14.6], [50, 16], [53.2, 16.2]],
  [[28, 1], [27.4, -2.4], [28.6, -5]], [[27.8, -0.4], [32, -0.8], [36, -1.6], [37.8, -3.2], [37.4, -7], [40, -8.4]],
  /* ember: to the first lava ring; between the two streams; then the ash fields behind the second */
  [[28, 22.8], [26.4, 24.4], [25.6, 25.5]], [[25.6, 29], [26.4, 30.8], [27.9, 31.3]],
  [[31.4, 31.7], [32.2, 30], [34.4, 29.6], [37, 30], [41, 30.4], [45, 29.4], [48.5, 28.6], [50.4, 28]],
  [[34.4, 29.8], [34.2, 33], [32.8, 35.4], [31, 37.6], [30.2, 38.4]], [[32.8, 35.4], [36, 35.2], [39.6, 36.2], [43, 38.6], [43.6, 41]]
];
TRAILS.forEach((L) => { for (let k = 0; k + 1 < L.length; k++) ISLAND.roads.push([L[k][0], L[k][1], L[k + 1][0], L[k + 1][1], 0.4, 1, 1]); });
/* how far a point is from the nearest trail, and the nearest point on one */
function trailNear(x, z) { let bd = 1e9, bp = null; for (const L of TRAILS) for (let k = 0; k + 1 < L.length; k++) { const ax = L[k][0], az = L[k][1], dx = L[k + 1][0] - ax, dz = L[k + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; bp = [px, pz, dx, dz]; } } return { d: bd, p: bp }; }
/* each cottage turns its door to the trail it stands by */
Object.values(HAMLET_AT).forEach((A) => A.h.concat(A.more).forEach((h) => { const q = trailNear(h[0], h[1]).p; h[2] = Math.atan2(q[0] - h[0], q[1] - h[1]); }));
/* a village grows in three sizes (Leon's list, 2026-11-27): `more` holds the plots of the four later cottages, two per size,
   each on a square further from the wonder. The village's own upgrade ring lies in front of its crate. */
const HAM_KEY = {};
Object.keys(HAMLET_AT).forEach((id) => { const A = HAMLET_AT[id]; A.more.forEach((m) => { A.h.push(m); }); HAM_KEY['ham_' + id] = id; });
const FERRY = { x: -29.15, z: 3.05, pad: -2.45 }; /* the dock where the boat to the farm leaves (ferry.js) */
/* the docks the island boat sails between (docks.js): where the planks leave the shore, the way they run (out), and the
   way the boat sails off (go: along the shore, the channels between the islands are narrow) */
const DOCKS = { camp: { x: -30, z: -4.4, out: [-1, 0], go: [0, -1], lane: [[-32.3, -6.6], [-35.5, -7.7], [-40.5, -6.8]] }, /* lane: the way out to open water (docks.js; default: straight along go) */ windmill: { x: 0.4, z: -58, out: [0, -1], go: [1, 0] }, lighthouse: { x: -58, z: -23.5, out: [-1, 0], go: [0, -1], lane: [[-62.5, -24.6], [-68, -26.6], [-78, -27.6]] } /* Leon 2026-12-02: no boat course into a dead-end cove; straight out west to open sea */, tower: { x: 29.4, z: -62, out: [0, -1], go: [-1, 0] },
  sluice: { x: -45.6, z: 27.2, out: [1, 0], go: [0, 1], lane: [[-44.2, 29.6], [-44.2, 39.5], [-42.8, 44], [-42.6, 48]] } /* down the middle of the strait, not along the lagoon's shore */, bell: { x: 40.0, z: 6.3, out: [0, -1], go: [1, 0], lane: [[46, 4.0], [58, 4.0], [64, 4.5]] }, hearth: { x: 36.5, z: 22.0, out: [0, -1], go: [1, 0], lane: [[37.5, 19.6], [50, 20], [62, 20]] } }, DOCK_ON = {};
/* the shipping lane (cargo.js, Leon 2026-11-28): the villages' cargo boats sail in from the west channel between Stone and
   the Marsh, across the bay, and nose in at the end of the quay on the camp's west shore, between the camp's dock and the
   farm boat. pile: where the crates stack on the quay planks. lane: from the berth out to sea. */
const CARGO = { on: 0, z: -1.0, x0: -29.7, x1: -32.5, berth: [-33.45, -1.0], pile: { x: -30.55, z: -1.0 }, lane: [[-35.4, -1.0], [-38.5, 0.3], [-44, 3.9], [-53, 4.0]] }; /* z 3.9: the middle of the channel past the Stone isle's south cape (tests/lanes.js) */
/* the big island test: the farm boat, the camp's dock and the cargo quay move out to the new west shore */
if (BIG) { const o = 12 * (-BIG.lo - 2), L = (a) => a.forEach((q) => { q[0] -= o; });
  FERRY.x -= o; DOCKS.camp.x -= o; L(DOCKS.camp.lane); CARGO.x0 -= o; CARGO.x1 -= o; CARGO.berth[0] -= o; CARGO.pile.x -= o; L(CARGO.lane); }
const TRAVEL_HOME = { x: 2.7, z: 2.6 }, CAVE_FRIEND = { x: 8.8, z: 101.2 };
const SPOT_AT = { tent: [-4.5, -1.5], fire: [-1.75, 0.75], dog: [-1.95, -9.4], gear: [14.0, 1.0], crate: [3.0, -1.25], stump: [2.1, 2.5] }; /* 2026-12-13: the dog's ring by the kennel in the north wood, the gear bench by the smithy (h1) */ /* gear has its bench in the start square: rain comes before the smithy does (Leon 2026-11-25, playtest) */ /* the upgrade rings in the camp (spots.js) */
Object.keys(HAMLET_AT).forEach((id) => { const c = HAMLET_AT[id].crate; SPOT_AT['ham_' + id] = [c[0], c[1] + 1.3]; });
SPOT_AT.tool3 = [HOUSES.mason.x + 1.35, HOUSES.mason.z + 1.3]; SPOT_AT.tool4 = [HOUSES.diver.x + 1.5, HOUSES.diver.z]; /* the mason and the pearl diver forge the next pair of tools at their door (tiers.js TOOL_FORGE) */
const KENNEL = { x: -2.5, z: -10.5 }; /* the pet's kennel, in the north wood (h9, was h5 before areas-4) by the path to the Meadow bridge (2026-12-13: out of the crowded camp) */
const BARROW = { x: -4.6, z: 11.5 }, MARKET_AT = { x: 6.8, z: 10.6 }; /* MARKET_AT: the market stall on the village green (h3), market.js */
/* the home plot in h4 (plot.js): six lots inside a fence with a gate to the east; each lot's rope ring stands in front of it */
const PLOT_LOTS = [[-15, -14], [-12, -14], [-9, -14], [-15, -10], [-12, -10], [-9, -10]], PLOT_BOX = [-16.8, -16.2, -7.2, -7.6];
PLOT_LOTS.forEach(([x, z], n) => { SPOT_AT['lot' + n] = [x, z + 1.35]; }); /* the wheelbarrow of flowers, in the bakery's garden (h2), look.js */
function fresh() { return { v: 1, coins: 0, total: 0, lv: { speed: 0, bag: 0 }, sound: true, moved: false, wx: { rain: 0, next: 150 },
  isle: { map: MAP_V, areas: { h0: 1 }, paid: {}, tools: { pick: 0, bag: 0, sickle: 0, shovel: 0 }, chests: {}, ruins: {}, store: { log: 0, stone: 0, berry: 0 },
    camp: { v: 1 }, bld: { tent: 0, fire: 0, crate: 0, kennel: 0, stump: 0 } } }; } /* a new island starts with an empty beach: the camp is built piece by piece (camp.js) */
const speed = () => (3.2 + 0.45 * state.lv.speed + 0.2 * xpRun()) * gearSlow() * scootFast() * slSlow(); /* deep snow without boots (gear.js) */
const cap = () => (state.isle && state.isle.tools.bag ? 10 : 6) + (state.isle ? dogBags() + 2 * xpBag() : 0); /* + the dog's saddlebags (isledog.js) */
const UPS = [{ id: 'speed', base: 10, g: 1.8, max: 8 }, { id: 'bag', base: 15, g: 1.8, max: 8 }];
const upCost = (u) => Math.round(u.base * Math.pow(u.g, state.lv[u.id]));
const ITEM_H = { log: 0.17, stone: 0.15, berry: 0.13, hay: 0.16, clay: 0.14 }; /* height of each thing Pip carries in the basket */
