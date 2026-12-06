# Smoother Four-Stage Progression Ladder

## Goal

Even out stage pacing across the 12-event season so all four stages get meaningful time, removing the current one-event Champion blip. Keep Awakened as the 12-event perfect-attendance finale.

## Target distribution (decided)

| Stage | Level | Total stats (incl. 4 baseline) | Events |
| --- | ---: | ---: | ---: |
| Novice | 1 | None | 0 |
| Adept | 4 | 14 | 0 |
| Champion | 7 | 24 | 0 |
| Awakened | 10 | 34 | 12 |

Base-attendance timeline (10 pts + ~2.5 stats per event; existing level curve unchanged):

| Events | Points | Level | Total stats | Stage |
| ---: | ---: | ---: | ---: | --- |
| 0–3 | 0–30 | 1–3 | 4–11.5 | Novice |
| 4 | 40 | 4 | 14 | Adept |
| 5–7 | 50–70 | 5–6 | 16.5–21.5 | Adept |
| 8 | 80 | 7 | 24 | Champion |
| 9–11 | 90–110 | 7–9 | 26.5–31.5 | Champion |
| 12 | 120 | 10 | 34 | Awakened |

Result: Novice / Adept / Champion each span ~4 events, Awakened lands on the final event. Level curve (`level_thresholds`) is not changed.

## Key context

- The DB `stage_thresholds` table is authoritative: `private.recompute_character` and `character_progression` read it. `src/lib/scoring.ts` `STAGE_THRESHOLDS` / `stageFor` mirror it for client code and unit tests. Both must change together.
- Stage is read from `characters.stage` / RPC output in the UI, so only the DB seed + migration drive runtime behavior; the TS constant keeps tests honest.
- Retired character snapshots are immutable; recompute only `status = 'active'` characters, exactly like `20261206120000_four_stage_progression.sql`.
- i18n `profile.nextStageAwakened` / `profile.nextStageLocked` still describe the 12-event Awakened gate, so they stay accurate and need no edit.
- Out of scope (per chosen option): softening Awakened's attendance gate or fixing the "11-event title-heavy member stuck at Champion" point inversion. Awakened remains 12/12.

## Tasks

1. **Add DB migration** `supabase/migrations/20261206130000_smoother_stage_ladder.sql`:
   - `delete from public.stage_thresholds;`
   - Insert `novice (1, null, 0)`, `adept (4, 14, 0)`, `champion (7, 24, 0)`, `awakened (10, 34, 12)` using the same columns/`sort_order` as the four-stage migration.
   - Loop `select id from public.characters where status = 'active'` and call `private.recompute_character(id)`, mirroring `20261206120000_four_stage_progression.sql`.

2. **Update seed** `supabase/seed.sql` (rows ~31–34) to the same four values so `supabase db reset` matches the migration.

3. **Update TS gate constant** `src/lib/scoring.ts:59-62`:
   - `adept` → `{ minLevel: 4, minTotalStat: 14, minEvents: 0 }`
   - `champion` → `{ minLevel: 7, minTotalStat: 24, minEvents: 0 }`
   - Leave `novice` and `awakened` unchanged.

4. **Update unit tests** `src/lib/scoring.test.ts`:
   - Fix `"keeps the first costume through the second rank"` (`stageFor(7, 6/6/6/6, 8)`): now `"champion"`; rename to reflect the Champion boundary.
   - Add boundary cases: `stageFor(4, 3.5/3.5/3.5/3.5, 4)` → `"adept"`; `stageFor(3, ~11.5 total, 3)` → `"novice"`; `stageFor(7, 23.9 total, 8)` → `"adept"` (stat gate unmet); `stageFor(6, 24 total, 8)` → `"adept"` (level gate unmet).
   - Keep existing 5-event Adept, 9-event Champion, 10/34/12 Awakened, and 11-event-stays-Champion assertions (still valid).

5. **Update integration test** `supabase/tests/progression_integration.sql`:
   - Comment (~593–594): 8 events now reaches Champion.
   - The 8-event block (~655–656): expect `stage = 'champion'` instead of `'adept'`; update the message.
   - 5/11/12-event assertions remain correct.

6. **Update docs** to the new gates:
   - `docs/ADVENTURE_PROGRESSION.md`: §6.5 table (lines ~293–298) Adept → `4 | 14 | 0`, Champion → `7 | 24 | 0`; add a one-line pacing note (~line 300); §9 tuning rows (~439–440) → "Level 4 and 14 total stats", "Level 7 and 24 total stats".
   - `docs/PRD.md:614`: update the Stage gates row.
   - `docs/AVATAR_ART.md:46-47`: update Adept and Champion rows.
   - `README.md:279`: update Adept/Champion gate sentence.
   - `docs/overview.html:596`: update `Adept (Lv 4, 14 stats)` and `Champion (Lv 7, 24 stats)`.

7. **Update changelog** `CHANGELOG.md` under `## [Unreleased]` → `### Changed`: add one user-facing bullet noting the smoother stage pacing (Adept at Lv 4 / 14 stats, Champion at Lv 7 / 24, Awakened unchanged). This is an app behavior change, not a release bump.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test` (covers `src/lib/scoring.test.ts`)
- `supabase db reset` (applies migration + seed locally)
- `supabase db query --remote -f supabase/tests/progression_integration.sql` (or local equivalent) to confirm 4-event Adept / 8-event Champion / 11-event Champion / 12-event Awakened, and that retired snapshots are untouched.

## Risks

- Divergence between the DB table and the TS constant would make tests pass while runtime differs; change both in the same commit.
- Recomputing only active characters is required; do not touch retired snapshots.
- General (all-stat) events grow 0.63/stat (2.52 total) rather than 2.5, so an 8-event general-only member lands at ~24.16 total stats. Gates use `>=`, so Champion still triggers; this is expected.
- Awakened still requires 12/12 attendance; the fairness inversion for 11-event title-heavy members is intentionally unchanged.
