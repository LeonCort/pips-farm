# A place for everyone
First Morning design for the landing with days enabled. The goal is a warm first hour over three short game days. These are playtest targets. Nothing is timed. One pictured lead at once. A child can linger, explore, take a detour or resume later.

* **Arrival to supper, roughly 25 minutes.** The mayor gives Pip a tent. Pitch anywhere valid. Receive the blade. Rut and Tage wave. Help them in either order, each offering a roll directly. At most four required conversations including the welcome. No reporting back. Make clearing useful on the way. Take five sticks and two stones directly to the fire. Three apples bring everyone to supper. Rut brings bread, Tage brings a fork. The group gives Pip 12 coins. Place the bed and sleep. A shoreline shell is an optional find from arrival, and early bed placement counts.
* **Workshop, roughly 20 minutes.** Raise the canvas, then follow Tage to the river and Rut to the garden. The bench only makes tools. Two sticks make a rod. One catch resolves the missing spoon joke and earns four coins. Rut supplies a shovel, a universal seed tool and a watering can for free as needed. Find a fossil, sow in the hole and water. The bloom earns four more coins. Craft a net for one stick and one stone and try catching a butterfly as a detour. Replenish reachable materials at dawn. The first shop choice is plant (8), stool (12) or saving.
* **Room to grow, roughly 15 minutes.** On the first dawn after the workshop lessons are complete, give Pip the axe for one marked tree, plant its replacement, then give Pip the pick for one boulder. This makes room for a display in the shop. Show the first two optional favours immediately. Leave the bed available after supper on all days, carry unfinished lessons across sleep. All tools stay in the bag permanently, including the axe and pick. Sleep advances the calendar and replenishes materials. It never advances an unfinished chapter. Daily offers only start once the boulder is cleared.

## Ordinary mornings
Each game dawn offers a quick delivery for four coins and an outing for eight. No acceptance trip. Track both, guide one. Spend only on explicit delivery, count existing stock, never consume a demonstration. Count fresh actions since dawn separately from inventory and the collection book. Use learned tools and reachable renewable sites. Avoid yesterday’s pair. Keep fish, shells, apples and butterflies available outside jobs. A player can skip or swap, with no streak or penalty. Remember pinned unfinished work. Keep progress across reloads in a separate landing save, with a way to start a clean practice run.

Rut can ask for two apples for a pie. Show her portrait, two apples moving toward her, then four coins. Tage can ask to see one fish caught today. Show the rod, fish and eye. Pip keeps the fish. A catch before visiting counts. No task should require a purchased tool.

**Expand the shop.** Keep the existing leaf coin. After the clearing, 20 coins adds a lamp display including the lamp. The next 32 adds a fishing display including the faster rod. Both visibly change the workshop. Show the item and upgrade together, no second price. All goods and expansions cost 72. At 20 story coins plus 12 per full ordinary day, the shop takes five ordinary days to complete. A stool buyer has eight by the bloom and can afford the plant. A saver can buy the first expansion after clearing.

## Voices
Pictures, gestures and counts carry every action. The lines below, mailbox messages and hints are exclusively Swedish screen-reader labels. Sighted players get the same beats as picture sequences. Show a rocking boat beside the mayor, two ears above Rut’s tent and a shiny spoon beside a fish followed by the spoon beside Tage. Mail shows the current goal or the neighbour’s portrait and favourite object. No visible prose, no required audio. Use a portrait and a single illustrated action on cards. Show an immediate result for each contribution. Bed, recipe, placement, shop and progress controls need their own pictures. Keep the mayor’s wobble, Rut’s ears and Tage’s spoon as one-time jokes.

* Borgmästaren — “Gungar ön, Pip? Nä, det är nog mina ben!”
* Rut — “Jag vill läsa i skuggan. Får båda öronen plats?” Then “Jodå. Båda två!”
* Tage — “Kvack! Jag övar på en sång. Vill du höra?”
* Rut — “Jag tog med bröd. Tage tog med … en gaffel.”
* Borgmästaren — “Pip! Ta tag i det andra hörnet!”
* Tage — “Min sked! Jag såg den blänka i ån!” Then “En fisk! Men vad skramlar i min ficka?”
* Rut — “Tänk att det var hav här en gång.” Then “Får jag två äpplen till pajen?”
* Bed — “Sängen står på plats!”

Try both neighbour orders, early gathering, spending everything, skipping a day, interrupted lessons and reloading after a claim. Check a narrow phone and a tablet. Measure voluntary detours and wrong turns before tuning durations.

## Playing locally
Build with `python3 tools/build.py build`. Run `node tests/first-hour-capture.js round1` with Playwright available. It serves the local test page through an isolated Playwright route. Use `PIPS_BROWSER=chrome` for installed Chrome.

On the published preview use `isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1`. Append `&practice=1` for a disposable playthrough. Normal landing saves are independent from the campaign. Slots 2 through 9 are separate via `&slot=2` and so on.

For a late-game browser check after a root build, run these from the project root. The fixture is the save produced by the eleven-day coverage playthrough. The shop views use a funded test wallet so both upgrades can be inspected immediately.

```sh
PIPS_MORNING_FIXTURE=build/morning.json node tests/island-coverage.js low brook full mill opening landing days
node tests/first-hour-capture.js review daily daily-portrait shop shop-portrait
```
