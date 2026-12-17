# Island terrain and traversal

Use these rules when designing new maps. The examples run in the terrain lab.
Campaign progression, placement and save migration remain separate. See
[Village placement](VILLAGE-PLACEMENT.md) for lot and door-path rules.

## Draw the routes first

Before building a region, draw the approaches, crossings, blocked edges and
return paths from above. Mark what Pip can see before each unlock and what
becomes reachable afterward. Walk the route in both directions. A child should
be able to predict the next walkable surface before testing it.

### Island scale

| Unit | Grid | Size |
| --- | --- | --- |
| Square | GS = 4 | 4 × 4 m |
| Area | 3 × 3 squares | 12 × 12 m |
| Region | 4 × 4 areas = 12 × 12 squares | 48 × 48 m |
| Island land budget | 8 × 8 areas or 4 region equivalents | 9,216 m² of dry interior |

Budget each island separately. A square of 96 × 96 m is the equivalent land
area. The surrounding sea, inter-island routes, shoreline guard, rivers and
springs do not count. Count slopes and occupied lots once. Traversability
and buildable space need separate checks.

The Brook mill preview samples a 128 × 128 m window. Check its dry footprint
with `node tests/island-coverage.js ultra brook small mill`. Add `&size=96`
or `&size=64` to compare the earlier sampling windows. Keep Pip's stride,
crossings and passage widths in world units when changing the shoreline.

Author the shore, streams and trails across grid boundaries.
Gate a connected area at a visible crossing. Test the coastline for bypasses.
In this preview the western ford is open from the start. The summit flag opens
the cave bridge and the eastern crossing together until reload. No campaign
tile ownership or save data changes.

## Shape and movement

- Use local elevation differences. In the new terrace profiles, two authored
  units make one 1.5 world-unit tier. Convert with terrainLevelY. A single
  authored unit is 0.75. Older comparison scenes deliberately use other scales.
- Join playable tiers with a visible, continuous gradient. Keep the entrance,
  crest and landing clear. A height difference alone never grants passage.
- Give blocked edges a distinct soil or stone face and a readable lip. Keep
  Pip back from drops, including on the summit and at waterfall crests.
  Mark deliberate one-way descents and provide a return route.
- In Northwest, test exposed ground with field.walkable after checking walls.
  Sample 0.2 world units on either side of the foot in both axes. The combined
  grade limit is 1 (45 degrees), so diagonal input cannot bypass a steep face.
  This is a local surface test for ordinary steps (at most 0.18 units per
  frame). Keep authored guards for cliffs and water. Resolve decks and the
  cave floor separately, since the mesh above them is a different surface.
- Fit lots and doors on level ground. Keep visual variation off foundations,
  path junctions and deck ends. Sample the same ground triangles for feet,
  shadows and props. Keep distant scenery outside the reachable area.
- Choose the highest playable tier by testing sightlines in both orientations.
  The northwest summit is two tiers above the plain. This is a tested example,
  not a global cap.

## One river can contain several crossings

| Profile | What the player sees | Passage |
|---|---|---|
| Ford | Grass slopes down to visible gravel and submerged pebbles | Walk across the bed |
| Deep reach | Exposed soil, a pronounced bank and hidden bed | Block entry except at a crossing |
| Bridge | Approaches line up and the deck touches both banks | Enter from the ends after unlock |
| Waterfall | Stream flows over the lip and meets the pool | Protect the crest, check the approach separately |

Use one channel profile for the bed, water, collision and vegetation exclusion.
Keep a continuous water colour. Show depth through the bank shape, surface
transparency and visible bottom. The current terrainCanWade test allows a bank
drop up to 0.12 and depth up to 0.20 world units. These are prototype values.
A waterfall guard, cliff or closed crossing can still block movement. Where
ground drops below sea level, mask the ocean inside the basin and bury the seam.

## Tap routes and stacked surfaces

Discovery and Northwest use terrainSupport in terrain-support.js. Use
step(from,x,z) for a local move. It returns a height or NaN. For inspection
pass a separate scratch object to sample(from,x,z,out). Ground, water,
bed depth, supported height, foot depth and the visible ray target are
different quantities. An open deck has dry feet over deep water. Water is
-Infinity on dry ground. A valid local step does not prove a long route.

Use terrainRoute in terrain-route.js with start and end in world units,
[x,z,y] landing points, [x,z,r] trunk circles, a directed step query and
a function identifying the active floor. Supply landings at turns, ramp
ends and both sides of crossings. Set each landing's height from its own
floor. A cave can share a footprint with the summit. Bridge mode uses
the same search with span.travel and span.above. Ground taps under the
bridge stay below. A tap across the ends of a locked bridge still shows
the missing crossing. The dog follows Pip's recorded footsteps.

Direct movement is attempted first. The A* search checks edges in 10 cm
steps and can join several turns. Cap the search at 84 nodes and 320
edge tests per tap, within 16 m straight-line distance and 12 m extra
walking. This is local assistance. A missing landing or an exhausted
budget can leave a destination unreachable. Movement still checks each
step. Drag, keys, a new tap, reset and loss of focus cancel queued turns.

Review at start=crossing by tapping the far bank, then the path uphill.
At start=cave walk out through the opening. Use terrain=bridge to compare
the upper and lower trails. The Northwest test checks a trunk detour,
offset gates, ford and ramp, cave exit, locked spans and reopened decks.

## Contact at prop bases

Discovery and Northwest run terrainContacts once before grass and climate
capture the vertex colours. Use contacts=previous to compare. Tree bases
and rocks tint nearby grass and sand, skipping path and cliff vertices.
The bottom of each eligible stone picks up moss or sand colour based on
distance to the coast and height above the sampled terrain. Stone keeps
its named finish. Ultra adds tapered bark roots to the existing mixed
batch, ten triangles per root. There are no new collision shapes. Full
uses the colour pass alone. Low, classic and previous finishes skip both.
Review at start=beach and start=crossing in daylight and rain.

## A cave must be visible before entry

Face the opening toward the fixed camera. Check the approach from across the
river, close to the falls and from each playable bank. Leave a permanent hole
in the cliff with a shaded recess behind the water. Keep the curtain translucent
enough to see the void. Avoid a decorative stone ring, exterior crystal arrows
or an intact wall that disappears when approached.

Track the cave floor and summit separately at the same horizontal coordinates.
Cut away the roof for the inside view. Preserve the outside shape, collision
and dry return route. Restore the roof on exit. Check the companion on both
floors. Keep interior crystals inside the chamber.

## Camera and acceptance checks

Use the fixed wide follow view with portrait and landscape framing. Preserve
forward visibility. Apply a limited lift where needed and cut away an occluder
only while it blocks the route. Keep rotation and comparison controls in the
lab. Match taps to the rendered curvature and active floor.

Keep the shoulder visible in the fixed camera before adding any camera motion.
In Northwest, the summit outcrops follow the first blocked grade east of the
flag. Thin grass just before the limit and use the terrain stone finish on
the exposed slope. Leave the walking side clear. Check both day and rain.

Northwest registers tree bounds once at placement. The camera checks the
line to Pip against the trunk position and crown width. Only obstructing
trees use translucent copies. A fully obstructing crown clears while its trunk
remains visible. Collision circles stay in place, and the
original materials return when the sightline clears or overview opens.
Keep this registration limited to trees if adding other obstacles to place().

Open isle.html?terrain=northwest&nolog=1 and try the following views.

| Query to append | Check |
|---|---|
| &wide=1 | Whole island, shore connections and readable crossings |
| &start=crossing | Tap the grass straight across the water. Pip turns left to the ford and returns to the tap. |
| &start=river | Unopened bridge and visible cave from the far bank |
| &start=falls | Unmarked mouth through the curtain before entry |
| &start=cave | Interior floor, roof cutaway and exit |
| &start=slope | Walk right toward the steep bank, stop above the drop, then walk back left |
| &start=summit | Walkable roof and bridge unlock |
| &start=west | Regional crossing before unlock |

Build with `python3 tools/build.py` and run `python3 tools/check.py`.
Run `node tests/island-coverage.js low northwest` again with full and ultra.
Inspect daylight and rain in portrait and landscape. The guided walk exercises
the intended route. Also try it without guidance, walk into blocked edges and
tap near both ends of each bridge. Measure frame times on target devices
separately from the 60 FPS cap.


## Water lighting in the terrain lab

Northwest, Discovery and Twin Falls use `terrainWaterLight` on Full and Ultra.
Pass the signed bank distance (negative inside), surface elevation at x,z,
waterfall impact centres and radii, and the scene background colour. Bind each
unique water mesh as river, pool, source or sheet. Tick once per body. Keep
the existing transparency mask so Pip can see the recess through the curtain.

Use fixed world-space hillside geometry and merged stone batches as receivers.
Bake wetness and directional colour return once before bending the world.
Contact darkens and smooths the existing finish near the waterline. Rain
fills the remaining dryness. Keep the effect off high ground and non-stone
props. Rebuild the masks if the channel or water level changes.

Sky colour and two moving samples of the shared pigment texture suggest
reflections, glints and foam without another camera or render pass. Reduced
motion freezes the pattern. Low, classic rendering and previous finishes
skip the effect. Append `&waterLight=previous` for the same view without it.

## Sun coverage on larger maps

On Full and Ultra, Northwest follows the walking camera focus with a 48 m
shadow window. This width controls detail independently of region size.
Translate the light and target together to preserve the sun direction when
weather changes. Snap the centre along the two shadow camera axes to whole
texels so slow movement keeps the shadow grid aligned to the ground.

For an overview or fixed vista, centre on the map and allow for the diagonal
plus height clearance. Return to local coverage when walking. Reuse the same
1024² Full or 2048² Ultra map. Low keeps the contact blobs only.

Check `&start=east`, `&start=west` and the southern trail in daylight.
Switch to overview and back, then toggle rain. Look at nearby cast shadows
and the direction of light on faces. Verify coverage again when resizing.

## Time of day in the terrain lab

Open `isle.html?terrain=northwest&start=river&quality=ultra&time=dusk&nolog=1`.
Use the time button to cycle through Dag, Skymning, Natt and Gryning. For
repeatable captures use `time=day` (default), `dusk`, `night` or `dawn`.
Toggle the drop independently. Check the same bank before and after rain.
Shadows should keep their direction and the clear palette should return.

Northwest, Discovery and Twin Falls use the Island DEV bar. Open DEV for
sun path, weather, the clock slider and pause. Both FPS displays count drawn
frames. The lab starts paused on a fresh clock with a separate save key.
The sun direction preference is shared. The drop starts or stops heavy rain, or snowfall in winter. The DEV weather
button cycles the campaign weather choices for the current season.

Both loops call gfxApply, islandOutdoorLight, islandKeyFill, cinemaAir,
fxLightAt, fxAmbient and fxCompose. Ultra uses the Island grade, rays, bloom
and cloud shade. Full honors the player’s effect preferences. Low skips
post-processing. Full and Ultra share the sky shader, shafts, motes and
adaptive resolution. Terrain supplies the ground heights and shadow window.
Overview keeps its longer visibility range. Older geometry-only fixtures
still use their direct renderer. Campaign props and progression stay separate.

### Seasonal review

Use the season button inside DEV, or append `&season=spring`, `summer`,
`autumn` or `winter` to hold the scene in one biome season. The default is
spring. Island still chooses its season by location. The lab uses the same
weather defaults, crowns, wind, fog, seasonal drift and snowfall. Terrain
supplies a snow mask over land, thins it along paths and leaves water clear.
Both scenes use the same local snow grid and wrapping track texture.
Terrain samples field heights on the terrain lattice. The campaign uses
its level land surface and clips the depth mask against drawSdf, including
the coast beyond the last square and the pond cutouts. Its existing warmth
and doorway exclusions still apply.

Long banks follow a fixed wind direction with broad stretches of powder.
The fade starts at a varying distance and ends at 7 m on Full and 10 m on
Ultra in Northwest. Campaign ranges are 15 m on Low and Full and 12 m on
Ultra. The extra metre of geometry accommodates snapping. Rebuild the grid only
when the snapped centre, resolution or mask changes. Compress the same
surface underfoot and light the trail edges from the track gradient.
The grass and sand pigment texture supplies grain and crystal highlights.
Reduced motion freezes the glints. Northwest uses 12,800 triangles on Full
and 24,200 on Ultra. Low keeps the coating alone there and retains tracks
in the campaign. Check winter at the east start, walk over a drift, then
cycle back to spring and check that grass returns.

The Farm pollen draw is shared by Island outdoors in clear spring and summer
conditions. Terrain samples the height grid under each mote. Low skips
pollen and airborne seasonal particles in the lab. The shared AO pass samples
terrain height once per eligible static prop vertex. Exclude moving actors,
repainted crowns, and the ground itself. No additional AO draw is needed.

After rain stops direct water highlights recover immediately. The ground
response fades over 60 simulation seconds and the material film dries at
one percentage point per second. Fixed river contact stays damp. The time
pause holds the sun while moisture and particles continue to update.

At the east ford and west crossing compare the submerged slope and silhouette.
riverBankHeight spreads the crest across multiple samples. The riverbed blends
from earth to blue-green with signed distance. Keep the 20 cm grid and test
the two wading routes and deep-water limits after changing the profile.

## Grass and coastline on the height mesh

For Northwest, Discovery and Twin Falls, use Full or Ultra and compare
`&surfaces=previous` from the same spawn. Low retains the lightweight terrain.
Try `&start=east` for the meadow and `&start=beach` for the north coast in Northwest.

* **Ground** uses the campaign's mipmapped turf. Red keeps the painted stroke,
  green and blue encode its face direction. The hillside reads them in the same
  lookup to break up direct sunlight. The campaign's red channel is unchanged.
* **3D grass** uses the campaign clump, seed window, fade, wind and bending.
  Gräs starts at the saved patch width. Cycle 17, 24 and 34 m locally without
  changing campaign settings. Outer fade limits are 7.8, 11 and 16 m.
  The terrain supplies height and tint from the existing grid. Skip cells
  touching a path, steep cliff, beach or stream. Hide the patch in overview
  and inside the cave. Keep the CPU window and shader fade in sync.
* **Beaches** use the campaign sand texture and shader with the terrain's
  own beach weights and water level. Wind ridges, shell fragments, pebbles,
  wet sand and rain share the same response. Do not copy the flat map's
  lagoon coordinates. The separate campaign scatter of 3D shells stays there.
* **Ocean** uses the campaign wave and reef shader. A local shore map stores
  distance and foam coverage. Swell fades near land, and foam recedes at
  river outlets. A separate clock honours reduced motion. Leave campaign
  shoreline updates, lagoon masks and pit cutouts alone.

The 64 m test map uses a 336 × 336 shore map. The bounds include the shelf
and follow the terrain grid. Recheck the contour offset if the beach profile
or sea level changes. The counts in the visibility benchmark below predate
the moving grass patch and are a baseline only.

## Rendering audit and shared paths

The lab starts from a fresh state in `src/isle/start.js` and runs its own
input, weather and camera loop. It does not enter the campaign frame loop.
Share the rendering work below that boundary. Keep travel, unlocks, camera
starts and the local rain switch in the lab.

| System | Existing implementation | Shared behavior and remaining differences |
| --- | --- | --- |
| Sun | `engine/scene.js`, `engine/loop-end.js` | `sunTracker` moves the light and its target. Farm, Zoo and Island keep the solar arc's absolute altitude and the curve camera's forward shift. Northwest opts into a texel-aligned window and supplies its overview bounds. |
| Sky and rain | `isle/foundation.js` | Both loops publish direction, tint, zenith and horizon through `islandSkyInputs` and use `islandWeather` for the wet film. Both loops use surfaceMoisture. The lab selects a biome season independently of the campaign save. |
| Contact and bounce | `isle/stone.js` | `stoneFilm` and `stoneBounce` generate the shared finish response. The grotto samples a draining pool per pixel and retains its emissive contribution. Fixed outdoor banks bake proximity and facing per vertex and use indirect diffuse light. |
| Water shapes | `engine/sea.js`, `isle/terrain-water-light.js` | The ocean uses the editable shore texture and lagoon mask. Rivers use signed channel distances, impact points and curtain opacity. Keep these shape inputs separate. Both use the Island finish and pigment resources. |
| Visibility | `isle/cinema.js` | `islandTiles` and `islandTilePass` serve both the campaign and Northwest. Keep this adapter in Island while it depends on Island rendering rules. |

### Using the visibility pass

Use the default path for editable non-indexed campaign surfaces. Their live
vertex attributes stay shared. Keep their height envelope conservative while
land rises. Only opt fixed, world-aligned surfaces into the indexed path.
It bins triangles into 6 m cells while preserving material groups. The bounds
include all three corners and a fixed vertical offset. Rebuild the pass if
positions, topology, group membership or the offset changes. Rotated or
scaled objects must first bake their transforms.

Northwest passes the ground, ocean and river together. Evaluate the camera
after it moves, include the light frustum for shadow casters, and account for
world curvature in both views. Upload indices only when tile membership
changes. Restore the original geometries even when drawing throws. Overview
uses the complete meshes. Unsupported 32-bit indices skip filtering.
Do not use the filtered view for picking, navigation or collision.

### Reproducing the comparison

Open `isle.html?terrain=northwest&start=river&quality=ultra&nolog=1`.
Append `&tiles=off` for the unfiltered reference. Repeat with Low, Full and
`&start=east`. Check the shadow at the tree, the river edges, cliff and
cave opening. Turn overview on and off, then walk between tiles.

Chromium, 390 × 690, one frozen scene per comparison. Read the canvas after
each render without advancing simulation time. Counts come from Three's
renderer.info.render and exclude separate shadow-map costs.

| View | Tier | Unfiltered triangles | Filtered triangles | Calls in both | Changed pixels |
| --- | --- | ---: | ---: | ---: | ---: |
| River | Low | 393,359 | 150,247 | 55 | 0 |
| River | Full | 471,342 | 343,460 | 62 | 0 |
| River | Ultra | 583,641 | 455,759 | 62 | 0 |
| Eastern ford | Ultra | 574,783 | 447,535 | 61 | 0 |

These are submission counts for the compact 64 m scene. Measure frame times,
index upload cost, battery use and sustained movement on physical tablets
before inferring a frame-rate improvement or scaling to the 96 m target.

### Remaining engine dependencies

The strict name scans for Farm and Island still flag the same names as the
pre-convergence branch. Zoo passes. The scanner finds local names such as
`goal` in Pip's pose and `keyOf` in the batcher as well as real game hooks
such as `camCut`, `seaLagoon` and `radioMood`. Audit scope before converting
optional callbacks to explicit engine inputs. Avoid adding local names to
the engine contract. No changes to the contract or gameplay are required
for the rendering paths above.

## Phase B refinement

Open `isle.html?terrain=northwest&start=crossing&quality=ultra&nolog=1`.
Append `&polish=previous` for the same camera with the original sampler,
shower, river, tree fade and light. Try `&rain=light`, `&rain=1`,
`&time=dusk` and the beach and east starts. Keep the cave visible and
check that the view clears when a tree crosses the sightline.

* The moving grass window stores four floats and one tile key per seed
  (723 KiB Ultra, 361 KiB Full). Its 34 m repeats assume static terrain.
  Repainting increments the colour version and marks the grass texture
  dirty. Invalidate both if root inputs change. Keep the single terrainContacts pass
  from #115 so overlapping tree shadows are not baked twice.
* Rain reuses one batch for streaks and impact flicks. Heavy rain draws
  285 lines on Full and 450 on Ultra. Light rain uses 55% of each budget.
  Heights are sampled when a drop wraps. Hide the shower in caves,
  overview, reduced motion and Low.
* River tangents use two signed bytes per vertex. Blend two scrolling
  samples over a repeating cycle. Keep river banks, centre lines and
  ocean outlet masks aligned. The ocean reuses existing wave, foam and
  highlight uniforms. Rain softens the sun and increases distant haze.
* Run `node tests/island-coverage.js ultra northwest` and repeat with
  full and low. These tests do not measure frame rate or compile GLSL.
