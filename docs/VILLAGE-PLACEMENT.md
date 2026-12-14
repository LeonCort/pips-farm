# Village placement rules (Pips Island)

Leon's rules for where friends, pets and decor get their homes on the home island, decided 2026-12-13/14.
They are standing design rules: change them only when Leon asks. The code is `src/isle/lots.js` (grid, blocks,
paths, main roads) and `src/isle/plan.js` (waiting yard + overhead plan view). Tests: `tests/lots.js`,
`tests/plan.js`, `tests/pethomes.js`, `tests/deco.js`, `tests/homes.js`, `tests/trial.js`.

## The player places every home

- Every friend who moves home, every found pet and every bought piece of decor gets a home **the player places**.
  Nothing is put down automatically. Specialists' stations (forge, oven) are not on the grid yet.
- **Everyone waiting stands in one spot**: the waiting yard by the camp (`WAIT_AT` on h0, a signpost with a house
  and "?"). Friends first, then pets, then decor (`planWho`). No rings on free plots anywhere else.
- The ring at the waiting yard opens the **plan view**: the camera rises straight above the home island, the HUD
  fades, a grid lies over the land and the free plots light up for who is chosen (faces in a bar at the top).
  Tap/click a plot to see a see-through house, its garden in gold and a dotted path from its door; the tick
  places it, the cross closes. Mouse and touch both work (drag pans, wheel/pinch zooms).
- The plan view also shows every placed home in its colour, with its garden, so the player sees the whole village.

## One unit for everything

- One grid cell = the map's own square, `GS` = **4 m** (`LOT.cell`). An island area is 3 x 3 cells (12 m); on the
  8 x 8 islands (biome-island work) a 4 x 4 quarter is 12 x 12 cells. Never add a second grid size for buildings.
- All sizes live in one place, `LOT` in `src/isle/lots.js`: `LOT.size[kind or id] = { w, d, garden | yard, snap,
  body }`. Changing a home's size, its garden or how blocks line up is a change there and nowhere else.

## A home is a block: house + garden

- **A friend's home is a 2 x 2 block of cells (8 m). The house always stands in the top-right cell (north-east,
  the top right of the plan view); the other three cells are its garden** (`garden: [left, top, right, bottom] =
  [1, 0, 0, 1]`).
- **Blocks never overlap** (`lotClash`). So two houses always have **exactly one cell between them at least**: room
  for a garden, a path, a fence, a small slope. This keeps the village tight enough to feel like a community
  (Leon rejected 3 x 3 blocks: homes felt too far apart) while gardens never overlap.
- The whole block must be Pip's own home land: not the camp square h0, not the farm areas, all of it land.
- Pets' homes and decor take one cell, no garden, and may start on any cell (`snap: 1`). They still never sit in
  someone's garden.
- `snap` > 1 lines blocks up with the area squares (a friend's block once was one whole 12 m area). Kept as an
  option; today every kind uses 1.

## Paths and roads

- **Every house gets a door path** once built, routed round other homes, the camp and the water to the nearest
  street, pulled straight and rounded (`lotRoute`, `LOT.path` wide). Homes in a row share one lane. A plot is only
  free if such a path can be found (18 m).
- **Main roads**: every big bridge foot on home land and the camp dock gets a cobbled road (`LOT.main` wide) to the
  nearest street once that land is owned (`lotMainStep`, saved in `state.isle.mainRoads`). Door paths join the
  streets and these roads, so the village grows along them.
- Trees and stones on a picked plot and its path make way; nothing grows back on homes, gardens or paths
  (`ISLE_KEEPS`).
- Paths are painted with a box repaint of the ground (`lookRepaintJob`). The engine's `texSub` must put the patch at
  its (x, y): it once did not, and new paths after the first never showed.

## Not decided yet / next

- Building on height (gardens and homes on raised ground), house customising (colours), farm animals, watering.
- Friend home upgrades (`homes.js`) and town upgrades (`town.js`) sit on the same grid and rules.
- Ideas for growth: more friends need more land; the 8 x 8 islands give room. Pathing beyond door paths and main
  roads is handled by level design (Leon 2026-12-14).
