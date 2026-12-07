# Physique Growth in Costume Progression

## Goal

Let one character visibly grow across `T0`-`T3` through body mass while keeping the same face, the same hair colour/3-tone ramp, and the same identity. Hair style may change. Growth is width and thickness only; height, head size and the ground line stay fixed. Physique folds into Axis 1 of the five-axis model.

## Locked decisions

1. **Mass only.** Shoulder width, chest depth, torso width, upper-arm/forearm thickness, and thigh/calf thickness may grow. Total height, head size, head-to-body ratio, stance height, foot placement and the shared ground line do not change.
2. **Role-bounded, using the existing `Armor` column.** `Heavy` and `Medium` paths use the **martial** ladder; `Light` paths use the **agile** ladder. No new per-path data and no per-path overrides in v1.
3. **Fold into Axis 1 (Silhouette and mass).** Physique is a required sub-step from `T1`, one step per costume. It counts as the Silhouette axis but never replaces the costume's named new shape at `T2`/`T3`.
4. **Face and hair hue stay frozen; hair form stays liquid.** Reaffirm the existing rule, and fix the T1-T3 reference line and `{appearance}` wording that currently freeze the whole body and the whole hairstyle.
5. **Docs only.** Change `docs/avatar/PATH_CODEX.md`, `docs/avatar/ANIMATION.md`, and `docs/AVATAR_ART.md`. Do not touch `src/` in this plan. Do not add a `CHANGELOG.md` entry: repo instructions limit the changelog to app changes, and these are documentation/spec changes.

## Evidence and current contradictions

- `docs/avatar/PATH_CODEX.md:62` freezes "Body build and height".
- `docs/avatar/PATH_CODEX.md:71-72` freezes "Stance height, proportion and ground contact".
- `docs/avatar/PATH_CODEX.md:143` says "Proportion, stance height and ground contact may not vary" and "the proportion rule wins".
- `docs/avatar/PATH_CODEX.md:946-949` tells T1-T3 to "Keep its body ... and hair ... exactly" and "Change only the costume, pose and expression".
- `docs/avatar/PATH_CODEX.md:325-338` and `:1348` copy one `{appearance}` sentence unchanged, which also freezes the hairstyle.
- `docs/AVATAR_ART.md:62` already promises "bulkier, sturdier build", and `:121-122` says evolution stages increase parameter ranges. That is the intended direction; the codex is the outlier.
- `docs/AVATAR_ART.md:105` says "change scale", which must become "change build mass" to avoid literal height/head scaling.
- The procedural placeholder `src/features/profile/Avatar.tsx:59-63` scales `scale`, `bodyHeight` and `bulk`. It is out of scope but will still disagree with the spec; record it as follow-up for a later implementation task.

**Concurrency warning:** the codex moved from v2.5 to v2.6 during this planning session. Re-read the current file and check `git status` / `git diff` before editing. Do not apply line numbers blindly.

## Physique ladder

Both profiles are four steps, one per costume. Use these keys in the manifest and the clause in the prompt.

| Costume | Martial key + prompt clause (`Heavy`/`Medium`) | Agile key + prompt clause (`Light`) |
| --- | --- | --- |
| `T0` | `soft` — "soft, untrained build; narrow shoulders and flat chest; no added muscle" | `slight` — "slight, light build; narrow through chest and limbs" |
| `T1` | `toned` — "toned build; shoulders and upper arms carry one step of muscle" | `wiry` — "wiry build; limbs defined but still narrow" |
| `T2` | `broad` — "broad build; chest deepened, shoulders and back thickened" | `dense` — "dense, compact build; chest lifted, silhouette still narrow" |
| `T3` | `powerful` — "powerful build; full mass, thick upper arms and thighs, deep chest" | `taut` — "taut, lean build; fully developed, shoulder line still narrow" |

Default caps, measured at the widest shoulder line on the neutral render:

- Martial: `T3` width at most `1.25x` `T0`.
- Agile: `T3` width at most `1.10x` `T0`.
- Every step is monotonic: never repeat, skip or reverse a step.
- The caps are design guidance for review, not a pixel-automated measurement.

Profile mapping from the `Armor` column in the category table:

- **Martial:** Fighter, Paladin, Magus, Warpriest, Skald (`Heavy` + `Medium`).
- **Agile:** Rogue, Alchemist, Bard, Investigator, Mesmerist, Swashbuckler, Oracle (`Light`).

## Implementation tasks

### 1. `docs/avatar/PATH_CODEX.md` — identity rules

- In "Frozen across every costume, state and frame", replace `- Body build and height` with a precise list:
  - head size and shape
  - total figure height and head-to-body ratio
  - shoulder and hip joint anchor heights
  - hand and foot size
  - stance height and ground contact
  - pixel scale and outline weight
- Keep the existing frozen face, hair hue/ramp, skin, gender presentation and palette entries.
- Add a liquid bullet after the hair bullet:
  - `- Physique: body width, chest depth, torso width, upper-arm/forearm thickness and thigh/calf thickness, one ladder step per costume. Height, head size and ground line never change.`
- In "Pose precedence", rewrite the proportion sentence:
  - Keep total height, head size, head-to-body ratio, stance height and ground contact fixed across costumes, poses and states.
  - Allow width/depth/thickness to grow by costume per the physique ladder.
  - Keep "a crouching Rogue is a crouch on the same chibi body, not a shorter character" and the Oracle float cap.
  - End with: "Total height and head size win over any silhouette instruction; body mass is costume-owned and is supplied by `{physique}`, never by the pose."
- In "Art style", append to the Proportions bullet: "2.5 heads is measured on height. Physique growth widens the body; it never enlarges the head, lengthens the legs or changes the head count."

### 2. `docs/avatar/PATH_CODEX.md` — hair form and appearance

The user wants same hue, different style, so make the operational wording match the existing "Hair is the one crossing exception" paragraph.

- In "Randomised appearance (v1)", change the copy-identical bullet so it freezes **values**, not the whole sentence:
  - Face, hair hue/3-tone ramp, gender presentation and skin are copied unchanged.
  - The hair-form clause may change by costume inside the path's hair-form band.
  - The same `{appearance}` line may therefore differ only in its hair-form words.
- Change the gender bullet from "randomises the body frame" to "randomises the **T0 baseline** body frame". The physique ladder is layered on top; it never re-rolls the frame.
- Add: "Physique is not rolled. It is costume-owned and follows the ladder."
- In `{appearance}` (Placeholders), state: face, hue/ramp, gender and skin are frozen; the form clause is this costume's form inside the band.

### 3. `docs/avatar/PATH_CODEX.md` — five axes and floor

- In "1. Silhouette and mass", add physique as the first source of mass, before pauldrons/cape/mantle/banner/spell.
- Keep "Spell effects count as silhouette mass" for magic paths, but add: physique growth is still required from `T1`; spell mass can be the larger shape but does not replace the body step.
- After the band table, add the physique ladder table above, headed "Physique is the Axis 1 sub-step."
- Update the floor bullets:
  - `Silhouette is mandatory from T1 upward as a real change of mass - physique step, pauldrons, cloak, mantle, or a growing spell.`
  - `Physique advances exactly one step at every costume from T1; it may not be skipped, repeated or reversed.`
  - `Physique counts as the Silhouette axis but never replaces the costume's named new shape at T2/T3; it supplements the gear ladder.`
  - Keep "Minimum three axes per costume", posture mandatory, and "every costume must move axes 1-3".
- Leave the `T0` row as the baseline; do not add body mass to `T0`.

### 4. `docs/avatar/PATH_CODEX.md` — category sentences

- In "Category sentences are costume-neutral", add:
  - Build adjectives (`broad-shouldered`, `wiry`, `heavy-set`, `slim`) describe the path's **T0 baseline and role**, not a tier cap.
  - `{physique}` owns the costume's mass and may exceed the sentence's adjective as the character grows.
  - The sentence still must not state armour weight.

### 5. `docs/avatar/PATH_CODEX.md` — template, placeholder, reference line

- Add a new placeholder entry after `{appearance}`:
  - `{physique}`: the costume's ladder clause from the physique table, used verbatim. It owns width, depth and limb thickness only; it never changes height, head size, stance or ground contact. It is not random: `T0` is the baseline, `T1`-`T3` step once each.
- In the static hero template, add one short fixed clause near the top and one line in the block:
  - Near the anatomy/scale block: `Head size and total height are constant across costumes; only body width, chest depth and limb thickness may grow.`
  - After `Appearance: {appearance}`: `Physique: {physique}`
- Rewrite the T1-T3 `{reference_line}` to remove the body/hair freeze and allow one physique step. Use:
  - `Use the attached image as the base character. Keep its head shape, face structure, eye colour and spacing, skin, palette, pixel scale, total height and stance exactly; keep the hair hue and 3-tone ramp exactly but allow the style to change inside the path's hair-form band. Grow the physique one step and change only the costume, pose and expression; keep the same weapon family and character identity.`
- In the same placeholder rules, remove "Keep its body ... exactly" and "Change only the costume, pose and expression" wherever they still appear.
- Keep the fixed `VIEW` and 128x128 guards unchanged.

### 6. `docs/avatar/PATH_CODEX.md` — pose bands

- Add to the band rules:
  - Pose text never states physique, mass, height or weapon weight; `{physique}` and `{bearing}` own those.
  - A pose may be reused at a later costume only with the physique step applied, never by redrawing the body.
- In the "Pose contrast test", specify that the five black-shape entries are compared **at one costume tier**, so physique growth does not mask a repeated archetype.

### 7. `docs/avatar/PATH_CODEX.md` — manifest and validation

- Add two fields to the example:
  - `"build_profile": "martial"`
  - `"physique": "soft"`
- Add `"physique": "pass"` to the `qa` object.
- Field rules:
  - `build_profile` is fixed per path: `Heavy`/`Medium` = `martial`, `Light` = `agile`.
  - `physique` is the exact costume key for that profile (`soft`/`toned`/`broad`/`powerful` or `slight`/`wiry`/`dense`/`taut`), one step per costume, no skip/repeat/reverse.
  - `hair.form` is costume-specific inside the path's band; `hair.hex` and the 3-tone ramp are written once at `T0` and never change.
  - `qa.physique` is `pass` or `fail`; a fail blocks approval and blocks use as a parent reference.
- Extend the validation list with: profile matches the Armor mapping; physique matches the costume step; `qa.physique` is `pass`; head/height fields are unchanged in the render set.
- `prompt_hash` changes automatically because `{physique}` and the reference line are part of the rendered prompt.

### 8. `docs/avatar/PATH_CODEX.md` — QA checklist and corpus pass

Add checklist items:

- [ ] Physique matches the path's build profile and the costume step; one step per costume from `T1`; no skip, repeat or reverse.
- [ ] Head size, face, hair hue/ramp, skin and total height are identical across all four costumes; only width/depth/thickness change.
- [ ] Martial `T3` shoulder width is at most `1.25x` `T0`; agile is at most `1.10x`; no height or head scaling.
- [ ] Stance height and ground line are unchanged; both feet stay planted.
- [ ] Hair form may differ by costume, but hue and 3-tone ramp are identical and the face is unchanged.
- [ ] Body mass is constant across frames of one state; only the costume hero changes physique.
- [ ] The reference line freezes head, face, hair hue, palette, pixel scale and height, and asks for one physique step rather than a new body.
- [ ] Manifest `build_profile`, `physique` and `qa.physique` match the render.
- [ ] No new palette colours are introduced for muscle; the existing 3-tone skin and clothing ramps carry the shading.

Update the existing pose checklist line so it reads: "does not change total height, head size, stance height or face; body mass comes from `{physique}`".

In "Corpus QA pass", add a **Physique and identity** check:

- Lay the four costumes side by side at a neutral expression, aligned by the ground line.
- Head bounding box, chin height and total height must match; only width changes.
- Width must be monotonic and inside the profile cap; reject a step jump, a reversal, a taller figure, a larger head, longer legs, bigger hands/feet, realistic muscle striation, or new colours.
- Hair hue/ramp and face must match even when the style changes.
- Record `qa.physique` in every hero and animation manifest.

### 9. `docs/avatar/ANIMATION.md`

- Under the shared-state table, add: "Physique is a costume property. Within a state, body mass, head size and total height stay constant; do not breathe-scale, bob-scale or squash the silhouette. The approved costume hero is the mass parent for every frame."
- In §3, add that the hero parent includes its `build_profile` and `physique`; animation frames inherit both.
- In §5 Technical contract, add a **Physique** bullet: fixed per costume, one ladder step per costume; head size, total height and ground line identical across costumes; all frames of a state share the hero's physique.
- In §7, add `Physique: {physique}.` and keep the reference's mass unchanged. While editing, fix the existing template leak: replace `Animate the {path_key} path at costume {costume} (rank {rank_title})` with wording that does not render internal codes, e.g. `Animate the character in the attached approved hero pose performing {state}`.
- In §8, add: physique constant within a state; head/height identity matches the costume; hair form may differ but hue/ramp matches; manifest `build_profile`/`physique` match.

### 10. `docs/AVATAR_ART.md`

- §3 add: "Physique growth is width and thickness; height, head size and the ground line stay fixed, so the same face still reads as the same person."
- §4 keep the Strength bullet, and add one line: "Growth is mass, not scale: no taller figure and no larger head."
- §6.3 change "Stage-based upgrades that change scale, posture, and effects" to "Stage-based upgrades that change build mass, posture, and effects".
- §7.1 clarify that "build" means width/thickness, not height.
- §7.4 add a guardrail: "No height or head scaling; physique growth follows the Path Codex ladder."

### 11. Version stamps

- `docs/avatar/PATH_CODEX.md`: `2.6` -> `2.7`; update the status to mention the physique ladder; date `2026-12-08`.
- `docs/avatar/ANIMATION.md`: `1.3` -> `1.4`; note alignment to Path Codex 2.7; date `2026-12-08`.
- `docs/AVATAR_ART.md`: `1.5` -> `1.6`; date `2026-12-08`.
- Do not touch `docs/overview.html`; that is a release artifact, and this is not a release.

## Validation

Docs-only, so no lint or typecheck is required. Verify by reading and grep:

1. `rg -n "Body build and height|Keep its body|Change only the costume|change scale" docs` returns no stale hits.
2. `rg -n "physique|build_profile|qa.physique" docs/avatar/PATH_CODEX.md docs/avatar/ANIMATION.md docs/AVATAR_ART.md` shows every new reference.
3. `rg -n "Version" docs/avatar/PATH_CODEX.md docs/avatar/ANIMATION.md docs/AVATAR_ART.md` shows `2.7`, `1.4`, `1.6`.
4. Manually assemble a `str-dex` `T0`-`T3` prompt and a `dex-str` `T0`-`T3` prompt:
   - `str-dex` uses `martial` keys `soft`, `toned`, `broad`, `powerful`.
   - `dex-str` uses `agile` keys `slight`, `wiry`, `dense`, `taut`.
   - The fixed height/head clause is present, the reference line asks for one physique step, and the hair hue clause stays frozen while the style may change.
5. Check the four renders at 64 px: silhouette grows monotonically, head and ground line align, and no palette colour is added.
6. Confirm `git diff` touches only the three Markdown files and no `src/` file, `CHANGELOG.md` or `docs/overview.html`.

## Risks and notes

- **Concurrent edits:** another agent changed the codex during planning. Re-read and merge before editing; never apply a patch against stale line numbers.
- **Existing approved parents:** T1-T3 sprites approved under the old "keep body exactly" line have no physique growth. Either accept that the next costumes start the growth one step behind, or regenerate the chain from T0. Do not paint mass onto an approved PNG in post.
- **Prompt attention:** the codex warns that attention is front-loaded. Keep the new fixed clause and `{physique}` line short; do not add a second physique description elsewhere.
- **Agile growth is subtle:** a `1.10x` cap may be invisible at 64 px. Use definition, a lifted chest and upright bearing; do not widen the shoulder line to compensate.
- **Magic paths:** Paladin and Warpriest are heavy, Magus is medium; do not let `{physique}` over-bulk a caster past the profile cap. Spell mass remains the larger silhouette shape.
- **Category sentences:** do not rewrite the twelve sentences in this pass; add the baseline-and-role rule so existing adjectives stay valid.
- **32-colour cap:** muscle shading reuses the existing skin and cloth ramps. Adding a fourth skin tone or a muscle-highlight hex is drift.

## Handoff

This plan is implementation-ready for an agent that can edit documentation. Required edits are limited to the three Markdown files above. The procedural avatar in `src/features/profile/Avatar.tsx` is explicitly out of scope and remains a follow-up task if the placeholder must match the new spec.
