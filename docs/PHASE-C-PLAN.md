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
3. **Prove three silhouettes.** Make a starter cottage, an established home with a dormer and an artisan home with a side workspace in Blender. Share finishes, door conventions and proven attachment points. Keep Pip at his current scale. Test maximum extensions first. If a wing cannot fit, adapt that design or reserve it for a specific site. Avoid shrinking every home. Validate from the primary portrait and landscape cameras, including approaches across LOD thresholds.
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
