# The voice of Pips Island

Write as if a child has just pulled up a chair. Everyone belongs here before they help. Our shared voice is warm, whimsical and character-led. Let people mean what they say. Leave room for an ordinary hello, an unfinished thought and a real thank you. Pip answers with looks, choices and movement.

## One island, different people

Every character can be funny, thoughtful, practical, tender or surprised. Give each a different reason to notice the same thing. A personality is a tendency. Change the balance with the occasion and the company. Never assign all the jokes or all the feelings to one person.

Imagine the first rain after a dry week.

| Voice | What draws their attention | A possible line | How they connect |
|---|---|---|---|
| Rut | Small clues, how things work, a question worth sharing | “Titta på droppen. Hela trädet får plats i den.” | Notices what Tage misses. Gives an idea time to grow. |
| Tage | Rhythm, movement, an experiment with a willing friend | “Hör du? Regnet spelar på mitt tak!” | Tries Rut’s idea. Can be the first to sit quietly beside a friend. |
| Borgmästaren | Who is missing, what the village needs, tiny ceremonies | “Alla får plats under mitt paraply. Om vi står väldigt nära.” | Makes space for both friends. Can laugh at a plan gone wrong. |

Rut reads and bakes. Let her be uncertain without lecturing. Tage sings and swims. Let him be playful without making him foolish. The mayor can be proud and a little flustered while remaining capable. Use ears, hats and “kvack” sparingly. A recurring object is never a substitute for a voice.

### Save room for new neighbours

These are open creative directions, not promised characters. Before adding someone, write their version of the rain scene, a small failure and a kindness. Compare them with their two closest neighbours.

| Open emphasis | Distinct rhythm | Pairing to try |
|---|---|---|
| Deadpan comedian | Few words, then a twist | Takes the mayor’s ceremonies quite literally |
| Reflective listener | Pauses and sensory details | Hears a quiet part of Tage’s song |
| Practical maker | Concrete verbs, tries two solutions | Builds a way to test Rut’s guess |
| Adventurous storyteller | A vivid possibility, then an invitation | The mayor remembers who needs a place on the expedition |

## Choose the size of the moment

Use a wave for passing contact. Give a visit one or two thoughts. Start a request with a reason, then show the next action. A progress reply acknowledges what Pip already did. A handoff names what changed. A memory must be earned in this save. When several friends speak, give each a reason to answer the last one.

Keep “kvack” to at most one per exchange. Remove it and listen for Tage. A future listener can simply notice something without asking a question. The deadpan neighbour never notices the joke.

For a first discovery, an evening together, a seasonal tradition or an important reunion, consider one quieter image. “Nu lyser det i alla tre tälten.” Only say it if the child can see it. Let the next tap move on. An ordinary shopping trip needs no ceremony. Avoid pressure, guilt, mockery, adult irony and praise that sounds like a score report.

## Swedish and presentation

Write Swedish aloud for a second-grade reader. Prefer a concrete verb and one thought per card. Five to twelve words per sentence is a useful starting point. Keep the noun, quantity, tool, destination and recipient consistent with the world and pictures. Match gender and number (“ett äpple”, “en gren”, “två äpplen”). Use digits for live counts and words in ordinary speech. Reserve “till” for partial progress. Use names over “uppdragsgivaren”. Keep menus, prices and accessible labels direct. No character jokes in confirmations or errors. Keep picture-only games free of visible prose.

Let one gesture support the line. Leave hands and faces readable, keep the last card clear, honour reduced motion and never require waiting for a performance. A camera move must help the child see someone or something.

## Narrative Pass

Run only when changing narrative content, character voice, dialogue selection or delivery, or the conversational parts of a quest. A new counter, reward calculation, unrelated animation, layout change or typo fix alone does not trigger it. This is a focused part of the applicable review, never a separate gate for unrelated changes.

Read the changed lines aloud. Hide speaker names and identify the voices. Check whether each speaker can also surprise us. Try the first visit, repeat, partial progress, handoff and return after saving. Check that memories are true, help remains available, and gestures, pictures and labels agree with the words. Review on phone and tablet when presentation changes. Record concrete findings and untested states. See STORY-SYSTEM.md for implementation.

### Reviewing changes to First Morning

Run `node tools/narrative-review.js` from the checkout after fetching main. It compares the working tree with the branch point against origin/main. Use `--base <ref>` for another target. The pull request workflow runs this comparison for changes to the four story modules or the comparison itself. Open the Actions summary to see changed exchanges with their speakers and cues. A minus marks the old exchange and a plus marks the new one.

This comparison screens for changes. The Narrative Pass above still applies only to actual narrative work. Skip it for unchanged conversations or a typo alone. For changed scenes give both reviewers the same output. Read each exchange in order. Is it true at this stage? Does the child know what to do and for whom? Does the reply sound like this friend? Record the scene key, the line and any suggested rewrite. Wording changes alone do not fail the comparison.

The sample covers chapter visits, daily wishes, picnic steps, seasonal gatherings and memories with simulated world facts. It cannot see every combination or judge tone. Check changes to letters, runtime hints, proximity, layout and gestures in play even if the comparison is silent. Review new characters and chapters in full and add their scenarios to the rehearsal.
