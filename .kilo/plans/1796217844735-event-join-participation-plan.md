# Event Join, Title-Only Scoring, and 12-Week Rebalance

## Goal

Make joining an event the point-earning action, simplify all bonuses to optional titles, and rebalance progression for a 12-week season with roughly one event per week. A member who attends every event on base points only should just reach the final progression tier. Every point and stat must be reproducible from the award ledger and published thresholds.

## Locked Decisions

### Join flow

- Joining an event posts the base 10 points immediately, idempotently, while the event is `published` and its season is `active`.
- RSVP stays informational only. `Going` / `Can't go` never changes points. Joining sets `rsvp_status = 'going'`.
- Organizers do not award base participation. They only correct mistakes (revoke/restore) and optionally assign titles.
- Revoked participation stays revoked. A member cannot rejoin to undo an organizer correction; only an organizer restore re-awards the base.
- User-facing words: **Join event**, **Joined**, **Participation**, **Participants**. Internal `attendance_*` names stay to avoid a risky enum/column rename.
- Event share link is public at `/e/:eventId`, with optional QR sharing. It shows event details and lets new people join by name, Google, or email.
- Joining auto-joins the community and awards points. Do not auto-join merely because an existing session opens the page; auto-join only after a join initiation.
- New users: non-anonymous sign-ups become `organizer`; name-only anonymous guests become `member`. A guest is promoted to `organizer` after confirming an email or linking Google. Existing verified members are not retroactively promoted.

### Scoring and titles

- Base participation is **10 points** per event.
- Titles are the only bonus. Each title is worth **1–3 points**. A member can receive **up to 2 titles per event**, with a combined title-point cap of **+6**, so one event awards at most **16 points**.
- Titles are optional. An event can have zero titles; it still awards 10 base points.
- Roles and achievements are no longer separate scoring systems. Common role titles become ordinary titles. No role bonuses, placement bonuses, or achievement point bonuses.
- Each manual title assigns exactly **one stat** (`str`, `dex`, `int`, or `cha`). Its points convert at the same **25%** rate as event points, so 1/2/3 title points add 0.25/0.50/0.75 to that stat.
- Cosmetic auto titles remain 0 points, no stat, and outside the 2-title/+6 event cap.
- Titles can be assigned only to members who have joined the event, and only while the season is active. They may be assigned after the event is completed.
- Keep the existing rule: an organizer cannot assign a bonus title to themselves.
- Titles affect points, level, and stats, so organizer title assignment must stay visible in the organizer console even when the organizer uses Standard Mode. Member-facing title badges still follow Adventure Mode gating.

### Season and progression

- Season target: **12 weeks**, roughly one event per week, about **12 events**.
- Base-only perfect attendance: 12 × 10 = **120 points**, which is exactly the final level.
- Stats baseline: every character starts at **1 in each stat**, total baseline 4.
- Event stat conversion: 25%, with the event type’s primary/secondary split, now **60/40** (primary 6 points, secondary 4 points per 10-point event; +1.50 / +1.00). Twelve base events produce 30 stat growth, so displayed total stats become **34**.
- Level thresholds (final at 120):
  - L1 0, L2 10, L3 20, L4 35, L5 50, L6 65, L7 80, L8 95, L9 110, L10 120.
- Stage thresholds (displayed total stats include the 4-point baseline):
  - Novice: L1
  - Apprentice: L3
  - Adept: L5 + total stats 16
  - Veteran: L7 + total stats 24
  - Champion: L9 + total stats 31
  - Awakened: L10 + total stats 34 + **12 attended events**
- Awakened is the final tier. Perfect base attendance just qualifies. Titles can accelerate level and add stats, but cannot bypass the 12-event gate; one missed event leaves the member at Champion.
- All point and stat rules must be calculable from `point_awards`, `level_thresholds`, `stage_thresholds`, and the scoring constants. Do not introduce hidden adjustments.

### Creation flow

- Quick event: title and date are required. Time defaults to 18:00–21:00 local and can be edited later. Type is optional; no type means a General event with all-round stats.
- Full event form: type is optional with a **General · all-round stats** choice.
- A General event uses `{"mode":"all"}` and splits 10-point stat growth equally: 0.63 to each stat.

## 1. Migration A: Join, Participation, Roles

Create `supabase/migrations/20261202001200_participation_join.sql` after `20261202001100_standard_mode_default.sql`.

### Events with optional type

- `alter table public.events alter column event_type_id drop not null;`
- No backfill.
- Domain/API types allow `event_type_id: string | null`.
- Event lists must not drop typeless events.

### Roles and guest promotion

- `alter table public.profiles alter column role set default 'organizer';`
- Add `profiles.joined_as_guest boolean not null default false`.
- Backfill `joined_as_guest` when `auth.users.is_anonymous` is true or an `auth.identities` row with provider `anonymous` exists.
- Update `private.handle_new_user()`:
  - `role = 'member' when new.is_anonymous else 'organizer'`
  - `joined_as_guest = new.is_anonymous`
  - `organizer_email` is no longer required for role assignment.
- Update `public.ensure_profile()`:
  - New profile follows the same anonymous/non-anonymous rule.
  - Existing profile: if `role = 'member'`, `joined_as_guest = true`, and a permanent identity now exists, set `role = 'organizer'`.
- Add `private.has_permanent_identity(p_user_id uuid) returns boolean`:
  - true when `auth.users.email_confirmed_at is not null`, or
  - an `auth.identities` row has a non-anonymous OAuth provider.
- Update the `supabase/seed.sql` comment about `organizer_email`.

### Join RPC

`public.join_event(p_event_id uuid) returns jsonb`:

- Authenticated only.
- Reject missing, completed, or inactive-season events.
- Load the caller’s profile.
- If an attendance award already exists for this event/profile:
  - Return `already_joined = true`, `revoked`, `revoked_reason`, participant, and character.
  - Check before upserting the participant so a revoked join is not restored to `attended`.
  - Never revive a revoked award.
- Upsert `event_participants` with `rsvp_status = 'going'`, `attendance_status = 'attended'`.
- Ensure the character.
- Insert one base attendance award:
  - 10 points, `source = 'attendance'`
  - event stat profile or all-round when no type
  - dedupe key `event:{event_id}:profile:{profile_id}:source:attendance`
  - `awarded_by = auth.uid()`
  - `on conflict (dedupe_key) do nothing`
- If a concurrent insert conflicts, re-read the existing award and return `already_joined`.
- Recompute the character, run cosmetic auto titles, recompute again, and audit `join_event`.
- Return `{ already_joined, revoked, revoked_reason, points, level_up, award_id, participant, character }`.
- Grant execute to `authenticated` only.

### Public event preview

`public.public_event_preview(p_event_id uuid) returns jsonb`:

- Security definer, granted to `anon, authenticated`.
- Return only safe event fields: id/title/description/location/starts/ends/status, event type or null, season status, community identity, `going_count`, `joined_count`, `joinable`.
- For signed-in callers, include their `rsvp_status`, `attendance_status`, and attendance award summary `{ points, revoked_at, revoked_reason }`.
- Never return names, emails, or award ids.

## 2. Migration B: Title-Only Rebalance and Baseline 1

Create `supabase/migrations/20261202001300_title_only_rebalance.sql`.

### Baseline stats 1

- `characters.stat_totals` default becomes `{"str":1,"dex":1,"int":1,"cha":1}`.
- `characters.total_stat_points` default becomes 4.
- Update `private.recompute_character` to add a baseline of 1 to each stat instead of 5.
- After changing the baseline, recompute every **active** character from the ledger. Do not rewrite retired characters or retired snapshots.
- Update `src/lib/scoring.ts`: `DEFAULT_STAT_VALUE = 1`; `emptyStats()` returns 1s; tests update.

### Title schema and normalization

- Add `titles.stat_code public.stat_code` (nullable). This is the one stat the title boosts.
- Change the `titles.bonus_points` check to `between 0 and 3`.
- Add a check after normalization: auto titles must have 0 points and null `stat_code`; common/event titles must have 1–3 points and a non-null `stat_code`.
- Keep `titles.stat_mode`/`title_stat_mode` for compatibility but stop using it for new manual titles; new manual titles use `stat_mode = 'none'` and `stat_code`.
- Normalize existing titles:
  - volunteer → 2 points, CHA
  - judge → 3 points, INT
  - organizer → 3 points, INT
  - mvp → 2 points, CHA
  - existing custom event titles → clamp bonus to 1–3; `stat_code` = event type primary stat (fallback CHA)
  - auto titles → 0 points, null stat
- Do not rewrite historical `point_awards` rows. If the active pilot season contains old role/title awards, revoke them with an audit reason and re-award under the new model before the pilot, or reset seed data. Completed seasons and retired snapshots stay immutable.

### Title award rules

- Title award dedupe key becomes `event:{event_id}:profile:{profile_id}:title:{title_id}:source:title`, allowing multiple distinct titles for one event.
- Title award row stores:
  - `title_id`, `source = 'title'`, points 1–3
  - `stat_delta` for exactly one stat
  - `stat_profile = {"primary":"<stat>","secondary":null,"secondary_share":0}`
  - `conversion_rate = 0.25`
  - `awarded_by` = staff member
- Enforce server-side:
  - member has an active attendance award for the event
  - at most 2 active title awards per member per event
  - combined active title points per member per event ≤ 6
  - no self-assignment of a bonus title
- Once a title has been assigned, treat its points and stat as immutable. Create a new title instead of editing it, so historical award rows stay meaningful.
- Keep `event_participants.title_id` for compatibility but stop writing it. Read titles from `profile_titles` plus active title awards.

### RPCs

`public.assign_event_title(p_event_id uuid, p_profile_id uuid, p_title_id uuid) returns jsonb`:

- Staff only.
- Validate event, active season, active attendance award, title kind not auto, common title or matching event title, 1–3 points, stat code present.
- Enforce the 2-title/+6 cap.
- Upsert the title award and `profile_titles`; re-assigning an organizer-revoked title may restore it.
- Recompute the character and audit.
- Return updated character, participant, active titles, and `level_up`.

`public.award_attendance(p_event_id, p_profile_id, p_title_id default null, p_idempotency_key default null)`:

- Keep as the staff restore path for base participation only.
- Remove title assignment/deletion from it. If `p_title_id` is provided, raise `Use assign_event_title`.
- Restoring base points does not restore titles revoked with them; the organizer re-adds titles deliberately.

`public.create_event_title(p_event_id, p_name, p_bonus_points, p_stat_code)`:

- Bonus must be 1–3; stat code required.
- Create an event title with `stat_mode = 'none'`, `stat_code`, `is_cosmetic = false`.

`public.revoke_award`:

- Keep title removal behavior for a specific title award.
- Revoking the base attendance award still revokes all title awards for that event/character and removes the event’s `profile_titles`.

`public.mark_attendance`:

- Keep the RPC, but remove the no-show button from normal UI.

### Level and stage thresholds

- Replace level rows with:
  - (1,0), (2,10), (3,20), (4,35), (5,50), (6,65), (7,80), (8,95), (9,110), (10,120)
- Add `stage_thresholds.min_total_stat numeric(10,2)` and `stage_thresholds.min_events integer not null default 0`.
- Replace stage rows:
  - novice: L1
  - apprentice: L3
  - adept: L5 + total stats 16
  - veteran: L7 + total stats 24
  - champion: L9 + total stats 31
  - awakened: L10 + total stats 34 + 12 events
- Update `private.stage_for(p_level, p_stats, p_total_stat, p_attended_events)` to use the new columns.
- Update `private.recompute_character` to count active attendance awards as `attended_events`, pass it to `stage_for`, and use total stats including the 4-point baseline.
- Update `DEFAULT_LEVEL_THRESHOLDS` and any stage constants/tests in `src/lib/scoring.ts`.

### Traceability RPC

Add `public.character_progression(p_character_id uuid) returns jsonb`:

- Authenticated, readable for self or staff.
- Return:
  - character cache
  - base points, title points, total positive points
  - stat growth, baseline stats, displayed stat totals
  - attended events
  - level, next-level threshold
  - stage and its unmet requirements
  - scoring constants: base 10, title range 1–3, max 2 titles/+6 per event, conversion 0.25, baseline 1
- Use this RPC for the member progress panel and organizer verification instead of duplicating the math in multiple components.

## 3. Types and API Client

- `EventRow.event_type_id: string | null`
- `EventWithType.event_type: EventType | null`
- `EventDetail.event_type: EventType | null`
- Add `attendance_award: { points; revoked_at; revoked_reason } | null` to `EventDetail`.
- Add `TitleRow.stat_code: StatCode | null`.
- Add `JoinEventResult`, `CharacterProgression`, and `EventTitleAssignment` types.
- `profiles.joined_as_guest: boolean`.
- `createEvent`/`updateEvent` accept `eventTypeId: string | null`.
- `fetchEvents` must preserve typeless events.
- `fetchEventDetail` must not throw when type is missing, and loads the caller’s attendance award.
- `joinEvent(eventId)` calls `join_event`.
- `fetchPublicEvent(eventId)` + `usePublicEvent` calls `public_event_preview`.
- `assignEventTitle`, `createEventTitle`, `fetchCharacterProgression` wrappers.
- Title removal uses `revokeAward` on the title award id.
- Remove role bonus/role-profile constants from client scoring; keep event profile and single-stat title profiles.
- Add `TITLE_POINT_MIN = 1`, `TITLE_POINT_MAX = 3`, `TITLES_PER_EVENT_MAX = 2`, `TITLE_POINTS_PER_EVENT_MAX = 6`.
- Change `EVENT_POINT_CAP` to 16 and `TITLE_POINT_CAP` to 6; update `canCombineAward` and its tests.
- Add `canAddTitle(existingTitles, newTitle)` enforcing at most 2 titles and a combined +6 for the title UI.
- Replace `stageForLevel(level)` with a stage evaluator that accepts level, displayed stats, and attended events, or remove it if unused; update tests.
- Add a SQL helper `private.title_stat_profile(p_stat_code public.stat_code)` returning `{"primary":"<stat>","secondary":null,"secondary_share":0}`; do not use `resolve_stat_profile` for titles.

## 4. Public Event Landing and Sharing

Add `src/features/events/PublicEventPage.tsx` at `/e/:eventId` outside `AppLayout` / `RequireAuth`.

- Load `public_event_preview`.
- Show title, type or General, date range, location, description, base 10 points, going/joined counts, and stat copy in Adventure Mode.
- No session: name-only guest, Google, email.
- Signed in and not joined: one primary **Join event · +10 points** button.
- Signed in and joined: success panel with points and links to the event/leaderboard.
- Revoked award: show "An organizer removed your points for this event" and disable joining.
- Completed event or closed season: closed state, no joining.
- Guest path: add optional `onAuthenticated` to `GuestJoinForm` so the page can call `joinEvent` immediately.
- Google/email path: set post-auth redirect to `/e/:eventId?join=1`.
- Auto-join only after join initiation; guard with a ref; clear the marker and invalidate leaderboard/events/character data after success.

Add `src/features/events/EventShare.tsx`:

- `eventUrl(eventId)` = `${origin}/e/${eventId}`.
- QR dialog with copy-link, styled like `JoinQr`.
- Add **Share event** to event detail and organizer event rows.

## 5. Event Detail and List

`EventDetailPage`:

- Add **Join event · +10 points** when not joined and open.
- Call `joinEvent`, refresh data, toast points or already joined.
- Use `attendance_award` to distinguish not joined from revoked; show revoked state and disable join.
- Keep RSVP as secondary informational actions. Hide normal RSVP actions after joining; show Joined.
- Change copy from attendance to Join/Participation.
- Handle null type: General badge, no typed stat chips, all-round preview in Adventure Mode.
- Organizer roster: show going and joined counts.
- Show assigned titles in Adventure Mode; hide title names in Standard Mode while points still count.

`EventCard`:

- Badge Joined for attended; footer Join event · +10 points.
- Null type: General badge, all-round copy.
- Status mapping: attended → joined, registered → not joined.

`EventsPage`:

- Copy: RSVP is a headcount; joining awards points.

Sweep user-facing attendance wording in organizer pages, profile pages, leaderboard, join page, and auth guards.

## 6. Organizer Participants and Titles

Rename `AttendancePage` to `ParticipantsPage`, route `/organizer/participants/:eventId`.

- Header Participants, not Attendance roster.
- List joined members with join time, points, and active titles.
- No base award button.
- **Add title** dialog:
  - choose a common/event title or create a custom title
  - custom title: name, 1–3 points, one stat
  - show remaining title slots and remaining +6 budget
  - server enforces max 2 and +6
- **Remove title** revokes that title award.
- **Remove points** revokes base participation and its titles with a required reason.
- For revoked participation, show **Restore points** (base only; titles must be re-added).
- Remove no-show from normal UI.
- Title management is always visible in the organizer console, even in Standard Mode.
- Show going/joined counts for RSVP headcount.

## 7. Quick Event Creation

In `OrganizerEventsPage`:

- Add **Quick event** beside **New event**.
- Fields: Title (required), Date (required, default tomorrow).
- Copy: "Starts at 6:00 PM for 3 hours. Add a type or edit details later."
- Create with `eventTypeId: null`, selected date at 18:00–21:00 local.
- Full form: type optional with **General · all-round stats**.
- After creation, refresh and toast; Share is available immediately.

Update `SeasonPage`:

- Default a new season to 12 weeks, not 7 days.
- Change "Create pilot season" copy to reflect the 12-week target.
- Update `OrganizerEventsPage` copy from "2–3 events are enough" to the 12-week, roughly weekly cadence.

Update `supabase/seed.sql`:

- Seed season to 12 weeks.
- Seed common titles at 1–3 points with their stat codes.
- Update auto titles to 0 points/null stat.
- Update seed comments.

## 8. Role Default and Promotion

- Server changes in Migration A.
- Update `RequireOrganizer` copy: new non-anonymous accounts are organizers; guests can link email/Google to become organizers.
- Update `AuthProvider` so profile loading also re-runs when the session user’s `updated_at` or `is_anonymous` changes, so a linked guest sees the organizer role without a manual refresh.

## 9. Validation

Commands:
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- `supabase test db` when local Supabase is available.

SQL tests:
- Non-anonymous test users are organizers; explicitly set member test profiles to `member` before RLS checks.
- Anonymous guest gets `member` + `joined_as_guest = true`.
- Guest with a confirmed email/OAuth identity is promoted by `ensure_profile`.
- `join_event` awards 10, sets attended/going, is idempotent, does not revive revoked awards, rejects completed/closed events.
- `assign_event_title`:
  - accepts 1–3 point titles with a stat code
  - rejects a third title
  - rejects a combined bonus over +6
  - rejects self-assignment
  - requires active attendance
  - writes one stat delta at 25%
- Title removal and base revocation update points and stats correctly.
- Event with no titles still awards 10.
- Auto titles stay 0 points and add no stats.
- Baseline 1: active characters recompute from the ledger; retired snapshots do not change.
- Level curve: 12 base events → L10.
- Stages: 5 events → Adept, 8 → Veteran, 11 → Champion, 12 → Awakened.
- One missed event leaves the member at Champion.
- `character_progression` totals equal cached character points/stats and ledger sums.
- `public_event_preview` works for anon and exposes no names/emails.

Unit tests:
- `DEFAULT_STAT_VALUE = 1`, `emptyStats()` returns 1s.
- `DEFAULT_LEVEL_THRESHOLDS` matches the new curve.
- `computeStatDelta(10, general)` returns 0.63 per stat.
- `computeStatDelta(1/2/3, single-stat title)` returns 0.25/0.50/0.75.
- Title cap helpers enforce 2 titles and +6.

E2E/manual:
- Anonymous visitor opens `/e/:eventId`, joins by name, lands signed in with 10 points.
- Signed-in member joins once; refresh does not double-award.
- Organizer adds two titles (for example 3+2), third or over-cap is rejected.
- Member sees base + title breakdown and the chosen stat growth.
- Organizer using Standard Mode can still assign titles; member Standard Mode hides title names but points include them.
- Event QR encodes `/e/:eventId`.
- Quick event with title/date only appears and is shareable.
- New email/Google account sees Organizer; anonymous guest does not until linking.

Update scoring documentation:
- `README.md` scoring section
- `docs/ADVENTURE_PROGRESSION.md` points, stats, level, stage, and title sections

## 10. Risks and Notes

- Making all non-anonymous new users organizers is a temporary early-development posture. It is reversible in the profile default/trigger, but grants broad event/settings access.
- Immediate join points allow anyone with the link to earn points. Accepted for this flow; organizers can revoke with a reason. A check-in window can be layered on later.
- Members cannot undo their own join. Accidental joins and point removal are organizer corrections.
- The public preview exposes event details and counts only, never attendee names, emails, or award ids.
- Old title awards from before this change keep their recorded points/stat deltas. Reset seed data or revoke/re-award before the pilot to avoid mixed rules.
- Retired characters are immutable; baseline 1 applies to active characters only.
- Title stats are intentionally small under the 25% rule. If titles need more stat impact later, change the conversion rule rather than adding hidden bonuses.
- Internal `attendance_*` names remain to avoid a destructive rename. User-facing text must say Join/Participation.

## Out of Scope

- Diminishing returns, per-event-type stat caps, and event-type variety requirements.
- Achievement point bonuses; auto titles remain cosmetic only.
- Personal member QR codes, check-in windows, waitlists, plus-ones, reminders, feedback, tournaments.
- Event-specific short share codes; the event UUID is the stable link.
- Guest claim/merge beyond the existing email/Google linking flow.
