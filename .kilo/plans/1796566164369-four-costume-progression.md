# Plan: Fold avatar progression from six tiers to four costumes/stages

## Goal

Replace the six-tier avatar ladder with four costumes (T0-T3) that carry the existing six per-path rank titles, and collapse the app's six evolution stages into four: **Novice, Adept, Champion, Awakened**.

This is a coordinated docs + app + database change. The PATH_CODEX is the design source; the app and progression docs must match it.

## Locked decisions

- **Four costumes:** `T0`, `T1`, `T2`, `T3`.
- **Six rank titles remain per path,** grouped 2 / 2 / 1 / 1 across the costumes:
  - `T0` = ranks 1-2
  - `T1` = ranks 3-4
  - `T2` = rank 5
  - `T3` = rank 6
- **App stages:** `novice`, `adept`, `champion`, `awakened`.
- **Stage gates:**
  | Stage | Level | Total stats | Attended events |
  | --- | ---: | ---: | ---: |
  | Novice | 1 | none | 0 |
  | Adept | 5 | 16 | 0 |
  | Champion | 9 | 31 | 0 |
  | Awakened | 10 | 34 | 12 |
- **App scope:** no path/rank-title UI, no new sprite assets. The four stages map onto the existing procedural avatar parameters 0-3.
- **No release bump:** add an `Unreleased` changelog entry only. Do not bump `package.json`, `package-lock.json`, or the `docs/overview.html` version stamps, and do not tag or push.
- **Retired snapshots are immutable.** Recompute active characters only; keep old stage strings on retired rows/snapshots and keep legacy labels available.

## Task 1 — App progression core

### 1.1 `src/lib/scoring.ts`

- Add an exported stage order:
  ```ts
  export const STAGE_ORDER = ["novice", "adept", "champion", "awakened"] as const;
  ```
- Replace the six `STAGE_THRESHOLDS` rows with:
  ```ts
  { stage: "novice",   minLevel: 1,  minTotalStat: null, minEvents: 0 },
  { stage: "adept",    minLevel: 5,  minTotalStat: 16,   minEvents: 0 },
  { stage: "champion", minLevel: 9,  minTotalStat: 31,   minEvents: 0 },
  { stage: "awakened", minLevel: 10, minTotalStat: 34,   minEvents: 12 },
  ```
- Keep `stageFor()` and `stageLabel()` semantics unchanged.

### 1.2 `src/lib/scoring.test.ts`

Update the stage expectations:

- `stageFor(1, 1/1/1/1, 0)` → `novice`
- `stageFor(3, 1/1/1/1, 2)` → `novice` (Apprentice is no longer a stage)
- `stageFor(5, 4/4/4/4 total 16, 5)` → `adept`
- `stageFor(7, 6/6/6/6 total 24, 8)` → `adept` (Veteran is no longer a stage)
- `stageFor(9, 8/8/8/7 total 31, 11)` → `champion`
- `stageFor(10, 8.5/8.5/8.5/8.5 total 34, 12)` → `awakened`
- Missed-event case: `stageFor(10, total 34, 11)` → `champion`

Add a test that 8 events at Level 7 stays `adept`, so the T1 costume does not silently split.

### 1.3 `src/features/profile/Avatar.tsx`

- Import `STAGE_ORDER` from `@/lib/scoring`.
- Replace `avatarStageValue` with a four-stage mapping plus legacy aliases for retired snapshots:
  ```ts
  const LEGACY_STAGE_ALIAS: Record<string, string> = {
    apprentice: "novice",
    veteran: "adept",
  };

  export function avatarStageValue(stage: string | null | undefined): number {
    const normalized = LEGACY_STAGE_ALIAS[stage ?? ""] ?? stage;
    const index = STAGE_ORDER.findIndex((value) => value === normalized);
    return index < 0 ? 0 : index;
  }
  ```
  This maps novice=0, adept=1, champion=2, awakened=3, and keeps old retired `apprentice`/`veteran` snapshots on the nearest costume.
- No other Avatar changes required; the existing parameterisation already uses `stageValue`.

### 1.4 Add stage-mapping test

Add `src/features/profile/Avatar.test.ts` (or an equivalent unit test) covering:

- `novice → 0`
- `adept → 1`
- `champion → 2`
- `awakened → 3`
- `apprentice → 0` (legacy alias)
- `veteran → 1` (legacy alias)
- unknown / null → `0`

### 1.5 i18n

Files: `src/i18n/locales/en.ts`, `src/i18n/locales/zh-CN.ts`

- Keep the active four `catalog.stages` keys: `novice`, `adept`, `champion`, `awakened`.
- Keep `apprentice` and `veteran` as legacy-only labels so retired snapshots still render translated names. Do not put them in `STAGE_ORDER` or the thresholds.
- Keep `catalog.titles.apprentice`; the auto title remains a level-3 cosmetic achievement and is not an evolution stage.
- Update `profile.nextStageLocked` if needed to avoid implying deleted stages:
  - EN: `"Later stages require a level and total stats; Awakened also needs 12 joined events."` remains accurate.
  - ZH equivalent remains accurate; no change required unless the wording is retouched.
- `src/i18n/catalog.ts` needs no change; its `novice` fallback is still correct.

### 1.6 `src/features/profile/CharacterSheet.tsx`

No structural change. `NextStageHint` already treats `awakened` as final. Confirm it still reads correctly with four stages.

## Task 2 — Database and SQL tests

### 2.1 New migration

Create `supabase/migrations/20261206120000_four_stage_progression.sql`:

```sql
delete from public.stage_thresholds;
insert into public.stage_thresholds (
  stage, min_level, min_stat, stat_count, sort_order, min_total_stat, min_events
) values
  ('novice',   1,  null, 0, 1, null, 0),
  ('adept',    5,  null, 0, 2, 16,   0),
  ('champion', 9,  null, 0, 3, 31,   0),
  ('awakened', 10, null, 0, 4, 34,   12);

do $$
declare
  v_character_id uuid;
begin
  for v_character_id in
    select id from public.characters where status = 'active'
  loop
    perform private.recompute_character(v_character_id);
  end loop;
end;
$$;
```

- Do not update retired `characters.stage` rows or snapshot JSON.
- `private.recompute_character` is idempotent and already awards auto titles; no change to its logic.
- Keep the `characters.stage` column default `'novice'`.

### 2.2 `supabase/seed.sql`

Replace the six `stage_thresholds` rows with the same four rows as the migration. Keep the `apprentice` auto title seed unchanged.

### 2.3 SQL tests

- `supabase/tests/progression_integration.sql`:
  - 12 events → Level 10 / 34 stats / `awakened` (unchanged)
  - 11 events → Level 9 / 31.5 stats / `champion` (unchanged)
  - 5 events → Level 5 / 16.5 stats / `adept` (unchanged)
  - 8 events → Level 7 / 24 stats / **`adept`** (currently expects `veteran`)
  - Update the surrounding comments.
- `supabase/tests/admin_user_directory.test.sql`:
  - Change the seeded character stage `'apprentice'` to `'novice'`.
- Re-grep `supabase/tests` for `apprentice`, `veteran`, `champion`, `awakened`, and `adept` after edits.

## Task 3 — Rewrite `docs/avatar/PATH_CODEX.md`

Use the final state of `origin/path-codex-4tier:docs/avatar/PATH_CODEX.md` as the base. It already contains the four-costume conversion in commits `3e57963`, `d47e986`, `191ba47`, `c3e3ccf`, `2120ebc`, `373f9b0`, and `0c75a61`. Then apply the corrections below.

### 3.1 Header and model

- Bump `Version` to `2.0`.
- Update `Status` to describe four costumes carrying six rank titles, tuned for `gemini-3.1-flash-lite-image`.
- Add a short "Costume vs rank" explanation near section 2:
  - Four costumes are the visual/gear families.
  - Six rank titles per path are metadata; `T0` and `T1` carry two each, `T2` and `T3` one each.
  - Rank within a costume changes posture and condition, not the kit family.

### 3.2 Per-path tables

Each of the 12 path sections keeps its heading and converts its six-row table to exactly four rows:

| Costume | Rank titles | Kit | Silhouette | Posture | Condition | Effects |
| --- | --- | --- | --- | --- | --- | --- |

The costume kits follow the old tier pattern **0 / 2 / 4 / 5**:

- `T0` = old tier 0 kit, rank titles 1 → 2
- `T1` = old tier 2 kit, rank titles 3 → 4
- `T2` = old tier 4 kit, rank title 5
- `T3` = old tier 5 kit, rank title 6

All paths in the branch already follow this except **STR / DEX Fighter**. Correct that row:

- `T0`: `Squire -> Man-at-Arms` (not `Initiate`)
- `T1`: `Swordarm -> Blade Veteran` (not `Swordarm -> Man-at-Arms`)
- `T1` kit: `Half-plate over chain; masterwork longsword; heater shield.`
- `T2`: `Battle Captain` only
- `T2` kit: `Full plate with gilt trim and layered pauldrons; enchanted longsword; heraldic shield.`
- `T3`: `Grand Marshal` (old tier 5 kit unchanged)
- Update the posture/condition labels from `Initiate` to `Man-at-Arms` and from `Man-at-Arms` to `Blade Veteran`.

Verify every other path preserves its original six rank titles in order.

### 3.3 Remaining consistency pass

The branch still leaves some six-tier language. Update these to costume/rank language:

- `{title}` → rank title, not tier title.
- `{bearing}`, `{silhouette}`, `{effects}`, `{gear}`, `{magic_or_apparel}`, `{vfx_cue}` → costume row/costume table.
- `{reference_line}`:
  - T0 text: `canonical T0`
  - T1-T3 text: `Use the attached image as the base character...`
- `Every tier must move axes 1-3` → `Every costume must move axes 1-3`.
- `Minimum three axes per tier` → `per costume`.
- `tier-blind posture` / `per-tier floor` → `costume-blind posture` / `per-costume floor`.
- `Tier progression is carried by what the character wears` → `Costume progression...`.
- Section 16:
  - Rename working paths to `costume-t0` … `costume-t3` (or explicitly define the existing `tier-<n>` folders as 0-3; prefer `costume-t<n>` for clarity).
  - Replace manifest `"tier": 0` and `"title": "Squire"` with `"costume": "T0"` and `"rank_titles": ["Squire", "Man-at-Arms"]` (or the path's rank set for that costume).
  - Update `source_image` examples.
  - Update the manifest validation instruction from `a tier in 0-5` to `a costume in T0-T3`.
- Section 17 QA:
  - `Gear and apparel match the costume row`
  - `VFX intensity matches the costume`
  - Remove all `tier 0-5` / `tier-<n>` references.
- Animation prompt template inside PATH_CODEX:
  - `costume {costume} (rank {rank_title})` instead of `tier {tier} ({title})`.
- Do a final grep for `tier 0`, `tier 5`, `0-5`, `tier-<n>`, `six tiers`, and `Tier 0` through `Tier 5`; only intentional generic uses of "rank" should remain.

## Task 4 — Other docs

### 4.1 `docs/avatar/ANIMATION.md`

- Bump version to `1.2`; status aligned to Path Codex 2.0.
- Section 4: replace the six-row VFX table with four costume rows:
  ```text
  | T0 | None to faint | Rank 1: no glow beyond palette speculars. Rank 2: one 3-4 px spark at the weapon tip or a single accessory |
  | T1 | Local         | A 2-3 px coloured edge on the weapon and one hand; a readable class effect, still behind the silhouette |
  | T2 | Strong        | One capstone ring or mantle glow, no larger than the head, plus a thin censer or trail accent. Must not cover face or weapon |
  | T3 | Full          | One halo wider than the head plus one ground ring, 4 sparks at most, plus one plume or trail. Never more than four glowing elements total |
  ```
- Replace "tier VFX" / "tier cue" with "costume VFX" / "costume cue".
- Section 5 metadata: one JSON manifest per path and costume; naming follows PATH_CODEX section 16.
- Section 7 template: `Animate the {path_key} path at costume {costume} (rank {rank_title}) performing {state}.`
- Section 8 QA: "match the path and costume", "Costume VFX matches the intensity table".

### 4.2 `docs/AVATAR_ART.md`

- Bump version to `1.5`.
- Section 3 table becomes four rows:
  ```text
  | Novice    | Start                                      | T0 | Simple, neutral silhouette              |
  | Adept     | Level 5 and 16 total stats                  | T1 | Category-specific details, real mass    |
  | Champion  | Level 9 and 31 total stats                  | T2 | Distinctive, confident form, mantle     |
  | Awakened  | Level 10, 34 total stats, 12 attended events| T3 | Aura, regalia, legacy frame             |
  ```
- Update prose: four costumes, six rank titles per path grouped 2/2/1/1; rank titles are cosmetic.
- Section 5: "Costume bands T0-T3 are shared milestones..." and "six rank titles" instead of "six titles".
- Section 8: the pilot now renders all four procedural stage forms (Novice, Adept, Champion, Awakened); final art is still pending.
- Handover checklist: "Path Codex categories and four-costume progression approved."

### 4.3 `docs/ADVENTURE_PROGRESSION.md`

- Bump version to `1.2`.
- Section 6.5 stages table becomes:
  ```text
  | Novice   | 1  | None | 0  |
  | Adept    | 5  | 16   | 0  |
  | Champion | 9  | 31   | 0  |
  | Awakened | 10 | 34   | 12 |
  ```
- Keep the Awakened final-tier paragraph; still true.
- Section 9 tuning table: keep Champion/Awakened rows; optionally add an Adept row at Level 5 / 16 total stats.
- Check section 5.5 and 6.6; no count changes needed.

### 4.4 `docs/PRD.md`

- Bump version to `1.3`.
- Section 7.9 Evolution badge examples: `Adept, Champion, Awakened` (remove Veteran).
- Section 7.15 default stage gates row: four stages with the thresholds above.
- Section 13: replace `six evolution stages` in both places with `four evolution stages` (or `four-costume evolution ladder`).
- Leave generic uses of "stage" unchanged.

### 4.5 `docs/README.md`

- Path Codex description: "four-costume progression and six rank titles" instead of "tier titles".
- Animation description: "costume VFX" instead of "tier VFX".
- Pilot MVP row: `four stages` instead of `six stages`.
- Built today: `four evolution stages (Novice, Adept, Champion, Awakened)`.

### 4.6 Root `README.md`

Update the progression paragraph near line 279:

```text
Stages are Novice, Adept, Champion, and Awakened. Adept requires Level 5 and 16 displayed total stats; Champion requires Level 9 and 31; Awakened requires Level 10, 34 displayed total stats, and 12 joined events.
```

### 4.7 `docs/overview.html`

Update the content, not the version stamps (no release):

- Hero lead: four stages, Novice through Awakened.
- Hero meta: `4` planned stages and `4` live avatar forms.
- Hero stage pill: `Adept · Lv 5` (or `Champion · Lv 9`).
- Character-card chip: `Adept` stage.
- Level curve chips: four entries:
  - `Lv 1 · Novice`
  - `Lv 5 · Adept`
  - `Lv 9 · Champion`
  - `Lv 10 · Awakened`
- Section heading: `Four designed stages, all four live.`
- Section paragraph: four stages with thresholds; all four procedural forms render; final art still pending.
- Procedural chip: `4` stages.
- `mountEvo()`: four entries; remove `design preview` for indices 0-3; `i === 3` for the Awakened class.
- `mountGen()`: `Math.floor(Math.random()*4)`.
- `buildAvatar()`: retune the six-stage visual accents to the 0-3 range:
  - cape / shoulder mass at `stage >= 2`
  - star-and-spark accents at `stage >= 2`
  - final ring / orbiting particles at `stage >= 3`
  This keeps Novice, Adept, Champion, and Awakened visually distinct.
- Footer: remove "later avatar stages are design previews"; say all four procedural forms are live and final art is pending.
- Leave `v0.7.1` nav/roadmap stamps unchanged.

### 4.8 `docs/TITLES.md`

Add a short note under the automatic titles section:

> `apprentice` is a cosmetic achievement awarded at Level 3. It is not one of the four evolution stages; the stages are Novice, Adept, Champion, and Awakened.

No seeded title changes.

## Task 5 — Changelog

Add to `CHANGELOG.md` under `## [Unreleased]` → `### Changed`:

- Avatar progression now uses four costumes (`T0`-`T3`) carrying six path rank titles, and the evolution stages are Novice, Adept, Champion, and Awakened.

Do not bump the package version or create a release section.

## Validation

Run after implementation:

1. `npm run typecheck`
2. `npm run lint`
3. `npm run test`
4. `npm run db:test` (or `supabase test db`), plus `npm run db:reset` locally if the migration/seed need a clean apply.
5. `rg -n "six evolution|six stages|6 planned|Tier 0|Tier 5|tier 0|tier 5|0-5|tier-<n>" docs README.md src --glob '!_deprecated/**'` and confirm only intentional generic/rank uses remain.
6. `rg -n "apprentice|veteran" src supabase docs --glob '!_deprecated/**'` and confirm remaining hits are the auto title, legacy labels/aliases, or path flavor text.
7. Confirm `docs/avatar/PATH_CODEX.md` has 12 path sections, each with exactly four costume rows and the expected 2/2/1/1 rank grouping.
8. Open `docs/overview.html` and confirm all four stage cards render, the random generator only uses stages 0-3, and no "six stages / two live forms" copy remains.

## Risks and notes

- Existing active characters must be recomputed; the migration does this. Retired rows and snapshots must not be mutated, so old stage strings can still appear on historical cards. Legacy i18n labels and the Avatar alias map handle this.
- The `origin/path-codex-4tier` branch's Fighter row is internally inconsistent with the other 11 paths. Correct it as described in Task 3.2.
- Do not change point scoring, stat conversion, level thresholds, or auto-title award logic.
- Do not add path/rank UI or new sprite assets as part of this change.

## Out of scope

- New generated PNGs or sprite sheets.
- Displaying the six per-path rank titles in the app.
- A version bump, release commit, tag, or push.
- Changes to `_deprecated/`.
