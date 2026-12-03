# Admin Event Deletion + Organizer Event Ownership

## Goal

1. Let admins permanently delete an event **cleanly**: remove the event, its RSVPs, its event-scoped titles, that event's `profile_titles`, and that event's attendance/title `point_awards`, then recompute every affected character so leaderboard points and ranks are correct. Record an audit snapshot of what was removed.
2. Enforce **organizer event ownership**: organizers can manage (edit, delete, participants, titles, attendance, undo join) only events they created. On anyone else's event they behave like a normal member. Admins bypass ownership.
3. `/organizer/events` and the organizer overview show only the organizer's own events; admins see all.

## Decisions (resolved)

- Admin permanent delete = full cleanup + recompute, **active season only** (completed seasons stay immutable), admin-only, audit snapshot.
- Admin permanent delete on a recurring occurrence deletes the **whole `series_group_id`** (all occurrences, past and future, in that season).
- Organizers keep the existing future-only occurrence delete, now scoped to their own events.
- `created_by` is non-null in existing data; treat `null` as admin-only (no organizer can manage it).
- UI: admins see a "Delete permanently" action on any event; organizers see the existing future-only delete. Events not created by the organizer are hidden from `/organizer/events`.

## Data model facts (verified)

- `events.created_by` exists and defaults to `auth.uid()` (`20261202000300_rls.sql:20`). `event_series.created_by` defaults to `auth.uid()` (`20261203000000_recurring_events.sql:27`).
- `events.series_group_id` groups all occurrences across revisions (`20261203000500_event_series_group.sql`). `events.series_id` → `event_series(id) on delete set null`.
- `titles.event_id` → `events(id) on delete cascade`.
- `event_participants.event_id` → `events(id) on delete cascade`.
- `profile_titles.event_id` → `events(id) on delete set null`; `profile_titles.title_id` → `titles(id)` **NO ACTION**.
- `point_awards.event_id` → `events(id) on delete set null`; `point_awards.title_id` → `titles(id) on delete set null`.
- All management RPCs currently gate on `private.is_staff()` only; none check ownership.
- `private.recompute_character(uuid)` rebuilds points/stats/level/stage from non-revoked `point_awards`.
- `private.audit(actor, action, entity_type, entity_id, metadata)` inserts into `audit_logs`.
- `is_staff()` = organizer or admin; `is_admin()` = admin (`20261202001500_auto_season_admin.sql:44`).

## Implementation

### 1. New migration `supabase/migrations/20261203170000_event_ownership_and_admin_delete.sql`

**Ownership helper** (SECURITY DEFINER, stable):

```sql
create or replace function private.can_manage_event(p_event public.events)
returns boolean language sql stable security definer
set search_path = public, private as $$
  select private.is_admin()
      or (private.is_staff() and p_event.created_by = auth.uid());
$$;
```

**Admin permanent delete RPC** `public.delete_event_permanently(p_event_id uuid) returns jsonb`:

1. `if not private.is_admin() then raise exception 'Admin access required'; end if;`
2. Load event `for update`; not found → `Event not found`.
3. Load season `for share`; `status <> 'active'` → `This season is closed`.
4. Build target list:
   - `series_group_id is not null` → all `events` with same `series_group_id` **and** `season_id = v_event.season_id`;
   - else → just `p_event_id`.
5. Capture audit snapshot before deleting: event ids/titles, participant count, profile_title count, attendance/title award count, event title ids, series_group_id.
6. Delete in this order (all `where ... = any(v_targets)` unless noted):
   - `point_awards` where `event_id = any(v_targets)` **and** `source in ('attendance','title')` (hard delete so points disappear; leave `auto` rows so the cosmetic ledger survives, their `event_id` nulls via FK).
   - `profile_titles` where `event_id = any(v_targets)` **or** `title_id = any(v_event_title_ids)`.
   - `event_participants` where `event_id = any(v_targets)`.
   - `events` where `id = any(v_targets)` (cascades event titles + participants).
   - `event_series` where `series_group_id = v_group` and `season_id = v_event.season_id`.
7. Recompute each distinct affected character: `for v_char_id in select distinct character_id from point_awards where event_id = any(v_targets) ...` — collect character ids **before** deleting, then call `private.recompute_character(v_char_id)`.
8. `perform private.audit(auth.uid(), 'delete_event_permanent', 'event', p_event_id, v_snapshot);`
9. Return `jsonb_build_object('deleted_events', ..., 'deleted_awards', ..., 'deleted_titles', ..., 'deleted_participants', ..., 'recomputed_characters', ..., 'series_group_id', ...)`.
10. `revoke all ... from public, anon; grant execute ... to authenticated;`

**Ownership guards in existing RPCs** — move the guard after the event/series row is loaded and replace `is_staff()` with `private.can_manage_event(v_event)` (or series `created_by` check for series RPCs):

- `public.award_attendance` (`20261203000400_event_stat_profiles.sql`)
- `public.mark_attendance` (`20261202000200_rpcs.sql`)
- `public.assign_event_title` (`20261203000300_helper_host_titles.sql`)
- `public.create_event_title` (`20261202001300_title_only_rebalance.sql`)
- `public.undo_event_join` (`20261203164001_undo_join.sql`)
- `public.delete_event_occurrences` (`20261203000000_recurring_events.sql`) — organizer must own `v_event`; keep future-only rule.
- `public.revise_event_series` (latest in `20261203000600_recurring_same_day.sql`) — `private.is_admin() or v_old_series.created_by = auth.uid()`.
- `public.revoke_award` (`20261202000500_function_fixes.sql`) — load the award, then its `event_id`; if `event_id is null` require `private.is_admin()`, else load event and require `private.can_manage_event(v_event)`.

Note: `create_event_series` has no event yet; keep `is_staff()` and `created_by = auth.uid()`.

**RLS tightening** (defense in depth; replace existing policies):

- `events` insert: `with check (private.is_staff() and (created_by = auth.uid() or private.is_admin()))`.
- `events` update: `using (private.is_admin() or (private.is_staff() and created_by = auth.uid()))` with matching `with check`.
- `events` delete: same ownership expression (replaces `organizers delete events`).
- `event_series` insert/update/delete: `created_by = auth.uid() or private.is_admin()` (with `is_staff()` for insert).
- `event_participants` select: `profile_id = auth.uid() or private.is_admin() or (private.is_staff() and exists (select 1 from public.events e where e.id = event_id and e.created_by = auth.uid()))`.
- `point_awards` select: keep character-owner branch, add `private.is_admin() or (private.is_staff() and exists (select 1 from public.events e where e.id = point_awards.event_id and e.created_by = auth.uid()))`.

### 2. Frontend API (`src/lib/api.ts`)

- Add `deleteEventPermanently(eventId): Promise<AdminDeleteEventResult>` calling `supabase.rpc("delete_event_permanently", { p_event_id })`.
- Change `fetchEventDetail` / `useEventDetail` to take `access: "member" | "organizer" | "admin"` instead of `isStaff`:
  - Inside, after fetching the event and `userId`, compute `canManage = access === "admin" || (access === "organizer" && event.created_by === userId)`.
  - Load attendees only when `canManage`.
  - Return `can_manage: canManage` on `EventDetail`.
  - Update `swrKeys.event(eventId, access)` and its call sites.
- Add `AdminDeleteEventResult` to `src/types/domain.ts`; add `delete_event_permanently` to `Functions` in `src/types/db.ts`; add `can_manage: boolean` to `EventDetail`.

### 3. Organizer events page (`src/features/organizer/OrganizerEventsPage.tsx`)

- Read `{ profile, isAdmin }` from `useAuth()`.
- Filter: `const visibleEvents = isAdmin ? events : events?.filter(e => e.created_by === profile?.id)`; use it for `groupEvents`.
- Delete UI:
  - Organizer: keep current `deleting` flow (future-only, `deleteEventOccurrences`).
  - Admin: show a "Delete permanently" button on every event (past included). Open a separate AlertDialog:
    - Single event: warning that RSVPs, titles, and that event's points are removed and characters recomputed.
    - Series: warning that the **whole series group** is removed.
    - Confirm calls `deleteEventPermanently`, then `await mutate()` and `invalidateSeason(season.id)`; toast success/failure.
- Add i18n keys (EN + zh-CN): `deletePermanently`, `deletePermanentlyTitle`, `deletePermanentlyDescription`, `deletePermanentlySeriesDescription`, `deletePermanentlyConfirm`, `deletePermanentlyDone`, `deletePermanentlyFailed`.

### 4. Other organizer UI

- `OrganizerOverviewPage.tsx`: filter `events` by `created_by` for non-admins before computing counts and the operations list.
- `ParticipantsPage.tsx`: derive access (`admin` / `organizer`) and call `useEventDetail(eventId, access)`; if `!detail.can_manage`, render an EmptyState ("You can only manage events you created") with a back link instead of the management UI. Keep mutations gated by the DB guards.
- `EventDetailPage.tsx`: pass access (`admin`/`organizer`/`member`) to `useEventDetail`; replace `isOrganizer` gates for the participants card and "open participants" button with `data.can_manage`.
- Add i18n keys: `notYourEventTitle`, `notYourEventBody`.

### 5. Tests

New `supabase/tests/event_ownership_and_delete.sql` (transaction + rollback, mirrors existing style):

- Organizer A creates an event (or set `created_by = A`); organizer B calling `award_attendance`, `assign_event_title`, `create_event_title`, `mark_attendance`, `undo_event_join`, `delete_event_occurrences` gets `Organizer access required`; admin succeeds.
- Admin permanent delete on an event with a joined participant, attendance award, assigned title, and `profile_titles`:
  - event, participant, event title, and that event's `profile_titles` are gone;
  - attendance/title `point_awards` for that event are gone;
  - character `positive_points`/`level`/`stat_totals` recomputed to the expected values;
  - `audit_logs` has a `delete_event_permanent` row;
  - auto awards for the character survive with `event_id` null.
- Admin permanent delete on an event in a completed season raises `This season is closed`.
- Admin permanent delete on a series occurrence removes every event in the `series_group_id` and the series rows.
- RLS: organizer B sees no attendees/awards for organizer A's event.

Update existing DB tests for the new ownership rule:

- `supabase/tests/progression_integration.sql`: set `created_by = v_org` on the events used by the organizer RPC calls (seeded `v_event`, curve events, etc.) after creation.
- `supabase/tests/recurring_events.test.sql`: set `created_by` to the acting organizer for events it deletes/edits.

### 6. Changelog

Add under `## [Unreleased]` in `CHANGELOG.md`:

- `### Added`: admins can permanently delete an event with full cleanup and character recompute.
- `### Changed`: organizers can only manage events they created; `/organizer/events` shows only their events.
- `### Security`: event management RPCs and RLS now enforce event ownership.

## Risks / edge cases

- `profile_titles.title_id` has no cascade, so delete `profile_titles` before event-scoped titles/events or the delete fails.
- Leave `auto` `point_awards` intact so cosmetic titles are not re-awarded; their `event_id` nulls via FK.
- Deleting a detached occurrence (`series_id` null but `series_group_id` set) still deletes the whole group per decision.
- Seeded demo events have `created_by` null and become admin-only; do not change seed scope here.
- Recompute must run after deletes, using character ids collected before deletion.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm run test`
- `npm run db:test` (local Supabase required) — runs the SQL suite including the new test.
- Manual: as organizer, confirm `/organizer/events` shows only own events and others' events expose only member actions; as admin, permanently delete a past event with a joined participant and verify points drop on the leaderboard; delete a recurring occurrence and confirm the whole group disappears.
