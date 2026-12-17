# Market street prototype

Open isle.html?terrain=northwest&village=12&model=hazel&settlement=1&quality=ultra&clock=live&profile=1&nolog=1 and tap the stage button to cycle through three snapshots. Remove settlement to run the original benchmark. Switching stops the tour. Pip stays in place unless a new attachment overlaps his position.

## Ownership

The lab supplies the residents and civic flags in settlementPreview. The snapshots are illustrative combinations of four possible home levels. They never read or write campaign progress. Keep homeLv, plot ownership, costs, footprint approval, unlocks and town upgrades with gameplay. A future adapter can pass an approved list of residents, each with a lot, trade and level, and the independent commons flags to settlementPlan. Preview trades are examples only. Keep mesh names and decorative choices out of saves.

## Placement

The builder uses metres, ground pivots and local +Z facing the road. Each piece takes the lot rotation and samples field.at at its anchor. Common pieces use world coordinates on this particular square. New maps must supply approved plaza anchors with clear approaches. This test assumes gentle ground and the existing Hazel frontage.

| Module | Approximate footprint | Use |
| --- | --- | --- |
| Seed box | 0.9 × 0.65 | Starter plot, communal produce |
| Logs or oven | 1.5 × 1.5 reserved | Baker's left bay |
| Counter and awning | 1.9 × 1.6 overhead | Baker's right bay and shared market |
| Trellis | 1.3 × 0.3 | Behind the existing garden fence |
| Bench | 1.6 × 0.7 | West edge of market |
| Board and well | 1.7 × 0.8 and 1.8 × 1.5 | West and east of the approach |

Named Island finishes cover boards, wood, bark, rope, cloth, metal, stone, clay, fruit, leaves and petals. The active props share one merged mesh and a second holds the pennants. All tiers use the same low polygon props. Low retains the engine fallback without live shadows. Changing snapshots rebuilds only the active props and collision list, preserving house geometry. Check the meter for the total, including the loaded garden buffers even when hidden. The profile construction timer covers cottage assembly only. The lab tests fixed placement and route clearance, not free build, moving lots or persistence.

## Six-house angle comparison

Use isle.html?terrain=northwest&quality=ultra&village=6&model=hazel&settlement=3&angles=D&nolog=1. A–D replace the count controls. Each selection reloads the scene at the same start so ground textures, planting, obstacles and shadows match the new plan. The stage is carried over. Leave time fixed for screenshots. Add profile=1 and clock=live for timing. Remove angles to recover the original district.

| Layout | Yaw relative to the facing street | Placement |
| --- | --- | --- |
| A | 0° | Aligned |
| B | 6–9° | Same centres as A |
| C | 12–19° | Same centres as A |
| D | 8–16° | Hand-set offsets and curving doorstep paths |

All four use the same six houses around one market and the same camera. This is a visual study of a bespoke square. The layouts do not enforce the proposed 12 × 8 m campaign parcels. The existing Hazel garden follows the building, while the well, lights and noticeboard stay in place. The district test checks the rotated entrances and the tour against lab blockers at each settlement stage. No placement choices are persisted.

## Bakehouse study

Use isle.html?terrain=northwest&quality=ultra&village=6&angles=D&model=hazel&settlement=3&bakery=1&start=bakery&nolog=1. The lower-left button reloads the same view with bakery=0 for the original frontage. Omit start for the square, or omit bakery for the usual three-stage demo. This is a market-day art comparison, independent of the resident roster, campaign placement and saves.

Run Blender in background mode with --factory-startup --python-exit-code 1 --python tools/bakehouse.py to rebuild assets/isle/bakehouse.glb and build/Bakehouse.blend. The shop shares Hazel's framing, rear walls, door, roof construction, grain and baked contact shading. It has a dedicated oven wall, projecting shop gable and display, snow, distant mesh and night glazing. The shop uses its own mesh for shadows. Both comparison views pack static normals, finish IDs and in-range colours after tinting.

The district test measures all shop vertices, including distant and winter meshes, against the street centre and the other lab blockers at all four orientations. The bounds check is a guard for this scene. Separately validate garden access, terrain, neighbouring parcels and any future site-specific landmarks before offering an orientation in the campaign.
