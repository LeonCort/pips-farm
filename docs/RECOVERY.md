# Island recovery · 17 December

This checkout lives inside Pips Island/island-recovery on recovery/island. Keep it outside temporary and generated folders. Baseline 4534a18 from codex/phase-c-glb-evaluation is also on GitHub. Subsequent work reconstructs changes from the conversation. The old local hashes 3f944ce, 47aac82, ee2144a, a7f3351 and 8bea343 identify the missing revisions only.

## Playable contract
- Use isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable on port 8734. Practice never writes a save. Normal play writes pip-brook-homestead-v5 and imports v4 if needed. The v4 record stays intact. Fixed sites replace old placement overrides. Before the old rose gate, refund the garden and any cottage price difference when moving the garden later. Completed gates keep their garden and receive the new house stages. Preserve old node ids. No external publication.
- 48 m region centred at 32,-6. Tent 29,0.5. Fire 32,5.5. Storage 35.5,1.5. Bench 38,0.15. Carrots 35,-8.5. Pen 42,-8. Dock 28.5,9.55 at height 2.29 extends 2.88 m. Default stakes with placement=free as alternative.
- Keep stage ids. Tent 8 before fire 0 then storage 9, bench 1, axe 2, carrot bed 3, pig pen 4, tent upgrade 5, strong axe 6, dock 7. Bills wood/stone 0/0, 3/2, 4/1, 5/2, 2/1, 9/2, 12/5, 15/6, 8/4, 10/3. Garden 9 digs, 4 edging, 3 seeding, 3 watering. Hold to work. Real visible progress. Preserve door clearance.
- Energy 120. Walk rate 120/1800 per second. pace=work disables it. Smooth sky during actions. Carry 12 units including finds. Storage deposits free the pack. Sales at 29.25,28.26. Mushroom, berries, shell, gem, fish sell for 2,2,3,5,4. Sunflowers 6 and lantern 14. Permanent clearing. Renewable harvests and forage.
- The visitor stall opens the shore. West tilt -20° centre 55.6,-25.75 deck at 1.05. Level 0 empty, then cabin, veranda, furnished pier. 7/3/3 permanent obstacles, 5/3/4 construction strokes, kits 0/6/10 coins. Shells 2 sleeps, glass 4, daily lake and sea fish independent. Cabin shares calendar. practice=1 with garden=1, dock=1 or shore=1..4. Standalone start=retreat&spot=corner&level=3&tilt=west.
- Painterly cumulus, east-west sun and opt-in projection=stable (strength .0085, side .35), camera-only bend with terrain-space sunlight, conservative clipping and directional cloud horizon.
- docs/camp-phase-one.html, #phase2, #phase3, #phase4, #loop. Separate view scale and milestone. Phase 1 first cottage and small deck. Phase 2 north meadow, grain, hens, bees, potting, handcart and bigger house. Phase 3 kitchen, front beds, fenced garden, personalization, visitor trades and repeatable requests. Phase 4 northeast retreat. Once-only budget target 253/75 available versus 147/51 needed in planner. Optional real-day bonuses only. No lost streaks or blocked progression. Original mock-up simulated full catalogue after 31 sleeps via ordinary trade.

## Recovery handoff

The playable rebuild is on recovery/island. This checkout began as a shallow copy. Use sh tools/recovery-backup.sh after a local commit to create a clone-tested standalone bundle in the enclosing project. Its independent history starts at the same tree as 4534a18 and records original checkpoint IDs in each message. Restore with git clone -b portable-island ../Pips-Recovery.bundle new-island from this folder. Never treat build/ as the only copy of work.

Rebuild via python3 tools/build.py and run python3 tools/check.py, node tests/recovery.js, node tests/island-coverage.js ultra brook full mill yard and node tests/island-coverage.js ultra brook full mill retreat. The yard test includes simulated interactions at the job locations. Test walking and balance separately. The optional practice routes do not write progression. The map is a design sketch, not a terrain survey. Later farming, cottage and visitor milestones remain designs. The original dock shortcut has been superseded by the phased route below.

Serve the local play directory with python3 -m http.server 8734 --bind 127.0.0.1 --directory build/play after running sh tools/recovery-preview.sh to prepare it.

## Lakes and coastline

The extended northwest island uses terrain=northwest&brook=1&mill=1. Add start=home&practice=1&projection=stable for camp and wide=1 to see the whole island. Lake preview starts are lake, pinesLake and meadowLake. Leave size unset for the extended island. The earlier size=64 and size=96 maps are comparisons.

The dry-land count excludes freshwater, the coastal guard and ocean. It includes slopes and occupied land. The target is 64 areas of 12 m × 12 m. The extended map measures about 9,278 m² of dry ground. Three basins share the river system and include sandy margins, deeper centres and temporary crossings. Use fords=original to disable the 15 extra crossing corridors. The ocean has a 4.2 m wading shelf, an optional swim zone and a rough-water boundary.

Run node tests/island-coverage.js ultra brook full mill island for the dry-land and village checks. Replace island with yard for the crossing and gameplay checks, tide for the ocean test or retreat for the porch test.

## Playable homestead phases

West Bay is the default home site. The same address grows in this order.

1. Pitch the small tent.
2. Build the larger tent after the pig pen.
3. Build the first cottage after the fishing dock.
4. Expand into the bigger house after the handcart.
5. Add the rear kitchen. The trial recipe uses one carrot and one grain for six coins once per game day.
6. Plant the front flower beds.
7. Fence the entire home and garden, then plant the western beds.

Use layout=bay&homeLevel=1 through 7 in practice for a walkable comparison. The preview keeps the surrounding farm in place. The normal route builds it in stages. The north path leads to grain, hens, hives, potting and the handcart. The gate, cottage trim and trading stall complete the home phase and unlock the cove. Existing saves with shore activity retain that access. The phase plan uses fixed sites. Optional free plot placement is experimental and has no guarantee of matching those sites.

Add phase=1, phase=2, phase=3 or phase=4 to the practice URL to test from the first cottage build, north path, rear kitchen or cove. These presets give supplies and clear prior footprints. Grain grows back on sleep. Feed hens with grain for three coins, collect honey for two, or trade carrots for blooms or four coins at the stall. The handcart raises the pack limit from 12 to 20. The atlas remains schematic. The yard test measures actual terrain, checks each structure and floods the completed layout from the front door using the movement rules.

## West Bay inventory and site banners

Use the practice URL with phase=3&spot=storage for a mixed yard and six items to deposit. B or the backpack opens the inventory. The three-dot menu offers other nearby actions. Camp totals include carried resources. Subtract the carried quantities once for the physical stacks. Grain goes directly to the yard and coins remain spendable from the wallet. The stack heights are scaled and capped, while the labels report exact quantities.

The original island deck and instanced piles are cloned for West Bay. The crop and forage bins have separate meshes. Old saves only recorded the aggregate number of carried finds, so the first import allocates those in market order while preserving totals and resale value. Practice never writes a save.
