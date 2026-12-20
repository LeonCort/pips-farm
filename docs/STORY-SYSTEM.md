# First Morning story plan

A quest owns the sequence of actions. An objective describes what counts. A conversation reads that progress when it opens. Only gameplay actions may spend items, advance a chapter or award a reward.

1. Keep the existing chapter order, live job objects, daily offers and v2 saves. Route inventory, events, fire deposits and shopping through shared objective rules. Keep readiness cheap in the frame loop.
2. Resolve a resident's closing card by authored beat, progress phase and speaker. Allow a whole exchange or just a changed ending. Preserve the current guidance when no line matches. Direct story dialogue and handoffs still take precedence.
3. Prove the design with the dinner apples, the return to the fire and repeatable favours. Compare a partial pickup in both screen orientations. Test spending, showing, reload, event isolation and fallback.
4. Migrate further chapters as their writing changes. Keep stable keys and add migrations before removing steps. Keep the separate campaign and picture-only modes independent.

## Authoring a step

In terrain-days.js, give a work step a count, a source and an optional beat. For example, the dinner gathering step uses `{source:'inventory',beat:'supperApples'}`. Inventory reads the live bag. The default source counts chapter events from `tale.event(kind)`. Set `event` to listen for a different action. Shop and hearth read world state. Daily show requests track matching events independently of the bag. Giving spends items only at claim.

In terrain-story.js add the beat to islandReplies. Choose a phase (start, partial, last, ready or any), then a speaker (west, east, host or any). Phase takes precedence over speaker. A fresh one-item task starts at start. Use a string for an ending, a function of the progress snapshot for a count, or an array of lines for a scripted resident exchange. Keep daily favour reminders single strings because confirmation and payment are separate. Missing replies keep the existing directions. Add a noun pair and a short location hint for new counted favours.

Run node tests/story-system.js and node tests/first-hour-save.js. Check old saves, both friends, early collection and a repeated claim. The five-apple example is a test fixture. The playable dinner retains its original three apples.

## Named chapters and events

Each chapter row in terrain-days.js has a permanent step key. Keep it when editing or moving a row in its chapter. The five route keys resolve the two possible friend orders. The journal stores both key and numeric position. Old numeric saves use the frozen islandLegacySteps list after the original v1 conversion. Never reorder that list. A removed or renamed key needs an explicit migration. A save at rest stays at the end of the chapter, so players who finished it skip newly appended steps. Use an explicit migration if those players should see new content. Daily offers keep their original slot, owner and progress.

### Add a practice quest

Copy the picnic definition in terrain-quests.js under a new name. Run the First Morning route with `practice=1&quest=picnic` to play without touching the journal. Only registered samples run. Normal chapters use the same job objects and event dispatcher.

- Use speak with actor, lines, scene and tip for conversations. Add take to spend held items when the conversation finishes. Use pay for a one-time coin receipt with a reward animation, or reward for the existing tool presentation.
- Use work with kind, count and source for objectives. The kind must have a world interaction and map target. A new mechanic still needs to provide those. A beat selects optional character replies. An apple objective can name a target for its picture cue.
- Add a rule with a unique id and on set to `action:apple` or `complete:picnic.bake`. Actions count before rules run. Completion rules see inventory after delivery. Matching rules run in declaration order, once per save. They can grant coins, unlock supper or cleared, or just record their id as a fact.
- An optional when combines owns (one tool), fact (one rule id), items (minimum held quantities) and events (minimum chapter counts). Conditions gate completion. Ensure they are reachable before promising a reward. Use separate steps for ordered tasks. A new action producer calls tale.event(kind) once at successful contact.
- Use node tests/story-system.js to simulate the chapter cursors, repeated payment, and save restoration. Run node tests/quest-picnic.js after a local test build to exercise the browser actions. It positions Pip near each target and skips walking. Captures appear in build/double-pass.

## Character voices and scenes

Read NARRATIVE.md for the tone and the scope of the Narrative Pass. In terrain-voices.js, each voice has a default mood, weather and evening lines, memories keyed to earned receipts, and optional favour wording. The actor-specific wish falls back to the shared favour. Keep quantities identical. Required story and outdoor handoffs take precedence. A scripted exchange replaces small talk. Otherwise the opening uses an unspoken memory, then local context, then the chapter pool. The last three choices and recalled facts live in the existing journal. Practice memories last for that session only.

Use a stable step key in islandDirections. Each card has one mood. Group scenes can give the microphone to a different resident without changing who owns the reward. The campfire uses a solo reading if a friend is still walking over. Compare earlier staging with `voices=previous`. Use the fixture and narrative commands in AGENTS.md to replay a real dinner save. The fast Node tests check both the voice content and progress invariants.

## Seasonal gatherings

After the third chapter, talk to the mayor outdoors or in the office. The current world season selects one invitation. The start page opens summer in practice mode. That session keeps progress across in-game nights but loses it on reload. For a saved game, omit the practice parameter. A direct URL without a season starts in spring. The season comes from the existing world settings and does not advance when Pip sleeps.

Each row in islandGatherings in terrain-quests.js pairs a permanent receipt ID and season with an inventory item, invitation, hint, closing line and one friend's later memory. Keep IDs unique across all quest rules. The mayor asks to see something, so a find already in the bag counts and Pip keeps it. Use a new rule for any activity that spends items.

Opening a card changes nothing. Closing the invitation saves its ID. It survives the night and a change of season. Without the item, a reminder plays at most once per day before normal conversation resumes. Returning with the item and closing the last card earns a receipt once per save. On a later day the named friend can recall it in ordinary conversation, including inside their home. Outside, any unfinished favour for that friend takes precedence. The activity leaves the tracked favour, inventory, coins and map alone.

Append `&practice=1&quest=gathering&season=summer` to a First Morning landing URL with `days=1` for the summer concert. Replace the season to try the other invitations. For spring and winter add `&tools=1` for cutting grass. In this practice sample, finish the activity before sleeping. Sleeping starts chapter two, where the mayor gives the story priority over an open invitation. Practice never writes to the regular journal. The browser test skips walking and advances the day for the callback. The Node tests separately exercise dawn, reopening the journal, stale handoffs and all seasons.

## Conversation simulator

Open [Samtalsstudion](../tools/dialogue/index.html) directly in Chrome or visit /tools/dialogue/index.html on the preview. It loads the same story, voices, quests and days scripts as First Morning, with no renderer or game journal. No build is needed for the tool itself.

Choose a situation, then move the apple slider. “Tänk om” uses a temporary five-apple goal. The regular supper goal remains three. At the target, the preview advances to the handoff. “Nästa besök” repeats the conversation for each resident in isolation. It remembers spoken lines and closes invitations but does not pay rewards, move Pip or turn in favours. Changing a control returns to the first visit. “Kopiera länk” includes the displayed name and settings in the URL fragment. Use a fictional name.

These are controlled text previews. Memories can be combined with earlier chapters for writing experiments. Season applies to the gathering scenario. Choose “Dagen efter” for a friend's callback. The other scenarios isolate the selected beat without other daily offers. The preview assumes no nearby tool target or shop suggestion. It omits pictograms, animation and spatial prompts. Verify staging and fit in the game.

## Berättarverkstan

Choose Skapa in the simulator or open [the editor](../tools/dialogue/editor.html) on the same origin as the game. Nytt creates a copy of a template. Duplicera copies the selected draft. Work in Swedish and follow NARRATIVE.md. Valid drafts autosave to separate browser records under pips-studio-v1:. Export JSON to keep a portable copy. Import adds a validated copy. Invalid edits are not saved and disable play and export until fixed.

- Samtal is an ordered set of 1–12 visits, each with a resident, expression and 1–5 cards. Pip becomes the player's name.
- Uppdrag adds one collection objective between visits. Choose its position, item and amount (up to four shells or five other finds), write guidance and one line per resident containing {kvar} once. The phrase includes the noun. At 3/5 apples this becomes “2 äpplen”. The next speaker takes the items. The last visit can award coins once. Check any names, items and amounts in authored sentences after changing settings.
- Händelse uses the mayor's seasonal invitation and one friend's later memory. The five stages preview the invitation, reminder, early pickup, finish and memory. In practice, the mayor looks at the find and returns it. The preview can simulate tomorrow without sleeping.

Provspela på ön opens a snapshot in a new tab using practice=1 and quest=draft. The URL fragment contains the whole story. Treat the link like an exported file. Reopen after edits. Practice does not write the game journal. Publishing to the main story remains a separate reviewed code change. To replay a browser test draft run tests/story-editor.js first, then tests/quest-picnic.js --draft and tests/gathering.js --draft.

### Phase 7C · Textkontroll

Open Textkontroll above the timeline and choose a finding to jump to its field. Fix errors before saving, exporting or playing. Skrivtips are optional. The editor compares repeated wording across a draft, checks simple Swedish quantities and rewards, and flags a few possible voice slips. It can miss paraphrases or flag intentional echoes. Read the exchange aloud against [the voice guide](NARRATIVE.md) and decide what belongs.

Only the open editor draft runs these checks. A disposable islandTale rehearses progression, including each unfinished inventory count, handoff and payout, or an invitation through the later memory. This checks story logic. Play the practice link to check movement, item placement and pacing. Run node tests/story-checks.js for the editor regression cases.

### Phase 7D · Collection replies

In Samla fynd keep a default line for each resident. Open Inget hittat än, En bit på väg or Ett kvar and fill only the voices you want to change. Focus a reachable variation to preview it. Use {kvar} once per line. Blank fields inherit the resident’s default. Leave room for smaller goals. A single item goes straight from start to handoff, and two items skip partial. Unreachable lines survive goal changes.

The optional phases object maps start, partial and last to resident keys. The live bag determines which reply plays. The editor exports version 2 when variations exist so older editors reject the file safely. Removing all variations restores version 1. Run node tests/story-phases.js with the other editor checks.

### Phase 8A · Daily deliveries

Use an existing ground delivery with a noun pair and location hint. Add its kind to islandDeliveryLines in terrain-story.js. Give each requester an intro for repeat visits, then write giver and friend lines by reachable phase and speaker. Use {vem} for the recipient and {kvar} for the live remaining amount. Friends automatically add the location while collecting. Keep the final giver line a question. Only outdoor confirmation spends items. A resident with a separate active request or seasonal invitation keeps that priority.

For a quick comparison use practice=1&quest=branches on the First Morning landing route with days=1. Rut needs three branches and Pip has one. Talk to all three residents, then gather two more and return to Rut. For the saved route generate build/morning.json using the AGENTS.md fixture command and run node tests/favour-voices.js after a local build.

### Phase 8B · Saved side quests

After chapter three, finish or unpin the tracked favour and talk to the mayor in the workshop. An outstanding apple delivery must be completed or swapped first. Seasonal conversations take priority, so speak again after the invitation or reminder. Closing the picnic invitation starts tracking it. Pin a daily favour to follow it instead. Unpin or finish that favour to resume. Sleeping preserves the side quest and rolls independent daily offers. The mayor, Rut and Tage can recall the picnic from the following day.

Register an ordered definition in islandSideQuests. Use permanent id, done receipt, steps and scoped rules. The first speak step invites the player. Follow it with conversations or inventory work immediately followed by a matching take conversation. The live bag selects collection or handoff. Only closing the handoff consumes items. Work rows do not emit completion events. Give the last spoken step an unconditional completion rule for done and award coins there only. Keep keys and receipts unique, and provide migrations before renaming. One side quest runs at a time. Practice picnic and the editor template use the same source steps. Imported drafts remain isolated.

Use practice=1&quest=side on the First Morning days route for a quick outdoor replay without the journal. Run node tests/side-picnic.js with the completed build/morning.json fixture to check the real office and reloads at both screen sizes.

### Adventure replies (8C)

Use `islandAdventure` for a work action. Each row gives the short HUD instruction and an observation from the mayor, Rut and Tage in that order. The resolver reads current bag and hearth amounts, workshop recipes and available garden sites. It never credits a pickup. A chapter beat or a custom draft keeps its own copy.

For a new daily wish, author the request in `islandFavours`, then add its in-progress opening and ready question in `islandWishLines`. Deliveries spend inventory only on confirmation. Show requests count actions and keep the find. Seasonal `during` lines are optional once per friend per day during an accepted gathering. The earned memory still comes later.

Try `&practice=1&quest=shells` on the First Morning route for Rut with one of two shells. Run `node tests/story-system.js` and, with the morning journals from coverage, `node tests/adventure-voices.js after` for tablet and phone captures.
