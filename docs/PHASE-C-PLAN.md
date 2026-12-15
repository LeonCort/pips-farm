# Phase C — a small village on a handcrafted island

The central 96 × 96 m island has three jobs. Leave space to explore, give the player a farm to shape, and make five or six households worth getting to know. Six is the representative test, twelve is a stress case. Neither sets a campaign cap. Other islands share the art kit and traversal systems. Decide their settlements individually. Full village and farm customisation belongs on the central island.

## Choose landmarks per island

| Option | Role | What can change |
| --- | --- | --- |
| Square, fountain, town hall | A civic meeting place. A fountain can belong to a square. | Repairs, paving, gathering space and events |
| Waterfall, old tree and treehouse | A reason to explore, a route seen from afar or a shortcut | Access, a crossing, a canopy platform |
| Windmill or watermill | A working landmark where geography and occupation meet | Restoration, visible motion and a connected path |

These are examples across the world. Pick a focal point for each important view. Leave other ideas for later islands. Site a landmark by hand where it helps the player navigate or discover a route. Decide its role before commissioning a detailed model.

## Work in order

1. **Fit one home.** Reuse the [placement system](VILLAGE-PLACEMENT.md) from [PR #100](https://github.com/LeonCort/pips-farm/pull/100). Start with the flat-ground measurements below. In an isolated preview, place one Hazel through the waiting yard, cancel, confirm, then reload. Check that the plan ghost matches the final house and garden. Walk from the street to the doorstep and back with a neighbouring plot occupied. Keep existing saves and the default campaign unchanged.
2. **Prove player choice.** Use two adjacent eligible plots. Exchange the gardener and baker in the test fixture, then upgrade each independently through all four visual levels. Keep shared features fixed. Check path clearance, signs, pet and decor exclusions, collision, restored positions and the camera on both sides. Agree the gameplay handoff before changing any placement or unlock rule.
3. **Prove two resident silhouettes.** Start with the glassblower and knitter in Blender. Both must remain identifiable at level one and at level four. Share finishes, door conventions and proven attachment points. Keep Pip at his current scale. Test maximum extensions first. If a wing cannot fit, adapt that design or reserve it for a specific site. Avoid shrinking every home. Validate from the primary portrait and landscape cameras, including approaches across LOD thresholds.
4. **Compose the central island on paper.** Present a top-down plan for approval before changing terrain. Show the farm, exploration loop, gathering and return routes, five to six potential households, streets and the selected sightlines. Use the reference valley's winding approach and staggered heights. Keep the entrance readable and a distant destination visible. Mark fixed features separately from player choices. No requirement to reproduce every reference landmark.
5. **Build one playable street.** Start with two homes and a bend leading to a chosen focal point. Connect real door paths to the authored street. Compare untouched ground, first arrival, growing neighbourhood and restored community from the same camera. These are comparison views. A household upgrade need not upgrade the square. Expand to six only after navigation and composition work.
6. **Measure and simplify.** Retain the [Northwest comparison](SETTLEMENT-PREVIEW.md) with 0, 1, 6 and 12 homes. Compare six occupied plots with the farm, residents and the chosen landmark active. Profile the busiest angle and a moving route. Record viewport, quality, power, warm-up, p95 frame time, draws, shadow work, geometry and loading separately. Test live sun, rain, night and winter. Aim for 60 fps on Ultra and a sustained 30 fps on the oldest supported iPad over 20 minutes. Record missed targets before adding detail.
7. **Adapt on island two.** Pick the next island's defining activity and landmark. Reuse demonstrated components, then change roof shapes, supports, surfaces and frontage to match its geography. Extract shared tooling only where repeated work justifies it.

## First engineering check — flat plots

The campaign owns the 4 m grid, ownership, exclusions, routing and persistence. Use LOT, lotBlock, lotAt and lotRoute in src/isle/lots.js and the existing plan view in src/isle/plan.js. Keep the saved anchor stable. A new random layout generator, second grid and separate placement UI are out of scope.

The Northwest lab uses bespoke coordinates. Passing its walk cannot establish that the models fit gameplay plots. The district test measures all four levels with the existing lab scale, including seasonal geometry and lab collision circles. The home cell is north-east within an 8 × 8 m block. At the campaign anchor the gardener extends 1.46 m east and 0.85 m north beyond the block.

| Flat test only | West margin | North | East | South |
| --- | ---: | ---: | ---: | ---: |
| Gardener | 1.60 m | 0.50 m | 0.49 m | 0.54 m |
| Baker | 1.60 m | 0.50 m | 0.70 m | 1.47 m |

The test moves the model pivot 1.95 m west and 1.35 m south relative to lotAt. It remains in the north-east cell. This uses some garden space. The 0.45 m test threshold protects the measured envelope only. It does not prove a walkable passage or authorise a change in plot rules.

**Next decision with gameplay.** Try the offset with one common transform for the ghost, visible house, blockers, path endpoint, resident, sign and interaction positions. Compare with a compact Hazel variant if the entrance conflicts with routing or the garden loses useful space. Check the existing friend body size and sign offsets before any campaign integration. Never move a saved home simply to fit a mesh.

Run from the repository root after building.

```sh
python3 tools/build.py
for quality in low full ultra; do node tests/island-coverage.js "$quality" district; done
node tests/lots.js
node tests/plan.js
node tests/homes.js
```

## Resident homes — proposed baseline for the next preview

Use the existing 4 m grid. Test six equally sized **12 × 8 m** plots on home land so any resident can take any of the six places. The extra 4 × 8 m strip is on the west in the test. The street is south. Six plots cost 576 m² before streets, compared with 384 m² for six current plots. Check the longer frontage against a staggered pair of streets, camera framing and existing land unlocks before adopting it. Keep 8 × 8 m as a compact comparison. Never expand an existing save into a neighbour's land.

| Reserved area | Purpose | Constraint |
| --- | --- | --- |
| 8 × 8 m core | House, eaves, stoop, flower boxes and small frontage | Include snow, shutters, collision and final upgrades. Preserve the approach. |
| Rear side cell, 4 × 4 m | A resident-specific wing or workspace | Reserve at placement. A cell is a limit, not a 4 m building. Use space inside the core for a joining roof if needed. |
| Front side cell, 4 × 4 m | Garden and player choices | Keep usable at every level. No automatic expansion, through route or shared furniture here. Verify access from the street. |

**Evidence.** The current lab gardener and baker are size references only. Their conservative ground projections including blockers span roughly 5.90 × 6.96 m and 5.70 × 6.03 m. The existing lotClash function protects both extra cells in the test. The route probe checks 0.6 m clearance to either side of the centre line from local +Z 2.7 m to the south boundary, across four visual levels. It checks lab collision circles only. Neither trade has a new wing yet.

**Remaining placement work.** The garden currently participates in overlap checks, but lotFree samples garden centres while testing house corners. Street and obstacle checks concentrate on the old small body. lotClear and growth exclusions also use different radii. Before integration, validate ground and street clearance over each occupied and reserved zone, keep a separate approach to the private garden and protect both from new through paths. Match the plan preview, built geometry, path endpoint, interactions and regrowth to one approved plot. Test neighbours, sloping shorelines, plots beside roads, cancelled previews, upgrades and reload. Retain the current planner and existing save semantics until these checks pass.

### Six authored designs, one construction kit

Reuse the existing four home levels and the residents' island stories in homes.js. Give each a recognisable roof or mass at the first level. Level two makes the porch useful, level three develops the upper floor and workplace, and level four recalls the island each friend came from. Preserve player-chosen garden details. No new resident IDs or progression keys.

| Resident | Signature at a distance | Work and personal details |
| --- | --- | --- |
| Glassblower | Tall kiln stack and glazed lean-to | Warm workshop, coloured floats and a glass display |
| Knitter | Broad low veranda under a dormer | Loom, dye bench and a line of jumpers |
| Mason | Arched stone porch and sturdy plinth | Cutting bench and a dry-stone wall built in stages |
| Miner | Steep narrow gable above heavy stonework | Sorting bench and a crystal-lit rock garden |
| Fisher | Long boat shed with a shallow roof | Reed panels, mending nets and a boat under repair, even inland |
| Pearl diver | Raised lookout window and curved canopy | Shell washing bench, wreath and anchor |

Share the base stone courses, framing, wall panels, windows, shutters, doors, roof sections and material definitions. Author the roof composition, workspace, focal object and garden edge for each friend. Offer a few compatible finishes and garden choices. Use the bakery reference for the relationship between a working exterior and the street. Keep the existing six residents unless gameplay changes.

**First art review.** Put the glassblower and knitter side by side, then swap their plots. Check recognition from the primary camera with colours muted, without signs or loose decoration. Confirm that Pip can reach the same front door and use the garden after every upgrade. Only then author the other four.
