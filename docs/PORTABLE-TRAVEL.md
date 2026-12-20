# Portable travel on First Morning

This is a save-free rehearsal. Open settings from the pause sign, tap the version five times quickly and choose **DEV · Stav & stege**. The direct route is [the practice bank](../isle.html?terrain=northwest&brook=1&mill=1&opening=landing&start=home&practice=1&projection=stable&days=1&season=summer&travel=1&nolog=1&quality=ultra). Omit `travel=1` for the regular practice island.

Tap the lower action twice, waiting for each pickup. Pip puts the ladder in the backpack and holds the pole. Point across the river and tap when the gold landing ring appears. Walk up to the cliff ahead. Tap the equipped tool and choose the ladder. Tap the lower action to climb. Pip steps clear, turns around and picks up the ladder. Tap again to descend. The same actions work with E and the Q wheel.

## Planning a route

* Design banks with room for Pip and the pup on both sides. Aim assist tests straight ahead first, then alternates left and right in roughly seven-degree steps out to 28 degrees. Each tap checks the live ground again.
* The pole looks for a continuous water interval of 1 to 5.05 world units with a total crossing of at most 6.8. Stand within 1.55 of the water. Leave at least 0.86 of dry bank past the far edge. The two banks should be level within 0.19. The open sea has no target. The pole keeps its carried length with up to 6% give under load. Pip plants with both hands, tucks the knees and springs clear. Both mittens hold the shaft until touchdown.
* The ladder reaches one 1.5-unit terrace at a time. Leave flat ground above and below the rim. Avoid waterfall lips, sharp corners and the existing stationary ladders. Pip faces the wall in both directions. The ladder stays against the cliff until Pip reaches for it from the landing.
* The landing ring previews a single move. There is no jump timing or failed fall. Tap navigation still walks on the current bank. The pup follows on a delay to a separate safe spot.

## Future integration

Keep traversal separate from construction. The query in `src/isle/terrain-travel.js` reads terrain and collision data. Only the two sample pickups depend on the rehearsal spawn. A future story should grant each tool through the existing reward and inventory path, add the new keys to save validation and explicitly decide when to permit far-bank saves and map routes. Test old saves and return routes before enabling that change. Permanent ladders and inclines would need their own placement, costs, saved objects and pathfinding. No such unlocks are awarded here.
