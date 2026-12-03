# Purge Events and Points, Keep Accounts and Profiles

## Goal

Provide a reviewed, one-off SQL runbook that removes all seasonal competition data while preserving Supabase auth users and profile identity. No destructive RPC, UI, schema change, or RLS change is added.

## Decisions

- Preserve: `auth.users`, `public.profiles`, `community_settings`, `event_types`, `level_thresholds`, `stage_thresholds`, common/auto `titles`, `app_feedback`, and `audit_logs`.
- Purge: all `seasons`, `events`, `event_series`, `event_participants`, `point_awards`, `characters`, `profile_titles`, and event-scoped `titles`.
- After the purge, create a fresh active 12-week season labeled `S1`.
- Execute manually as a transactional SQL runbook; do not expose it through the app.
- This intentionally bypasses the product invariant that awards and completed seasons are never hard-deleted. Treat it as emergency/maintenance-only and require a backup first.

| Keep | Purge |
| --- | --- |
| `auth.users`, `profiles`, roles, display names, `adventure_mode` | `seasons`, `events`, `event_series`, `event_participants` |
| `community_settings`, `event_types`, thresholds | `point_awards`, `characters` |
| Common/auto `titles` catalog | Event-scoped `titles`, all `profile_titles` |
| `app_feedback`, `audit_logs` | All active and retired character cards |

## Affected Files

- Add `supabase/scripts/purge-events-and-points.sql` — the transactional runbook.
- Update `README.md` — short destructive-maintenance section with backup, preflight, execute, and verify steps.
- Update `CHANGELOG.md` — one `Unreleased` / `Added` entry for the runbook.

No migration, TypeScript, React, or test-file changes are required.

## Important Data Rules

- Do not delete `profiles` or `auth.users`; sign-in and account identity must continue working.
- Delete `profile_titles` before deleting event-scoped `titles`. `titles.event_id` cascades from `events`, but `profile_titles.title_id` has no cascade and would otherwise block the title deletion.
- Delete `point_awards` before deleting `characters`, `events`, and event titles so no stale ledger rows survive.
- Deleting `seasons` would cascade most seasonal rows, but perform the deletes explicitly in dependency order for predictability and clearer counts.
- Keep `audit_logs`; they have no foreign key to purged rows and are the append-only operational history. They may contain entity IDs from purged data.
- `private.ensure_active_season()` recreates the active season and points `community_settings.current_season_id` at it. With no seasons left, it creates `S1`.
- Serialize the purge against the cron rollover by locking `community_settings` for write at the start.

## Execution Prerequisites

- Run as the database owner (`postgres`) through the Supabase SQL editor or the existing `supabase db query --remote` convention. Do not run through `anon`, `authenticated`, the Data API, an Edge Function, or any security-definer RPC; those cannot and must not perform this purge.
- Prefer a maintenance window or quiet period. The transaction waits for in-flight event/season writes, and concurrent signups can change `auth.users`/`profiles` counts so the postflight assertions fail and roll back.
- Confirm the target before running: project ref/database name, known profile count, and a recent restorable backup. A hosted dashboard backup or a verified `pg_dump` is acceptable. Do not use `supabase db reset` on a hosted project.
- Never place this file in `supabase/migrations/`; it must not run on deploy, `supabase db push`, or local reset.

## Preflight

Run a read-only query first and record the output with the maintenance record:

```sql
select
  current_database() as database,
  current_user as role,
  (select count(*) from auth.users) as auth_users,
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.app_feedback) as app_feedback,
  (select count(*) from public.seasons) as seasons,
  (select count(*) from public.events) as events,
  (select count(*) from public.event_series) as event_series,
  (select count(*) from public.event_participants) as event_participants,
  (select count(*) from public.point_awards) as point_awards,
  (select count(*) from public.characters) as characters,
  (select count(*) from public.profile_titles) as profile_titles,
  (select count(*) from public.titles where kind = 'event') as event_titles,
  (select count(*) from public.titles where kind in ('common', 'auto')) as catalog_titles;
```

Abort if the database, role, or profile count is not the intended target. The runbook captures its own pre-counts and fails the transaction if the preserved-row counts change during the purge.

## Runbook Outline

Create `supabase/scripts/purge-events-and-points.sql` with this order:

```sql
begin;

-- Prevent ensure_active_season()/cron rollover from racing the purge.
lock table public.community_settings in share row exclusive mode;

-- Capture pre-purge counts for postflight assertions.
create temporary table _purge_before on commit drop as
select
  (select count(*) from auth.users) as auth_users,
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.community_settings) as community_settings,
  (select count(*) from public.app_feedback) as feedback,
  (select count(*) from public.event_types) as event_types,
  (select count(*) from public.titles
    where kind in ('common', 'auto')) as catalog_titles,
  (select count(*) from public.level_thresholds) as level_thresholds,
  (select count(*) from public.stage_thresholds) as stage_thresholds;

delete from public.profile_titles;
delete from public.point_awards;
delete from public.event_participants;
delete from public.titles where kind = 'event' or event_id is not null;
delete from public.events;
delete from public.event_series;
delete from public.characters;

update public.community_settings
  set current_season_id = null
  where id = true;

delete from public.seasons;

select private.ensure_active_season();

-- Postflight assertions; any failure rolls the whole transaction back.
do $$
declare
  v_before record;
  v_season public.seasons;
begin
  select * into v_before from _purge_before;

  if (select count(*) from auth.users) <> v_before.auth_users then
    raise exception 'auth.users count changed during purge';
  end if;
  if (select count(*) from public.profiles) <> v_before.profiles then
    raise exception 'profiles count changed during purge';
  end if;
  if (select count(*) from public.community_settings) <> v_before.community_settings then
    raise exception 'community_settings count changed during purge';
  end if;
  if (select count(*) from public.app_feedback) <> v_before.feedback then
    raise exception 'app_feedback count changed during purge';
  end if;
  if (select count(*) from public.event_types) <> v_before.event_types then
    raise exception 'event_types count changed during purge';
  end if;
  if (select count(*) from public.titles
        where kind in ('common', 'auto')) <> v_before.catalog_titles then
    raise exception 'common/auto title catalog changed during purge';
  end if;
  if (select count(*) from public.level_thresholds) <> v_before.level_thresholds
     or (select count(*) from public.stage_thresholds) <> v_before.stage_thresholds then
    raise exception 'progression thresholds changed during purge';
  end if;

  if exists (select 1 from public.point_awards)
     or exists (select 1 from public.event_participants)
     or exists (select 1 from public.profile_titles)
     or exists (select 1 from public.events)
     or exists (select 1 from public.event_series)
     or exists (select 1 from public.characters) then
    raise exception 'seasonal data remains after purge';
  end if;
  if exists (select 1 from public.titles where kind = 'event' or event_id is not null) then
    raise exception 'event-scoped titles remain after purge';
  end if;

  if (select count(*) from public.seasons) <> 1 then
    raise exception 'expected exactly one season after purge';
  end if;

  select * into v_season from public.seasons;
  if v_season.status <> 'active' or v_season.label <> 'S1' then
    raise exception 'fresh active S1 season was not created';
  end if;
  if not exists (
    select 1 from public.community_settings
    where id = true and current_season_id = v_season.id
  ) then
    raise exception 'community_settings does not point at the fresh season';
  end if;
end $$;

commit;
```

Add a clearly marked header comment: destructive, take a backup, run as database owner, run against the intended project only, and do not add this file to migrations. For a staging rehearsal, run the transaction and replace `commit;` with `rollback;` first; only use `commit;` after the preflight and postflight output are reviewed. If the postflight raises, fix the cause and investigate before rerunning; do not blindly rerun against production.

## Implementation Tasks

1. Take a restorable backup of the target database and confirm the target project, database name, and profile count before running anything. The transaction protects against partial execution, not a wrong-target run.
2. Add the runbook SQL file with the execution-owner header, lock, pre-count, dependency-ordered deletes, fresh-season creation, and postflight assertions above.
3. Add a README destructive-maintenance subsection:
   - State exactly what is preserved and destroyed, using the keep/purge table.
   - Warn that auth users/profiles survive but earned titles, active characters, retired cards, seasons, events, and all points are permanently removed.
   - Explain the required database-owner execution path and that the app/Data API cannot run it.
   - Include the backup step, read-only preflight query, expected `S1` outcome, and staging `rollback` rehearsal.
   - Show execution via the existing `supabase db query --remote -f ...` convention or the Supabase SQL editor.
   - Note that normal app operations must never use this runbook and that the app should be quiet during execution.
4. Add the `CHANGELOG.md` entry under `## [Unreleased]` / `### Added`.
5. Validate locally before any hosted run.

## Validation

Local:

1. `supabase db reset` to reconstruct schema and seed.
2. Create at least two accounts through the app, join/attend one seeded event, and confirm profiles, characters, awards, titles, and leaderboard rows exist.
3. Run the runbook against the local database.
4. Confirm:
   - The script completes without postflight exceptions.
   - Both accounts still exist in `auth.users` and `profiles` with unchanged display names, roles, and `adventure_mode`.
   - `app_feedback`, `event_types`, thresholds, and common/auto titles are unchanged.
   - Seasonal tables are empty.
   - Exactly one active `S1` season exists and `community_settings.current_season_id` points at it.
5. Sign in with an existing account, create/publish an event, join it, and confirm a fresh character and 10-point award are created.
6. Confirm new event-scoped titles and `profile_titles` can still be created after the purge.

Optional checks:

- `supabase test db` against the local database if it is in a testable state; the runbook is data-only and does not change schema or RLS.
- `npm run lint` / `npm run typecheck` are not required because no TypeScript or React files change.

## Risks and Edge Cases

- This permanently removes completed seasons and retired character cards, which normal operations promise to preserve. The user explicitly chose accounts/profiles only, so this is accepted.
- Users keep sign-in and profile identity but lose all title grants, including common/auto titles previously awarded. The title catalog remains for future awards.
- Guests/anonymous accounts are preserved as `profiles` and `auth.users`, but their sessions may still reference the old empty season until SWR revalidates.
- `audit_logs` are retained and may reference purged entity IDs in `entity_id`/`metadata`; this is intentional and does not block the purge.
- The fresh season restarts at `S1`; visible season numbering does not continue.
- If the app is live, new joins, signups, or organizer edits during the purge can cause postflight count assertions to fail. Roll back and rerun during a quiet window.
- The runbook cannot be undone with SQL after `commit`; recovery depends entirely on the verified backup.

## Rollback

- Before commit, any failure rolls back automatically.
- After commit, restore the pre-run backup. Do not attempt to recreate deleted rows with a reverse script.

## Out of Scope

- No admin RPC, organizer-console button, or confirmation UI.
- No migration that runs automatically on deploy or `supabase db reset`.
- No auth-user deletion, profile reset, role change, feedback deletion, or audit-log deletion.
- No changes to normal event, season, scoring, RLS, or cascade behavior.
- No frontend cache invalidation; clients may show cached data until the next SWR revalidation or a refresh.
