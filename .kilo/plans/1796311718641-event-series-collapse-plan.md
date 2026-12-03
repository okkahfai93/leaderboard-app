# Collapse Event Series, Add Occurrence Timeline, Gate Joining by Start Time

## Goal

Stop showing every occurrence of a recurring event as a separate item in event lists. Show one logical series entry in both the member Events page and the organizer Events page, surface all occurrences on the member event detail page, prevent joining before an event starts, and reject recurring occurrences that cross a local calendar day.

## Decisions (confirmed)

- Keep one logical series even after an organizer edits **This and following**. A stable `series_group_id` links revised series. New/future occurrences get the edited info; past occurrences keep their old data.
- Collapse series in **both** the member `EventsPage` and the organizer `OrganizerEventsPage`.
- Member detail timeline: current occurrence visible, upcoming occurrences expanded, past occurrences collapsed behind a toggle.
- A series with both past and future occurrences appears **only in Upcoming**, using its next occurrence. Past occurrences remain available in the detail timeline.
- Public share page `/e/:eventId` is **out of scope** for the occurrence list; it stays focused on one occurrence.
- Joining is allowed from `starts_at` until the organizer marks the event completed. It does **not** auto-close at `ends_at`.
- The same-local-calendar-day rule applies **only to recurring occurrences**, evaluated in the series/community time zone.

## Data model and migrations

Current latest migration is `supabase/migrations/20261203000400_event_stat_profiles.sql`. Add new migrations after it.

### 1. `supabase/migrations/20261203000500_event_series_group.sql`

Add a stable logical-series identity.

`event_series`:

```sql
alter table public.event_series add column if not exists series_group_id uuid;
update public.event_series set series_group_id = id where series_group_id is null;
alter table public.event_series alter column series_group_id set default gen_random_uuid();
alter table public.event_series alter column series_group_id set not null;
create index if not exists event_series_group_idx
  on public.event_series (series_group_id);
```

`events` (denormalized so detached single-occurrence edits stay in the group):

```sql
alter table public.events add column if not exists series_group_id uuid;
update public.events e
set series_group_id = s.series_group_id
from public.event_series s
where e.series_id = s.id
  and e.series_group_id is null;
create index if not exists events_series_group_starts_idx
  on public.events (series_group_id, starts_at)
  where series_group_id is not null;
```

Do not add a foreign key on either `series_group_id`; the group is an opaque logical id and must survive deletion of an old `event_series` row.

Recreate the latest `public.create_event_series` and `public.revise_event_series` definitions (copy the signatures/validation from `20261203000400_event_stat_profiles.sql`) with these changes:

- `create_event_series`: insert the series (default group id) and insert each `events` row with `series_group_id = v_series.series_group_id`.
- `revise_event_series` with `p_mode = 'following'`: insert the new series with `series_group_id = v_old_series.series_group_id`; update/insert its events with the same group id.
- `revise_event_series` with `p_mode = 'all'`: keep the existing group id.
- Detached occurrences are not selected by `revise_event_series` because remapping filters on `series_id = p_series_id`; they remain in the group and keep their old data.

No change is needed to `delete_event_occurrences`, but deleting a series row must not null out `events.series_group_id`.

### 2. `supabase/migrations/20261203000600_recurring_same_day.sql`

Drop and recreate `private.validate_series_occurrences` with an added `p_time_zone text` argument. The function already takes the occurrence starts and duration; add this check:

```sql
if exists (
  select 1
  from unnest(p_occurrence_starts) as t(start_at)
  where (start_at at time zone p_time_zone)::date
        <> ((start_at + make_interval(mins => p_duration_minutes)) at time zone p_time_zone)::date
) then
  raise exception 'Recurring occurrences must start and end on the same day';
end if;
```

- Drop the old 4-argument signature before creating the 5-argument function to avoid an overload.
- Update both `create_event_series` and `revise_event_series` to pass `p_time_zone`.
- Keep the existing 1..200 occurrence, ascending-start, duration-positive, and season-bound checks.

### 3. `supabase/migrations/20261203000700_join_start_gate.sql`

Recreate `public.join_event`:

- Keep the existing event-exists, completed-event, season-active, profile, idempotency, award, stats, and audit logic.
- After the completed-event check, add:

```sql
if v_event.starts_at > now() then
  raise exception 'This event has not started yet';
end if;
```

- Do **not** add an `ends_at` check. Joining stays open until `status = 'completed'`.

Recreate `public.public_event_preview`:

- Add `rsvp_open` = event published and season active and season still inside its window.
- Redefine `joinable` = the same conditions **plus** `v_event.starts_at <= now()`.
- Keep the existing viewer/award/count fields.

## Types and API layer

### `src/types/db.ts`

- `EventRow`: add `series_group_id: string | null`.
- `EventSeries`: add `series_group_id: string`.
- `PublicEventPreview`: add `rsvp_open: boolean`.

### `src/types/domain.ts`

Extend/add:

```ts
export interface EventOccurrence {
  event: EventRow;
  participation: EventParticipant | null;
}

export interface EventWithRelations extends EventRow {
  participation: EventParticipant | null;
  series: EventSeries | null;         // attached series only
  series_group: EventSeries | null;   // representative/current series for the logical group
}

export interface EventDetail {
  event: EventRow;
  series: EventSeries | null;
  series_group: EventSeries | null;
  participation: EventParticipant | null;
  attendance_award: { /* unchanged */ } | null;
  occurrences: EventOccurrence[];
  attendees: AttendeeRow[];
  titles: Title[];
}
```

### `src/lib/api.ts`

- `fetchEvents`:
  - Load `event_series` rows for the season (or all series ids plus their group ids).
  - Build `seriesById` and `seriesByGroup` (representative = newest by `first_starts_at`, then `created_at`).
  - Return each event with `series` (only when `event.series_id` matches) and `series_group` (from `event.series_group_id`, if any).
  - Detached occurrences have `series = null` but still get `series_group`, so the card can show recurrence and the group can be resolved.
- `fetchEventDetail`:
  - Fetch the attached `series` as today.
  - Fetch `series_group` when `event.series_group_id` is set.
  - When grouped, fetch all `events` with the same `series_group_id` ordered by `starts_at`, fetch the current user's `event_participants` for those event ids, and return `occurrences`.
  - Always include the current event in `occurrences`, even if data is inconsistent.
- `updateEvent`:
  - Keep `seriesId` and `seriesStartsAt` handling.
  - Do **not** add/clear `series_group_id` when an organizer chooses "This event". Clearing `series_id` detaches the occurrence for future revisions but keeps it in the logical group.
- `expandRecurrence` in `src/lib/recurrence.ts`:
  - After computing each occurrence start, verify `starts_at` and `starts_at + duration` fall on the same local date in `timeZone`.
  - Throw `new Error(i18n.t("recurrence.errors.sameDay"))` on violation.

## Grouping utility and tests

Create `src/features/events/groupEvents.ts` with a pure function and types:

```ts
export interface EventGroup {
  key: string;                 // `series:${series_group_id}` or `event:${event.id}`
  seriesGroup: EventSeries | null;
  events: EventWithRelations[]; // sorted by starts_at
  focusEvent: EventWithRelations;
  upcomingCount: number;
  pastCount: number;
  totalCount: number;
  isSeries: boolean;
}

export function groupEvents(
  events: EventWithRelations[],
  now?: number,
): { upcoming: EventGroup[]; past: EventGroup[] };
```

Rules:

- Group by `event.series_group_id`; standalone events (`series_group_id === null`) get their own group keyed by event id.
- `focusEvent` = first occurrence with `ends_at >= now`, otherwise the last past occurrence.
- `upcomingCount` / `pastCount` use `ends_at` consistently with the current `EventsPage` split.
- A group with at least one upcoming occurrence goes in `upcoming`; otherwise `past`.
- Sort `upcoming` by `focusEvent.starts_at` ascending; sort `past` by `focusEvent.ends_at` descending.
- Include detached occurrences that still share `series_group_id`.

Add `src/features/events/groupEvents.test.ts` covering: standalone events, one series collapsed, past+future series placed only in Upcoming, all-past series in Past, ongoing focus event, detached occurrence staying in its group, and deterministic sorting.

## Member UI

### `src/features/events/EventsPage.tsx`

- Replace the raw `upcoming`/`past` filters with `groupEvents(events ?? [])`.
- Render one card per group.
- Section counts use the number of group cards, not occurrence rows.
- Empty/loading states continue to use raw event presence.

### `src/features/events/EventCard.tsx`

- Accept an optional group summary (counts and section context) while staying usable for a single event.
- Link to `group.focusEvent.id`.
- Use `event.series_group?.rrule ?? event.series?.rrule` for the recurrence badge.
- Show an occurrence-count badge (`events.occurrenceCount`) when the group is a series.
- Date line label: `events.nextOccurrence` for upcoming groups, `events.lastOccurrence` for past-only groups.
- Footer join state:
  - If already joined / completed / RSVP state, keep existing behavior.
  - If `starts_at > now`, show `events.joinOpensAtStart` instead of `events.joinEventPoints`.
- Keep title/description from the focus occurrence so future occurrences show edited info and past-only groups show their historical info.

### `src/features/events/EventDetailPage.tsx`

- Use `series_group ?? series` for the recurrence badge.
- Compute `started = new Date(event.starts_at).getTime() <= Date.now()`.
- `canJoin` must require `started`.
- When not started and not completed/season-closed, replace the join button with a disabled/neutral notice containing `events.joinOpensAtStart` and the start time. Keep RSVP controls available before start.
- Add an early guard in `join()` so it cannot run before `starts_at`.
- Add a series occurrence panel in the main column below the event card:
  - Only render when `occurrences.length > 1` or a series group exists.
  - Header with recurrence summary and total occurrence count.
  - Current occurrence always visible and marked `events.thisOccurrence`.
  - Upcoming occurrences rendered expanded in ascending order.
  - Past occurrences collapsed behind a button (`events.showPastOccurrences` / `events.hidePastOccurrences`), with the current occurrence pinned outside the collapse.
  - Each row shows the date range plus status: Joined, Going · not joined, Can't go, Completed, or Not joined.
  - Non-current rows link to `/events/:id`; the current row is highlighted and not duplicated.
- Create a small local component (`SeriesOccurrenceList`) rather than duplicating markup in the page.

## Organizer UI

### `src/features/organizer/OrganizerEventsPage.tsx`

- Use `groupEvents(events ?? [])` instead of mapping every occurrence.
- Render one card per group. The collapsed header shows the focus event title, date, status, recurrence badge, and occurrence count.
- Add expand/collapse state keyed by `EventGroup.key`, collapsed by default.
- Collapsed actions operate on the focus event using existing dialogs: Share, Participants, Edit, Delete.
- Expanded content lists each occurrence with date/status and the same per-occurrence actions. Past occurrences never show Delete.
- Pass `series={editing.series_id ? editing.series : null}` to `EventForm` so a detached occurrence does not incorrectly show the recurrence editor.
- Keep "This event" edits clearing `series_id`/`series_starts_at` only; never clear `series_group_id`.
- Empty-state checks continue to use raw event presence.
- After mutations, `mutate()` refreshes groups; deleting all future occurrences naturally removes the group row.

## Public share page

### `src/features/events/PublicEventPage.tsx`

- Split the current `closed` flag:
  - `rsvpClosed = !data.rsvp_open`
  - `joinClosed = !data.joinable`
- Join mode:
  - Use `joinClosed` for the join button/auto-join effect.
  - If the event is published and within an active season but not started, show a not-started notice with the start time and do not call `joinEvent`.
- RSVP mode:
  - Use `rsvpClosed`; RSVP remains available before the event starts.
- Do not add the series occurrence list to this page.

## i18n

Add keys to `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts` under `events` (and `recurrence.errors` for same-day):

- `occurrenceCount` / `occurrencesCount`
- `nextOccurrence`
- `lastOccurrence`
- `seriesOccurrences`
- `seriesOccurrencesBody`
- `thisOccurrence`
- `upcomingOccurrences`
- `pastOccurrences`
- `showPastOccurrences`
- `hidePastOccurrences`
- `joinOpensAtStart`
- `notStartedYet`
- `recurrence.errors.sameDay`

Use existing date/range formatters and interpolation conventions. Avoid hardcoded English in components.

## Tests and validation

Database tests:

- `supabase/tests/progression_integration.sql`:
  - Update join fixtures to use started events (`starts_at <= now()`), because joining future events will now fail.
  - Add a rejection test for joining a future event with the new message.
  - Keep the completed-event rejection test.
- `supabase/tests/admin_season_integration.sql`:
  - Keep the ended-season `joinable = false` assertion.
  - Add an active-season future-event case asserting `joinable = false` and `rsvp_open = true`.
- `supabase/tests/recurring_events.test.sql`:
  - Assert all occurrences created by `create_event_series` share `event_series.series_group_id` and `events.series_group_id`.
  - Assert a `following` revision creates a new series with the same `series_group_id`, leaving past occurrence titles/stats unchanged.
  - Assert a recurring occurrence crossing local midnight is rejected; a valid late-evening same-day occurrence is accepted.
  - Assert a detached single occurrence still carries the group id if tested through the API/SQL path used by "This event".

Frontend tests:

- `src/features/events/groupEvents.test.ts` as described above.
- `src/lib/recurrence.test.ts`: add a same-day violation case and a valid same-day case.

Commands:

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run db:test` after resetting/applying migrations
- Manual smoke test with a weekly series spanning past and future, plus a future one-off event.

## Changelog

Update `CHANGELOG.md` under `## [Unreleased]` following the existing Keep a Changelog format:

- Added: logical series grouping, member occurrence timeline, organizer collapsible series rows, recurring same-day validation.
- Changed: event lists count logical series once; joining opens only at `starts_at`.
- Fixed: premature joining before an event starts; public RSVP remains open before start.

## Risks and edge cases

- **Backfill:** all existing series get `series_group_id = id`; all existing series events inherit it. New rows need the not-null/default constraint after backfill.
- **Detached occurrences:** "This event" edits clear `series_id` but must retain `series_group_id`, otherwise the occurrence leaves the group and creates a new card.
- **Revised series:** `following` revisions share a group id; past occurrences keep old data because the RPC only updates future `series_id` rows.
- **Representative recurrence:** use the newest series row in the group for the card badge; the detail timeline may contain occurrences created under older series metadata.
- **Time zone:** the same-day check must use the series time zone in the DB and the same zone in `expandRecurrence`; never compare UTC dates.
- **Join gating:** seed/dev events are future-dated, so joining is intentionally disabled until they start. RSVP stays available.
- **Long series:** past occurrences are collapsed, but all upcoming occurrences render; if a series is very long, wrap the timeline in a scrollable container.
- **Public page:** occurrence list is not added; only join/RSVP gating changes.

## Optional follow-up suggestions (not required for this plan)

- Add "Joined / Not joined" and "Hide past" filters to the Events page.
- Group standalone events under month/date headers.
- Add a compact "Next up" strip at the top of the Events page.
- Auto-archive completed events from the default list once their points are settled (the confirmed join rule still says join stays open until marked completed).
- Add the occurrence list to the public share page later.
- Add bulk series management instead of per-occurrence expand/collapse.
