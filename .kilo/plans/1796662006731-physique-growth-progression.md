# Deduplicate and Rename Avatar Documentation

## Goal

Cut redundant rule prose, remove two direct contradictions, and rename the two documents whose names no longer match their content. Keep three documents and one source of truth per topic. Do not split the path catalog into separate files.

## Locked decisions

- Rename `docs/AVATAR_ART.md` to `docs/AVATAR_SYSTEM.md`; H1 becomes "Avatar System and Visual Progression"; link label becomes "Avatar System".
- Rename `docs/avatar/PATH_CODEX.md` to `docs/avatar/SPRITE_CODEX.md`; H1 becomes "Sprite Codex"; prose "Path Codex" becomes "Sprite Codex".
- Keep `docs/avatar/ANIMATION.md` and its name.
- Keep one owner per topic:
  - **Sprite Codex** owns identity, physique ladder, VFX cue, static hero template, reference-line rules, manifest, asset naming, prompt QA.
  - **Animation** owns motion states, per-path motion signatures, the animation prompt template, animation QA.
  - **Avatar System** owns stats, evolution system, stat-driven appearance, art/procedural pipeline, handover.
- Do not edit `_deprecated/`, `.kilo/plans/`, or `src/`.
- No `CHANGELOG.md` entry; repo rules limit it to app changes. No `docs/overview.html` content changes except the renamed link.
- Version bumps: Sprite Codex `2.7` -> `2.8`, Animation `1.4` -> `1.5`, Avatar System `1.6` -> `1.7`; date `2026-12-08`.

## Why this plan

The path tables are not the problem. The bloat is repeated rules and overlapping models:

- Three progression models: five axes, the wear/condition/bearing "three axes", and the physique ladder plus band table plus six-rung list.
- Identity rules repeated in the frozen/liquid list, hair/face/headwear sections, randomised appearance, manifest field rules, QA checklist and corpus pass.
- Two prompt templates and two prompt recipes; two animation templates.
- VFX duplicated with conflicting values between Sprite Codex and Animation.
- Animation says to include a negative prompt while Sprite Codex says there is no negative-prompt stage.
- Twelve per-path `Category:` lines duplicate the path categories table; the T0-appositive rule is repeated twelve times.
- Avatar System states mass-not-scale four times and restates the path catalog.

Target reduction: roughly 250-350 lines from Sprite Codex, 20-30 from Animation, 25-35 from Avatar System. The exact final line count matters less than removing duplicate rules; do not delete unique per-path data to hit a number.

## Target structure

### `docs/avatar/SPRITE_CODEX.md`

1. **Purpose and workflow** — keep the purpose; reduce the seven-step recipe to a short "build one prompt" list that points to the template and catalog. Remove rules already covered by the template or QA.
2. **Asset contract** — merge art style, palette budget, hex palettes, canvas/pixel scale/background, and fixed view. Keep the hex tables as the source of truth. Keep the prompt-required fixed lines in the template, but state the contract once in prose.
3. **Identity contract** — one section with a Frozen / Liquid / Crossing-exceptions table. Absorb the frozen and liquid lists, hair hue/form rule, face structure, headwear/visor rule, physique bullet, and the neutral head-only identity test. Delete the separate "Pose precedence" section; fold its invariants into the hero pose rules.
4. **Progression model** — one section:
   - Define the five axes once.
   - Keep the physique ladder table.
   - Replace the band table and the wear/condition/bearing table with **one** per-costume floor table containing: physique step, silhouette floor, equipment, posture/condition/bearing, materials, effects.
   - Keep the "minimum three axes, posture mandatory, silhouette from T1" floor.
   - Keep the six-rung list as a short implementation note, not a separate model.
   - Delete the `Costume vs rank` table (keep a two-sentence definition); rank titles stay in the path tables.
   - Delete the standalone `What carries the ladder` section; keep the reference-image sentence in the prompt workflow and leave physique/VFX ownership in their own sections.
   - Delete `Category sentences are costume-neutral` as a standalone section; move its one rule into the path catalog intro and the `{category_sentence}` placeholder.
5. **Prompt assembly** — one section:
   - Convert `Placeholders` to a compact table with the same keys.
   - Keep the static hero template and the T1-T3 reference-line block.
   - Delete the animation prompt template and its "build an animation" paragraph; Animation owns both.
   - Keep `{motion_cue}` and the per-path motion cue lines in the catalog.
6. **Hero pose system** — keep the seven archetypes, band rules, hand budget, occlusion rule, the 5x12 pose table, and the contrast test. Collapse the repeated stance/height/mass sentences into two or three bullets.
7. **Path catalog** — keep the category index table and all 12 path sections, but:
   - Remove the 12 `**Category:**` lines; the index table already carries that data.
   - Move the common "append the T0 appositive at T0 only; later costumes use their gear" rule to the catalog intro. Keep only each path's appositive text.
   - Keep `Path identity`, `Category sentence`, `Prompt cues`, `Motion cue`, and the four-row costume table.
8. **VFX cue per costume** — keep the single table; this is the only VFX source.
9. **Manifest and naming** — keep the JSON example, field rules, path patterns, and validation. Remove field rules that merely restate identity/pose/expression sections; point to those sections instead.
10. **QA** — one checklist, grouped by identity, physique, pose, expression, palette/format, manifest. Add a `Verified by` hint per group instead of keeping the separate "Where each constraint is actually enforced" table. Keep the corpus pass as a procedure for anatomy and physique only; remove checklist bullets that duplicate it.

### `docs/avatar/ANIMATION.md`

- Delete §4 "Costume VFX progression" table. Replace it with one paragraph pointing to the Sprite Codex VFX cue table; keep the animation-specific rule that accents count as groups and never hide the face, weapon or silhouette.
- Delete the "Include the negative prompt..." line. State that there is no negative-prompt stage and geometry is enforced in post-process and the corpus pass.
- Keep §7 as the only animation prompt template. Change "section 2" references to the actual Sprite Codex section titles.
- Trim §8 QA to motion-specific items: states, frame counts, FPS, loops, direction, keyframe readability, ground line, VFX intensity, reduced motion. Point to the Sprite Codex checklist for identity, physique, expression and palette.
- Keep §3.1 emote gestures and the expression column as a compact lookup; label the expression names as pointers to the Sprite Codex signature table, not a second source of truth.

### `docs/AVATAR_SYSTEM.md`

- Rename H1 to "Avatar System and Visual Progression".
- State mass-not-scale once (in §4). Delete the repeats in §3, §7.1 and §7.4; point to the Sprite Codex physique ladder.
- Compress §5 "Visual paths and prompt context" to a short pointer to the Sprite Codex catalog; remove the restated list of catalog contents and rank-title mechanics already in the Sprite Codex.
- Merge §6 "Art direction and asset plan" and §7 "Procedural sprites and icons" into one "Art and procedural pipeline" section with four subsections: ownership split, designer inputs, pilot practicality, guardrails. Remove duplicate guardrail lines.
- Update the handover checklist label "Path Codex categories" to "Sprite Codex categories".

## Rename and link updates

Use `git mv` so history follows the files:

```text
git mv docs/AVATAR_ART.md docs/AVATAR_SYSTEM.md
git mv docs/avatar/PATH_CODEX.md docs/avatar/SPRITE_CODEX.md
```

Update every non-deprecated reference:

| File | Change |
| --- | --- |
| `docs/PRD.md` | Four `AVATAR_ART.md` links and "Avatar and Visual Progression" labels -> `AVATAR_SYSTEM.md` / "Avatar System". |
| `docs/ADVENTURE_PROGRESSION.md` | Three links and labels. |
| `docs/README.md` | Table rows 11-13, Q&A rows 30-32, ordered list 42-43; rename labels and paths; entry 4 becomes "Sprite Codex and Animation". |
| `docs/overview.html` | `href="AVATAR_ART.md"` -> `href="AVATAR_SYSTEM.md"`; keep the visible "avatar design" label. |
| `docs/AVATAR_SYSTEM.md` | Related row; all inline `PATH_CODEX.md` links -> `SPRITE_CODEX.md`; prose "Path Codex" -> "Sprite Codex"; H1. |
| `docs/avatar/SPRITE_CODEX.md` | Related row; link to Avatar System; H1; prose "Path Codex" -> "Sprite Codex"; Animation links unchanged. |
| `docs/avatar/ANIMATION.md` | Status line "Path Codex 2.8"; Related row; ten `PATH_CODEX.md` references -> `SPRITE_CODEX.md`; prose "Path Codex" -> "Sprite Codex"; replace section-number references with section titles. |

Do **not** update `_deprecated/` or `.kilo/plans/`. They are historical, and `_deprecated/` is out of scope per repo rules.

## Ordered tasks

1. Re-read all three files and run `git status`; the codex changed during the previous session, so do not patch against stale line numbers.
2. `git mv` the two files. Update the two H1s and all links in the matrix above.
3. Dedup Sprite Codex identity: create the single Identity contract; delete the repeated rationale in randomised appearance, manifest field rules and QA, replacing them with references.
4. Dedup Sprite Codex progression: create the single progression section and floor table; delete the separate wear/condition/bearing model, the costume-vs-rank table, `What carries the ladder`, the standalone category-sentence section and pose-precedence section.
5. Dedup Sprite Codex prompt assembly: compact placeholders into a table, keep the static template and reference line, delete the animation template and its build paragraph.
6. Dedup Sprite Codex path catalog: remove the 12 `Category:` lines; move the T0-appositive rule to the intro; keep per-path identity, category sentence, prompt cues, motion cue and costume table.
7. Dedup Sprite Codex QA: merge the enforcement map into the checklist, remove duplicate anatomy bullets from the checklist, keep the corpus pass as procedure only.
8. Dedup Animation: delete the VFX table, delete the negative-prompt line, keep the single animation template, trim QA to motion-specific items.
9. Dedup Avatar System: state mass-not-scale once, compress the path section to a pointer, merge §6 and §7, update the handover label.
10. Bump versions and dates; update the Animation status line to Sprite Codex 2.8.
11. Validate.

## Validation

Docs only; no lint or typecheck. Verify by reading and grep:

1. No stale names outside `_deprecated/` and `.kilo/plans/`:
   `grep -rn "AVATAR_ART.md\|PATH_CODEX.md\|Path Codex\|Avatar and Visual Progression" docs` returns no hits.
2. `grep -rn "negative prompt" docs` returns only the positive statement that no negative-prompt stage exists.
3. The VFX cue table appears only in Sprite Codex; Animation points to it.
4. "Animation prompt template" appears only in Animation; Sprite Codex keeps only the static hero template.
5. "Five axes" appears once; the wear/condition/bearing table no longer uses axis numbering.
6. `Category:` appears only in the path categories index, not in the 12 path sections.
7. The T0-appositive rule appears once in the catalog intro, not 12 times.
8. All relative links in the three docs and the updated PRD/README/ADVENTURE/overview resolve.
9. `git diff --check` is clean; `git diff --stat` shows only the renamed docs and link files, no `src/`, `CHANGELOG.md`, or overview content change beyond the link.
10. Manually assemble one prompt end to end for `str-dex` T0 and T3: path section + costume row + pose entry + static template + VFX cue + reference line. Confirm every placeholder is defined once and no rule is stated twice.
11. Line-count sanity: Sprite Codex should be materially shorter than the current 1,477 lines (roughly 1,100-1,250 after the dedup); Animation under ~140; Avatar System under ~150. Do not delete unique per-path data to hit a number.

## Risks and notes

- **Rename churn:** 20+ links. Do the rename first, then dedup, so the diff separates mechanical changes from content changes.
- **Lost nuance:** keep every per-path costume row, palette hex, pose row and manifest field. Delete repeated rationale, not unique data.
- **Concurrent edits:** another agent edited the codex in the previous session; re-read before editing and merge, do not overwrite.
- **Section references:** several cross-references use "section 2" or "section 16". After restructure, replace numbers with section titles so links survive future edits.
- **Deprecated folder:** leave it stale. Do not "fix" links there; repo rules mark it out of scope.
- **Overview:** only the one link changes. Do not treat this as a release or edit version stamps in `overview.html`.
- **Single-owner rule:** if a sentence is needed in two docs, keep it in the owner and put a one-line pointer in the other. Do not keep two full copies.

## Out of scope

- Splitting Sprite Codex into separate catalog/pose files.
- Editing `src/features/profile/Avatar.tsx` or any app code.
- Changing game mechanics, thresholds, palettes, path identities or costume content.
- Rewriting `_deprecated/` or historical plan files.
