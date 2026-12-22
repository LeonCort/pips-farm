# Portable travel on First Morning

This is a save-free rehearsal. Open settings from the pause sign, tap the version five times quickly and choose **DEV · Stav & stege**. The direct route is [the practice bank](../isle.html?terrain=northwest&brook=1&mill=1&opening=landing&start=home&practice=1&projection=stable&days=1&season=summer&travel=1&nolog=1&quality=ultra). Omit `travel=1` for the regular practice island.

Tap the lower action twice, waiting for each pickup. Pip puts the ladder in the backpack and holds the pole. Point across the river and tap when the gold landing ring appears. Walk up to the cliff ahead. Tap the equipped tool and choose the ladder. Tap the lower action to climb. Pip steps clear, turns around and picks up the ladder. Tap again to descend. The same actions work with E and the Q wheel.

## Planning a route

* Design banks with room for Pip and the pup on both sides. Aim assist tests straight ahead first, then alternates left and right in roughly seven-degree steps out to 28 degrees. Each tap checks the live ground again.
* The pole looks for a continuous water interval of 1 to 5.05 world units with a total crossing of at most 6.8. Stand within 1.55 of the water. Leave at least 0.86 of dry bank past the far edge. The two banks should be level within 0.19. The open sea has no target. The pole keeps its carried length with up to 6% give under load. Pip plants with both hands, tucks the knees and springs clear. Both mittens hold the shaft until touchdown.
* The ladder reaches one 1.5-unit terrace at a time. Leave flat ground above and below the rim. Avoid waterfall lips, sharp corners and the existing stationary ladders. Pip faces the wall in both directions. The ladder stays against the cliff until Pip reaches for it from the landing.
* The landing ring previews a single move. There is no jump timing or failed fall. Tap navigation still walks on the current bank. The pup follows on a delay to a separate safe spot.

## One-use incline rehearsal

Choose **DEV · Trappa** under the same hidden settings menu, or add `&incline=1` to the practice bank link. Pick up the bound planks and face the cliff from the lower lawn. Move left along the bank to change the proposed site. When the placement guide appears, tap the lower stairs button to build. Walk or tap across as often as you like. A failed placement keeps the kit.

This isolated rehearsal has one kit and one timber staircase. It checks both landings and the full width of a south-facing section of either terrace. The first design spans a 1.5-unit rise with eight treads and a level upper landing. Placement adds routing anchors and walkable support for Pip and the pup. The site survives reloads in the same browser and origin through `pips-practice-incline-v1`, separate from the story journal. A new browser profile starts with a fresh kit. The normal pole and ladder rehearsal stays save-free.

## Crafting rehearsal

Choose **DEV · Verkstad** or add `&workshop=1` to the practice bank link. Pip starts between a tree and a boulder with the axe equipped and the pickaxe in the pack. In this rehearsal there are no free traversal tools. The teal workbench in the map slot opens the regular workshop with a separate three-recipe catalogue.

Tap once per swing. The five dots above the action show progress on the nearest matching source. The gold ring marks hit three. Logs or granite drop and go into the backpack automatically. A picture and number show the payout. The workbench turns mint green and gains a check mark when Pip can build something. Stopping here leaves the tree or boulder intact. Hits four and five finish clearing it without another payout. Each source remembers its own progress while the rehearsal is open.

* One tree gives three logs, enough for a pole (one) and a ladder (two).
* A second tree east of the start gives another three logs. Use the pickaxe on a boulder for two granite pieces. Together these make one incline kit.
* Tap the equipped tool or press Q to switch. Face north at the river and vault across, then choose the ladder or kit at the cliff.

Harvest counts, inventory and crafted tools reset on reload. A built staircase persists independently in `pips-workshop-incline-v1` and prevents another kit purchase. The standard story still uses branches and stones. Keep the harvest rules and costs in `terrain-harvest.js` independent from the story lesson costs.

## Future integration

Keep traversal separate from construction. The query in `src/isle/terrain-travel.js` reads terrain and collision data. Only the two sample pickups depend on the rehearsal spawn. A future story should grant each tool through the existing reward and inventory path, add the new keys to save validation and explicitly decide when to permit far-bank saves and map routes. Test old saves and return routes before enabling that change. Future story construction needs an unlock, a kit source and a collection of validated sites in the island save. Decide costs and other cliff orientations there. Permanent ladders are still separate future work.
