# Island rock formations

Use `rockFormation({family:'cliff', seed:42, w:5, d:4, h:2, strata:3, weathering:.6})`
from `src/isle/formations.js`. It returns expanded geometry with vertex colour and a stone coat.
Add it to an existing islandMix batch or pass it to islandPiece with the stone finish.
The waterfall lip goes into the existing wet grotto rock batch.

Dimensions are positive game metres, centred on X/Z at the base. Place the parent
at the terrain or platform height. The caller owns rotation, collision, anchors and seed.
Strata accepts 1–5 beds. Weathering (0–1) deepens notches and splits, independently of
the material's rain response. Mountain summits taper off centre and are decorative.

| Family | Example size in metres (width × depth × height) | Review | Triangles Low / Full and Ultra |
|---|---|---|---|
| cliff | 4.6 × 4 × 1.3 | Stone, s0a | 192 / 512 |
| coast | 5.4 × 3.6 × 1.9 | Sun Lagoon, l6a and l7a | 160 / 384 |
| waterfall | 1.56 × .96 × .42 | Whale Grotto, top of the falls | 160 / 384 |
| mountain | 5 × 3 × 2 | Detached coverage fixture | 192 / 512 |

Low halves the perimeter samples and skips secondary sills at build time.
No additional draws in the existing batches. Compare with `?open=1&stone=previous`.
Run `node tests/island-coverage.js ultra` (also full and low) for seams, footprint,
landing heights and named materials. Check the ladder approaches in play separately.
