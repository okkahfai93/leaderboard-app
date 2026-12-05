# Title Rules, RSVP Lists, and Login Celebrations

## Goal

1. RSVP-only participants must never be assignable event titles.
2. Organizers may assign titles to themselves after they have joined the event.
3. Members who receive titles while away get a congratulations celebration for every newly awarded title on their next login or app load.
4. RSVP-only responses appear in their own list, not in the participant list.

## Current State

- `public.assign_event_title` rejects self-assignment (`supabase/migrations/20261203170000_event_ownership_and_admin_delete.sql:440-442`).
- It requires an active attendance award but does **not** require `event_participants.attendance_status = 'attended'`. An inconsistent row can remain `registered` with an active award because `mark_attendance` allows `registered` without revoking (`...:309-375`).
- `ParticipantsPage` disables Add title for self and for non-joined participants (`src/features/organizer/ParticipantsPage.tsx:427-435`) and shows a self-assignment note (`:482-486`). `joined` is derived only from an active attendance award (`:265-275`).
- Tests expect self-assignment to be rejected (`supabase/tests/progression_integration.sql:253-258`) and cover missing participation, not RSVP-only.
- The achievement celebration is only triggered immediately after joining (`src/features/events/EventDetailPage.tsx:90-95`, `src/features/events/PublicEventPage.tsx:55-60`). The store input is join-specific (`src/stores/achievementCelebration.ts:7-12`).
- `profile_titles` has no seen/celebrated marker (`supabase/migrations/20261202000000_init.sql:123-134`), so titles awarded while a member is offline generate no notification.
- `fetchEventDetail` puts every `event_participants` row into one `attendees` array, including RSVP-only rows (`src/lib/api.ts:317-348`). Both `ParticipantsPage` (`:140-159`) and the organizer `EventDetailPage` participants card (`src/features/events/EventDetailPage.tsx:326-377`) render that whole array as participants. `joinedCount` already counts only `attended`, but the visual list does not separate RSVPs.
- README and `docs/diagrams/awarding-points.md` state that organizers cannot assign titles to themselves.

## Decisions

- **Joined means both conditions:** the participant row is `attendance_status = 'attended'` and an active `attendance` award exists. Enforce this in the database and mirror it in the UI.
- **Self-assignment is allowed after joining.** Remove the database self-check and the UI self-disable. The same title caps, stat rules, season, ownership, and joined checks still apply.
- **Participants and RSVPs are separate lists.** Split the existing combined `attendees` array client-side: participants are rows with `attendance_status = 'attended'`; RSVPs are every other row (`going`, `not_going`, no RSVP, or `no_show`). Apply the split on both organizer views. No API or schema change is needed for grouping.
- **RSVP rows are read-only.** RSVPs do not get title budgets, Add title controls, title dialogs, point actions, or undo-join actions. Only the joined participant list keeps organizer actions.
- **Keep the existing going/joined summary badges.** The section headings for Participants and RSVPs carry their own counts, so the summary badges remain useful without redefining headcount.
- **All newly awarded titles celebrate on next login.** This includes common, event, and automatic titles, as selected by the user.
- **Server-side acknowledgement.** Add `profile_titles.celebrated_at` so a title is celebrated once across devices and sessions. Backfill existing rows during migration so the rollout does not flood members with historical titles.
- **Acknowledge when shown.** Mark a title celebrated when its celebration becomes current. If the app closes before that, it remains pending for the next login.
- **Celebrate in both display modes.** Title celebrations are a personal recognition moment, matching the existing join celebration exception.
- **No scoring changes.** Points, caps, auto-title rules, and undo-join semantics stay unchanged.

## Implementation

### 1. Migration: title assignment rules

Create with the Supabase CLI (`supabase migration new title_assignment_rules`); do not hand-invent a timestamp.

Replace `public.assign_event_title` with the current definition plus:

- Remove the `if p_profile_id = auth.uid()` rejection.
- Load the `event_participants` row for `(p_event_id, p_profile_id)`.
- If not found or `attendance_status <> 'attended'`, raise `Only joined members can receive event titles`.
- Keep the existing active `attendance` award lookup as a second guard.
- Reuse the loaded participant row for the return payload instead of selecting it twice.
- Leave grants and the rest of the scoring/audit logic unchanged.

### 2. Migration: title celebrations

Create with `supabase migration new title_celebrations`.

- Add `celebrated_at timestamptz` to `public.profile_titles`.
- Backfill every existing row: `update public.profile_titles set celebrated_at = awarded_at;` so old titles do not celebrate.
- Add a partial index for pending lookups:
  `create index profile_titles_pending_celebration_idx on public.profile_titles (profile_id, awarded_at) where celebrated_at is null;`
- Add `public.acknowledge_profile_titles(p_profile_title_ids uuid[]) returns integer`:
  - `security definer`, `set search_path = public, private`.
  - Require `auth.uid()`.
  - Update only rows whose `id = any(p_profile_title_ids)`, `profile_id = auth.uid()`, and `celebrated_at is null`; set `celebrated_at = now()`.
  - Return the number of rows updated.
  - Revoke from `public, anon` and grant execute to `authenticated`.

### 3. Types and API

- Add `celebrated_at: string | null` to `ProfileTitle` in `src/types/db.ts`.
- Add `PendingTitleCelebration` to `src/types/domain.ts`:
  `profile_title_id`, `title_id`, `title_code`, `title_name`, `title_kind`, `bonus_points`, `event_id`, `event_title`, `awarded_at`.
- Add `acknowledge_profile_titles` to the generated-style `Database.Functions` map.
- In `src/lib/api.ts`:
  - `fetchPendingTitleCelebrations(profileId)` reads `profile_titles` for that profile where `celebrated_at is null`, ordered by `awarded_at`, then joins `titles` and `events`.
  - `acknowledgeProfileTitles(ids)` calls the new RPC.
  - Resolve the title label with `localizedTitleName({ code, name })` so built-in titles stay translated.

### 4. Celebration store and component

- Change `AchievementCelebrationInput` to a discriminated union:
  - `{ kind: "join"; eventTitle; points; levelUp; level }`
  - `{ kind: "title"; profileTitleId; titleName; titleKind; eventTitle; points }`
- Add a `clearAchievements` action that clears `current` and `queue`; call it on sign-out and when the auth session becomes null so another user never sees stale celebrations.
- Update `AchievementCelebration.tsx`:
  - Keep the existing join copy.
  - For `kind: "title"`, render the title name, optional event context, and points when non-zero.
  - When a title celebration becomes current, call `acknowledgeProfileTitles([profileTitleId])` fire-and-forget. The RPC is idempotent, so React strict-mode double effects are safe.
- Update `AchievementPreviewButton` to pass `kind: "join"`.
- Add i18n keys in `en.ts` and `zh-CN.ts`, for example:
  - `achievements.titleEarned`: "You earned {{title}}"
  - `achievements.titleForEvent`: "for {{event}}"
  - `organizer.titlesRequireJoin`: "Join this event to receive titles. RSVPs alone cannot be assigned titles."

### 5. Login title watcher

Add `src/features/achievements/TitleAchievementWatcher.tsx` and render it inside `AuthProvider` in `src/app/providers.tsx`.

Behavior:

- When `session.user.id` is available, fetch pending title celebrations for that profile.
- Enqueue them oldest-first with `celebrateAchievement({ kind: "title", ... })`.
- Track announced `profile_title_id`s in a ref so re-renders and strict-mode effects cannot double-queue.
- Reset the announced set when the session user changes and clear the celebration store on sign-out.
- Do not acknowledge here; the celebration component acknowledges when each item is shown.
- Swallow fetch failures silently; pending titles will retry on the next load.
- On sign-out or user change, clear the celebration store.

### 6. Participants and RSVP lists

Add a small shared helper, for example `src/features/events/splitAttendees.ts`:

```ts
export function splitAttendees(attendees: AttendeeRow[]) {
  return {
    participants: attendees.filter((row) => row.participant.attendance_status === "attended"),
    rsvps: attendees.filter((row) => row.participant.attendance_status !== "attended"),
  };
}
```

Use participant status, not the awards query, so rows do not flicker between lists while `useEventAwards` is loading. The stricter joined check below still controls title assignment.

In `src/features/organizer/ParticipantsPage.tsx`:

- Change `joined` inside `ParticipantCard` to:
  `row.participant.attendance_status === "attended" && Boolean(attendanceAward)`.
- Render the titles budget panel only when `joined`; otherwise show `organizer.titlesRequireJoin`.
- Do not render the Add title button or `AddTitleDialog` for non-joined participants.
- Remove `isSelf` from the Add title disable condition; keep it for the "You" badge.
- Remove the `organizerCannotSelf` note and its i18n keys.
- Split `attendees` into `participants` and `rsvps`. Render `ParticipantCard` only for `participants`.
- Add a compact read-only RSVP row/card for `rsvps`: initial or avatar, display name, You badge, RSVP status (Going / Not going / No RSVP), and the attendance status pill for no-shows. Do not show titles, points, title dialogs, point actions, or undo join.
- Show a Participants section heading and count, then the participant cards. Show an RSVPs section heading and count, then the RSVP rows. Hide the RSVPs section when empty. If participants are empty but RSVPs exist, show the existing "No participants yet" state above the RSVPs list.
- Keep the existing going/joined summary badges and the undo-join flow for joined participants.

In `src/features/events/EventDetailPage.tsx`:

- Use `splitAttendees` for the organizer participants card.
- Render two subsections with headings and counts: Participants (joined) and RSVPs (not joined).
- Keep the existing row layout for joined participants. For RSVP rows, show the RSVP status copy and `EventStatusPill`, and do not imply participation.
- Keep the Open participants button.
- Add `events.rsvps` and a small empty-state key in both locales, for example `No RSVPs yet.`
- Add organizer section keys for the ParticipantsPage headings and RSVP empty state.

## Tests

### Database

In `supabase/tests/progression_integration.sql`:

- Replace the self-assignment rejection with:
  - Organizer not joined: self-assign is rejected.
  - Organizer joins `v_event`: self-assign succeeds, creates the title award and `profile_titles` row.
- Add an RSVP-only case with `v_viewer`: RSVP `going`, then organizer tries to assign a title; expect rejection and no title/point side effects.
- Add an inconsistent-state case with a new test member: add the member to the test setup and profile-count assertion, join the event, call `mark_attendance(..., 'registered')` as the organizer, then try to assign a title; expect `Only joined members can receive event titles`.
- Add coverage for `acknowledge_profile_titles`: only own rows update, `celebrated_at` is set, and repeat calls are no-ops.
- Keep existing title-cap, undo-join, and season-close assertions passing.

### Frontend

- Add a unit test for `splitAttendees` covering attended, going, not-going, no-RSVP, and no-show rows.
- Update `src/stores/achievementCelebration.test.ts` fixtures with `kind: "join"`.
- Add a queue test for `kind: "title"` and a `clearAchievements` test.
- If practical, add a small component test that a title celebration calls the acknowledgement API when shown. Otherwise rely on the store/RPC coverage.

## Documentation

- `README.md`: remove the self-assignment prohibition; document self-assignment after joining, RSVP-only exclusion, separate RSVP lists, and login title celebrations.
- `docs/diagrams/awarding-points.md`: update the self-award rule.
- `docs/overview.html`: update the RSVP and Titles cards with the RSVP-only guard, separate RSVP list, self-assignment, and title celebrations.
- `CHANGELOG.md` under `## [Unreleased]`:
  - `### Added`: login congratulations for newly awarded titles, including automatic titles.
  - `### Changed`: organizers can assign titles to themselves after joining; RSVP-only responses now appear in a separate RSVPs list on organizer event views instead of the participant list.
  - `### Fixed`: RSVP-only participants cannot be assigned titles.

## Validation

- `npm run db:test` (reset local Supabase first if migration state is stale).
- `npm run typecheck`
- `npm run lint`
- `npm run test`

Manual checks:

- Organizer joins an event and can assign a title to themselves.
- Organizer cannot assign a title to themselves before joining.
- RSVP-only participant shows no title controls and the RPC rejects direct assignment.
- An RSVP-only member appears only in the RSVPs list on both organizer views, never in Participants.
- Undo join moves the member from Participants to RSVPs after refresh; their RSVP remains.
- Not-going, no-RSVP, and no-show rows remain visible in the RSVPs list and are not counted as participants.
- Member assigned a title while offline sees a celebration on next login; a second login does not repeat it.
- Automatic titles also celebrate on next login.
- A title revoked or removed by undo join before login never celebrates.
- Signing out mid-celebration clears the queue and does not leak to the next user.

## Risks and Edge Cases

- Use the same `splitAttendees` helper on both organizer views so the two lists cannot drift.
- Split by `attendance_status`, not by award loading state, to avoid participants briefly flickering into RSVPs.
- A non-joined row with no RSVP or a no-show stays visible in the RSVPs list rather than disappearing.
- Leave `mark_attendance` behavior unchanged; the title-assignment guard is the fix, and the regression test intentionally uses `mark_attendance(..., 'registered')` to recreate the inconsistent row.
- Backfill existing `profile_titles` rows in the same migration, before the app can query pending titles.
- A title removed before it is seen simply disappears with its `profile_titles` row; no stale celebration.
- Simultaneous tabs may show the same celebration once each; the server acknowledgement prevents repeats after the first display.
- If the app closes after a title is enqueued but before it is shown, the title remains pending and returns next login.
- Keep title celebration copy localized in both `en` and `zh-CN`.

## Open Questions

None.
