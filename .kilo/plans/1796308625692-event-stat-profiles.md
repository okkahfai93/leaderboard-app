# Event Stat Profiles: Remove Event Types, Set Primary/Secondary Directly

## Goal

Replace the event-type system with per-event stat settings:

- Each event (and recurring series) stores an optional `primary_stat` and `secondary_stat`.
- No primary and no secondary means a **General** event: even all-round stat growth.
- Primary set, no secondary: primary receives 100% of stat growth.
- Both set: fixed **60/40** split, primary 60% and secondary 40%.
- Remove event types, event-type mappings, and the Mappings page entirely.

## Decisions

- Existing events and series are backfilled from their event type before event types are dropped.
- Existing `point_awards.stat_profile` snapshots are untouched, so past awards keep their recorded splits.
- The secondary share is fixed at 40% when a secondary exists; there is no per-event share input or column.
- Event type is removed from event forms, event lists, public event payloads, API types, seeds, tests, and docs.

## Database Migration

Create `supabase/migrations/20261203000400_event_stat_profiles.sql` (timestamp after the current last migration).

1. Add nullable stat columns:
   - `public.events.primary_stat public.stat_code`
   - `public.events.secondary_stat public.stat_code`
   - Same two columns on `public.event_series`.
2. Backfill from the existing event type:
   ```sql
   update public.events e
   set primary_stat = et.primary_stat,
       secondary_stat = et.secondary_stat
   from public.event_types et
   where e.event_type_id = et.id;

   update public.event_series s
   set primary_stat = et.primary_stat,
       secondary_stat = et.secondary_stat
   from public.event_types et
   where s.event_type_id = et.id;
   ```
3. Add constraints on both tables:
   - `secondary_stat is null or primary_stat is not null`
   - `secondary_stat is null or secondary_stat <> primary_stat`
4. Replace the event-profile resolution helper. Add `private.event_stat_profile(p_primary public.stat_code, p_secondary public.stat_code)` returning:
   - `{"mode":"all"}` when `p_primary` is null.
   - `{"primary":..., "secondary":null, "secondary_share":0}` when only primary is set.
   - `{"primary":..., "secondary":..., "secondary_share":40}` when both are set; treat a duplicate secondary as null.
5. Replace the latest definitions of these functions so they read `events.primary_stat` / `events.secondary_stat` instead of `event_type_id`:
   - `public.join_event(uuid)` (latest definition in `20261202001500_auto_season_admin.sql`).
   - `public.award_attendance(uuid, uuid, uuid, text)` (latest definition in `20261202001300_title_only_rebalance.sql`).
   - `public.public_event_preview(uuid)` (latest definition in `20261202001500_auto_season_admin.sql`).
   - In `public_event_preview`, replace the `event_type` JSON object with top-level `primary_stat` and `secondary_stat` fields.
6. Replace the series RPCs, changing their signatures:
   - `public.create_event_series(...)`: replace `p_event_type_id uuid` with `p_primary_stat public.stat_code, p_secondary_stat public.stat_code`.
   - `public.revise_event_series(...)`: same replacement.
   - Drop the old function signatures before creating the new ones, then re-grant execute to `authenticated` and revoke from `public, anon`.
   - Insert/update the new stat columns on both `event_series` and materialized `events`.
7. Drop the obsolete helper `private.resolve_stat_profile(public.title_stat_mode, uuid, uuid)` after no callers remain. `private.title_stat_profile` stays for title stat mapping.
8. Drop `event_type_id` from `public.events` and `public.event_series`.
9. Drop `public.event_types` (its RLS policies and grants are removed with the table).
10. Keep the existing table-level `select` / `insert` / `update` grants on `events`; new columns are covered automatically.

## Seed and Maintenance Scripts

- `supabase/seed.sql`: remove the `event_types` insert. Seed the three sample events with explicit stats:
  - Opening Social: `cha` / `int`
  - Service Saturday: `cha` / `int`
  - Board Game Night: `cha` / `int`
- `supabase/scripts/purge-events-and-points.sql`: remove the `event_types` count capture and postflight assertion.

## Frontend Types and API

- `src/types/db.ts`
  - Delete `EventType`.
  - Remove `event_type_id` from `EventRow` and `EventSeries`.
  - Add `primary_stat: StatCode | null` and `secondary_stat: StatCode | null` to both.
  - Remove `event_types` from `Database.Tables`.
  - In `PublicEventPreview`, replace the `event_type` object with `primary_stat: StatCode | null` and `secondary_stat: StatCode | null`.
  - Update `create_event_series` / `revise_event_series` function argument types to `p_primary_stat` / `p_secondary_stat`.
- `src/types/domain.ts`
  - Remove `EventType` and the `event_type` field from `EventWithType` / `EventDetail`.
  - Rename `EventWithType` to `EventWithRelations` for clarity and update its four usages.
- `src/lib/scoring.ts`
  - Add `eventStatProfile(event: { primary_stat: StatCode | null; secondary_stat: StatCode | null }): StatProfile`:
    - no primary -> `GENERAL_STAT_PROFILE`
    - primary only -> `{ primary, secondary: null }`
    - both -> `{ primary, secondary }` (defaults to 40% secondary via `computeStatDelta`).
  - Optionally add `eventStatLabel(event)` for Adventure Mode labels.
- `src/lib/api.ts`
  - Delete `fetchEventTypes`, `updateEventType`, `useEventTypes`, and `swrKeys.eventTypes`.
  - Remove `EventType` imports and event-type lookups from `fetchEvents` and `fetchEventDetail`.
  - `createEvent` / `updateEvent` inputs become `primaryStat` / `secondaryStat` and write `primary_stat` / `secondary_stat`.
  - `createEventSeries` / `reviseEventSeries` inputs become `primaryStat` / `secondaryStat` and call the new RPC argument names.
  - `fetchEventDetail` returns no `event_type`.

## Frontend UI

### Organizer event form

In `src/features/organizer/OrganizerEventsPage.tsx`:

- Remove `GENERAL_VALUE`, `useEventTypes`, the `types` prop, and all `eventTypeId` state/payloads.
- Replace the event-type select with:
  - **Primary stat** select: `None (General)` plus STR / DEX / INT / CHA.
  - **Secondary stat** select: `None` plus the stats other than the selected primary.
- If a secondary is selected while the primary is `None`, block saving and show the inline error `Choose a primary stat before setting a secondary.` The database constraint is the final guard, but the form must show the friendly error first.
- When the primary changes to the current secondary, clear the secondary.
- Show the existing 10-point stat preview using `eventStatProfile`.
- Keep quick events as General (both stats null).
- Edit form initializes from `editing.primary_stat` / `editing.secondary_stat`.
- Create/update/series payloads send `primaryStat` / `secondaryStat`.
- Event list:
  - Remove the event-type name badge.
  - Show a `General` badge when `primary_stat` is null.
  - In Adventure Mode, show stat chips from `event.primary_stat` / `event.secondary_stat`; otherwise show no stat chips.

### Other event surfaces

- `src/features/events/EventCard.tsx`: use event stats for chips; remove `event.event_type`.
- `src/features/events/EventDetailPage.tsx`: use `eventStatProfile(event)` for preview; Adventure Mode eyebrow shows stat names or `General · all-round stats`; Standard Mode shows `General` only for General events. Update the split copy to fixed 60/40.
- `src/features/events/PublicEventPage.tsx`: use the new `primary_stat` / `secondary_stat` fields from `PublicEventPreview`; same display and preview behavior.
- `src/features/organizer/OrganizerOverviewPage.tsx` and `ParticipantsPage.tsx`: replace `event_type?.name` labels with `General` or Adventure Mode stat labels.
- `src/features/organizer/MappingsPage.tsx`: delete the file.
- `src/app/App.tsx`: remove the `MappingsPage` import and `/organizer/mappings` route.
- `src/features/organizer/OrganizerLayout.tsx`: remove the Mappings nav link.
- `src/features/organizer/OrganizerOverviewPage.tsx`: remove the Mappings quick link and the `quickLinks` filtering for it.

## Tests

Update SQL tests:

- `supabase/tests/recurring_events.test.sql`
  - Remove `v_type` and `event_types` lookup.
  - Pass `p_primary_stat` / `p_secondary_stat` to `create_event_series` and `revise_event_series`.
  - Insert the past event with explicit stats.
  - Add an assertion that occurrences copy the series stats.
- `supabase/tests/progression_integration.sql`
  - Remove the `v_social` lookup.
  - Insert curve/completed events with explicit `primary_stat = 'cha'`, `secondary_stat = 'int'` so existing CHA/INT expectations still hold.
  - Add cases for:
    - General event (`null` / `null`) -> even all-round stat delta.
    - Primary-only event -> 100% to the primary.
    - Primary + secondary -> 60/40 split.
- `supabase/tests/admin_season_integration.sql`
  - Remove the `event_types` lookup and insert the rollover event with explicit stats.

Add a database rejection test for a secondary stat without a primary stat, and a frontend/form validation test if the event form test harness supports it.

Add or update frontend unit tests:

- `src/lib/scoring.test.ts`: cover `eventStatProfile` for General, primary-only, and primary + secondary.
- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.

## Docs and Changelog

- `README.md`: remove `event_types` from preserved tables, update stat-growth copy to per-event primary/secondary with fixed 60/40, remove event-type security wording, remove the `/organizer/mappings` route row, and update the seed/source-tree description.
- `docs/ADVENTURE_PROGRESSION.md`: replace the event-type mapping table and template section with per-event primary/secondary rules; remove `event_types` from the data-model table and update stat-cap wording.
- `docs/PRD.md`: update ADV-04 and the event-types/default-mapping sections to describe per-event primary/secondary, fixed 60/40, and General as unset stats.
- `docs/README.md`: remove “event types and stat mappings” from the built-today summary.
- `docs/overview.html`: remove organizer “event-type stat mappings” references.
- `CHANGELOG.md`: add an `Unreleased` entry describing the removal of event types and direct per-event stat mapping.

## Validation Checklist

- [ ] Migration applies cleanly on a fresh database and on a database with existing typed events/series.
- [ ] Existing typed events keep their previous primary/secondary stats after backfill.
- [ ] Existing `point_awards` rows and stat totals are unchanged.
- [ ] A General event awards 0.63 to each stat at 10 points.
- [ ] A primary-only event awards 2.50 to the primary at 10 points.
- [ ] A primary + secondary event awards 1.50 / 1.00 at 10 points.
- [ ] A secondary without a primary is rejected by the database and shows `Choose a primary stat before setting a secondary.` in the event form.
- [ ] Recurring series create and revise with the correct stats on every occurrence.
- [ ] Quick event creates a General event.
- [ ] Organizer event create/edit works without an event type.
- [ ] Event lists, detail, public event, participants, and overview no longer reference event types.
- [ ] Mappings route/nav no longer exists.
- [ ] `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and Supabase SQL tests pass.
