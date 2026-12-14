# Pips: handover for a new coding agent

Written 2026-12-12 from the code on `main` (1e87552). `AGENTS.md` at the repo root is the short version with the
rules and commands; this file is the tour. When this file and the code disagree, the code wins.

## 1. The project in one minute

Leon builds small 3D games for his children (and kids like them). Everything runs in the browser, mostly on an
iPad saved to the home screen. There is one repo, one engine and three games:

- **Pips bondgård** (`bondgard.html`, `src/farm/`): the farm, for 4–5 year olds. Fetch hay, grain, carrots and
  water, feed the animals, earn **hearts**; sell goods at the market for **coins**. Hearts buy farm upgrades and
  Pip's gear, coins buy the house, furniture and island landmarks. Two strict unlock queues (`queue.js`), a first-day
  tutorial (`tut.js`), a star system where the child picks the next animal (`stars.js`).
- **Pips ö / Pips Island** (`isle.html`, `src/isle/`): the biggest and most active game, for 8+. Gather wood,
  stone, berries, crystals; pay signs that lift new 3×3 areas out of the sea; rescue eight friends; raise a wonder
  on each island; open seven hidden worlds; ring the bell tower at the end. 2–3 hours per run.
- **Pips zoo** (`zoo.html`, `src/zoo/`): a skeleton proving the engine can carry a second game. Not on the start page.

The farm and the island are one story: a boat on the farm's south dock sails to the island's west dock
(`src/farm/boat-house.js`, `src/isle/ferry.js`, URLs `?from=isle` / `?from=farm`).

The start page (`index.html`, built by `src/start/build.py`) has big picture buttons: continue (the last of farm or
island, remembered in `localStorage['pips-last']`), new farm, farm sandbox (`bondgard.html?sandbox=1`) and the whole
island (`isle.html?open=1`).

Tech: plain JavaScript, three.js r128 (bundled as `three.min.js`, never upgrade casually), WebAudio synthesised sound
plus a few mp3 loops in `audio/`, saves in `localStorage`. No bundler, no framework, no package.json for the game.

## 2. Repo layout

```
index.html bondgard.html isle.html zoo.html   BUILT pages (never edit). butik.html: old shop, frozen.
three.min.js  audio/  icon-*.png  manifest.webmanifest  version.json
stamp.py                 writes a new app-ver into every page + version.json (the in-game "update" button reads it)
tools/build.py           builds all pages from src/ (+ build/test-*.html for Playwright)
tools/check.py           rebuild and diff against committed pages (farm, zoo, start; isle is not in its list)
tools/refs.py            engine-to-game name check against src/engine/contract.txt
tools/mkloop.py          makes seamless music loops
src/engine/              shared engine (all games)
src/engine/sound/        soundkit.js (synth voices, Snd.play names) and sfx.js
src/engine/boot/         loading screen (boot.css, boot.js, load.js)
src/engine/head.part     shared <head>; style.css shared CSS; contract.txt names the engine still takes from a game
src/farm/  src/isle/  src/zoo/   one folder per game: manifest.txt, body.html, rules.js, step.js, start.js, ...
src/start/               start page builder (build.py, icons.txt)
tests/                   Playwright checks (see section 6); tests/old/ is stale, ignore it
logserver/               tiny Vercel project that receives error logs (section 7)
```

## 3. How a page is built

`tools/build.py` makes each page from:

1. `src/engine/head.part`, the page title, the CSS files listed for the game;
2. `src/engine/log.js` as its own `<script>` first (so it still records when the game script fails);
3. the loading screen; the game's `body.html` (HUD markup); `three.min.js`;
4. `soundkit.js` + `sfx.js`;
5. **the game script: every file in the game's `manifest.txt`, concatenated in order**, no text patching.

The concatenated script is one `'use strict'` IIFE: `src/engine/core.js` opens it with `(function () {` and the
game's `start.js` (always last) closes it. So:

- all files share one scope; order in the manifest is load order;
- every top-level `const`/`let`/`function` is visible to every later file, and a duplicate name anywhere is a
  SyntaxError that kills the whole page (the smoke test catches this);
- engine files sit in the same order in all three manifests; game files are interleaved where they need to be.

The frame: `src/engine/loop.js` opens `function step(dt)` (Pip's movement, camera, music mood...), the game's
`step.js` is the middle of that function body (e.g. island: `skyStep(dt); dogStep(dt); ... isleStep(dt);`), and
`src/engine/loop-end.js` finishes it (flying items, render, the frame loop), and the game's `start.js` defines `start(data)`, which loads the save and kicks everything off. A game's `step.js` is therefore a **fragment**,
not a standalone file.

The engine/game boundary: `src/engine/game.js` declares what the engine owns (`state`, the save); each game's
`rules.js` declares `SAVE_KEY`, `HERE` (`'farm'`, `'isle'`, `'zoo'`), its `ISLAND` shape and the names in
`src/engine/contract.txt` (76 lines) that the engine still reads from games. `world.js` in the isle and zoo folders
answers those contract names (mostly "none"). Engine code often probes optional game features with
`typeof fooStep === 'function'`.

## 4. The engine (`src/engine/`)

| File | What it does |
|---|---|
| core.js, game.js | opens the IIFE, home-screen detection, `state` |
| setup.js | `T = window.THREE`, `Snd` (sound wrapper around soundkit), basic helpers |
| scene.js | renderer, camera, lights, the scene `sc` |
| curve.js, curve2.js, cloudchunk.js | the curved "rolling log" horizon (vertex shader patch on every material), dev mode (`pips-dev`), camera presets (`pips-cam`) |
| kit.js | building kit: paints objects into merged static geometry |
| icons.js, fx.js | thought bubbles, picture icons, hearts, pops, guide arrow |
| base.js | piles, the avatar (`pips-avatar`, shared by every game) |
| pip2.js, pet2.js, guest2.js | smooth merged characters with outline and felt texture |
| walkto.js, roads.js | walking, road graph routing |
| sky.js, weather.js, rain.js, sea.js, clouds.js | day/night/seasons, weather spells, rain look, foam/waves sea shader, sky dome |
| polish.js, cozy.js, rays.js, batch.js, warm.js | shadows, cozy props, high-tier light (god rays, bloom), draw-call batching, shader warm-up behind the loader |
| gfx.js | graphics levels (section 8) |
| dog.js, pets.js | pet and kennel, pet choice (dog, cat, wolf, bear) |
| editor.js | the dressing room (wardrobe) |
| input.js | camera, touch/keys, `save()` (writes `state` to `localStorage[SAVE_KEY]`) |
| loop.js, loop-end.js | the frame (see above) |
| log.js | the game log + auto-send (section 7) |

## 5. Pips Island (`src/isle/`) in depth

### 5.1 The world model (`rules.js`)

- The world is a grid of squares, `GS = 4` world units each, i and j from `GI0 = -18` over `GWN = 52` squares.
- Squares are grouped into **AREAS** of 3×3 squares. Each area has an `id`, low corner `i, j`, a `biome`, a `cost`
  (what its sign asks for), and optional extras: `chest`, `ruin` (boarded cottage with a friend), `finds`,
  `tall` (tall grass belts), `ponds`, `mesas` (rock tables with ladders), `bridge`, `lift`, `stairs`, `secret: 1`.
- Owning an area: `HAS[id]`, saved in `state.isle.areas`. `areaMark(a)` fills the `WALK` and `LAND` grids.
  `owned(i, j)`, `drawn(i, j)`, `areaAt(x, z)`, `gSdf...` (signed distance to the coast) are the basic queries.
  Coasts wander (coves and capes) instead of following square edges.
- Area id prefixes: `h` home (h0 start camp in the middle, h1 smithy, h2 bakery, h3 village green + mine stairs; since
  2026-12-13 evening home is 4×4 areas (map `areas-4`): the shore areas sit on the new edge (h5 north gate with the Meadow
  bridge, h7 west shore with the docks, farm boat and cargo quay, h8 reed edge with the Marsh bridge), h9 north wood with
  the kennel, h6 and h10 the north-east woods, h11 inner west, h12 inner south-west, and the farm quarter in the north-west:
  `FARM_AREAS` = h4 (home plot) + fields hf1–hf3, biome `field` (open land); the Stone shortcut lands in hf3), `m` Meadow,
  `s` Stone isle, `w` Winter, `r` Marsh, `c` Coral, `e` Ember, `l` Sun Lagoon, `cave…` the mine (rooms under the sea).
  Hidden worlds: `m5 s5 w5 r5 c5 e5 l8 cave7` (plus mine rooms `cave`…`cave6` that open in sequence).
- Saves: `SAVE_KEY` is `pip-isle-v2` (real game), `pip-isle-open` (`?open=1`, whole island, also every tool and
  gear piece), `pip-isle-show` (`?show=1`, asset yard). `MAP_V = 'areas-4'`: a save with another map version
  starts over, so bump it only when the map really changes (areas-2 and areas-3 saves are moved over in `rules.js`: given h4–h8, then h9/h11/h12 for each of h5/h7/h8).
- 2026-12-13 the islands north (Meadow, Winter) moved 12 m north and west (Stone, Marsh) 12 m west, to make room for the
  bigger home, and the same evening again by 12 m each (areas-4). Anything placed by world position on those islands carries the shift; Coral, Ember, Sun Lagoon, the mine stayed. `?new=1` wipes the save. `fresh()` is the new-save shape.

### 5.2 The loop

1. **Gather** (`isle.js`, `tiers.js`): Pip stands by a tree/rock/bush and works it automatically; pieces fly to the
   counters (no carrying on the island, `NO_BASKET`). Every node has a tier from its island; the tool must reach it.
   Axe and pick upgrade separately in 12 steps at the smith (every third step is a new metal).
   Picks on stone swing slow and heavy: `HEAVY = { pick1: 2, pick2: 2, pick4: 2 }`, one slam = 2 hits and 2 energy.
2. **Pay** (`isle.js`): signs at the sea edge show a picture price with have/need; standing on the ring pays piece
   by piece; a paid sign raises the area (`areaRise`, smoothed by `jobs.js` and the fog/camera in `risefx.js`).
3. **Sleep**: energy runs out; sleeping in the tent regrows nodes (`tierWake`) and brings morning presents (`gifts.js`).
4. **Grow the camp**: `build.js` (hammer menu + `bldOpen(keys, [x, z])` for cards at a spot, which close when Pip
   walks > 1.2 m away), `upbub.js` (the upgrade bubble in the world + hold-to-buy hammer), `spots.js` (rope rings
   for tent, fire, kennel, gear), `xp.js` (levels with three picture choices), `isledog.js` (dog tricks), `gear.js`.
   A new island (since 2026-12-13, `camp.js`) starts on an empty beach: `state.isle.camp` is set and
   `bld = { tent: 0, fire: 0, crate: 0, kennel: 0 }` (`bldLv` honours 0). Pip wakes the sleeping dog first (the
   engine's `petPlace().nap`), then builds lean-to, campfire (with the paving and lantern strings), storage yard
   (land signs only show after it: `campHold()` in `signWants`), kennel. The friends board waits for the first friend,
   the farm boat's dock for h7. The cat, wolf and bear sleep in m0, w0, r0 until found. Saves without `camp` keep
   everything. Hide a new camp piece with `campShow(k)`; test: `tests/camp.js`.
   No axe until the stump bench (`campNoAxe`, `campShake` in `nodeHit`): trees give 3 sticks a day by hand.
   The kennel stands in h9, the board in h3, the gear bench by the smithy (h1), the wheelbarrow in h2; each shows
   with its land. **Home plot** (`plot.js`, h4): six lots (`PLOT_LOTS`), each a `lot<n><kind>` BLD card (`zero: true`
   = starts unbuilt); kinds in `PLOT_KIND` (bed, flowers, hive) pay every morning (`plotWake` in `tierWake`).
   A new "way" for the home is one more `PLOT_KIND` entry.
   **Plot grid** (`lots.js`): friends' houses go on 4 m plots (the map squares). While a friend waits for a house
   (folk 2) the free plots show rope rings; picking one saves `state.isle.lots[id] = [x, z, path]` and moves
   `HOUSES[id]` in place, so everything reading HOUSES follows. The four plots beside a home are its yard. Door paths
   are routed (`lotGrid` + `lotSearch`: a 0.5 m grid, one search outwards from every street per grid, older paths
   cheaper so homes share lanes), pulled tight, corners rounded, and laid as kind-1 roads when the house is built; a
   plot only glows if its door is within 18 m of a street. The path is saved, so it is in the first ground paint.
   Stations (forge, oven) are not on the grid yet.
   **Home upgrades** (`homes.js`): `BLD['home_<id>']` levels 1-4 (cottage, two floors, island touch), a ring by each
   built house (`SPOT_AT['home_<id>']`, moved by `homeSpotMove`; `spotSync` moves rings whose SPOT_AT changed).
   `loopHouse` reads `homeLv` and calls `homeParts`; a level rebuilds the house and gives the friend a heart.
   **Town upgrades** (`town.js`): `BLD.town_*` (lamps x3, braziers, benches, fountain) on a ring by the board
   (`SPOT_AT.town`). Spots are worked out from the home streets when bought (`townFree`) and saved in
   `state.isle.town`, so they never move afterwards.
   **Pet homes** (`pethomes.js`): once the cat, wolf or bear is found, `lotWho` (after the friends) returns
   `pet_<kind>` and the plots glow with a paw; the pick creates `HOUSES['pet_<kind>']`, a ring there builds
   `BLD['pet_<kind>']` (cat house, log den, bear shelter), its path is laid like a home's. The dog keeps its kennel.
   **Farm fields** (`fields.js`): each owned field (hf1-hf3) has four rows (`FROWS`, 8 plants each), a ring at each
   row's east end (`SPOT_AT.row<n>`, cards `BLD['row<n><crop>']`). Crops in `CROP` (carrot, bush, sunflower,
   pumpkin: days, seed cost, give). `fieldWake` (in `tierWake`) grows a stage per sleep; walking along a ripe row
   picks it. The whole field is kept clear of trees (ISLE_KEEPS). A new crop is one more `CROP` entry plus an icon.
   **Placing homes** (`plan.js`, 2026-12-14): no rings on free plots any more. Friends (folk 2, no plot) and found pets
   without a home wait in the waiting yard (`WAIT_AT`, `planSlot`); the ring there opens the plan view (`planOpen`), which
   lifts the camera (world.js `buyCam` -> `planCam`, flat world, no haze), lays the grid and lights the free plots for the
   chosen one. Sizes: `LOT.cell` (metres per cell) and `LOT.size[kind or id]` = { w, d, yard, snap, body } in lots.js.
   A home and its garden (`garden`: cells [left, top, right, bottom] of the house, or `yard` all round) are one block
   (`lotBlock`, `lotG`); blocks never overlap (`lotClash`). Friends: 2 x 2 cells of 4 m, house top-right (north-east),
   so two houses always have one cell between them (Leon 2026-12-14). Pets and
   decor take one cell, no garden, anywhere (`snap: 1`). Ground note: `texSub` (engine scene.js) must place the patch at
   (x, y); it once never did, so box repaints (new paths, rising land) landed in the texture's corner.
   **Main roads** (`lots.js` lotMain*, 2026-12-14): each bridge foot on home land and the camp dock gets a cobbled road
   (`LOT.main` wide) to the nearest street once that land is owned (`lotHeads`, saved in `state.isle.mainRoads`); door
   paths (`LOT.path` wide) join the streets and these roads. The plan view also shows placed homes and their yards.
   **Decor** (`deco.js`): `DECO_KIND` (flowers, pond, grove, picnic, statue) are cards `BLD['deco_<k>']` on the town
   ring. Buying sets `state.isle.decoPlacing`, so the next plot ring places that piece (`lotWho` returns 'deco');
   pieces are saved as [kind, i, j] in `state.isle.deco`. After `loopAllDone` every piece is free (sandbox).
   **Market day** (`market.js`): a stall at `MARKET_AT` on the village green opens every 7th morning; its trade cards
   (`mklog` etc., `max: 999`, repeatable) swap spare materials for coins. Seasons stay per island (`zones.js`).
5. **Friends and wonders** (`loop.js`, `people.js`, `bakery.js`, `village.js`, `hamlets.js`, `walkhome.js`):
   eight friends in ruins/caves, each moves to the home island; each island's wonder (harbour, windmill,
   lighthouse, tower, sluice wheel, tide bell, great hearth) transforms its island (`wonders.js`), builds a dock
   (`docks.js`) and starts deliveries (`cargo.js`). The ending: the bell tower on the village green needs all eight
   islands and all seven golden gifts.
6. **Finds** (`finds.js`): one special material per place (honey, copper, iron, star crystal, reed, pearl, ember,
   frost) that gates gear or tool tiers, so islands depend on each other.

### 5.3 One movement mechanic per island

| Island | Movement verb (file) | Craft / own way of gathering |
|---|---|---|
| Meadow | tall grass you cut lanes through (`tall.js`) | bee trails (`beetrail.js`) |
| Stone | rock tables and ladders (`mesa.js`); reached first through the mine (`cave.js`) | ore hunt (`orehunt.js`) |
| Winter | sliding on a frozen lake (`ice.js`), deep snow without boots | big snowball (`snowroll.js`), shader snow (`snowfx.js`) |
| Marsh | pole raft (`marsh.js`) | frog choir (`frogsong.js`) |
| Coral | tide over stepping stones (`coral.js`) | shells in the waves (`shellwave.js`) |
| Ember | cooling lava with crystals (`ember.js`) | carrying fire to urns (`urnfire.js`) |
| Sun Lagoon | swimming and diving (`sunlagoon.js`) | woven in (the "weave rule") |

Open PRs at the time of writing extend this: #83 Meadow Hill (the Meadow reshaped into levels and ramps for
bouncing, `hill.js` + `bounce.js`), #65 Winter ice lab, #68 Stone climbing wing, #84 wooden-sign start page.
Check their state before touching the same files.

### 5.4 Hidden worlds (the "wonder places")

Each island keeps a sealed place that opens into a bespoke section: `giant.js` (m5), `sky.js` (s5, island file,
not the engine's sky), `hollow.js` (w5), `heron.js` (r5), `seagarden.js` (c5), `glass.js` (e5), `whale.js` (l8),
`cathedral.js` (cave7). They plug in through lists in `rules.js` so no other file needs editing (see the header of
`secret.js`):

```js
ISLE_STEPS.push((dt) => ...)                    // per frame
ISLE_KEEPS.push((a, x, z) => bool)              // keep random nodes/decor off a spot
ISLE_GATE.name = (n) => ...                     // node with n.gate = 'name' breaks
ISLE_KEYS.push({ id, ok, x, z, cost, open })    // a sign at x, z while ok(); paying calls open()
SECRET_FILL.<areaId> = (A, fresh) => ...        // builds an area with secret: 1
secretOpen('<id>')                              // raises it, plays Snd.play('secret') (the discovery sound)
ringMake({ x, z, icon, ok, go }), rideGo({ pts, speed, mesh, ... }), foundIt(pic), goldGive(id)
```

Leon's bar for a hidden world (seven points): a glimpse from outside, a key from another island, its own ground,
a toy to play with, a golden gift with a "found it!" hold-up and fanfare, a lasting change, a ride.

### 5.5 HUD and UI

All picture-based: `hud2.js` (level plaque with an energy vine, backpack dock, day ring), `menu2.js` (pause sign
with pictures; the small grey cog opens the grown-up settings page with graphics, camera, update, log, restart),
`map.js` (drawn overhead map, what is left per island, boat trips), `pack.js` (backpack shelf of everything found
plus dark shapes for what is still out there), `cursor.js` (themed pointer). Swedish `aria-label`s only.

### 5.6 Test hook

With `window.__farmTest = 1` set before load, `start.js` replaces it with
`{ go(x, z), pip(), st(), carry(), isle() }`, and `isle()` returns `isleTest()` (in `isle.js`) with state snapshots
and helpers: `give(t, n)`, `signs()`, `nodesAt()`, and `run(src)` which evals code inside the game scope. Tests
use `?open=1&new=1` to get the whole island with a clean save. Copy the top of `tests/frogs.js` for a new test.

## 6. Tests

All are Node + Playwright against `build/test-*.html` (build first). Playwright is global:
`export NODE_PATH=$(npm root -g)`. Chromium uses SwiftShader flags; each test takes 10–90 s.

| Test | Checks |
|---|---|
| `smoke.js [page]` | page loads, `window.__pip` exists, no page errors; screenshot to `build/` |
| `signs.js [ids]` | every island buy sign is reachable on foot from the camp (Leon's rule 21) |
| `lanes.js` | boat courses keep clear of land, bridges and docks |
| `market.js` | the market stall (h3): shut with a 7-dot sign, open on day 7, trades pay coins |
| `plot.js` | the home plot in h4: lot cards, a berry bed, gathering, ready again after a sleep |
| `lots.js` | the plot grid: free 4 m plots glow while a friend waits for a house, pick moves the house, building lays its door path |
| `homes.js` | home upgrades: ring only by built houses, four levels, hearts, ring follows a moved house, picture build/homes.png |
| `town.js` | town upgrades: cards once a friend lives here, pieces on land and off roads, more lanterns per level, reload |
| `pethomes.js` | pet homes: no rings before a pet is found, paw rings, build, path, reload, picture build/pethomes.png |
| `fields.js` | farm fields: ploughed when owned, cards by unlock, sow, grow a stage per sleep, pick by walking, sow again; picture build/fields.png |
| `deco.js` | decor on the plot grid (flower bed, pond, grove, picnic, statue): bought at the town ring, placed on a free plot like a home, saved in state.isle.deco; free after the ending |
| `trial.js` | test states: isle.html?try=<state> (or PIPS_TRY=1 on a published page) sets up a ready-made moment on its own save pip-isle-try, with a picker bottom left |
| `plan.js` | waiting yard (WAIT_AT on h0: everyone without a home stands there) + overhead plan view (grid over the home land, free plots lit, faces to pick who, tap a plot for a house preview and its dotted path, tick places); grid numbers live in `LOT` (lots.js) |
| `camp.js` | a new island's opening: sleeping dog, lean-to, fire, yard, kennel one by one; board, dock, animals in nature |
| `mine.js`, `lagoon.js`, `frogs.js`, `maptodo.js` | island features; screenshots to `build/` |
| `radio.js`, `compare.js`, `logsend.js` | farm radio, farm record/diff on a fake clock, log sending |

`tools/check.py` is for refactors that must not change the game. The puzzle solvers for the ice lab live outside the
repo (Leon's project files), not here.

## 7. Error log auto-send

`src/engine/log.js` keeps a ring buffer of errors, warnings, frame stalls and events (`localStorage['pips-log']`),
and posts batches **only around problems** to `https://pips-log-leoncorts-projects.vercel.app/api/log`
(max 40 per session; off on localhost/file pages, with `?nolog`, or `pips-log-send = off`). The receiver is
`logserver/` (Vercel project `pips-log`, Blob storage, 30 days, deployed by hand, not git-connected).
Reading logs needs Leon's Vercel access (`GET /api/logs` on the protected deployment URL). The settings page also
has "copy the log" for Leon to paste.
The island map editor (`isle.html?edit=1`) posts Leon's stamp layouts to the same receiver with reason `place`
(`GET /api/logs?reason=place&limit=1`); the text goes through `python3 tools/place.py` into `src/isle/place/`.

## 8. Graphics levels

`src/engine/gfx.js`: `gfxLv` 0 light / 1 full / 2 ultra (`GFX_NAMES = ['low', 'full', 'ultra']`), saved in
`pips-gfx` (and `pips-gfx-by` = `hand` or `auto`). Ultra pushes the draw distance out (`GFX_ULTRA`) and forces every
light effect on (`rays.js`). **Leon judges looks on ultra**; check performance on light/full too
(`LOG.probe()` in `loop-end.js` reports draw calls and triangles). Other dev toggles live in localStorage
(`pips-dev`, `pips-cam`, `pips-fx`, `pips-fps`...).

### 8.1 The island render pass ("cinema", PRs #86-#88, December 2026)

The island has its own render layer on top of the engine, loaded only from `src/isle/manifest.txt`:
- `src/isle/foundation.js`: picks the look from `?render=` (`classic`, `baseline`, `light`, `materials`, `combined`;
  default = everything) and holds the shared light model (warm key, cool fill, sky reflection, lantern light, grade).
- `src/isle/cinema.js`: terrain and sea split into tiles culled to the camera, ground drawn last, a generated pigment
  texture and grass-brush texture on the ground, ground bounce and campfire light added to **every** standard
  material (it patches `T.ShaderChunk` and `T.Material.prototype.onBuild` for the whole page), reef-coloured sea,
  lantern strings at camp, Ultra pixel ratio capped at 1.5 (`FX.retinaLimit`).
- `src/isle/surfaces.js`: small generated normal/roughness textures per material family (`islandMaterial('wood' |
  'cloth' | 'stone' | 'metal')`) and planar UVs (`islandUV`); new shrub and leaf shapes.
- `src/isle/woodland.js`: ferns, moss, clover, flowers and (Ultra) stone cobbles scattered near Pip as instanced
  meshes; grove mist.
- `src/isle/camp-art.js`, `src/isle/craft.js`: compass plaza, tent, kennel and noticeboard detail; `?art=previous`
  shows the older camp.

Known limits from the 2026-12-13 review: the fire and lantern positions are written into the shader; woodland plants
assume flat ground (y = 0); the extra light terms also run on Low; only the home camp has the new detail, so other
islands and the wonder places still use the older look. The fixes are rules now in AGENTS.md ("Shared engine").

The farm got the same ground, light, 3D grass and plants on 2026-12-13 through `src/engine/remaster.js` (a game-neutral
copy of those ideas, fed by `src/farm/remaster-farm.js`; `bondgard.html?render=classic` shows the older farm). The island
still uses its own files; moving it onto `remaster.js` is a possible later clean-up.

## 9. Working with Leon

- He writes in English or Swedish; game UI text is Swedish when any exists, but players can't read, so pictures carry it.
- He plays every PR, often with his daughter or son, and comes back with playtest notes. Build for that: a PR should
  be something he can open and play. Give it a clear "what to try" list.
- One PR per ready change, opened right away. He merges fast and often, so fetch `main` before pushing.
- On an agreed plan, keep building through the list without stopping for approval until he says stop.
- Big design changes: show a top-down plan or mockup first, then build.
- Saves may break for a good design reason; say so.

## 10. Standing design rules (collected from playtests)

1. Players can't read: pictures and numbers only. Farm 4–5 years, island 8+.
2. No combat, no fail states, no punishing timers; nothing fails in the dark.
3. Things to buy stand in the world; no menus to manage, no factories, no queues to tend.
4. Movement and height are the island's core; one mechanic per island that stacks: learn, mix, test, master.
5. Build the environment around the mechanic and Pip's abilities from the start; never tack pieces onto an old map.
6. Weave rule: gathering, exploring and the mechanic are woven through every square; signs sit where the verb reaches.
7. Shortcut rule: a long first way is fine, arriving opens a short way back.
8. Every island has trees and basics; prices never force a trip away to farm.
9. Every upgrade is visible in the world. Exploring and progress must reward more than hoarding.
10. Presents arrive as wrapped boxes by the camp, tagged with who sent them; nothing slips silently into storage.
11. Sealed places open bespoke wonder sections with the discovery sound; one-time finds are held up ("found it!").
12. Heavy tools swing slow and heavy. Upgrade spots use `bldOpen` with a position. Keep `h0` sparse.
13. Every buy sign must be walkable (`tests/signs.js`). Boat courses stay clear of land (`tests/lanes.js`).
14. iPad performance first: merge meshes, batch static scenery, subdivide long flat meshes (the curved world
    otherwise lets grass poke through), spread heavy work with `jobAdd`.
