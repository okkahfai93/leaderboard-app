# Sprite Usage Guide

| Field         | Value                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Product       | Community Quest                                                                                                                       |
| Document type | Operating procedure for sprite production                                                                                             |
| Version       | 1.6                                                                                                                                   |
| Status        | Workflow guide; the Sprite Codex remains the source for every value                                                                   |
| Date          | 2026-12-08                                                                                                                            |
| Related       | [Sprite Codex](SPRITE_CODEX.md), [Animation](ANIMATION.md), [Avatar System](../AVATAR_SYSTEM.md), [Documentation index](../README.md) |

---

## 1. What this guide is

This guide is the order of operations for turning one path into an approved costume ladder. It does not restate palette hexes, pose tables or QA rules: [Sprite Codex](SPRITE_CODEX.md) owns those, and a step below cites the section to copy from. Use this document to decide what happens next, what artifact it produces, and what must be true before moving on.

The unit of work is one path, one costume, one frame at a time. Never batch a whole path, and never ask one generation for a sprite sheet.

```mermaid
flowchart LR
  S1["1 Roll identity"] --> S1B["1b Master sheet + blockout"]
  S1B --> S2["2 Assemble prompt"]
  S2 --> S3["3 Generate"]
  S3 --> S4["4 QA and record"]
  S4 -->|fail| S3
  S4 -->|pass| S5["5 Approve"]
  S5 --> S6["6 Ladder one rung"]
  S6 -->|next costume| S1B
  S6 -->|T3 approved| S7["7 States and animation"]
  S7 --> S8["8 Validate the corpus"]
  S8 -->|fail| Fix["Return to owning stage"]
  S8 -->|pass| Done["Release"]
```

| Stage                   | Scope                                                          | Produces                                     | Exit gate                                                                                     |
| ----------------------- | -------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1. Roll identity        | Once per path, at T0                                           | Manifest with the frozen identity roll       | Roll is inside the path bands and recorded                                                    |
| 1b. Build references    | Master sheet once per path; blockout once per costume and pose | Frozen `master-sheet.png` and `blockout.png` | Master sheet copies the T0 roll; blockout matches the selected camera, pose and palette slots |
| 2. Assemble prompt      | Once per costume                                               | Rendered prompt and its hash                 | Every placeholder resolves to a costume row or the prop-orientation table                     |
| 3. Generate             | Once per frame                                                 | Lossless PNG on the field key                | One character, correct pixel scale, stated settings                                           |
| 4. QA and record        | Once per frame, plus a corpus pass                             | Keyed sprite and filled `qa` object          | All six QA fields pass                                                                        |
| 5. Approve              | Once per costume hero                                          | Immutable approved parent PNG                | Human sign-off and matching hash                                                              |
| 6. Ladder one rung      | T0 to T3                                                       | The next costume prompt                      | Exactly one physique step and a new shape                                                     |
| 7. States and animation | Once per path, after its heroes                                | State and direction frames plus manifests    | Every state and direction passes its QA                                                       |
| 8. Validate the corpus  | Whole set, before release                                      | Corpus validation report                     | No `fail` in any manifest; assets match manifests                                             |

---

## 2. Stage 1 - Roll identity (once per path, at T0)

Identity is rolled once and then frozen; every later costume copies it. Do this before writing any costume prompt.

1. Pick the path key and read its row in **Path categories** (Codex section 3) and its appearance band in **Identity persistence is the first rule**.
2. Roll, in this order:
   - Hair form from the path's band; hue from the path's hue band, then rebuild the 3-tone ramp inside that hue.
   - Eye colour from the path's accent or VFX ramp, or the shared pupil for a dark iris.
   - Gender presentation, `masculine` or `feminine`, with its full cue clause from **Gender presentation**.
   - Skin tone on the shared 3-tone ramp, shifting the three tones together.
3. Check the roll against the bands: no neutral gender, no hair hue outside the band, no ramp that blends two hues, and every chosen hex at least 25 units from the chosen path `{field}` key on all three channels.
4. Plan against the **identity test** and **gender read test** (Codex section 2): the head alone must read as this path and as the rolled presentation. Both tests are run for real on the T0 render before approval.
5. Write `art/avatar/prompts/<path_key>/costume-t0.json` with the roll, the roll seed and the method, and set `status` to `appearance_recorded`. This is the only stage where `hair`, `eye`, `gender`, `gender_cues` and `skin` are decided; later costumes may change `hair.form` inside the band, but never the hue or ramp.

The roll seed is bookkeeping for the appearance decision; the image seed is recorded separately in stage 3. Do not re-roll unless a variant is explicitly requested, and record a variant as a separate series.

---

## 2b. Stage 1b - Build the master sheet and blockout

Both references are images, not prose; see the reference-assets subsection in [Sprite Codex](SPRITE_CODEX.md). Build them before assembling any costume prompt.

1. **Master sheet (once per path).** Generate and approve one frozen `master-sheet.png` from the T0 roll using the **Master sheet prompt template** (Codex section 2): full-body three-quarter neutral view, head-and-shoulders closeup, palette swatches, flat `{field}` field, 1:1. It carries face structure, eye colour, hair hue and 3-tone ramp, skin, gender and palette for every costume, including T0.
2. **Blockout (once per costume and pose).** Build one flat colour-block `blockout.png` in the selected hero pose using the **Blockout prompt template** (Codex section 2): exact `s` camera, ground line and pose geometry, one flat mid-tone per material slot (cloth, accent, metal, skin, hair, VFX). No face, eyes, shading, outline, texture or interior detail.
3. Save the master sheet at `art/avatar/paths/<path_key>/master-sheet.png` and the blockout at `.../costume-t<n>/blockout.png`; record both in the manifest.

Exit gate: the master sheet matches the T0 roll; the blockout matches the selected band entry and uses only path mid-tones.

## 3. Stage 2 - Assemble the prompt

1. Copy the **Static hero pose prompt template** (Codex section 2) and fill the placeholders from the **Placeholders** table. Take kit, silhouette and effects verbatim from the costume row; take physique from the ladder table; derive bearing and expression from the costume ladder; and derive `{prop_orientation}` from the Prop orientation table for the row's held and worn items.
2. Fill identity lines from the stage 1 manifest, unchanged. `{gender}` and `{appearance}` are copies, never rewrites.
3. Choose the costume defaults:
   - Physique is the next ladder step: `soft`/`toned`/`broad`/`powerful` for Heavy and Medium paths, `slight`/`wiry`/`dense`/`taut` for Light paths.
   - Pose is from the guarded set at T0/T1 and the extended set at T2/T3. Pick an archetype not used by the adjacent costume.
   - Expression follows the costume ladder: `wary`, `neutral`, `confident`, then signature or `confident`/`joyful`.
   - VFX follows the cue cap: none at T0, local at T1, strong at T2, full at T3.
4. Add the reference lines directly above `CHARACTER:`: `MASTER SHEET` on every costume (T0 included) and `STRUCTURE` where the model supports compositional guidance; add `PREVIOUS COSTUME` at T1-T3 only when the model accepts an extra reference. See the codex template note.
5. Keep the prompt short and front-load the hard constraints: square `1024x1024` (1:1) native canvas with a 512x512 app derivative, 3-head proportion, pixel art, outline, palette, one character, one pose, and the fixed three-quarter `s` view. Do not append extra prose after `VIEW:`.
6. Record `prompt_hash` (SHA-256 of the fully rendered prompt) and set `status` to `prompt_assembled`.

Exit gate: every placeholder traces to the chosen costume row or the Prop orientation table, the prompt names at most one held item, the prompt names no prop inside `HERO POSE`, and `prop_orientation` states the grip or mount, the business end or readable face, and the camera-facing read for every held or worn prop (or is omitted when there is none).

---

## 4. Stage 3 - You generate

1. Configure the generator once per session: text+image model with reference-image input (and structural conditioning where available), lossless PNG, square 1024x1024 (1:1) native output, fixed seed and recorded model id. Ask the prompt for the 8x block grid (one logical pixel = one 8x8 block); the 512x512 app derivative comes from a high-quality downscale in post, with a 128x128 QA copy for readability.
2. Generate the hero frame first, on the flat `{field}` field (`#FF00FF` by default, or the `#00FF00` fallback when the palette is too close to magenta) with no gradient, shadow or texture. The character must not use the field key.
3. Attach the master sheet unmodified on every costume; attach the blockout as structure where supported; at T1-T3 optionally attach the approved parent PNG for gear continuity. Do not resize or re-encode any reference.
4. For animation states, use [Animation](ANIMATION.md) section 3 for the motion cue and section 7 for the frame prompt, and derive every frame from the approved costume hero. Generate one frame per call and composite the sheet afterwards.
5. Save the PNG to `art/avatar/paths/<path_key>/costume-t<n>/<rank-slug>.png`. Record `model`, `seed`, `generated_at` and `source_image` in the manifest and set `status` to `generated`.
6. Reject immediately, before QA, if the raw output is JPEG or lossy WebP/AVIF, is not lossless PNG, adds a second character, or changes pixel scale between frames. After downscaling, reject a delivered app derivative that is not exactly `512x512`; the QA copy is `128x128`.

---

## 5. Stage 4 - QA and record

1. Key the flat field to transparency, keep the native 1024x1024 master in `art/avatar/processed/native/`, and publish a 512x512 display derivative to `src/assets/sprites/avatars/`. Use a downscaled QA copy at 128x128 to check readability, but do not ship that copy. The rolled hair ramp replaces the shared hair ramp before any palette quantising; anything else outside the tables is drift. See [Background Removal Strategy](BACKGROUND_REMOVAL.md) for the current keying pipeline.
2. Run the **Prompt QA checklist** (Codex section 17) on the frame, then run the **Corpus QA pass: limbs, hands, props and neck** at T0, after each costume batch, after animation compositing, and before a release.
3. Check the identity chain: place T0 and the current costume side by side at neutral expression and align them by the ground line. Head, face, hair hue and ramp, skin and gender must match; only width, depth, limb thickness and hover offset may move.
4. Inspect VFX by hand at 64 px and 2x/4x nearest-neighbour. No automated check catches a soft halo, a third hand, a hidden foot or an edge-on carried shield.
5. Fill `qa.limbs`, `qa.hands`, `qa.neck`, `qa.props`, `qa.physique` and `qa.gender` with `pass` or `fail`, set `qa.reviewed_at`, and set `status` to `qa_passed` only when all six pass.
6. On any `fail`, regenerate from the approved parent, never patch the pixels in post. Leave `status` at `generated` and record which check failed.

Exit gate: all six QA fields pass, the sprite reads at 64 px, and the palette and transparent key are clean.

---

## 6. Stage 5 - Approve

Approval is a human sign-off and makes the frame immutable.

1. Confirm the manifest's `prompt_hash`, `model`, `seed`, `source_image`, `pose_variant`, `pose_archetype`, expression and QA fields describe the file being approved.
2. Confirm the paired face-visible frame exists whenever a closed visor or full helm is used; the hidden expression matches it.
3. Set `status` to `approved`. The approved PNG becomes the parent for every animation state and the gear-continuity reference for the next costume; the master sheet remains the identity anchor.
4. Do not edit an approved frame or manifest in place. A correction is a new generation with its own seed and hash, and the superseded record is replaced deliberately.

Exit gate: an approved costume hero exists for the current rung and is the attached reference for the next one.

---

## 7. Stage 6 - Ladder one rung

Moving from `Tn` to `Tn+1` is one costume step, not a re-roll.

1. Copy the approved `Tn` manifest as the base for `Tn+1`, then change only what the ladder owns:
   - Physique advances exactly one step, never skipped, repeated or reversed.
   - Silhouette changes: the first real armour at T1, pauldrons/cape/mantle/signature item at T2, full footprint at T3. Magic paths may grow spell mass instead of armour, but still take the physique step.
   - Posture and `{bearing}` move forward one rung; expression follows the costume ladder.
   - VFX moves to the next cap; palette hexes stay fixed, only finish and trim contrast improve.
   - Pose switches set at T2 and never repeats the adjacent costume's archetype.
2. Update kit, silhouette, effects and `{prop_orientation}` from the next costume row and the Prop orientation table. Keep the same weapon family and identity, attach the master sheet, build the new costume blockout, and optionally attach the approved `Tn` PNG for gear continuity.
3. Set the new manifest's `status` to `prompt_assembled` and return to stage 2.

A path's costume ladder is complete when T0-T3 heroes are approved and every hero is immutable. Stage 7 then derives its states, directions and sheets from those approved heroes.

---

## 8. Stage 7 - States and animation

The hero frame is already approved; this stage animates the nine states in [Animation](ANIMATION.md) section 2 and derives the remaining directions. Work per path, after its costume heroes exist.

1. Read the animation contract before generating: section 2 for states, frame counts, loops and expression mapping; section 3 for the per-path attack, cast and signature VFX; section 3.1 for emotes; section 5 for the technical contract; section 7 for the prompt template.
2. Choose one direction set, four (`s`, `w`, `n`, `e`) or eight, and never mix sets. The approved hero supplies `s`; derive every other direction from that hero, one frame at a time.
3. Fix the plan per state: frame count, loop flag, the contact or release beat, and one frame rate for the set, 8-12 FPS. Do not vary frame counts or rates inside one state.
4. Build each frame prompt from the Animation section 7 template with the approved costume hero (or its derived path-field reference), master sheet and (where supported) frame blockout attached. Use the state's mapped expression, the path's motion cue, the costume's VFX cap and the reduced-motion clause.
5. Generate one frame per call with a fixed per-frame seed and the recorded model. Keep body mass, head size, total height and ground or hover anchor constant; no motion blur, speed lines, baked background or sprite sheet request.
6. Save frames as `<state>-<direction>-<frame>.png` with a zero-padded frame index and record each frame in the state manifest: parent `source_image`, `state`, `direction`, `frame`, `frame_count`, `fps`, loop flag, anchor and the expression fields from the Codex.
7. Run the Animation section 8 QA checklist and the Codex corpus pass on the frames. Then run `npm run assets:animations -- <state-manifest>` to key the approved frames, clear residual magenta, and write the horizontal sheet and preview under `art/avatar/processed/animations/`. Masters stay keyed and lossless; sheets are an export, not a new source.
8. A frame that reaches `qa_passed` is automatically approved; record any waivers in its approval object. Regenerate a failing frame from its approved parent; never patch one frame or borrow a limb, weapon or effect from another.

Exit gate: every state has the planned frames and manifest, the sheets align, and the emote and reveal match the path signature.

---

## 9. Stage 8 - Validate the corpus

Corpus validation is the release gate, not only a final step. Run it at T0 approval, after each costume batch, after animation compositing, and before any release.

1. Scope the run to the whole corpus: every path, costume, state and direction, heroes and animation frames alike.
2. Validate manifests with a script, not by eye. Assert the Codex section 16 rules: existing path key, valid costume and rank title, allowed `pose_variant` and matching `pose_archetype`, no shared archetype on adjacent costumes, correct `build_profile` and one-step `physique`, allowed expression and state mapping, valid `gender` and `gender_cues`, valid `master_sheet`/`blockout` paths and `reference_mode`, all `qa` fields `pass`, and a `prompt_hash` that matches the rendered prompt it describes.
3. Verify the asset contract: every manifest resolves to an existing relative `source_image`, `master_sheet` and `blockout`, every frame names its approved parent, no orphan or missing frame, sheet counts match frame counts, and no approved file was edited after approval.
4. Check the visual invariants across the set: 64 px black-shape silhouettes for all twelve paths, the T0-to-T3 head-only identity test, the masculine/feminine read test, palette quantisation to the tables, a clean transparent key, and lossless PNG throughout.
5. Run the corpus QA pass over every frame: two arms and two hands, two legs and two feet, a neck inside the head-turn limit, named headwear state, and consistent physique. One `fail` blocks the frame, its children and the release.
6. Confirm the reduced-motion variant exists, removes flashing and rapid particle bursts, and keeps idle and walk readable.
7. Record the report with the run date, counts checked and failing manifest ids. Regenerate failures at their owning stage, then re-run the full pass rather than the failed subset alone.
8. Release only when the report shows zero failures, every manifest is valid, and the parent chain is intact.

Exit gate: a clean corpus report. Any `fail` returns the frame to stage 4 or the animation to stage 7; no release while a failure is open.

---

## 10. File layout and records

```text
art/avatar/paths/<path_key>/master-sheet.png
art/avatar/paths/<path_key>/costume-t<n>/blockout.png
art/avatar/paths/<path_key>/costume-t<n>/<rank-slug>.png
art/avatar/paths/<path_key>/costume-t<n>/<state>-<direction>-<frame>.png
art/avatar/prompts/<path_key>/costume-t<n>.json
art/avatar/prompts/<path_key>/costume-t<n>-<state>-<direction>.json
```

One manifest per path and costume, plus one state manifest per animation state whose `frames` array records each frame, with `source_image` pointing at its parent hero. Each manifest also records `master_sheet`, `blockout` and `reference_mode` so the reference roles are reproducible. The guide's `status` values (`appearance_recorded`, `prompt_assembled`, `generated`, `qa_passed`, `approved`) are workflow bookkeeping for the gate reached; they never appear in a rendered prompt. Keep paths relative so the working tree can publish into `src/assets/` without rewriting metadata. Never put rank titles, costume codes, path keys or stat words into the rendered prompt; those live in the manifest and filenames only.

---

## 11. Stage checklist

- [ ] Identity rolled once, inside the path bands, and frozen in the manifest.
- [ ] Prompt assembled from one costume row with no invented gear or effects.
- [ ] Master sheet built from the T0 roll and attached on every costume; blockout built per costume and pose and attached where supported; previous costume only at T1-T3.
- [ ] One generation per frame, square `1024x1024` (1:1) native, published at `512x512` with a `128x128` QA copy, flat `{field}` field, 3-head proportion (head 36-42 px).
- [ ] Field keyed to transparency and palette quantised to the hex tables.
- [ ] `qa` fields all `pass`, `reviewed_at` set, corpus pass run.
- [ ] Human approval recorded; only approved frames used as parents.
- [ ] One physique step, one new shape and one changed gesture per costume.
- [ ] Adjacent costumes use different pose archetypes; T0/T1 guarded, T2/T3 extended.
- [ ] Identity survives the T0-to-T3 side-by-side head test.
- [ ] Every state and direction derives from the approved hero; sheets composite cleanly with fixed counts and one FPS.
- [ ] Reduced-motion variant exists and stays readable.
- [ ] Corpus report is clean: manifests valid, parent chain and prompt hashes intact, no `fail` anywhere.

**Never:** batch costumes, request a sprite sheet, reuse a lossy parent, patch a limb in post, change the palette between costumes, feed a blockout as the style reference, or let a prompt decide identity values that stage 1 already froze.
