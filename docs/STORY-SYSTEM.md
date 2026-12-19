# First Morning story plan

A quest owns the sequence of actions. An objective describes what counts. A conversation reads that progress when it opens. Only gameplay actions may spend items, advance a chapter or award a reward.

1. Keep the existing chapter order, live job objects, daily offers and v2 saves. Route inventory, events, fire deposits and shopping through shared objective rules. Keep readiness cheap in the frame loop.
2. Resolve a resident's closing card by authored beat, progress phase and speaker. Allow a whole exchange or just a changed ending. Preserve the current guidance when no line matches. Direct story dialogue and handoffs still take precedence.
3. Prove the design with the dinner apples, the return to the fire and repeatable favours. Compare a partial pickup in both screen orientations. Test spending, showing, reload, event isolation and fallback.
4. Migrate further chapters as their writing changes. Add stable save keys and explicit migrations before moving or removing steps. Keep the separate campaign and picture-only modes independent.

## Authoring a step

In terrain-days.js, give a work step a count, a source and an optional beat. For example, the dinner gathering step uses `{source:'inventory',beat:'supperApples'}`. Inventory reads the live bag. The default source counts chapter events from `tale.event(kind)`. Set `event` to listen for a different action. Shop and hearth read world state. Daily show requests track matching events independently of the bag. Giving spends items only at claim.

In terrain-story.js add the beat to islandReplies. Choose a phase (start, partial, last, ready or any), then a speaker (west, east, host or any). Phase takes precedence over speaker. A fresh one-item task starts at start. Use a string for an ending, a function of the progress snapshot for a count, or an array of lines for a scripted resident exchange. Keep daily favour reminders single strings because confirmation and payment are separate. Missing replies keep the existing directions. Add a noun pair and a short location hint for new counted favours.

Run node tests/story-system.js and node tests/first-hour-save.js. Check old saves, both friends, early collection and a repeated claim. The five-apple example is a test fixture. The playable dinner retains its original three apples.
