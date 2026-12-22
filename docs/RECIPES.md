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
