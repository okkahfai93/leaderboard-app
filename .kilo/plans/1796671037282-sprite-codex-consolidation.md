# Plan: Consolidate and de-bloat SPRITE_CODEX.md

## Goal

Cut `docs/avatar/SPRITE_CODEX.md` from ~1,266 lines / ~108 KB to **~850-900 lines** by giving every rule one owner, compressing the 60-row hero-pose table into a fixed 5-field notation, merging duplicate QA items, and removing version history — **without** moving content to new files, changing hex values, renumbering sections, or losing a normative rule.

## Why (evidence)

The file is 1,266 lines / ~108 KB (v2.11) and conflates three audiences: a machine-facing prompt contract, a human design reference, and a production QA runbook. Section 2 alone is ~800 lines (~63% of the file) across 22 subsections.

| Block (pre-edit refs) | Lines | Note |
| --- | --- | --- |
| Hero pose bands table `:667-728` + rules `:603-663` | ~150 | 60 rows, 30-60 words each; densest block |
| Section 2 `:30-829` | ~800 | identity, palette, pose, expression, VFX, placeholders |
| Per-path sections 4-15 `:865-1115` | ~250 | core data with redundant prose headers |
| QA checklist + corpus `:1200-1266` | ~66 | ~50 items, many near-duplicates |

Rules stated 5-8 times with no single owner:
- Frozen face/hair/eye/height + "physique widens only": `:53`, `:229`, `:281`, `:770`, `:1188`, `:1208`, `:1231`, `:1244`, `:1262`.
- Pose geometry (torso/arms/head/feet, two hands): `:541`, `:603`, `:616`, `:820`, `:1184`, `:1222`, `:1257`.
- VFX size/count caps: `:356`, `:736`, `:783`, `:822`, `:1218`.
- Physique ladder: `:417`, `:428`, `:770`, `:1189`, `:1207`, `:1224`.

Stale / non-normative content:
- `:589-595` "Why the template changed" and "The old HERO POSE line said…" — version history.
- `:8` Status claims "deduplicated"; `ANIMATION.md:8` says "aligned to Sprite Codex 2.8" while the codex is 2.11.
- Hand-budget rule written twice back-to-back (`:629-655`).

**Do not cut** (load-bearing source of truth): hex palette tables, 7-expression vocabulary + signature presets, VFX cap table, per-path kit/silhouette/effects tables, the pose band's 5-archetype coverage, manifest schema, generator-weakness list in §1.

## Decisions

- **Consolidate in place.** One file; keep the "single source" status. Do not split into multiple docs.
- **Preserve external anchors.** `ANIMATION.md` links to `#vfx-cue-per-costume`, "section 2", and "section 16". Keep those heading texts and section numbers. Do not renumber §2, §16, or the VFX cue heading.
- **One owner per rule.** Each normative statement gets one canonical block; every other occurrence becomes a one-line cross-reference or is deleted.
- **Pose table compression is lossless.** Replace prose with a fixed 5-field notation (`Torso`, `Lead`, `Off`, `Head`, `Feet`) so all five required fields survive; never drop a field.
- **Do not touch:** hex values, palette counts, archetype assignments, tier/guarded mapping, manifest schema fields, expression vocabulary, game mechanics.
- **No `CHANGELOG.md` entry** — docs-only change, and `AGENTS.md` says not to log documentation changes.
- **`_deprecated/` is out of scope.**

## Ordered tasks

Line refs are pre-edit and approximate; apply by heading/text. Re-grep after each task.

### 1. Baseline and anchor inventory
- Record `wc -l` and `git rev-parse --short HEAD`.
- List every heading that is externally linked: `## 2. Sprite and prompt contract`, `## 16. Asset keys and naming`, `### VFX cue per costume`. These text strings must survive verbatim.
- Build a short inventory of unique normative statements (frozen identity set, physique ladder, pose 5-field rule, VFX caps, expression mapping) and mark its single owner before deleting duplicates.

### 2. Consolidate identity into one block
- Move `### Path-matched appearance bands` (table at `:281-306`) to directly follow `### Identity persistence is the first rule` (`:48-77`), so the frozen table, exceptions, identity test, roll rules and bands are contiguous.
- Compress `### Randomised appearance (v1)` (`:229-279`, ~50 lines): keep (a) roll once per path, (b) what is frozen vs hair form, (c) re-roll only for a variant, (d) pointer to the bands table. Merge the "Rules that hold even when randomising" bullets into the identity block's exceptions; keep only the unique ones (headwear added later, closed visor derived from face-visible frame, hue stays in band). Target ~25 lines.
- Reduce the `{appearance}` bullet in Placeholders (`:769`) to one sentence + "see Identity contract"; delete the restatement.
- Compress manifest identity bullets (`:1188`, `:1191`) to field semantics + pointer to the identity block; do not repeat the frozen list.
- Merge identity QA items `:1208-1213` into 2-3 items and `:1244-1247` into 1-2; leave `:1231` as the single neutral-face test.

### 3. Compress pose content
- Delete `**Why the template changed.**` (`:589-595`) and its "old HERO POSE line" retro — historical, belongs in git.
- Delete the second hand-budget restatement at `:650-655` (garment-weight progression) — it duplicates Five axes + per-path tables. Keep `:629-648`.
- Merge pose-band rules `:603-627`: collapse from ~20 bullets to ~10, one owner each. `:616` and `:620` both restate the fixed anchors — keep one; `:614` and `:624` both restate "different entry per costume" — keep one.
- Rewrite the `Geometry` cells of `:667-728` as the fixed notation, e.g. `Torso=low,turned,fwd shoulders | Lead=cocked at hip | Off=forward chest | Head=down | Feet=front flat,knee bent; rear heel flat`. Define the notation once above the table and keep all 60 rows with all five fields.
- Keep `### Hero pose direction` (`:317-319`) and `### Useable title`/`Category sentences are costume-neutral` (`:334-336`) as-is or merge the latter into the band intro; trim overlap with Five axes only.

### 4. Merge Five axes floor into the table
- Keep the costume floor table (`:410-415`) and physique ladder (`:417-426`).
- Replace `**The floor, stated once and strictly:**` (`:428-450`) with a short novel-only list: min 3 axes; posture every costume; silhouette mandatory T1+; physique one step every costume T1+; spell mass counts as silhouette for magic paths but not as the physique step; every costume above T0 names one new shape and one changed gesture. Delete bullets that merely restate the table.

### 5. Convert Placeholders to a table
- Replace the ~20 bullets (`:755-828`) with a table `Placeholder | Source of truth | Rule (one line)`.
- Keep the verbose `{reference_line}` guidance but merge it with the reference block in the template so it is stated once.
- Ensure every `{placeholder}` used in the template appears exactly once with a source pointer.

### 6. Trim per-path sections 4-15
- Delete each path's `**Motion cue:**` line (12 lines) — duplicate of `ANIMATION.md` §3 per-path attack/cast table. Add one pointer in §2 animation-assembly: "Motion cues live in ANIMATION.md §3."
- For each path, delete `**Prompt cues:**` only where every element is already carried by that path's Silhouette/Effects cells and the palette hex; verify element-by-element before deleting. Keep `**Path identity:**`, `**Category sentence ({category_sentence}):**`, `**T0 appositive:**`.
- Leave the 4-row costume tables unchanged.

### 7. Consolidate the QA checklist
- Reorganise `:1200-1247` (~50 items) into grouped items (~28), one per rule:
  - Identity (3), physique/scale (3), costume/kit (3), palette/keying (4), pose/anatomy (4), expression (4), manifest/naming (3), visor (2), corpus pointer (1).
- Remove duplicates: pose hand/feet items `:1222-1230` → 2; identity `:1208-1213` → 3; visor `:1244-1247` → 2.
- Keep `### Corpus QA pass` (`:1249-1266`) but compress to its unique batch-only checks and cross-reference the checklist instead of restating per-frame rules.

### 8. Fix drift and metadata
- Bump codex `Version` 2.11 → 2.12; rewrite `Status` to drop the inaccurate "deduplicated" claim (e.g. "Design reference; single source for identity, physique, VFX, hero poses and sprite QA"); keep/refresh `Date`.
- Update `docs/avatar/ANIMATION.md:8` from "aligned to Sprite Codex 2.8" to "2.12". Confirm `ANIMATION.md:44` ("section 2"), `:93` ("section 2"), `:100` ("section 16"), `:86` (`#vfx-cue-per-costume`) still resolve.
- No `CHANGELOG.md` change.

## Validation

- `wc -l docs/avatar/SPRITE_CODEX.md` → report before/after; target ≤ ~900 lines.
- `grep -n` the duplicated phrases (frozen identity, "two arms and two legs", "both feet", "one step per costume", VFX cap) and confirm each has the expected single owner plus intentional checklist/corpus references.
- Confirm every `{placeholder}` in the hero template and animation references is defined exactly once in the placeholder table.
- Confirm pose table still has 60 rows, 5 distinct archetypes per path, `G1/G2` guarded and `E1/E2/E3` extended, and the T0/T1 guarded + T2/T3 extended mapping is unchanged.
- Confirm the 12 path costumed tables and all hex tables are byte-for-byte unchanged in content; shared palette still 11 colours, each path ≤21 owned.
- Confirm the three externally linked headings still exist verbatim and all internal `#anchors` resolve.
- Spot-check 6-8 rewritten pose rows (one per archetype) to prove all five fields survive.
- Render/preview the markdown to confirm no broken tables from the rewriter.

## Acceptance criteria

- ≤ ~900 lines with zero loss of normative rules.
- One canonical statement per rule; remaining mentions are cross-references.
- No change to hex palettes, palette counts, pose tiering, archetype coverage, expression vocabulary, or manifest fields.
- `ANIMATION.md` link and version alignment fixed.
- No app code, asset, or `CHANGELOG.md` changes.

## Risks

- **Over-trimming a unique constraint.** Mitigate with the statement inventory in Task 1 and a before/after diff review of deleted lines.
- **Pose compression dropping a field.** Mitigate with the fixed 5-field notation and the 6-8 row spot-check.
- **Anchor breakage.** Mitigate by keeping linked heading text and section numbers verbatim, and grepping all `#` links after edits.
- **Diff noise.** Edits are large; land as one focused docs commit with the plan and before/after line count noted in the message.

## Out of scope

- Splitting into multiple files or changing the single-source status.
- Rewriting lore, category sentences, kit tables, or hex values.
- App code, assets, `public/` mapping, `CHANGELOG.md`, `_deprecated/`.
