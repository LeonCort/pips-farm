# A place for everyone
First Morning design for the landing with days enabled. The goal is a warm first hour over three short game days. These are playtest targets. Nothing is timed. One clear Swedish instruction with pictures at a time. A child can linger, explore, take a detour or resume later.

* **Arrival to supper, roughly 25 minutes.** The mayor gives Pip a tent. Pitch anywhere valid. Return to the mayor to get the blade. Rut and Tage wave. Help them in either order, each offering a roll directly. After each tent, check back with the mayor. The last visit introduces the fire. Return again when the fire is lit to hear about dinner. Make clearing useful on the way. Take five sticks and two stones directly to the fire. Three apples bring everyone to supper. Rut brings bread, Tage brings a fork. The group gives Pip 12 coins. Place the bed and sleep. A shoreline shell is an optional find from arrival, and early bed placement counts.
* **Workshop, roughly 20 minutes.** Wake inside your tent. Walk outside to discover the mayor’s finished workshop and visit him there. Then follow Tage to the river and Rut to the garden. The bench only makes tools. Two sticks make a rod. One catch resolves the missing spoon joke and earns four coins. Rut supplies a shovel, a universal seed tool and a watering can for free as needed. Find a fossil, sow in the hole and water. The bloom earns four more coins. Return to each friend to show your find and receive the next tool. Replenish reachable materials at dawn. Buy a plant (8) or a stool (12). A purchase made earlier counts.
* **Room to grow, roughly 15 minutes.** On the first dawn after the workshop lessons are complete, give Pip the axe for one marked tree, plant its replacement, then give Pip the pick for one boulder. This makes room for a display in the shop. Visit the mayor, craft a net for one stick and one stone, catch a butterfly and show him. He introduces the first two optional favours. Leave the bed available after supper on all days, carry unfinished lessons across sleep. All tools stay in the bag permanently, including the axe and pick. Sleep advances the calendar and replenishes materials. It never advances an unfinished chapter. Daily offers begin after the butterfly visit.

## Ordinary mornings
Each game dawn offers a quick delivery for four coins and an outing for eight. No acceptance trip. Track both, guide one. Spend only on explicit delivery, count existing stock, never consume a demonstration. Count fresh actions since dawn separately from inventory and the collection book. Use learned tools and reachable renewable sites. Avoid yesterday’s pair. Keep fish, shells, apples and butterflies available outside jobs. A player can skip or swap, with no streak or penalty. Remember pinned unfinished work. Keep progress across reloads in a separate landing save, with a way to start a clean practice run.

Rut can ask for two apples for a pie. Show her portrait, two apples moving toward her, then four coins. Tage can ask to see one fish caught today. Show the rod, fish and eye. Pip keeps the fish. A catch before visiting counts. No task should require a purchased tool.

**Expand the shop.** Keep the existing leaf coin. After the clearing, 20 coins adds a lamp display including the lamp. The next 32 adds a fishing display including the faster rod. Both visibly change the workshop. Show the item and upgrade together, no second price. All goods and expansions cost 72. At 20 story coins plus 12 per full ordinary day, the shop takes five ordinary days to complete. A stool buyer has eight by the bloom and can afford the plant. A player who bought the plant can afford the first expansion after earning eight more coins.

## Voices
Write for a child reading Swedish in second grade. Show who is talking, let them say something personal, then tell Pip what to do next. Use pictures and counts alongside the sentence. Keep hints available between conversations. Visiting a friend without an active request should be rewarding too.

* Borgmästaren — “Gungar ön, Pip? Nä, det är nog mina ben!”
* Rut — “Jag vill läsa i skuggan. Får båda öronen plats?” Then “Jodå. Båda två!”
* Tage — “Kvack! Jag övar på en sång. Vill du höra?”
* Rut — “Jag tog med bröd. Tage tog med … en gaffel.”
* Borgmästaren — “God morgon, Pip! Nu är verkstaden klar.”
* Tage — “Min sked! Jag såg den blänka i ån!” Then “En fisk! Men vad skramlar i min ficka?”
* Rut — “Tänk att det var hav här en gång.” Then “Får jag två äpplen till pajen?”
* Bed — “Sängen står på plats!”

Try both neighbour orders, early gathering, spending everything, skipping a day, interrupted lessons and reloading after a claim. Check a narrow phone and a tablet. Measure voluntary detours and wrong turns before tuning durations.

## Playing locally
Build with `python3 tools/build.py build`. Run `node tests/first-hour-capture.js round1` with Playwright available. It serves the local test page through an isolated Playwright route. Use `PIPS_BROWSER=chrome` for installed Chrome.

On the published preview use `isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1`. Append `&practice=1` for a disposable playthrough. Normal landing saves are independent from the campaign. Slots 2 through 9 are separate via `&slot=2` and so on.

For a late-game browser check after a root build, run these from the project root. The coverage playthrough records saves at bedtime, at first dawn and on day twelve. The shop views use a funded test wallet so both upgrades can be inspected immediately.

```sh
PIPS_MORNING_FIXTURE=build/morning.json node tests/island-coverage.js low brook full mill opening landing days
node tests/first-hour-capture.js review daily daily-portrait shop shop-portrait morning-portrait bench-portrait chat fishing sleep grass
```

## Pockets and tools

Tap the backpack or press B for the full bag. Tap the equipped tool or press Q for a ring of the tools Pip owns. With a single tool this opens the bag. Arrow keys and WASD move the selection. Enter or E chooses it. Choosing a held tool again puts it away. The number keys keep their original assignments as the pockets fill. Press M for the map and Escape to go back.

The workshop keeps Q for crafting. In the shop, inspect the item and price, then choose the tick to spend or the cross to go back. The door returns outside. Append `&ui=previous` to compare the previous interface. Both versions use the same save.

When a friend is ready to accept a delivery or see a find, the last page offers two replies. Tap the yellow panel, or choose with the arrows and press Enter or E. Escape leaves the favour open. The cream cards and coloured name tags belong to speakers. Dark blue notices report results such as a completed purchase.
