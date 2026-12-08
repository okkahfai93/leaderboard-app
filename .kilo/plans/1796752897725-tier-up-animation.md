# Tier-Up Animation on Real Stage Progression

## Goal

Replace the dev-only `TierUpPreview` trigger with a real tier-up celebration whenever a character moves to a higher stage:

- Novice -> Adept
- Adept -> Champion
- Champion -> Awakened

Scope was confirmed as **all point-granting flows**, and stage-up celebrations must **persist for offline members** and play when they next open or focus the app.

## Current State

- `src/features/dev/TierUpPreview.tsx` contains the full overlay and animation, but it only renders in dev via `DevPreviewDock`.
- `src/features/achievements/AchievementCelebration.tsx` renders join/title celebrations from the shared queue in `src/stores/achievementCelebration.ts`.
- `join_event`, `award_attendance`, and `assign_event_title` all return `level_up` but do not expose the old/new stage.
- `private.recompute_character` computes stage from points, stats, and attended events; a stage-up can result from self joins, organizer restores, auto titles, or manual title assignments.
- Title celebrations already use a persisted pending mechanism (`profile_titles.celebrated_at`) and `TitleAchievementWatcher`.

## Design Decisions

- Add a persisted `progression_celebrations` table so organizer awards to offline members are delivered later exactly once.
- Reuse the existing celebration queue so tier-up never overlaps the achievement/title card.
- Put a tier-up item in the queue **after** the join achievement card: user sees join confirmation, then the stage animation.
- Store `from`/`to` stage, stats, seed, and source at transition time so the animation stays accurate even if the character changes before the member sees it.
- Acknowledge a celebration only when it is displayed, via `celebrated_at`, matching the title-celebration behavior.

## Implementation Tasks

### 1. Database migration

Create `supabase/migrations/20261209000000_progression_celebrations.sql` (timestamp after `20261206130000_smoother_stage_ladder.sql`).

- Add table `public.progression_celebrations`:
  - `id uuid primary key default gen_random_uuid()`
  - `profile_id uuid not null references public.profiles(id) on delete cascade`
  - `character_id uuid not null references public.characters(id) on delete cascade`
  - `season_id uuid not null references public.seasons(id) on delete cascade`
  - `from_stage text not null`
  - `to_stage text not null`
  - `from_stat_totals jsonb not null`
  - `to_stat_totals jsonb not null`
  - `avatar_seed text`
  - `source text not null` (`join_event`, `award_attendance`, `assign_event_title`)
  - `created_at timestamptz not null default now()`
  - `celebrated_at timestamptz`
- Add index on pending rows: `(profile_id, created_at) where celebrated_at is null`.
- Enable RLS; revoke all from `anon`/`authenticated`; grant `select` to `authenticated`.
- RLS select policy: `profile_id = auth.uid() or private.is_staff()`.
- Add `private.stage_rank(text)` returning `stage_thresholds.sort_order` (`coalesce(..., 0)`).
- Add `private.record_progression_celebration(p_before public.characters, p_after public.characters, p_source text)` returning `public.progression_celebrations`:
  - Skip if either character is missing.
  - Insert only when `stage_rank(after.stage) > stage_rank(before.stage)`.
  - Copy `profile_id`, `character_id`, `season_id`, stages, both `stat_totals`, and `coalesce(after.avatar_seed, before.avatar_seed)`.
  - `security definer`; revoke execute from public/anon/authenticated.
- Add `public.acknowledge_progression_celebrations(p_ids uuid[]) returns integer`:
  - Set `celebrated_at = now()` where `id = any(p_ids)`, `profile_id = auth.uid()`, and `celebrated_at is null`.
  - Grant execute to `authenticated`.

### 2. Update point-granting RPCs

Copy the latest definitions and add previous-character capture plus the celebration result:

- `public.join_event`: latest source `supabase/migrations/20261203000700_join_start_gate.sql`.
- `public.award_attendance`: latest source `supabase/migrations/20261203170000_event_ownership_and_admin_delete.sql:186-307`.
- `public.assign_event_title`: latest source `supabase/migrations/20261205130000_title_assignment_rules.sql`.

For each:

- Declare `v_previous_char public.characters` and `v_celebration public.progression_celebrations`.
- Set `v_previous_char := v_char` before any award insert and before the final `recompute_character`.
- After the final recompute, call `v_celebration := private.record_progression_celebration(v_previous_char, v_char, '<source>')`.
- Return an additional field:
  - `'progression_celebration', case when v_celebration.id is null then null else to_jsonb(v_celebration) end`
- Keep existing `level_up` behavior.
- In `join_event`, the `already_joined` early-return paths should return `'progression_celebration', null`.
- Do not record during migrate/backfill recomputes, revokes, undo, or admin deletion (those are decreases or maintenance paths).

### 3. Types and API

Update `src/types/db.ts`:

- Add `ProgressionCelebration` with table columns.
- Add `progression_celebration: ProgressionCelebration | null` to `JoinEventResult`, `AwardAttendanceResult`, and `EventTitleAssignment`.
- Add `progression_celebrations` to `Database["public"]["Tables"]`.
- Add `acknowledge_progression_celebrations` to `Database["public"]["Functions"]`.

Update `src/lib/api.ts`:

- `fetchPendingProgressionCelebrations(profileId)` selects `*` from `progression_celebrations` where `profile_id = profileId` and `celebrated_at is null`, ordered by `created_at`.
- `acknowledgeProgressionCelebrations(ids)` calls the new RPC.
- Return `[]` safely when no rows exist.

### 4. Shared tier-up overlay

Create `src/features/achievements/TierUpOverlay.tsx` by moving the overlay body out of `TierUpPreview.tsx`.

Props:

- `fromStage`, `toStage`
- `fromStats`, `toStats`
- `seed`
- `onDone`
- optional `preview` only if needed for aria labeling

Behavior:

- Keep the existing `tier-overlay` CSS classes and 4800 ms duration.
- Calculate stage indices from `STAGE_ORDER`.
- Render `fromStage` avatar with `fromStats` and `toStage` avatar with `toStats`.
- Play `playTierUpSound` on mount.
- Dismiss on timeout, click, or Escape.
- Replace hardcoded text with i18n keys:
  - `achievements.tierUp.eyebrow`
  - `achievements.tierUp.requirementsMet`
  - `achievements.tierUp.heading`
  - `achievements.tierUp.unlocked` with `{{stage}}`
  - `achievements.tierUp.skip`
  - `achievements.tierUp.ariaLabel`
- Add translations to `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts`.
- Handle a non-adjacent stage jump using `fromIndex`/`toIndex`; do not assume the pair is adjacent.
- Keep reduced-motion behavior already defined in `src/index.css`; update the "Dev-only tier progression preview" comment now that it is production UI.

Refactor `src/features/dev/TierUpPreview.tsx` to render `TierUpOverlay` with the existing preview seed and `PREVIEW_STATS`, keeping the dev-only button and pair cycling.

### 5. Celebration queue and rendering

Update `src/stores/achievementCelebration.ts`:

- Add a `tier` variant:
  - `kind: "tier"`
  - `celebrationId: string`
  - `fromStage`, `toStage`
  - `fromStats`, `toStats`
  - `seed`
- In `celebrateAchievement`, drop a tier item if the same `celebrationId` is already current or queued. This prevents the immediate join trigger and the watcher from double-enqueueing.

Update `src/features/achievements/AchievementCelebration.tsx`:

- Derive `currentTierCelebrationId`.
- When current is `tier`:
  - Ack it with `acknowledgeProgressionCelebrations` when it becomes current.
  - Skip the achievement chime.
  - Skip the 6-second auto-dismiss; `TierUpOverlay` owns its timer.
  - Render `TierUpOverlay` with `onDone={dismissAchievement}` and no achievement dialog/confetti.
- Leave join/title rendering unchanged.

### 6. Immediate triggers

Add a small helper in `src/lib/progressionCelebration.ts`:

- `celebrateProgression(celebration: ProgressionCelebration | null | undefined)` enqueues a `tier` item when present.
- No acknowledgement here; the rendering effect acks when shown.

Wire it in:

- `src/features/events/EventDetailPage.tsx` after `celebrateAchievement({ kind: "join", ... })`: `celebrateProgression(result.progression_celebration)`.
- `src/features/events/PublicEventPage.tsx` in the same place, including the auto-join path.
- `src/features/organizer/ParticipantsPage.tsx`:
  - After `awardAttendance` in `restore()`.
  - After `assignEventTitle` in the title dialog submit.
  - Only enqueue when `result.progression_celebration?.profile_id === session?.user.id`; never show another member's tier-up to the organizer.
  - Use the returned `progression_celebration` for stats/seed instead of re-reading cached character data.

### 7. Persisted pending watcher

Create `src/features/achievements/ProgressionCelebrationWatcher.tsx`:

- Use `session.user.id` like `TitleAchievementWatcher`.
- Fetch pending celebrations on mount/user change.
- Refresh on window focus, `visibilitychange`, and a 60-second interval while signed in.
- Deduplicate via an in-memory announced-id set and the store's tier dedupe.
- Enqueue each pending row with `celebrateProgression`.
- Reset state and clear achievements on sign-out/user change.

Mount it in `src/app/providers.tsx` next to `TitleAchievementWatcher`.

### 8. Tests and validation

Frontend:

- Extend `src/stores/achievementCelebration.test.ts` with:
  - Tier item becomes current.
  - Duplicate `celebrationId` is ignored.
  - Queue advances from tier to join/title correctly.
- Add a focused `TierUpOverlay` test if practical (render, advance to next, or assert ARIA/labels); do not add brittle animation-timing assertions.

Database:

- Update `supabase/tests/progression_integration.sql`:
  - Capture the join result on the 12th curve join for `v_member2`; assert `progression_celebration` is non-null, `from_stage = 'champion'`, `to_stage = 'awakened'`.
  - Assert pending progression rows exist for the member and that `acknowledge_progression_celebrations` clears them.
  - Extend the RLS section to assert an unrelated viewer sees zero progression celebrations.
  - If practical, add one organizer-flow assertion showing `award_attendance` or `assign_event_title` can create a pending row.

Commands:

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run db:test` (requires local Supabase)
- Manual check: dev dock still previews all pairs; a join crossing a stage shows the join card then the tier-up overlay; an organizer grant to an offline member shows the overlay on that member's next session.

### 9. Changelog

Add under `CHANGELOG.md` `## [Unreleased]`:

- `### Added` bullet describing the real tier-up animation for stage progression, including persisted delivery for awards received offline.

Do not touch `_deprecated/`.

## Edge Cases

- Already-joined, revoked, or idempotent award calls must return `progression_celebration: null`.
- Stage decreases on revoke/undo/delete must not create celebrations.
- A join that skips multiple stages should still render using the real from/to indices.
- If stats/seed are missing, fall back to the character after-state or `"wanderer"`.
- If sound is blocked by autoplay policy, the overlay still works silently.
- If the same pending row is fetched while already queued, dedupe by celebration id.

## Out of Scope

- Changing stage thresholds or scoring math.
- Adding new animation art; reuse the existing tier overlay.
- Realtime push subscriptions; focus/interval refresh is sufficient.

## Follow-up: Fighter-Path Dev Preview

Goal: make the dev-only tier-up preview consistently show the STR/DEX fighter path at every stage using the existing avatar renderer. This does not change production avatars or wire raw generated costume art.

Change `PREVIEW_STATS` in `src/features/dev/TierUpPreview.tsx` so every stage has a strict stat order of STR > DEX > INT > CHA:

- Novice: `{ str: 3, dex: 2, int: 1, cha: 1 }`
- Adept: `{ str: 5, dex: 4, int: 3, cha: 2 }`
- Champion: `{ str: 8, dex: 7, int: 5, cha: 4 }`
- Awakened: `{ str: 10, dex: 9, int: 8, cha: 7 }`

Why this works:

- `t0AvatarSrc` resolves the top two stats to `str-dex`, so Novice renders the processed T0 fighter sprite.
- For Adept/Champion/Awakened the procedural `Avatar` uses `highestStat(stats)`, which is `str`, giving the fighter-style bulky focus.
- Use a stable dev seed such as `"str-dex-fighter-preview"`; the strict stat order means the path does not depend on tie-breaking.

Validation:

- Run the dev server and use the dev dock "Tier up" button.
- Capture all three pairs and confirm Novice uses the `str-dex` T0 sprite and every later stage renders with STR focus.
- Check desktop and a narrow viewport; the existing clipping fix must remain intact.
- Run `npm run typecheck`, `npm run lint`, and `npm test`.

