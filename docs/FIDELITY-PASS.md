# Fidelity Pass

Run this stage once after the first approval of substantial visual work in
[Double Pass or Triple Pass](DOUBLE-PASS.md), before the final test suite.
This includes changes to a scene, character, animation, camera, lighting or material system
that significantly affect what players see. For a review without edits, answer the questions
below using the current build and stop at recommendations.

## 1. Challenge the approved result

Keep the original baseline. Save the first approved build as **A** with its source revision
or a restorable patch and its numbered captures. The builder, Gemini and, on Triple Pass, Claude
each answer independently, even if they already voted APPROVE.

> If you had one more opportunity to substantially improve this scene, what would you change?
> What keeps it from feeling like a frame from a high-end animated feature?
> Point to a specific frame or moment. What should a child notice, understand or feel differently?
> How would you tell whether the change worked?

Use these questions to look beyond fixing defects.

| Area | What to examine |
| --- | --- |
| Composition and camera | Where does the eye land first? Can a child find the next action on a phone and tablet? |
| Lighting | Do faces, landmarks and depth stay clear as the sun moves and weather changes? |
| Materials | Do edges, contact shadows, texture scale and wet response make surfaces feel distinct? |
| Animation | Do anticipation, weight, eye contact and follow-through make the action readable in motion? |
| Environment | Which details tell a story? What could be removed to make the subject clearer? |
| Emotion | Can the player understand the character's reaction without reading dialogue? |
| Technical quality | Could better staging, reuse or simpler geometry achieve more at the same device cost? |

## 2. Build and compare

The builder chooses the most promising in-scope idea, records the expected improvement and names a
specific regression to watch for. Implement it locally as **B**. A list of suggestions alone
does not complete this stage for an implementation task. If the leading idea breaks a constraint,
try another approach, such as simplifying the background or adjusting timing.

For example, if the mayor's greeting is lost against the cargo, try lowering the crates and
opening his silhouette. Check that the gesture clears his muzzle and the dog stays in frame.
If evening light flattens expressions, adjust the existing fill and compare the same exchange
at noon, dusk, night and in rain. Preserve the game's clock and weather transitions.

- Rebuild locally and repeat the same route, camera, viewport, graphics setting and game state.
  Vary only the intended change. Include tablet landscape and phone portrait, daylight and rain
  outdoors, and the relevant clock phases for lighting changes. For motion, match the key beats
  and play through the transition, including the return to player control.
- Run focused checks. Compare draw calls, triangles and relevant performance measurements on the
  same route. Keep Low cheap and preserve reduced motion. Report missing device evidence explicitly.
  Desktop screenshots and capped frame times cannot establish iPad performance.
- Give every required reviewer the same brief, constraints, original baseline, A/B captures,
  prior objections and measurements. Ask each for a preferred version, visible reasons,
  regressions, untested states and an explicit APPROVE or REVISE verdict on the preferred build.

## 3. Keep the stronger build

The builder weighs the evidence against the original goal. Keep B only for a clear gain that preserves
child readability, controls, Pips' visual identity and the iPad performance budget. Keep A if the
gain is unclear or B introduces a regression. Restore the selected source and remove discarded
experiments while retaining the project's required comparison switches.

Resolve disagreement with targeted evidence. If the chosen build changes, recapture it. Obtain
explicit approval of the same selected build from Gemini and, for Triple Pass, Claude. Missing
approval leaves review pending. This completes the extra iteration. Final approval does not start
another Fidelity Pass.

Return to the [final checks](DOUBLE-PASS.md#4-after-final-approval) and
[handoff checklist](../AGENTS.md#what-leon-receives-after-every-pass). Show the original baseline
and final build in chat. Include the decisive A/B comparison, label any rejected experiment
clearly and explain the choice in plain language.
