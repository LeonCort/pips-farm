# Pip’s Island visual roadmap

The goal is to rebuild the map later from reusable assets and systems. A new location should be able to place
a rock, light a cottage or wet a shoreline without copying code from an existing island.

## Working in parallel

- Codex leads rendering, shared engine performance, asset builders, materials, lighting, environmental effects
  and visual tests. Claude leads the core loop, progression, interactions, rewards and map design.
- Agree on shared inputs before changing a boundary. Gameplay owns the seed, transform, biome, time, water
  level, interaction state and collision footprint. The visual layer reads those values and builds the view.
  Keep save data independent of mesh names, art variations and graphics settings.
- Both streams follow [AGENTS.md](../AGENTS.md#island-materials-required-for-every-contributor).
  A gameplay feature using a new prop needs a material and coverage test too. Prefer an existing builder.
  If one is missing, describe the dimensions, attachment points, states and interaction clearance it needs.
- Sync with main before review and again after a parallel PR lands. Reconcile source first, regenerate
  the pages and rerun checks. Never resolve a generated page by taking one agent’s full version.

## Sequence

| Stage | Work | Evidence to move on |
|---|---|---|
| Foundation | Shared profiles and coverage (#106), beach materials (#105), pines and palms (#102), cave stone, bounce and moisture (#104) | Combined build has profiled surfaces and intact seasons, shadows and water states |
| 1. Rock families | Reuse seeded shapes for cliffs, coasts, waterfalls and mountains. Let callers choose scale, strata and weathering | Two outdoor biomes use the same generator, retain their silhouettes and leave routes clear |
| 2. Reflected light | Extend local colour return to campfires, lanterns, cottage windows and crystals | Nearby surfaces respond to source colour, distance, face direction and on/off state within the light budget |
| 3. Moisture | Connect local splash and water levels to the shared rain and drying response | Test dry, raining, draining and sheltered surfaces. Preserve dry upper edges and the Low fallback |
| 4. Surface transitions | Add contact shading, crevice colour, moss, roots and sand overlap at asset bases | Objects read as grounded from the play camera without obscuring collectibles or signs |
| 5. One reference cottage | Prototype recessed openings, timber framing, layered shingles, lit windows and foundation stones | Compare day, night and rain at gameplay scale. Evaluate GLB only if it improves quality or cost |
| 6. Modular architecture | Extract walls, roof sections, doors, windows, props and placement anchors | Build a second distinct structure from the same parts without changing quest logic |
| 7. Atmosphere | Refine water, mist, wind, seasonal response and local particles | Compare motion, reduced motion and frame time on target devices |
| Next map reset | Coordinate elevation, slopes, navigation, bridges, water and save migration with gameplay | Defer elevation changes until the reset. Use existing ground-height queries in the meantime |

PR numbers identify the work. Check GitHub for current merge status.

## Reuse and review

Keep generators in Island until another game needs them. Use explicit parameters or a small adapter to
translate location state into visual inputs. For example, the mine supplies the lake position, changing
radius, height and drain amount to the stone shader. A different shoreline can supply its own source.
The current wet-stone shader uses the grotto shader inputs. Generalize those inputs before using it outdoors.

For each family record its builder, inputs, material names, approximate size and pivot, geometry or draw
cost, quality fallback and test location. Cover a second use before declaring a builder reusable.
Keep the compass plaza and fuller trees as visual references. Preserve Pip’s silhouette and interaction cues.

Run the checks in AGENTS.md. Compare matched, muted Ultra views at a 60 FPS cap and inspect Low and Full.
Report measured frame times separately from the cap, plus visible triangles and draw calls when available.
Record missing device or gameplay checks. A passing material audit only confirms coverage in exercised states.
