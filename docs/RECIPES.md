# First Morning recipes

A recipe is knowledge. Reading a card never spends an ingredient, adds an item or marks a quest complete. The workshop still owns its transaction and checks the lesson, ownership and available materials when the player confirms.

## Authoring

Use a permanent string ID. Keep old IDs when renaming an item or moving cards between pages. A card has an output icon key, a section, a nonempty cost with positive integer amounts, and optionally a required piece of equipment. Multiple cards may share one output. Set repeatable for items like food or furniture that can be made again.

```js
{ id:'rod.reel', output:'rod.reel', section:'tools', requires:'rod', cost:{stone:2} }
{ id:'stool', output:'stool', section:'home', cost:{wood:3}, repeatable:true }
```

These examples are practice prices. Add production cards in morningRecipes with their inventory illustration and Swedish accessible name. Each section uses a bookmark picture. The book creates another page every six recipes. The previous tool is an ownership condition shown separately from consumables. Future workshops must decide how to replace or retain it when an upgrade is made.

The original rod, net and travel bench use the same material definitions as before. Only those recipes have automatic starter or lesson rules. For a quest or islander handoff, set the completed step's recipe field to the registered ID. Other reward sources call recipeBook.grant(id). It returns true once. Unknown or repeated grants do nothing. The orange dot leads to the unread card, so a gift never interrupts dialogue or a cutscene. Granting a card cannot skip the opening rod lesson.

## Journal and trial

The existing per-slot journal stores known and unread IDs. Reopening a saved game restores unopened gifts. A legacy journal starts with its existing bench access and no surprise announcement. Invalid IDs are ignored. Practice skips the journal and resets on reload.

For the illustrated trial add `&practice=1&recipes=1` to the First Morning days route. Tap the backpack, starred book, envelope and book button. The new rod should show the old rod, one stone and one missing stone. The house bookmark moves to repeatable decorations. The page arrows change pages. Escape returns to the bag.

Run `node tests/recipes.js` for the data model. After a local build run `node tests/recipe-save.js` for a normal journal and reload.

## Equipment guide and reward sources

The guide uses the same SVG illustrations as the tool trays. Keep equipment IDs stable in `morningEquipment` and provide an effect picture and a predecessor when applicable. An equipment entry without a priced recipe gets a read-only preview. Even learning that preview cannot enable a free craft. The bench still reads its original costs. Sharing an illustration does not give the player the corresponding item.

Attach rules to `plan.recipeRewards` before constructing First Morning. The examples below illustrate the format. They do not set a story order.

```js
[
  {source:'quest', key:'picnic.sing', id:'net.iron'},
  {source:'islander', key:'east', id:'net.iron'},
  {source:'mail', key:'pip', id:'can.iron'},
  {source:'discovery', key:'shell', id:'shovel'},
  {source:'season', key:'winter', id:'ladder.iron'},
  {source:'balloon', key:'high', id:'wand.star'}
]
```

Quest keys are stable completed chapter or side-quest keys, including gathering events. Islander keys identify the speaker after a completed step or favour. Mail keys identify the mailbox. Discoveries use the item kind on a pickup. Seasons are checked on arrival and at dawn. Balloons use low or high when the present lands in the sky-tool rehearsal. New activities can call `recipeBook.receive(source,key)` on success. A single event can deliver multiple cards. The first successful gift keeps its source and unread state across saves, even when two activities offer the same card.

The trial supplies six sample gifts. Opening a marked envelope simulates its event through the same delivery function. Reloading practice resets the samples. No trial state is copied to the story journal.

For an art review add `&equipment=all` to the recipe trial. It shows every card in colour without granting tools. The flag is ignored outside the save-free trial. The book uses a hammer for enough materials, a dashed plus for missing ingredients, a check for ownership and a silhouette with a small lock for an undiscovered recipe. Green effect chips on preview cards describe the tool, never a price.

## Equipment rehearsal links

Start with the First Morning practice URL below and append one switch from the table. These routes lend the equipment so its behaviour can be tested before deciding who gives it to Pip.

`isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1`

| Switch | What to try |
| --- | --- |
| `&rods=1` | Select each rod and watch which ripple Pip can reach. |
| `&garden=1` | Compare watering coverage, hard ground and faster butterflies. |
| `&axes=1` | Compare safe harvesting with felling. Tap the material counter to see all nine samples. |
| `&travel=1&routes=1` | Try the vault, portable ladder and four fixed crossings. |
| `&magic=1` | Pop low and high balloons. Use the heart and a slot to store an outfit. |
| `&recipes=1` | Inspect gift sources, ingredients and upgrades. |
| `&recipes=1&equipment=all` | Browse every card in colour. |

The practice ridge and wardrobe keep fitted ladders and favourite outfits in separate local practice keys. They never write the story journal.
