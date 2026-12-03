# Recurring Events (Google Calendar-style)

## Goal

Let organizers create a recurring event series from the organizer events page, with Google Calendar-style repeat patterns, then edit or delete individual occurrences, this-and-following occurrences, or all future occurrences. Each occurrence remains a normal `events` row so RSVP, join, attendance, points, and status continue to work unchanged.

## Decisions

- **Storage:** materialize every occurrence as a real `events` row linked to a new `event_series` table. No virtual expansion.
- **Patterns:** daily, weekly with selectable weekdays, monthly by day-of-month or nth weekday, yearly, custom interval, and end by never / on-date / after-N. "Never" means through the end of the season.
- **Time zone:** community-level `community_settings.time_zone`, default `Asia/Kuala_Lumpur`. Each series snapshots the value in `event_series.time_zone`. Organizer device time zone is not used for rule storage.
- **Edit scopes:** This event, This and following, All events.
- **Delete scopes:** This event, This and following, All events. Deletion is only allowed for future occurrences; past events are never deleted. Series scopes never modify past occurrences.
- **Occurrence cap:** 200 generated occurrences per series; the season boundary is the normal limiter (about 84 daily occurrences in a 12-week season).
- **New dependency:** `rrule` for RFC 5545 expansion. Reuse the existing `date-fns` for formatting.

## Data model

Create `supabase/migrations/20261203000000_recurring_events.sql`.

### `community_settings`

- Add `time_zone text not null default 'Asia/Kuala_Lumpur'`.
- Add a length check (`1..64`).
- Extend the column-level select grant to include `time_zone` for `anon` and `authenticated`.

### `event_series`

```sql
create table public.event_series (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  event_type_id uuid references public.event_types (id) on delete set null,
  title text not null,
  description text,
  location text,
  first_starts_at timestamptz not null,
  duration_minutes integer not null,
  time_zone text not null,
  rrule text not null,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_series_title_length check (char_length(title) between 1 and 100),
  constraint event_series_duration_positive check (duration_minutes > 0),
  constraint event_series_time_zone_length check (char_length(time_zone) between 1 and 64),
  constraint event_series_rrule_length check (char_length(rrule) between 1 and 1000)
);
```

Add `event_series_touch_updated_at` trigger using `private.touch_updated_at()` and an index on `season_id`.

### `events`

- Add `series_id uuid references public.event_series (id) on delete set null`.
- Add `series_starts_at timestamptz` (the occurrence's original start; identifies its slot in the series).
- Add `constraint events_series_link_valid check ((series_id is null) = (series_starts_at is null))`.
- Add `unique (series_id, series_starts_at)` via a unique index where `series_id is not null`.
- Add an index on `(series_id, starts_at)`.
- Existing rows keep both columns null.

### RLS and grants

- Enable RLS on `event_series`.
- `grant select, insert, update, delete on public.event_series to authenticated`.
- Policies: select for authenticated; insert/update/delete for `private.is_staff()`.
- Add the missing event delete path: `grant delete on public.events to authenticated` and an `organizers delete events` policy using `private.is_staff()`.
- RPCs below are `security definer` with `set search_path = public, private`; revoke from `public, anon` and grant execute to `authenticated`.

## RPCs

Add to the same migration. All validate `private.is_staff()` and the season is active. Occurrence arrays must be non-null, sorted ascending, 1..200 entries, and each occurrence plus its duration must fit inside the season.

### `create_event_series`

```sql
create_event_series(
  p_season_id uuid,
  p_event_type_id uuid,
  p_title text,
  p_description text,
  p_location text,
  p_time_zone text,
  p_rrule text,
  p_duration_minutes integer,
  p_occurrence_starts timestamptz[]
) returns public.event_series
```

- Insert one `event_series` row with `first_starts_at = p_occurrence_starts[1]`.
- Insert one published `events` row per occurrence with the same `series_id` and `series_starts_at = occurrence start`, `ends_at = start + duration`.
- Return the series row.

### `revise_event_series`

```sql
revise_event_series(
  p_series_id uuid,
  p_mode text, -- 'following' | 'all'
  p_cutoff timestamptz,
  p_event_type_id uuid,
  p_title text,
  p_description text,
  p_location text,
  p_time_zone text,
  p_rrule text,
  p_duration_minutes integer,
  p_occurrence_starts timestamptz[]
) returns public.event_series
```

- **`following`:** create a new series with the edited metadata; move/replace occurrences of the old series with `starts_at >= p_cutoff` into the new series. Leave earlier occurrences on the old series. Delete the old series only when it has no remaining occurrences.
- **`all`:** update the existing series metadata and replace all occurrences with `starts_at > now()`; leave past occurrences untouched.
- **Participant preservation:** remap existing future events to the new occurrence starts in `starts_at` order instead of deleting and recreating them. Update the first N rows in place, delete only extra rows when the new occurrence count is smaller, and insert new rows when it is larger. This keeps RSVP/participant rows on occurrences that still exist.
- **Unique-index safety:** before remapping, capture future event ids/order in a temp table, clear `series_id` and `series_starts_at` on those rows, then update them to the new series and starts. This avoids `(series_id, series_starts_at)` collisions while dates move.
- If `p_occurrence_starts` is empty, treat the edit as "does not repeat": keep/update the first future occurrence and delete the remaining future occurrences for that scope.

### `delete_event_occurrences`

```sql
delete_event_occurrences(p_event_id uuid, p_scope text) returns integer
```

- `this`: reject when `starts_at <= now()`; delete the event row. If the event has no series, this is the only valid scope.
- `following`: cutoff is `greatest(event.series_starts_at, now())`; delete series events with `starts_at >= cutoff`.
- `all`: delete series events with `starts_at > now()`.
- Never delete past events.
- Delete the series row when it has no remaining events.
- Return the number of deleted events.

## Recurrence helper

Create `src/lib/recurrence.ts`.

Exports:

- `RepeatFrequency = "none" | "daily" | "weekly" | "monthly" | "yearly"`.
- `RecurrenceSettings` with `frequency`, `interval`, `weekdays`, `monthlyMode` (`"day" | "weekday"`), `monthlyDay`, `monthlyWeekday`, `monthlyOrdinal`, `ends` (`"never" | "until" | "count"`), `until`, `count`.
- `defaultRecurrence(start, timeZone)`.
- `buildRRule(settings, start, timeZone)` returning the `RRULE:` line only (no `DTSTART`).
- `expandRecurrence({ settings, start, end, season, timeZone, cap = 200 })` returning `{ starts: string[]; rrule: string; truncated: boolean; total: number }`.
- `parseRecurrence(rrule, start, timeZone)` for edit-form initialization.
- `describeRecurrence(settingsOrRRule, timeZone)` for badges/summaries.

Implementation rules:

- Treat the form start as a wall-clock time in the community time zone. Convert wall-clock parts to UTC with an `Intl.DateTimeFormat`-based helper so the logic stays correct if the zone ever gains DST. `Asia/Kuala_Lumpur` is UTC+8 with no DST.
- Expand with `rrule` using floating wall-clock dates so weekly/monthly/yearly weekday logic is based on local calendar dates, then convert each occurrence back to a real UTC instant in the community zone.
- Weekly requires at least one weekday and must include the start date's weekday; default the weekday set to the start day.
- Monthly defaults to day-of-month equal to the start day. "Nth weekday" defaults to the start date's ordinal and weekday. Yearly uses the start month/day.
- Require the generated first occurrence to match the form start. If a user changes the pattern so the start date no longer matches, show a validation error rather than silently moving the first event.
- `ends = never` expands through `season.ends_at`; `until` is clipped to the season end; `count` is capped by the season end and the 200-occurrence cap. Report clipping through `truncated`.
- Preserve duration: each occurrence's `ends_at` is `starts_at + (form end - form start)`.
- `parseRecurrence` maps `byweekday`, `bymonthday`, `bysetpos`, `interval`, `until`, and `count` back to `RecurrenceSettings`.

Add `src/lib/recurrence.test.ts` covering daily, weekly multi-day, monthly day 31 skipping short months, monthly nth/last weekday, yearly/leap day, interval, until/count, season clipping, the 200 cap, and `Asia/Kuala_Lumpur` wall-clock preservation.

## API layer (`src/lib/api.ts`, `src/types/db.ts`, `src/types/domain.ts`)

### Types

- Add `EventSeries` matching the new table.
- Add `series_id: string | null` and `series_starts_at: string | null` to `EventRow`.
- Add `time_zone: string` to `CommunitySettings`.
- Add `series: EventSeries | null` to `EventWithType` and `EventDetail`.
- Register `event_series` in `Database["public"]["Tables"]`.
- Add RPC signatures for `create_event_series`, `revise_event_series`, and `delete_event_occurrences`.

### Functions and hooks

- `fetchSettings` selects `time_zone`.
- `updateCommunitySettings` accepts optional `timeZone` and writes `time_zone`.
- `fetchEvents` collects `series_id` values, fetches `event_series` rows, and attaches `series` to each event.
- `fetchEventDetail` fetches and returns the series when `event.series_id` is set.
- Extend `updateEvent` to accept `seriesId` and `seriesStartsAt` so "This event" edits can detach the occurrence (`series_id = null`, `series_starts_at = null`).
- Add `createEventSeries(input)` calling `create_event_series`.
- Add `reviseEventSeries(seriesId, input)` calling `revise_event_series`.
- Add `deleteEventOccurrences(eventId, scope)` calling `delete_event_occurrences`.
- Keep `createEvent` for quick events and non-recurring creation.

## UI

### `src/features/organizer/OrganizerEventsPage.tsx`

- Change `editing` from `EventRow` to `EventWithType` so the edit form can see `event.series`.
- Pass `season` and `timeZone` into `EventForm`.
- Add a recurrence section to `EventForm`:
  - Repeat select: Does not repeat / Daily / Weekly / Monthly / Yearly.
  - Interval: "Every N day(s)/week(s)/month(s)/year(s)".
  - Weekly: seven day toggles.
  - Monthly: day-of-month input or nth/last weekday selectors.
  - Yearly: summary from the start date.
  - Ends: Never / On date / After N occurrences.
  - Live preview: first few occurrences, total count, and warnings for season clipping or the 200 cap.
  - Note that recurrence uses the community time zone.
- On create, use `createEventSeries` when repeat is not "none"; otherwise keep `createEvent`.
- On edit of a series occurrence, show a scope dialog before saving: This event / This and following / All events.
  - "This event" updates only that row and detaches it from the series.
  - "This and following" calls `reviseEventSeries` with `mode = "following"` and the selected occurrence start (or now if the occurrence is past) as cutoff.
  - "All events" calls `reviseEventSeries` with `mode = "all"` and cutoff now.
- Add a delete action to the organizer event card. Show a scope dialog for series events; for non-series events show a simple confirmation. Hide/disable deletion for past events and explain that past events are kept for history.
- After any series mutation, call `mutate()` for the events list and `invalidateAll()` where points/leaderboard data may be affected.

### Display

- `EventCard` and `OrganizerEventsPage` show a repeat icon/badge when `event.series_id` is set, with `describeRecurrence(event.series.rrule)` as the title/summary.
- `EventDetailPage` shows a small "Recurring · <summary>" badge when `data.series` exists.
- Keep `PublicEventPage` unchanged unless the public preview RPC is extended later.

## Validation and tests

- `npm run typecheck`
- `npm run lint`
- `npm test` (includes the new recurrence helper tests)
- `npm run db:reset` then `npm run db:test`

Add `supabase/tests/recurring_events.test.sql` following the existing transaction/rollback style:

- Non-staff cannot call any of the three RPCs.
- Creating a series inserts the expected number of events with matching `series_id`, `series_starts_at`, and duration.
- Occurrences outside the season, empty titles, non-positive durations, and more than 200 occurrences are rejected.
- `delete_event_occurrences` rejects past "this" deletes and preserves past rows for "following"/"all".
- `revise_event_series` "following" splits the series and leaves past rows on the old series.
- `revise_event_series` "all" updates future rows and leaves past rows untouched.
- A participant row on a future occurrence survives a schedule remap when the occurrence still exists.

Manual check:

- Create a weekly Monday/Wednesday series across a season, confirm every occurrence appears and is independently joinable.
- Create a monthly "last Friday" series and a yearly series; confirm dates.
- Edit one occurrence, then edit this-and-following, then all events; confirm past events never change.
- Delete future occurrences from each scope; confirm past events and points remain.
- Change `community_settings.time_zone` in SQL and confirm a new series stores the new value while existing series keep their snapshot.

## Risks and mitigations

- **RSVP loss on deletion:** deleting future occurrences intentionally removes their participant rows. The delete dialog must state this clearly.
- **RSVP loss on schedule shrink:** remap existing rows in place and delete only extra occurrences; warn that removed occurrences lose participants.
- **Unique-index collisions during remap:** detach future rows before assigning new starts, as described in `revise_event_series`.
- **Time zone conversion:** centralize wall-clock/UTC conversion in `recurrence.ts` and test `Asia/Kuala_Lumpur` explicitly.
- **Season clipping:** "Never" is finite through the season end; the preview must say so.
- **Existing data:** all new event columns are nullable and existing events remain non-recurring.

## Out of scope

- Reminders, notifications, and calendar sync.
- Per-occurrence overrides beyond detaching a single occurrence.
- All-day events.
- Multiple communities or a time-zone picker UI.
- Bulk series management pages.
- Changing the public event preview RPC to expose recurrence metadata.
