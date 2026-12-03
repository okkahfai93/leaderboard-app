# All-day quick events and next-hour timed defaults

## Goal

Replace the 6:00 PM event defaults:

- **Quick event** behaves like a Google Calendar all-day event: the chosen date is stored as `starts_at` = local midnight and `ends_at` = next day's local midnight, and the UI renders it as "All day" instead of a 24-hour time range.
- **Timed event ("New event" form)** defaults to **today at the next round hour**, lasting **1 hour**.
- No remaining 6:00 PM default should exist in the event flow.

## Decisions (confirmed)

- Quick event uses the all-day convention: `00:00` → next-day `00:00` (next-day close is exclusive, matching Google Calendar). No schema change.
- "All day" is detected from the range at render time, not stored as a flag.
- Timed default = today, next `:00`, `+1h`. Always advances one hour even if already on the hour.
- Times remain device-local as the current code already does (multi-time-zone display is an existing limitation, out of scope).

## Affected boundaries

- `src/features/organizer/OrganizerEventsPage.tsx` — default window helpers and quick window.
- `src/lib/format.ts` — `formatRange` all-day rendering.
- `src/components/DateTimePicker.tsx` — hidden fallback time constant.
- `src/i18n/locales/en.ts`, `src/i18n/locales/zh-CN.ts` — copy.
- `CHANGELOG.md` — Unreleased entry (per `AGENTS.md`).
- No database migration required. `events_dates_valid (ends_at > starts_at)` accepts the next-day midnight range; the recurring same-day rule does not apply to single quick events.

## Tasks (ordered)

1. **Add testable event-default helpers** in a new `src/lib/event-defaults.ts`:
   - `nextRoundHour(now = new Date()): Date` — clone `now`, reset seconds/ms, then `+1 hour` (so `18:00` → `19:00`, `18:42` → `19:00`).
   - `defaultEventWindow(now = new Date()): { start: string; end: string }` — local `YYYY-MM-DDTHH:mm` strings via the existing `toLocalDateTime` helper; `end = start + 60 min`.
   - `defaultQuickDate(now = new Date()): string` — tomorrow as local `YYYY-MM-DD` (current behavior).
   - `quickEventWindow(dateValue: string): { start: string; end: string }` — `start = new Date(`${dateValue}T00:00:00`)`, `end` = same start with `setDate(getDate() + 1)` (calendar add, DST-safe), returned as ISO strings.
   - Export a small `isAllDayRange(start, end)` that is true when the start is local midnight and the end is the next local calendar day at midnight; use `date-fns` `startOfDay`/`addDays`/`isEqual` (already a dependency) so DST 23h/25h days still count.

2. **Use the helpers in `OrganizerEventsPage.tsx`:**
   - Remove local `toLocalInput` duplication only if it is otherwise unused; keep the existing `toLocalInput` used for edit values.
   - Replace local `defaultWindow`, `defaultQuickDate`, `quickWindow` with imports from `@/lib/event-defaults`. `initialWindow = useMemo(() => defaultEventWindow(), [])`; `useState(defaultQuickDate)`; `quickWindow(date)` → `quickEventWindow(date)`.
   - Leave all other form/recurrence wiring unchanged. The create form already passes `initialWindow.start/end` and `defaultRecurrence(initialWindow.start, timeZone)`.

3. **Render "All day" in `src/lib/format.ts`:**
   - Import `i18n` from `@/i18n`.
   - In `formatRange`, if `isAllDayRange(start, end)` return `` `${formatDate(s)} · ${i18n.t("events.allDay" as never)}` `` (import `isAllDayRange` from `@/lib/event-defaults`). Otherwise keep the existing same-day and cross-day branches.
   - All existing call sites (`EventCard`, `EventDetailPage`, `PublicEventPage`, `SeriesOccurrenceList`, organizer list) inherit the change.

4. **Remove the 6:00 PM picker fallback** in `src/components/DateTimePicker.tsx`: change `const DEFAULT_TIME = "18:00";` to `"00:00"` so an empty datetime field that gets a day selection defaults to midnight. Event fields are pre-filled, so behavior is unchanged there; season pickers are also pre-filled.

5. **Update copy** (both locales):
   - `organizer.quickEventDescription` (en line ~661 / zh ~622): describe an all-day event, drop "6:00 PM for 3 hours".
     - en: "Title and date are all you need. Creates an all-day event; add stats or edit details later."
     - zh: "只需标题和日期。默认创建全天活动；之后可以添加属性或编辑详情。"
   - `organizer.quickCreatedBody` (en ~668 / zh ~629):
     - en: "Created as an all-day event. Add stats or edit details later."
     - zh: "已创建为全天活动。之后可以添加属性或编辑详情。"
   - Add `events.allDay`: en `"All day"`, zh `"全天"`.

6. **Changelog** (`CHANGELOG.md`, `## [Unreleased]` → `### Changed`):
   - "Quick events now default to all-day events, and new timed events default to the next round hour for one hour instead of 6:00 PM."

## Validation

- Add `src/lib/event-defaults.test.ts`:
  - `nextRoundHour(new Date(2026, 11, 4, 18, 42))` → `19:00`; `18:00` → `19:00`; cross-midnight `23:30` → next day `00:00`.
  - `defaultEventWindow` start is the next round hour and end is exactly +60 minutes (local strings).
  - `quickEventWindow("2026-12-04")` start is local `2026-12-04T00:00` and end is `2026-12-05T00:00`; month/year rollover (`2026-12-31`) works.
  - `isAllDayRange` true for the quick window and a DST day; false for a 1-hour and 3-hour range.
- Run `npm run typecheck`, `npm run lint`, `npm run test`.
- Manual check: quick event on a date shows "All day" in organizer list, event detail, public RSVP/join pages; join unlocks at local midnight; new timed form opens pre-filled with today's next hour for 1 hour; editing a quick event opens with 12:00 AM → next-day 12:00 AM and saves.
- Optionally run `npm run test:e2e` if the event flow is covered.

## Risks / notes

- All-day detection uses device-local midnight. A viewer in a different time zone may not see "All day"; this matches the existing device-local display limitation and is out of scope.
- A timed event manually set to `00:00`–next-day `00:00` will also render as "All day"; acceptable.
- A quick event on the final season day ends after `season.ends_at`; single-event inserts are not season-bounded today, so no new failure, but note this if season-bound validation is added later.
