# In-App Notification Center

## Goal

Add a per-member notification center for Community Quest:

- New app version / release notes
- Tier-up (stage progression)
- Awarded titles and achievements
- Level-ups
- Timely reminders: upcoming RSVP'd events, newly published future events, season started/ended

Deliver a header bell with unread badge, a recent dropdown, and a full `/notifications` page. Notifications are per-profile rows with server-side read state so unread state follows the member across devices. Keep the existing tier-up/title celebration overlays as the celebratory moment; notifications are the persistent, reviewable record.

`docs/PRD.md` already specifies this surface (FEED-04, metrics/data model around line 511 and 800), so align with it rather than inventing a parallel concept.

## Decisions

- **Surface:** full notification center (bell + dropdown + page). Selected by the user.
- **Launch types:** release, tier-up, title, level-up, RSVP event reminder, new event published, season started, season ended. Selected by the user.
- **Persistence:** new `public.notifications` table. One row per profile/dedupe key with `read_at`. Server-side triggers and RPCs create rows; clients cannot insert/update directly.
- **Generation:** event-driven SQL triggers for achievements; an idempotent `sync_notifications()` RPC called on login/focus/poll for time-based notifications and the release notification. No cron job is required for launch.
- **Delivery:** in-app only, SWR polling plus the existing focus/visibility pattern. No Supabase Realtime channel, push, email, or organizer-authored announcements in this iteration.
- **Overlay interaction:** tier/title notifications are created unread, then marked read when the matching celebration overlay is shown. They remain in inbox history. The overlay stays the primary celebration.
- **New version source:** use `config.appVersion` (compiled from `package.json`) as the version key, not `LATEST_RELEASE_ID` (which is currently the `"unreleased"` group). Visiting `/whats-new` upserts and marks the current release notification read so the footer dot and bell clear together.
- **Read state:** individual read on click, explicit "Mark all as read", no implicit mark-all when opening the dropdown.
- **Preferences:** per-kind notification preferences are out of scope for launch (PRD P2).
- **Guest sessions:** anonymous sessions have profiles and receive notifications like any member.
- **Existing "What's new":** keep the existing localStorage seen marker and footer/dropdown dot. The bell is additive; release notifications are marked read when `/whats-new` opens.

## Data model

New migration: `supabase/migrations/20261210000000_notifications.sql`.

```sql
create type public.notification_kind as enum (
  'release', 'tier_up', 'title', 'level_up',
  'event_reminder', 'event_published',
  'season_started', 'season_ended'
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  season_id uuid references public.seasons (id) on delete cascade,
  dedupe_key text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (profile_id, dedupe_key)
);

create index notifications_profile_created_idx
  on public.notifications (profile_id, created_at desc);
create index notifications_profile_unread_idx
  on public.notifications (profile_id, created_at desc)
  where read_at is null;
create index notifications_profile_expires_idx
  on public.notifications (profile_id, expires_at)
  where expires_at is not null;
```

RLS and grants:

- Enable RLS.
- `revoke all on public.notifications from anon, authenticated;`
- `grant select on public.notifications to authenticated;`
- Policy `members read their own notifications`: `profile_id = auth.uid() or private.is_staff()`.
- No direct insert/update/delete grants. Writes happen through security-definer triggers/RPCs.

### Dedupe keys and payloads

Use stable dedupe keys so repeated syncs/triggers are idempotent:

| Kind | Dedupe key | Payload |
| --- | --- | --- |
| `release` | `release:<version>` | `{ version }` |
| `tier_up` | `tier:<progression_celebration.id>` | `{ celebration_id, from_stage, to_stage }` |
| `title` | `title:<profile_title.id>` | `{ profile_title_id, title_id, title_code, title_name, title_kind, event_id, event_title, points }` |
| `level_up` | `level:<character.id>:<level>` | `{ character_id, level }` |
| `event_reminder` | `event_reminder:<event.id>` | `{ event_id, event_title, starts_at, ends_at }` |
| `event_published` | `event_published:<event.id>` | `{ event_id, event_title, starts_at, ends_at }` |
| `season_started` | `season_started:<season.id>` | `{ season_id, season_label, season_name }` |
| `season_ended` | `season_ended:<season.id>` | `{ season_id, season_label, season_name, rank_final, points_final }` |

Payloads hold only data, never English copy. Localized title/body text is rendered client-side through i18n.

## Server-side generation

### Achievement triggers

Add security-definer trigger functions in `private`, each `revoke all ... from public, anon, authenticated`:

1. `private.notify_profile_title()` — `after insert on public.profile_titles`
   - Look up `titles` and optional `events.title`.
   - Insert a `title` notification with `created_at = new.awarded_at`.
   - Covers manual event titles and auto achievements.

2. `private.notify_progression_celebration()` — `after insert on public.progression_celebrations`
   - Insert a `tier_up` notification with `created_at = new.created_at`.

3. `private.notify_character_level_up()` — `after update of level on public.characters`
   - Only insert when `new.level > old.level`.
   - Dedupe key includes the level, so recompute or revoke/re-award does not replay the same level.

4. `private.remove_profile_title_notification()` — `after delete on public.profile_titles`
   - Delete the matching `title:<old.id>` notification.
   - Required because `revoke_award` and `undo_event_join` delete profile title rows; the inbox must not keep saying a removed title was earned.

### `public.sync_notifications(p_release_version text default null)`

Security-definer RPC, executable by `authenticated` only. Raises when `auth.uid()` is null. Returns `0` (the client does not depend on a count). Steps:

1. Confirm the caller's profile exists; otherwise return 0.
2. **Release:** if a trimmed version is supplied (truncate to 40 chars), insert `release` with `on conflict (profile_id, dedupe_key) do nothing`.
3. **Season started:** latest active season; if `starts_at > now() - interval '7 days'`, insert `season_started`, `expires_at = starts_at + interval '14 days'`.
4. **Season ended:** latest completed season; if `ends_at > now() - interval '14 days'` and the caller has a character in it, look up `rank_final`/`points_final` and insert `season_ended`, expiring 14 days after the season end.
5. **New event published:** up to 3 future published events in the active season created in the last 14 days that the caller has no participation row for. Insert `event_published`, `expires_at = created_at + interval '30 days'`.
6. **Event reminders:** events the caller RSVP'd `going`, still `attendance_status = 'registered'`, published, starting within the next 24 hours. Insert `event_reminder`, `expires_at = ends_at + interval '1 day'`.
7. **Cleanup for the caller:** delete notifications where `expires_at < now() - interval '30 days'` or `read_at < now() - interval '180 days'`. Indexed by profile, so this stays cheap.

All inserts use `on conflict (profile_id, dedupe_key) do nothing`.

`public.acknowledge_release_notification(p_release_version text)`:

- Auth-required.
- Upsert `release:<version>` with `read_at = now()` on conflict, so it works whether or not `sync_notifications` already created the row.
- Used by `WhatsNewPage`; prevents the race where the user opens `/whats-new` before the watcher creates the release row.

### Read RPCs

- `public.notifications_feed(p_limit int default 50, p_offset int default 0, p_unread_only boolean default false)`
  - Auth-required, security definer.
  - Clamps limit to 1..100.
  - Returns table columns `id, kind, season_id, dedupe_key, payload, read_at, created_at, expires_at, unread_count, total_count`.
  - Filters `profile_id = auth.uid()` and `(expires_at is null or expires_at > now())`.
  - Orders `created_at desc, id desc`; applies offset/limit.
  - `unread_count` counts all unexpired unread rows; `total_count` counts the filtered list.
- `public.mark_notifications_read(p_ids uuid[])` — updates only the caller's unread rows, returns row count.
- `public.mark_all_notifications_read()` — marks all unexpired unread rows for the caller, returns row count.

Grant execute to `authenticated`; revoke from `anon`/`public`.

### Existing acknowledgement functions

Redefine `public.acknowledge_profile_titles(uuid[])` and `public.acknowledge_progression_celebrations(uuid[])` (latest definitions are in `20261205131000_title_celebrations.sql` and `20261209000000_progression_celebrations.sql`) to also set `read_at = now()` on the matching `title:<id>` / `tier:<id>` notifications for `auth.uid()` while keeping their existing return value and ownership checks.

### Backfill

In the migration, insert notifications for existing **pending** celebrations only:

- `profile_titles` where `celebrated_at is null`
- `progression_celebrations` where `celebrated_at is null`

Do not backfill historical, already-celebrated achievements; avoid a flood. These pending rows will be shown as overlays on next load, which then mark the notifications read.

## Client architecture

New feature folder `src/features/notifications/`:

- `NotificationBell.tsx` — header bell + unread badge + Radix dropdown.
- `NotificationsPage.tsx` — full page with All/Unread filter, mark-all, load more, empty/error states.
- `NotificationItem.tsx` — shared row for dropdown and page; icon, title, body, relative time, unread dot, link.
- `notificationPresentation.ts` — kind metadata (icon, tone), payload parsing, `href`, localized title/body builder, relative time.
- `notificationPresentation.test.ts` — pure helpers.
- `NotificationsPage.test.tsx` / `NotificationItem.test.tsx` — UI behavior with mocked API/SWR.
- `NotificationWatcher.tsx` — calls `sync_notifications` on profile load, focus, visibility, and every 60s.

### Types (`src/types/db.ts`)

Add:

```ts
export type NotificationKind =
  | "release" | "tier_up" | "title" | "level_up"
  | "event_reminder" | "event_published"
  | "season_started" | "season_ended";

export interface AppNotification {
  id: string;
  profile_id: string;
  kind: NotificationKind;
  season_id: string | null;
  dedupe_key: string;
  payload: Json;
  read_at: string | null;
  created_at: string;
  expires_at: string | null;
}

export interface NotificationFeedRow extends AppNotification {
  unread_count: number;
  total_count: number;
}
```

Add `notifications: Table<AppNotification>` and `notification_kind` to `Database`, plus function signatures for `sync_notifications`, `acknowledge_release_notification`, `notifications_feed`, `mark_notifications_read`, `mark_all_notifications_read`.

### API (`src/lib/api.ts`)

Add SWR keys:

```ts
notifications: (unreadOnly = false, limit = 50, offset = 0) =>
  `notifications:${unreadOnly ? "unread" : "all"}:${limit}:${offset}`,
```

Add:

- `fetchNotifications({ unreadOnly, limit, offset })` → `{ rows, unreadCount, total }`; guard `isSupabaseConfigured`; parse `NotificationFeedRow[]`.
- `useNotifications(params)` with `liveSwrOptions`.
- `syncNotifications(version)`; guard `isSupabaseConfigured`; no throw in watchers (catch there).
- `acknowledgeReleaseNotification(version)`; guard `isSupabaseConfigured`; use `supabase.auth.getSession()` and return 0 when signed out so `WhatsNewPage` tests stay network-free.
- `markNotificationsRead(ids)`, `markAllNotificationsRead()`.
- `invalidateNotifications()` mutating keys starting with `notifications:`.

### Watcher

`NotificationWatcher` uses `profile?.id` (not just `session`) so it runs only after `ensureProfile` has created the profile. On user change/sign-out, clear notification SWR caches. On active user:

```ts
syncNotifications(config.appVersion)
  .then(invalidateNotifications)
  .catch(() => undefined)
```

Run on mount, every 60s, on window focus, and when the page becomes visible. Mount it in `src/app/providers.tsx` beside `TitleAchievementWatcher` and `ProgressionCelebrationWatcher`.

### Header and route

- `src/app/layouts/AppLayout.tsx`: render `{session && <NotificationBell />}` in the header actions before `ThemeToggle`. Keep the existing user menu and "What's new" dot.
- `src/app/App.tsx`: lazy-load `NotificationsPage` and add `/notifications` inside `AppLayout` wrapped in `RequireAuth`.

### Presentation behavior

- Release → `/whats-new`
- Title / tier / level / season ended → `/me`
- Event reminder / new event → `/events/:id` (fallback `/events`)
- Season started → `/events`
- Clicking an unread notification marks it read (fire-and-forget) and navigates immediately.
- Dropdown shows latest 5, a "Mark all as read" action, and a "View all notifications" link.
- Page shows latest 50 by default with a "Load more" action when `rows.length < total`; All/Unread filter.
- Badge shows `99+` above 99 and includes an accessible unread label.
- Use existing UI primitives: `DropdownMenu`, `Badge`, `Button`, `Card`, `Tabs`/segmented buttons, `States` empty/error components, `format.relativeTime`, `stageName`, `localizedTitleName`, `formatOrdinal`.

### Existing celebration integration

- The ack RPC changes cover server read state.
- In `AchievementCelebration.tsx`, after `acknowledgeProfileTitles` / `acknowledgeProgressionCelebrations`, call `invalidateNotifications()` so the bell badge clears promptly.
- In `WhatsNewPage.tsx`, after `markSeen(LATEST_RELEASE_ID)`, call `acknowledgeReleaseNotification(config.appVersion)` and invalidate notifications. Keep the existing test behavior by making the API call a no-op without a session.

## i18n

Add a `notifications` namespace to both `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts`. The key-shape test (`src/i18n/index.test.ts`) requires identical keys.

Required UI keys:

- `title`, `open`, `unreadCount`, `markAllRead`, `markAllReadSuccess`, `viewAll`, `empty`, `emptyUnread`, `emptyDescription`, `loading`, `error`, `retry`, `all`, `unread`, `read`, `loadMore`, `newBadge`.

Kind keys:

- `kinds.release.title/body`
- `kinds.tierUp.title/body`
- `kinds.title.title`, `kinds.title.achievementTitle`, `kinds.title.body`, `kinds.title.bodyWithEvent`, `kinds.title.achievementBody`
- `kinds.levelUp.title/body`
- `kinds.eventReminder.title/body`
- `kinds.eventPublished.title/body`
- `kinds.seasonStarted.title/body`
- `kinds.seasonEnded.title/body`, `kinds.seasonEnded.bodyRank`

Use interpolation for version, stage, title, event, points, level, season, rank, and relative time. Do not store localized strings in the database.

## Suggested future notification types

Keep these in mind when extending the enum/presentation, but do not implement now:

- Leaderboard rank milestones (entered top 3, moved up 5+ places)
- Event results published
- Event schedule changed or cancelled
- Event capacity/waitlist promotion
- Feedback resolved (links to the feedback detail)
- Organizer-authored targeted/pinned announcements
- Season ending soon (7 days / 1 day)
- "One event away from Adept/Champion/Awakened" progress nudges
- Dispute outcome
- Guest account claim / permanent identity reminder
- Staff-only admin feedback queue notifications
- Email digest, push notifications, Discord/Slack delivery
- Per-kind notification preferences

## Task list

1. Add migration `20261210000000_notifications.sql`: enum, table, indexes, RLS, triggers, trigger functions, delete trigger, `sync_notifications`, `acknowledge_release_notification`, feed/read RPCs, redefined acknowledgement functions, pending backfill.
2. Update `src/types/db.ts` with notification types/table/enum/function signatures.
3. Add API helpers/hooks and SWR keys in `src/lib/api.ts`.
4. Add `notificationPresentation.ts` with payload parsing, kind metadata, href, and localized content.
5. Add `NotificationItem`, `NotificationBell`, `NotificationsPage`.
6. Add `NotificationWatcher`; mount it in `src/app/providers.tsx`.
7. Add `/notifications` route and render the bell in `AppLayout`.
8. Integrate acknowledgement invalidation in `AchievementCelebration.tsx`; integrate release acknowledgement in `WhatsNewPage.tsx`.
9. Add `notifications` i18n keys in English and Simplified Chinese.
10. Add DB tests: new `supabase/tests/notifications.test.sql`; update `supabase/tests/rls.test.sql` (`select plan(N)` must match new assertion count).
11. Add frontend tests for presentation, item, page, and release acknowledgement.
12. Update `README.md` route table with `/notifications`.
13. Update `CHANGELOG.md` under `## [Unreleased]` (`### Added`) and add a member-facing `src/content/releaseNotes.ts` entry. Do not add changelog entries for docs-only work.
14. Run validation below.

## Validation

Automated:

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run db:test` after applying the migration locally (`supabase db reset` is local-only and destructive; do not run it against a hosted project)

DB test coverage:

- notifications RLS enabled; `authenticated` cannot insert/update/delete directly; `anon` cannot execute sync/feed/read RPCs; `authenticated` can execute them.
- One member cannot read or mark another member's notifications.
- `sync_notifications` creates release, season, published-event, and reminder rows once; repeat calls are no-ops.
- Title insert creates a `title` notification; title delete removes it.
- Stage-up creates a `tier_up` notification.
- Level increase creates a `level_up` notification; level decrease does not.
- `acknowledge_profile_titles` / `acknowledge_progression_celebrations` mark the matching notifications read.
- `acknowledge_release_notification` creates/marks the release row read.

Manual QA:

- Sign in: bell appears with unread badge; signed-out users see no bell and the existing footer What's New link still works.
- Dropdown shows recent notifications; mark-all clears the badge; `/notifications` shows All/Unread and load-more.
- Visit `/whats-new`: release notification clears.
- Join an event / receive a title / reach a stage: overlay plays, notification exists in history, badge does not nag afterward.
- RSVP to an event within 24 hours: reminder appears after sync.
- Organizer publishes a future event: new-event notification appears and links to the event.
- Season rollover shows started/ended notifications; expired reminders disappear.
- Language switch changes all notification copy; no raw keys.
- Guest/anonymous session receives notifications.
- User A cannot see User B's notifications (RLS).

## Rollout and risks

- Apply the DB migration before deploying the frontend so the RPCs exist. The frontend watcher catches sync errors, so an early deploy degrades to an empty bell rather than breaking the app.
- No new environment variables or dependencies. Reuse Radix DropdownMenu, SWR, date-fns, lucide-react, and existing UI primitives.
- Event-published volume is bounded to 3 recent events per sync and 14-day creation window; adjust the SQL constants if noisy.
- Duplicate What's New indicators are mitigated by marking the release notification read when `/whats-new` opens.
- Trigger overhead is small and only on achievement inserts/updates; dedupe keys prevent replay.
- Per-user cleanup in `sync_notifications` plus expiry filtering keeps the table bounded without a cron job.
- No notification preferences, organizer announcements, push, or email in this iteration; the enum/table can grow later without a redesign.
