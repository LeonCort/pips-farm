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
| Island | 2 × 2 regions = 8 × 8 areas = 24 × 24 squares | 96 × 96 m |

Use this scale for new island plans, matching the big-island test in PR #108
(`?big=8x2`). The Northwest lab still uses four 32 × 32 m quarters on a
64 × 64 m test map. When resizing, update the terrain and river sampling
bounds, crossing anchors, camera starts and route tests together. Keep Pip's
stride and the width of walkable passages in world units.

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

## Tapping across a river

Northwest checks a short tap against the same travel function that moves Pip.
Keep crossing endpoints on dry ground, aligned with the walkable strip. The
tour and the tap planner share these pairs. If a straight walk is blocked,
try a single crossing in either direction and take the shortest valid detour.
The route must clear all three legs, including the final walk to the tap.
A closed bridge, deep channel, tree or cliff can therefore rule out a route.

Limit this assist to taps within 16 world units and less than 12 extra units
of walking. Keep direct movement for cave interiors, water taps and destinations
without a local crossing. Drag, keys, a new tap, reset or loss of focus
cancel queued turns. The dog follows Pip's actual footsteps.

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
