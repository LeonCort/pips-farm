# AGENTS.md: working on Pips

Read this first. The longer tour of the code and the design history is in [docs/HANDOVER.md](docs/HANDOVER.md).

## Environment rule for every change

Before planning and again at review, use [the Pips environment guide](docs/ENVIRONMENT.md).
Name what a child can notice, understand and do from the play camera. Keep routes calm,
make actions distinctive and leave space for the child to change the world. Spend detail
where it helps recognition, emotion or discovery. Apply this across games, including
changes to interaction rules. If the change has no player-facing effect, say so in review.

## What this repo is

Three cozy 3D browser games for children on touch screens (iPad first, phones too), built on one shared
engine with plain JavaScript and three.js r128. No bundler, no npm packages in the game, no framework.

| Page | Game | Sources | Players |
|---|---|---|---|
| `bondgard.html` | Pips bondgård (the farm): feed animals, earn hearts, buy upgrades | `src/farm/` | 4–5 years |
| `isle.html` | Pips ö (Pips Island): gather, buy land that rises from the sea, rescue friends, raise wonders, find hidden worlds | `src/isle/` | 8+ |
| `zoo.html` | Pips zoo: an early skeleton (one penguin enclosure) | `src/zoo/` | 4–5 |
| `index.html` | Start page: picture buttons for the modes | `src/start/` | |
| `butik.html` | The old farm shop. Frozen, sources only in git history | none | |

Shared engine: `src/engine/`. Live site: GitHub Pages from `main` (https://leoncort.github.io/pips-farm/).

## The one rule that bites first

**The `.html` pages at the repo root are build output. Never edit them by hand.** Edit `src/`, then build.

Each game is a `manifest.txt` listing script files that `tools/build.py` glues together **in order into one
shared scope** (one `'use strict'` IIFE: `src/engine/core.js` opens it, the game's `start.js`, last in the manifest, closes it).
Consequences:
- To add a file, add one line to the game's `manifest.txt` in the right place. A file can only use, at load time,
  names declared in files above it. Functions are hoisted; `const`/`let` are not.
- Every top-level name is global to the game. Name clashes between files (or with engine names) break the page.
  Use a short prefix per file (`BN_`, `HIL`, `SC`, `WG`...) and `grep` before introducing a name.
- Engine files must not start using new game names: `src/engine/contract.txt` lists the allowed ones and
  `python3 tools/refs.py farm --strict` enforces it.

## Island materials (required for every contributor)

Read the [Island visual roadmap](docs/ISLAND-VISUAL-ROADMAP.md) before changing visuals, shared engine
interfaces or map assets. Coordinate gameplay state and placement with the gameplay stream. Keep asset
builders reusable across maps and defer terrain elevation until the planned map reset.

If your branch predates [PR #106](https://github.com/LeonCort/pips-farm/pull/106), check its status and
coordinate with that work before editing Island visuals. Bring the system into your branch before shipping.
After integrating parallel changes, rebuild and rerun the audits on the combined result.

Every new or changed lit surface in Pips Island needs a named finish, including assets from the shared engine,
hidden areas, alternate outfits, seasonal versions and low-detail models. Choose the finish by what the piece
represents. A mesh can pass coverage and still look wrong. Check the actual result in daylight and rain.

- Start with `islandProfiles` in `src/isle/foundation.js`. Reuse an existing profile or derive a genuinely new
  surface with `islandProfile(base, overrides)`. Keep roughness, metalness, grain, depth and wet response there.
  Plain `MAT`, generic paint, a manually set label or a local roughness constant alone do not count.
- For mixed props, call `islandTag(parts, start, 'brass')` right after adding the brass parts, then
  `islandMix(parts, 'wood', parent)` for the whole prop. The default covers untagged parts. Preserve UVs and
  the coat attribute through batching. For single expanded geometries use `islandPiece` or `islandSkin`.
  `islandMerge` in `src/isle/surfaces.js` supports dedicated wood, stone, metal and cloth textures.
- Use `islandScatterFinish` for repeated small details. Treat cached materials as shared. For custom lit
  materials use `islandSpecial(material, name)` and preserve maps, shader hooks and metadata when cloning.
  It sets base roughness and metalness. Handle any additional weather response in the shader where needed.
- Actors use the Island-only `p2Mesh.finish` hook in `src/isle/finishes.js`. Set the piece's `userData.coat`
  or pass the finish as the sixth `p2Mesh` argument. Preserve actor and felt attributes. Keep Island-specific
  logic out of Farm and Zoo. Preserve Low mode, `?finish=previous` and `?render=classic`.
- Genuine unlit effects, overlays and independent shader effects are counted separately. Do not switch a
  physical surface to an effect or weaken the audit to make it pass.

**Before submitting work**, rebuild and run `python3 tools/check.py`. It compares all active pages and runs
the finish and coverage tests. Run coverage on Low and Full too for rendering changes. Report the results
and any untested states in the PR. Fix every gap before handoff.

The coverage test visits the unlocked island, hidden areas and rain gear with a stubbed browser and renderer.
For a new state that it misses, exercise that state in `tests/island-coverage.js` and call `check()` while
the asset is present. For detached assets use `islandFinishAudit(root)`. In a running test page inspect
`window.__farmTest.isle().finishes().gaps` after triggering the feature. Keep the shader and browser checks
below. The audit checks assignments. Verify appearance and frame rate separately.

The `Island materials` workflow runs on pull requests and pushes to main. Treat a failing check as unfinished
work. If CI cannot run, report that and provide the local results. Keep this guide and the tests in sync with
any material API changes.

## Commands

```bash
python3 tools/build.py                      # builds bondgard/zoo/isle/index.html + build/test-*.html (gitignored)
python3 tools/check.py                      # compare active pages, test finishes and audit Ultra coverage
node tests/creator.js round1 lashes        # First Morning name, Blender cuts and greeting (add rain, or use previous for Pip)
node tests/guide.js                       # guided steps, legacy outfits and compact touch layouts
node tests/wardrobe.js rail               # inspect 105 fitted pieces (add icons to rebuild the product sheets)
node tests/morning-menu.js                 # First Morning edit from pause and return through the picker
node tests/morning-ui.js                   # First Morning touch and keyboard after a local build, PIPS_BROWSER=chrome for installed Chrome
node tests/first-hour-path.js              # Tage navigates around the workshop and homes
node tests/home-rest.js                    # First Morning furniture core: random homes against the save check, tabletop places, ways to every seat and bed
node tests/home-use.js                     # First Morning furniture by touch: tap or drag, sofa, beds, lamps, getting up (tablet, phone, Low)
node tests/home-moments.js                 # First Morning: Pip's wave, stretch, look and hop when standing still; a step ends them; none with reduced motion
node tests/tents.js                        # First Morning: three tent outlines, moving flaps, glow only after dark, gone once Pip has a cottage
node tests/home-sound.js                   # First Morning piano, metronome, tape player and screen: what is really heard, when it stops, muted, on every wall (tablet, phone, Low)
node tests/home-wings.js                   # First Morning side rooms: arrival, ways out (also from a seat), closed front, editor by the door, older saves (tablet, phone, Low)
node tests/home-furniture.js               # First Morning furniture contract: every piece in the data, no list to keep, about 30 s (rules, low, full or ultra alone)
node tests/home-warmth.js                  # First Morning fires and lamps: one room light, none on Low, switches, the mantel, saves (ultra, low)
node tests/home-wash.js                    # First Morning shower and big tables: in from the front, one tune, out again, dry and silent after, every early way out, side room, saving, four things on a table (tablet, phone, Low)
node tests/home-try.js                     # First Morning furnished practice home: opens inside, every new piece, real saves untouched (tablet, phone)
node tests/home-menus.js                   # First Morning shop and workshop with many cards: the way back stays, only cards scroll, arrow keys, iPhone safe areas (add notch for only those)
node tests/home-projects.js                # First Morning cottage: loan, storage, and every upgrade must change the silhouette (no browser)
node tests/home-plot.js                    # First Morning home plots: placing, levels, old saves, trees, apples, mailboxes, night, snow (needs the plot fixture named in the file)
node tests/first-hour-save.js              # isolated First Morning save and interrupted actions
node tests/story-system.js                 # objective progress, event counting and resident replies
PIPS_MORNING_FIXTURE=build/morning.json node tests/island-coverage.js ultra brook full mill opening landing days
node tests/narrative.js                    # campfire speaker changes after the fixture above
node tests/quest-picnic.js                 # practice quest, real browser actions, skips walking
node tests/gathering.js                    # summer concert, preserved shell and later memory on tablet and phone
node tests/first-hour-capture.js round1     # Playwright after build, PIPS_BROWSER=chrome for installed Chrome
node tests/island-coverage.js ultra brook full mill opening landing days # First Morning chapters and favours
node tests/island-finishes.js               # inheritance, mixed geometry, wet response and comparison modes
node tests/island-coverage.js ultra river ford wide # ford/bridge/deep, normal/wide, low/full/ultra
node tests/island-coverage.js ultra falls   # both levels, dry shelf, channel and bank (also low and full)
node tests/island-coverage.js ultra northwest # tap routes, layered support and prop contacts (also low and full)
node tests/island-coverage.js ultra bridge  # deck and lower trail, guardrails, paw guide and fade
node tests/island-coverage.js ultra canyon  # cliff guard, dog, jump and return route (also low and full)
node tests/island-coverage.js ultra terrain # guided climb, height and finish checks (also low and full)
node tests/island-coverage.js low            # repeat with full and ultra (default)
python3 tools/refs.py farm --strict         # engine must not use game names outside contract.txt
export NODE_PATH=$(npm root -g)             # Playwright is installed globally, not in the repo
node tests/mobile-performance.js           # grass parity, partial terrain uploads, refresh pacing and saved caps
node tests/mobile-capture.js LABEL          # Ultra walking sequence in build/double-pass/LABEL after a local build
PIPS_GRASS_BENCH=1 node tests/mobile-capture.js bench morning bay  # CPU only, excludes rasterization
PIPS_COUNTS_ONLY=1 node tests/mobile-capture.js counts             # count submissions and test HUD rotation, no images
node tests/mode-picker.js                   # menu routes, matching loaders, save isolation and First Morning (pass build for local output)
node tests/smoke.js                         # farm: loads build/test-bondgard.html headless, fails on any page error
node tests/smoke.js isle.html               # same for the island (zoo.html for the zoo)
node tests/smoke.js isle.html low           # same on Low graphics (also full|ultra); fails on errors caught inside a frame too
node tests/glsl.js [page] [low|full|ultra]  # fails when any shader does not compile (a broken shader often just draws nothing)
node tests/signs.js                         # island: every buy sign is walkable (slow; pass area ids to limit: c4 m1)
node tests/lanes.js                         # island: boat courses keep clear of land
node tests/spread.js                        # island: the 4 x 4 home (areas-4), old saves moved over, first signs
node tests/camp.js                          # island: a new game's camp built one piece at a time (dog first)
node tests/plot.js                          # island: the home plot in h4 (lots, berry bed, gather, morning)
node tests/lots.js                          # island: plot grid for friends' houses (free plots, pick, door path, reload)
node tests/homes.js                         # island: home upgrades (ring, 4 levels, hearts, ring follows a moved house)
node tests/town.js                          # island: town upgrades by the board (lanterns, braziers, benches, fountain)
node tests/pethomes.js                      # island: pet homes on plots (paw rings once found, build, path, reload)
node tests/fields.js                        # island: farm fields (rows ploughed, sow, grow per sleep, pick by walking)
node tests/deco.js                          # island: decor on free plots (buy at the town ring, place on a plot, free after the ending)
node tests/trial.js                         # island: ?try=<state> test states (who waits for a plot) + the picker
node tests/plan.js                          # island: waiting yard + overhead plan view (tap a free plot, house preview, tick places)
node tests/market.js                        # island: market day on the village green every 7th morning
node tests/still.js                         # island: gathering waits until Pip stands still (keys, stick, tap walk past a tree)
node tests/mine.js | lagoon.js | frogs.js | maptodo.js | orders.js   # island feature checks; screenshots go to build/
node tests/radio.js | logsend.js | compare.js            # farm checks
python3 stamp.py                            # new app-ver in every page + version.json; run right before committing
```

Pip's cottage is modelled in Blender, one piece per paid step: `tools/home_stages.py` writes
`src/isle/terrain-cottage-models.js` (run line at the top of the script). `?cottage=previous` shows the earlier house
and workshop. The workshop on the square is the module `hall` in the same script.

Tree crowns are baked leaves from Blender: `tools/crowns.py` writes `src/isle/terrain-crown-models.js`, and
`src/isle/terrain-crowns.js` draws them (Low gets the same crown with four triangles a leaf). `?trees=previous` shows the
old crowns. `?rim=previous` shows the old soft edge between turf, earth and paths.

The three pitched tents come from the same Blender script (`ridge`, `dome`, `tunnel`) and are dyed and lit in
`src/isle/terrain-tents.js`. The outline tells whose tent it is and the swatch only changes the dye, so keep the triangle,
the dome with ears and the tunnel with a mast apart. Only `cloth`, `pale`, `cream`, `inside` and `room` glow after dark.
`?tents=previous` shows the earlier tents.

Every way in or out goes through `src/isle/terrain-doorway.js`: the door or the tent flaps open, Pip steps through, they
close, and a circle shuts on Pip and opens in the next place. Wait for `visit.leaving` to clear before testing what is
outside. Pip's small moments when standing still are in `src/isle/terrain-idle.js` (`tests/home-moments.js`).

The material tests run in Node with the bundled Three.js. Browser tests run Chromium with SwiftShader (`--use-gl=swiftshader`), take 10–90 s each, and drive the game through a test
hook: pages loaded with `window.__farmTest = 1` replace it with helpers; on the island
`window.__farmTest.isle().run("<js>")` evaluates code **inside the game scope** (see `isleTest()` in `src/isle/isle.js`).
`smoke.js` does not catch GLSL compile errors: after shader edits, run `tests/glsl.js` on every page you touched.
`tests/old/` holds stale scratch checks that point at old paths; ignore them.

Read [Island terrain and traversal](docs/ISLAND-TERRAIN.md) before authoring slopes, rivers,
caves or regional unlocks. Open `isle.html?terrain=northwest&nolog=1` for the integrated route.
Run `node tests/island-coverage.js ultra northwest` and repeat on Low and Full.

Terrain playground (Island only, no game progress): `isle.html?terrain=1&quality=ultra&nolog`.
Use `terrain=valley` for the continuous river, lake and dry canyon. Add `start=lake|depth|ridge|jump|ramp`
to inspect a feature. Play starts the through route. Lake crystals and the swim ring are preview-only.
Check `start=ramp&side=east&camera=close` against the near rim. Rotation is for lab inspection only.
When changing the basins, keep ocean cutout edges buried beneath dry land and recheck both decks.
Use `terrain=river` to test the mountain source from four directions with `side=north|east|south|west`.
Use `mouth=1` for direct entry at the estuary. The default mixed tour wades across, follows the deep reach and returns on the bridge.
Set `crossing=mixed|ford|bridge|deep`, `width=normal|wide` and `bank=1` for direct entry. The turn button
rotates the view and inputs together. The crossing and width buttons reload the selected combination.
The channel profile in `src/isle/terrain-stream.js` drives the water, bed and banks. Deck geometry,
approaches and crossing limits share the dimensions in `src/isle/terrain-river.js`.
Use `terrain=falls` for the stream and optional discovery in `src/isle/terrain-stream.js`. Add `&pool=1` for the bank or `&shelf=1` for the hidden shelf.
Use `terrain=bridge` to walk over and under the same span. Add `&cross=1` or `&below=1` for direct entry.
The paw shows the two ramps. The play button walks across the bridge, down and underneath it.
Use `terrain=canyon` for the one-way ledge and walking loop, with optional `&jump=1` to start at the mark.
Use `terrain=flat` for the same layout without hills. Tap ground or drag to walk, or use WASD.
The preview defaults to Ultra at 60 FPS. Use quality=low or quality=full for comparisons.
The magnifier toggles close and follow views. Add &ridge=1 to start behind the hill,
&camera=fixed to disable automatic lift, or &camera=follow for the longer view.
The tent resets, play walks the trail, corners toggle overview, the drop toggles wet weather and
the peaks switch relief. Add `&capture=1` for a frame download button. Changes belong in
`src/isle/terrain.js` (height grid and sample map), `src/isle/terrain-bridge.js` (two levels) and `src/isle/terrain-lab.js` (preview).

Useful URL flags: `isle.html?new=1` (wipe the save), `?open=1` (whole island unlocked, own save),
`?show=1` (asset yard), `bondgard.html?sandbox=1`, `?nolog` (no log sending).

For First Morning, use `&heights=previous` on the landing route with `days=1` to compare
the original coast, flat north bank, river and pickups. Add `&practice=1&moves=1` to start
at the western fishing spot without touching a save. The river closes the starting area.
The falls and ladder terraces remain visible from the fishing bank. Landing days
coverage checks both river mouths and access to the starting objectives.

On that route, `&festival=previous` restores the previous square, trees, ground,
tools and tent floors while keeping both ladders. Use `&season=spring`, `summer`,
`autumn` or `winter` with `&practice=1` to compare each fair without writing a save.

To try furniture without playing up to it, add `&practice=1&interior=pip&home=furnished` to that route
(with `start=home&projection=stable&days=1`). It opens inside a level 5 home with side rooms, the newest
pieces in place and plenty of coins, wood and stone, and never writes a save. Reloading starts it afresh.
The furniture is listed in `furnishedHome` in `src/isle/terrain-morning.js`: add new pieces there.

Before animating First Morning, read [the acting rules](docs/ANIMATION.md).
Use `&practice=1&fitting=1` for the save-free mirror rehearsal and
`&fittingMotion=previous` for the old bounce. Run `node tests/mirror-acting.js`
to check poses and interruptions. Repeat with `node tests/mirror-acting.js calm reduce` for reduced motion.

For the [portable pole and ladder rehearsal](docs/PORTABLE-TRAVEL.md), add `&practice=1&travel=1`
to the First Morning days route. Run `node tests/travel.js review` after a local build and
`node tests/island-coverage.js ultra brook full mill opening landing days travel` after a root build.
Keep the ordinary landing checks too. Those verify the far bank stays closed.

For First Morning, append `&acting=previous` to compare the original action poses and tool grips.

Open `isle.html?terrain=northwest&opening=landing&animations=all&nolog=1` for the
save-free First Morning rehearsal room. Replace `all` with a clip ID such as `rock` to loop it.
Use `animations=receive&gift=net` to loop a handover and change the item in the selector.
For real gameplay with the three tools ready, use
`isle.html?terrain=northwest&brook=1&mill=1&opening=landing&start=home&practice=1&days=1&moves=1&nolog=1`.
Replace `moves=1` with `interior=host&craft=net` or `interior=host&craft=rod` to play the workshop sequence.
Run `node tests/morning-moves.js` for the riverbank, workshop and save isolation checks.
Use `craft` for the workshop, `dinner` for the one-handed meal, `picnic` for the seated study, `cheer` for the preserved gesture, `sleep` for bedtime or `talk` for replies.
Run `node tests/morning-studio.js` after building to exercise all 19 clips on touch screens.

## Adding furniture

A piece of First Morning furniture is four entries under one key:

| What | Where |
|---|---|
| Size, layer and behaviour | `hmKinds` in `src/isle/terrain-home.js`. The comment above it explains every property |
| Name, price or recipe, first house level | `hmCatalog` in `src/isle/terrain-decor.js` |
| Picture | `hmIcons` in the same file |
| Model, turn 0 facing the open front | `hmRestArt` in `src/isle/terrain-home-rest.js` |

The shop, the bench, storage, placement, saving and shadows follow from the data. Never write a check for
one key in shared code. If a piece needs something new, add a property to `hmKinds` that any piece can use.
Keys are saved in children's homes: never rename or remove one.

What only one piece has goes in a fifth table, `hmActs` in `src/isle/terrain-home-sound.js`: moving parts
(`build`, `pose`), its own `tunes` or `song`, and what its screen shows (`paint`). Without an entry a piece
takes the tunes of its `use` from `hmUses` and stands still while it plays.

Rooms follow from data too: `hmWings`, `hmDoors`, `hmPorch` and `hmWindows` in `src/isle/terrain-rooms.js`. Every door
between two rooms sits on the wall they share, on both sides of it. Only the front of the house looks like a way
outdoors, and a wall with a room behind it has no window. Floors under furniture use the calm `driftwood` finish.

**Pick the lane.** Look at what the change touches, and take the slowest lane that fits.

1. **Design only.** The change adds entries in the four tables and nothing else. Free to use: `w`, `d`, `small`,
   `rug`, `wall`, `ceiling`, `top`, `tall`, `row`, `high`, `closed`, `slim`, `foot`, `feet`, `lamp`, `hands`, `bed`, `berth`, `seats`,
   and `use` as `sit`, `rest`, `lamp`, `beat` or `tape`.
   Run the furniture contract (`tests/home-furniture.js`), `tools/check.py`, `smoke.js` for the island on Low,
   Full and Ultra, and take frames from all four sides, in a furnished room on tablet and phone, and on Low.
   Several pieces can share one PR and one review.
2. **Known behaviour with its own motion, tune or picture.** Lane 1 plus an entry in `hmActs`. That includes every
   `use:'wash'` (it needs moving water, and `closed` when it has walls), every
   `use:'tv'` (it needs a `picture` part), `swing` (a `swing` part), and `use:'piano'` with `face`, where the keys must
   lie where Pip's hands reach: .3 in front of the hips and .77 above the floor. Everything in lane 1, plus a test for
   that piece that shows it start, stop and stay still when idle. For sound, also run `tests/home-sound.js`.
3. **A new ability or another save format.** A new `use`, property, layer or way to be placed, `slots` or `instead`,
   anything new in the save, or any edit to shared home code. The full process: Double Pass, tests for the ability and the full suite.

The diff decides: only the four tables is lane 1, an entry in `hmActs` is lane 2, and any changed line
in shared code is lane 3. If the contract test needs an edit for a piece to pass, the piece is in lane 3.

## Choosing model and effort

| Work | Model and effort |
|---|---|
| A small fix in code the working thread already has open, unless a row below says never low | Same thread, Opus 5.6 low |
| Separate simple work: text, colours, prices, captures, galleries, furniture data (`hmKinds`, `hmCatalog`, `hmIcons`), running tests and summing them up | Sonnet 5.6 low |
| A larger separate job with known behaviour, or a new furniture model in code (`hmRestArt`) | Sonnet 5.6 medium |
| Blender models, architecture, new abilities, shared code, anything that touches saves | Opus 5.6 medium from the start, never low |
| Reviews | Gemini Neon medium, high for shared code and saves |
| Disputes, or a problem nobody else has solved | Astra (OpenAI). Credits are scarce |

- The lowest matching row above Reviews wins. A small fix in shared code or saves is Opus medium.
- When building or fixing fails, raise the effort one step. If the second attempt fails too, switch model and pass on
  what was tried. Build or fix on high only after medium has failed. Reviews follow their own row.
- The checks follow the lane, never the model.
- Collect small requests into one round and one review. Run focused tests while working and the full suite once.
- Log each task in the PR body: model, effort, attempts, elapsed time. Add bugs found later to the same log.

## Double Pass and Triple Pass

For substantial visual changes or when Leon requests a pass, follow the [review workflow](docs/DOUBLE-PASS.md).

- **Double Pass** means Opus 5.6 builds and evaluates the change and Gemini 4 Neon independently reviews it.
- **Triple Pass** adds a fresh Claude thread as a second independent reviewer. Give Claude and Gemini the same brief,
  baseline and updated captures. Both must approve the same final build.

**The [Fidelity Pass](docs/FIDELITY-PASS.md) is mandatory for substantial visual work in both workflows.**
After initial approval, each participant identifies the strongest remaining opportunity. The builder preserves
that build, implements a more ambitious alternative and compares both in play. Keep the stronger version
and obtain explicit approval of that exact build from all required reviewers. Protect child readability,
the Pips art style and iPad performance. For review-only requests, recommend improvements without editing.

Iterate locally with focused checks. Get explicit approval from every required reviewer before
the final suite. No push, deployment or PR until that review and the applicable final checks pass.

### What Leon receives after every pass

Make the final chat message easy to scan. Leon should be able to see the change and try it
without digging through a report, finding a build folder or assembling a URL.

1. **Summarize in plain language.** Say what changed, why it matters in play, what each reviewer
   found and whether they approved. For a Fidelity Pass, say what was tried, which version won and why.
   Mention fixes, remaining concerns, checks and untested devices or states.
2. **Show Before and After in chat.** Label each pair and add a sentence about what to look for.
   Use the actual baseline and approved game screenshots the reviewers inspected. Match the camera,
   viewport, graphics level, time, weather and game state except for the change being demonstrated.
   Cover each major change. For motion, show the same key moments in sequence. Link the full set
   when there are more frames. Keep private reference images local.
3. **Make verification one tap away.** When there is something to try, provide a working test
   environment and a verified, clickable **Play test** link directly to the changed scene.
   Use the PR's Vercel Preview for a change being shipped. Give the shortest steps to reproduce it
   and say what should happen. Include a previous-version link when a comparison switch exists.
   Mention any sign-in requirement. If the preview is pending, say so and follow up with the link
   once verified.

For a review of an existing build with no edits, show the inspected screenshots with findings
and label them as the current build. Never imply an after version exists when it does not.

## How a change ships

1. Branch from fresh `main` (Leon merges often; fetch before you push).
2. Edit `src/`, complete the applicable Double Pass or Triple Pass, then run `python3 tools/build.py`, run `smoke.js` for every game you touched plus the feature tests near
   your change (`signs.js` whenever land, signs or coasts move). **Any change under `src/engine/` touches all three
   games: run `smoke.js` for `bondgard.html`, `isle.html` and `zoo.html`**, every time (see "Shared engine" below). Run them on `low` too:
   Low skips effects, and a name that exists in only one game (farm-only `BF` butterflies) once blacked out the island on Low.
3. Run `python3 tools/check.py`, then `python3 stamp.py`, then commit **sources and built pages together**.
4. Open **one PR per ready change after review and checks**, so Leon can play it. He reviews by playing, on the **ULTRA**
   graphics level, often on an iPad or iPhone. Never ask him to merge something that has no PR.
   When presenting any PR, include a clickable Vercel Preview test link alongside the GitHub PR
   in chat and at the top of the PR description. Use the PR's verified preview URL and deep-link
   to the changed scene with the relevant flags. If unavailable, report the status and add the link
   once ready. Keep private access tokens out of links.
5. Merging to `main` is going live (GitHub Pages). Only Leon merges.

Old saves may be migrated or reset when a design change needs it (bump `MAP_V` in `src/isle/rules.js` to reset the
island); say so in the PR.

## Several agents, one repo

Leon works with more than one coding agent (Claude, Codex, Gemini) on this repo, often on the same day. This file is
the shared rulebook for all of them; `CLAUDE.md` and `GEMINI.md` only point here. Keep it current: when a command,
file layout or standing rule changes, update this file in the same PR.

- Work on your own branch (`claude/...`, `codex/...`, `gemini/...`), branched from a fresh `main`. Fetch `main` and
  read its recent commits before you start and again before you push: another agent may have changed the same files.
- Conflicts in the built pages (`*.html` at the root, `version.json`) are expected: merge `main`, then rebuild and
  re-stamp instead of hand-merging them.
- Say in the PR which graphics levels and which games you checked, and what you did not test (for example "no iPad").

## Shared engine: rules learned the hard way

These come from a review on 2026-12-13 of the island remaster (PRs #86-#88), whose PR #86 stopped the farm from
loading until PR #89 fixed it.

- **Load order is a trap, and `typeof` does not help.** Engine files run *before* the game files on the farm
  (`src/farm/manifest.txt`): `HERE`, for example, is declared in `src/farm/boat-house.js`, after `scene.js`. Reading a
  `const`/`let` before its line throws "Cannot access X before initialization" even inside `typeof`. Engine code that
  runs at load must only use names declared above it in **every** manifest; for a per-game switch, use a field of a
  rules object that exists earlier (e.g. `ISL.pavedRadius`, set only by the island's `ISLAND`), or defer the check
  to the first frame.
- **Engine looks change every game.** Colours, sky keys, palette (`PAL`), leaf/grass shading and sea in
  `src/engine/` reach the farm and zoo too. If you tune them for one game, either gate them per game or screenshot
  the other games on ULTRA and say so in the PR.
- **Read world positions from the game, never write them into shaders.** A light, glow or effect tied to a place
  (the campfire, lantern strings, a yard) gets its position from the game's layout data (or a uniform set from it),
  so moving the camp moves the light. Numbers like `vec3(0., .61, 0.)` in GLSL break silently when the layout changes.
- **Put things on the real ground.** Anything scattered on the terrain (plants, cobbles, decals) takes its height
  from the ground (`hAt(x, z)` and the curve), not `y = 0`: islands have hills and terraces (Meadow Hill, Stone).
- **Shader text patches must fail loudly.** Patching three.js chunks or engine shaders with `.replace()` silently
  does nothing when the text changes. Check that the search string was found (throw or `LOG` a warning if not).
- **Global patches stay inside their game.** Changing `T.ShaderChunk` or `T.Material.prototype` affects every
  material on the page. Only do it from a game's own files (never from `src/engine/`), with a comment at the top of
  the file saying what it patches.
- **Low graphics stays cheap.** Low is for slow tablets and phones: new per-pixel work (extra lights, reflections,
  noise) is skipped on Low (`gfxLow`), not just the extra meshes.
- **Judge performance on real devices.** Desktop Chrome at the 60 fps cap shows every build as 16.7 ms. Leon's own
  game logs (fps, draw calls, triangles, load stalls per device; see docs/HANDOVER.md section 7) are the real numbers.
  Check them after a big visual change, and avoid new allocations in per-frame or per-scatter loops.
- **Reuse the shared look.** `src/engine/remaster.js` holds the island remaster's ground, light, grass and plants with no
  game names; a game opts in with `rmInstall(cfg)` from its own file (the farm: `src/farm/remaster-farm.js`).
- **Keep comparisons.** A big visual change keeps the old path behind a URL switch (as `?render=classic` and
  `?art=previous` do on the island) until Leon has played both.

## Design rules (Leon's, standing)

- **First Morning uses visible Swedish and pictures together.** Write friendly conversations for a child in
  second grade. Tell them what to do, where to go, what tool they need and who to return to. Keep the pictures,
  quantities and Swedish accessible labels alongside the text. In other modes retain picture and number controls
  without visible prose. Farm players are 4–5, island players 8+.
- **No combat, no fail states, no punishing timers.** Obstacles are passed with gear, never fought.
- No complex queues, factories, menus or inventory management. Things to buy stand in the world (a sign, a rope ring,
  a person, a bubble over a spot).
- **Island core = movement with height.** Each island has one traversal mechanic that stacks on the others:
  first area teaches it, second mixes it with another, third tests everything, last needs near-mastery.
- **Build the environment around the mechanic and Pip's abilities from the start.** Reshape the land, paths and
  placement for it; never scatter new pieces on an old layout. Show a top-down plan before building big changes.
- **Weave rule** (Sun Lagoon on): the island's verb is how you gather; signs sit where the verb reaches; no separate
  "challenge zone" after the gathering part.
- Every island needs trees and basics so no price forces a trip elsewhere. Arriving somewhere far opens a short way back.
- Every upgrade is visible in the world (on Pip, the pet, the camp).
- Sealed places open a **bespoke wonder section** (hidden world) with the discovery sound (`Snd.play('secret')`) and a
  "found it!" moment (`foundIt` / `goldGive` in `src/isle/gold.js`). See `src/isle/secret.js` for how they plug in.
- Pip only gathers once standing still by a tree, rock or bush (`STILL_T`, `isleSteering` in `src/isle/isle.js`); walking past never starts a swing.
- Heavy tools (picks on stone) swing slow and heavy (`HEAVY` in `src/isle/isle.js`); no quick jabs.
- New upgrade spots on the island open their card with `bldOpen(keys, [x, z])` (`src/isle/build.js`) so it closes when
  Pip walks away.
- Keep the start square (`h0`) sparse; decor goes on the streets and the village green.
- **Village placement** (homes for friends, pets, decor): the player places every home from the waiting yard's plan
  view; one 4 m grid; a friend's home is a 2 x 2 block with the house top-right, blocks never overlap; every house gets
  a door path. Full rules: [docs/VILLAGE-PLACEMENT.md](docs/VILLAGE-PLACEMENT.md). Sizes only in `LOT` (`src/isle/lots.js`).
- It must run smoothly on an iPad: watch draw calls and triangles, merge meshes, spread heavy work over frames
  (`jobAdd` in `src/isle/jobs.js`).

## Code style in this repo

- Plain ES2017+ in browser globals; `T` is `window.THREE` (`src/engine/setup.js`); short names; dense one-line functions are normal.
- Comments are in English and explain **why**, often quoting Leon with a date. Keep that habit: a new file starts
  with a header comment saying what it is and which request it answers.
- Never touch `butik.html` or `three.min.js`.

## Narrative and conversations

Read [docs/NARRATIVE.md](docs/NARRATIVE.md) before changing player-facing writing. Include its Narrative Pass only for narrative, conversation or conversational quest changes. Unrelated technical, gameplay and visual work skips this pass.

## Conversation simulator

Open tools/dialogue/index.html for isolated Swedish conversation comparisons. Run node tests/dialogue-studio.js with Playwright for changes to this tool or the shared line selection. Keep the studio out of the game manifests.

For the authoring tool in tools/dialogue/editor.html run node tests/story-editor.js followed by node tests/quest-picnic.js --draft, node tests/quest-picnic.js --draft --maximum and node tests/gathering.js --draft after a local build. Draft validation and isolated event progress are covered in tests/story-system.js.

For changes to First Morning dialogue, run `node tools/narrative-review.js` after fetching main. See [the Narrative Pass](docs/NARRATIVE.md) for when to review the resulting exchanges and which runtime changes require a manual check.
