# Pips Double Pass

Use this for substantial visual changes and whenever Leon requests Double Pass or Triple Pass.
Opus 5.6 builds and owns the edits. Gemini 4 Neon independently reviews the rendered game.
Leon decides what goes live. Keep the whole review local, including revisions.

## 1. Build a playable candidate

Start from fresh main on your own branch. Record the brief, references, constraints and
the exact route, viewport, graphics level and game state. Capture the baseline before editing.
Keep references and numbered captures under ignored `build/double-pass/`.

Run `python3 tools/build.py build` from the repository root. This leaves tracked pages
alone. Use `build/test-isle.html` with local Three.js. For routes that fetch assets,
serve locally from the repo root with assets and audio available relative to the test page.
Check for failed requests, page and shader errors, wait for the loading screen to disappear,
then inspect the actual frame. Exercise the changed interaction. Run only a focused check
if useful. Defer the full suite, stamping, pushes, deployments and PRs.

For First Morning, use the Playwright setup in AGENTS.md. The capture script serves files
directly through Playwright. No server, asset copies or tracked page changes are needed.
Set `PIPS_BROWSER=chrome` for installed Chrome if Playwright's Chromium is missing.

```sh
python3 tools/build.py build
node tests/double-pass.js baseline
# After editing, rebuild into build/ and limit the next pass to affected views.
python3 tools/build.py build
node tests/double-pass.js round1 pip host portrait
```

The script uses this query on the local test page.

```
?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&interior=pip
```

Repeat with `host`, `west` and `east`. For phone captures pass `pip-portrait`, `west-portrait`,
`east-portrait` or `portrait` (workshop) to the capture script. Remove the interior parameter for the landing.
Check a tablet landscape view and a narrow portrait view. Include motion or a sequence
for entry, camera tracking and exit when relevant. Compare daylight and rain outdoors.

### First Morning character review

Open `isle.html?terrain=northwest&lineup=all&quality=ultra&nolog=1`. Drag to turn
the rigs. Tap a character to isolate it and tap again to restore the group. Use
`lineup=Rabbit`, `Pip`, `Mayor` or `Duck` for direct entry. Append `&cast=previous`
to compare the earlier exports in the lineup or in the landing game.
Use `&pile=off` to compare the same models with smooth surfaces. Full uses
the fibre shader, Ultra adds short tips on cheeks and ears, and Low skips both.

Run `node tests/double-pass.js cast lineup-old lineup-smooth lineup host west east` after the local
build. Inspect front, turned and solo frames plus normal gameplay. Test the grip during
a swing with `node tests/island-coverage.js ultra brook full mill opening landing`
after building the root pages.

The four Blender entry points are documented at the top of `tools/pip.py`, `tools/mayor.py`
and `tools/neighbours.py` (Rabbit and Duck). Run each in a fresh Blender background
process. Commit the generators and current GLBs together. Keep the comparison exports
under `assets/isle/previous/` unchanged while reviewing.

## 2. Review and refine

In T3 Code, delegate a read-only review to Antigravity `gemini-4-neon` in the shared
checkout. Give Neon the absolute paths to the captures, original brief, user references
and constraints. Ask Neon to open the images independently before reading the proposed fix.

> Identify the frames you inspected. Can a child see where to go and what to touch?
> Judge composition, character scale, lighting, material identity, contact shadows,
> distinctiveness and fit with Pips. Tie each issue to visible evidence. Separate blockers
> from optional polish and suggest the smallest useful fixes. Say APPROVE or REVISE
> and list any states you couldn't judge.

The builder evaluates findings against gameplay and device constraints, records disagreements,
edits source, rebuilds locally and repeats the same views. Give a fresh Neon reviewer the
brief, before/after frames, prior findings and objections. Repeat until Neon explicitly
approves the current candidate and the builder has resolved blockers. Missing images, an unavailable
reviewer or an inconclusive verdict leave review pending. Tell Leon what blocked review.
Never silently substitute another model or self-approve.

## Triple Pass on request

For a Triple Pass, ask a fresh Claude thread, not the builder, for an independent critique of the same local build
against the original brief and references. The builder weighs the findings against gameplay
and device cost, then refines the candidate. Give both Claude and Neon the same
updated captures and prior concerns. Include action poses when changing a rig.
Resolve blockers and obtain explicit approval from both reviewers on the same build before the final suite.

## 3. Fidelity Pass for substantial visual work

After the first approval in either Double Pass or Triple Pass, run the
[Fidelity Pass](FIDELITY-PASS.md). Preserve the approved candidate, test a stronger alternative
and give every required reviewer the matched comparison. Resolve blockers and get explicit
approval for the selected build. A review-only request ends with findings and recommendations.

## 4. After final approval

Run the applicable final suite in [AGENTS.md](../AGENTS.md) once on the approved build.
Fix failures and rerun affected checks. If a fix or main update changes the visuals,
recapture and renew approval before shipping. Follow the normal stamp and commit steps.
Only then push and open one PR. For both Double Pass and Triple Pass, follow the
[handoff checklist](../AGENTS.md#what-leon-receives-after-every-pass). Show Leon the same
before-and-after frames the reviewers used, summarize the result in chat and provide a verified
test link for playable changes. Keep private reference images local. Only Leon merges.

### First Morning greeting

For the approach, wave, companion and greeting under the four clock presets,
build locally and use the following captures. The clock presets are review
controls. The story still sets its own time. Use `&film=previous` on the
landing route to compare the original framing, light and scenery.

```sh
PIPS_FILM=clear node tests/first-hour-capture.js clear outside welcome welcome-portrait
PIPS_FILM=rain node tests/first-hour-capture.js wet outside welcome
```

### First Morning player creator

Use the First Morning route above without an interior. Add `&creator=1` to edit
the local player or `&creator=previous` to compare with the original Pip.
The picker uses `creator=auto` for the first visit. The shirt on the pause sign
reopens the mirror. Names and styles live separately from progress in
`morning-look-v2-practice` or `morning-look-v2-<slot>`. No name goes into a URL.

Rebuild the five cuts with `Blender -b --factory-startup --python-exit-code 1 --python tools/morning_hair.py`.
Commit the resulting `assets/isle/hair.json` with its generator. Each cut uses
the existing skull socket and one hair material. The face atlas depends on
the four expression tiles and eye coordinates in `tools/pip.py`.

After a local build run `node tests/creator.js baseline previous`, then
`node tests/creator.js candidate lashes` and `node tests/creator.js wet lashes rain`.
Check the actual name in the mayor's speech bubble, the nape in the outdoor
view and the eye details in portrait. Use `node tests/morning-menu.js` to
check editing from pause and returning through the picker.

### First Morning wardrobe

Use `&creator=1` to start the guided mirror. Compare with `&creator=1&mirror=previous`
for the original free-selection UI. Add `&wardrobe=1` to that comparison URL
to open the old 105-piece collection. Use `&mirror=previous&wardrobe=previous`
with `&creator=1` for the older creator without clothes.

After the name, pick one of three tops, then bottoms, then shoes. Use
`&starter=previous` to compare with the three fixed sets. On the third
morning a shirt bubble points to the pause button. Tap it and the starred
shirt to browse all 15 designs per category. Hats, glasses and jackets
each have a crossed-out first tile for wearing nothing in that slot.
Tapping the worn piece again also removes it. The original knitted beanie is
an extra hat. Old beanie saves use short hair underneath, retaining any
separately worn hat. Players can remove an existing hat before day three.
The face returns to character editing. Hair and dye changes preserve headwear.

Compare with `&hatHair=previous` for the shared liner. Run `node tests/hat-hair.js fits`
after rebuilding for the three angles and two screen sizes. Add `icon` to
rebuild the original knit thumbnail. The separate `assets/isle/hat-hair.json` stores
four Blender fits per cut in sunhat, cap, beret and knit order.
Use `node tests/creator.js knitDay lashes knit` and `node tests/creator.js sunRain lashes sunhat rain`
to check the fitted hair on the travelling rig.
The unlock stays with the look even when practice restarts. Saved clothes
use the same IDs. Test the reward and pause flow with `node tests/morning-menu.js`.
Run `node tests/guide.js` for compact layouts, legacy looks and cap navigation.
The following catalog checks use the comparison route.
Blouses and tops share a slot. The padded jacket closes over a shirt.
Selecting another shirt opens that slot again. Removing a hat restores the haircut.

After rebuilding locally, run `node tests/wardrobe.js fitting icons` to generate
the seven WebP product sheets from the live model and to capture every piece
on the character. Commit the sheets with any tailoring or fabric change.
Use `node tests/wardrobe.js side 1.1` for another viewing angle. Rows show
cuts, columns show fabric variants. Inspect all seven sheets before approval.
Run `node tests/creator.js fitted lashes closet` and repeat with a separate
label and `rain` for the mirror, outdoor view and mayor's dialogue.
