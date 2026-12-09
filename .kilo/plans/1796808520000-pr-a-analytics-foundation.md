# PR A — First-Party Pilot Analytics + Admin Insights

## Goal

Add a first-party analytics foundation that measures the pilot's core question — whether character progression brings members back — without duplicating facts the scoring ledger already owns. Ship an admin-only insights page that answers participation, retention, mode adoption, event funnels, sharing, notifications, progression, and feature usage.

PR B (leaderboard quick wins) is explicitly out of scope.

## Decisions

- **Backend:** first-party Supabase `analytics_events`, validated RPC inserts, admin aggregate RPC. No PostHog or other vendor.
- **Why not PostHog:** the decisive pilot metrics (joins, RSVPs, titles, level-ups, stage-ups) are ledger-derived; PostHog would require re-emitting or warehouse-syncing those facts, add a second data model, and introduce autocapture/session-replay PII risk. Revisit only if generic clickstream, session replay, or experiments become requirements; add it then as a separate, manually instrumented layer, not a replacement.
- **Actors:** authenticated members and anonymous Supabase guests. Signed-out public visitors are not tracked in PR A.
- **Access:** admin-only dashboard at `/organizer/admin/insights` behind `RequireAdmin`. No organizer-wide or per-organizer scoping yet.
- **Emitters:** client events for views/intent; one server event (`adventure_mode_toggled`) because mode history is overwritten. Joins, RSVPs, titles, level-ups, and stage-ups are derived from existing tables/notifications, not duplicated.
- **Payload:** core columns plus a size-limited `properties jsonb`, validated against a per-event allowlist.
- **Retention/privacy:** raw events kept 365 days via `pg_cron`; no email, display name, IP, user agent, search text, feedback text, or free-form strings. Dashboard exposes aggregates only.
- **Scorecard scope:** pilot scorecard + funnels, including staff accounts with a visible note. Current/latest season only; no season selector.
- **PR B metrics:** reserve `leaderboard_searched` and `leaderboard_help_opened` in the catalog, but do not emit them or show dashboard rows until PR B.

## Architecture

```mermaid
flowchart LR
  UI[Member/guest action] --> Track["track() in src/lib/analytics.ts"]
  Track --> RPC["public.track_event"]
  RPC --> Validate["private.insert_analytics_event"]
  Validate --> Events[("analytics_events")]
  Mode["public.set_adventure_mode"] --> ServerHelper["private.track_analytics_event"]
  ServerHelper --> Events
  Ledger[("point_awards / event_participants / profiles / notifications / progression_celebrations")] --> Insights["public.admin_pilot_insights"]
  Events --> Insights
  Insights --> Page["/organizer/admin/insights"]
```

## Data model

Migration: `supabase/migrations/20261211000000_analytics_events.sql` (after the latest existing migration, `20261210000200_service_role_read_grants.sql`).

### `public.analytics_events`

```sql
create table public.analytics_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  profile_id uuid references public.profiles(id) on delete cascade,
  session_id uuid,
  event_name text not null,
  season_id uuid references public.seasons(id) on delete set null,
  event_id uuid references public.events(id) on delete set null,
  app_version text,
  source text not null check (source in ('client', 'server')),
  properties jsonb not null default '{}'::jsonb
);
```

Indexes:

- `(profile_id, occurred_at)`
- `(season_id, occurred_at)`
- `(event_name, occurred_at)`
- `(event_id)` where `event_id is not null`
- `using brin (occurred_at)` for the retention range delete. Because `occurred_at` is never the leading column in the composite indexes, without this the daily delete would sequential-scan the table. BRIN is cheap and effective here because inserts are time-ordered (append-only).

Rules:

- RLS enabled; no policies.
- `revoke all` from `anon` and `authenticated`; only security-definer functions read/write.
- `session_id` is nullable for server events.
- `event_id` may be null for community-level shares and feature views.
- `app_version` is trimmed to 40 characters; add `check (app_version is null or char_length(app_version) <= 40)`.
- Profile deletion cascades; season/event deletion keeps the event row with null references.
- Optionally `grant select` to `service_role` for operator queries only; no grant to `anon`/`authenticated`.

### `private.analytics_event_catalog`

```sql
create table private.analytics_event_catalog (
  event_name text primary key,
  source text not null check (source in ('client', 'server')),
  allowed_properties text[] not null default '{}',
  description text not null
);
```

Seed the catalog below. Revoke all access from `public`, `anon`, and `authenticated`.

### Validation and write helpers

`private.insert_analytics_event(...)`:

- Requires an existing `profile_id`.
- Rejects unknown `event_name`.
- Rejects a `source` that does not match the catalog entry.
- Requires `properties` to be a JSON object.
- Rejects any property key not in `allowed_properties`.
- Rejects nested objects/arrays; values must be string, number, or boolean.
- Rejects strings longer than 80 characters and payloads larger than 1024 bytes.
- If `event_id` is provided, verifies it exists and uses its `season_id`; otherwise uses the requested `season_id` when provided, then falls back to the current season from `community_settings.current_season_id` or the active season.
- Trims `app_version` to 40 characters.
- Inserts with the caller-supplied `source`.
- Revoke all grants from `public`, `anon`, and `authenticated`; callable only from definer helpers.

`private.track_analytics_event(...)`:

- Wraps `insert_analytics_event` in `begin ... exception when others then null; end` for server callers.
- Used only by `set_adventure_mode` in PR A.
- Revoke all grants from `public`, `anon`, and `authenticated`.

`public.track_event(p_event_name text, p_session_id uuid, p_event_id uuid, p_season_id uuid, p_app_version text, p_properties jsonb default '{}')`:

- Returns early if `auth.uid()` is null or the profile does not exist.
- Applies a simple rate limit of at most 120 inserts per profile per minute, counted on the `(profile_id, occurred_at)` index. Over the limit, return silently (no-op) so tracking never surfaces an error to the client.
- Calls `insert_analytics_event` with `source = 'client'`.
- If `p_session_id` is null, generates one with `gen_random_uuid()`.
- `security definer`, `set search_path = public, private`.
- `revoke all` from `public` and `anon`; `grant execute` to `authenticated`.

### Mode toggle event

Replace `public.set_adventure_mode(p_enabled boolean)` with the current behavior plus:

- Read the previous `adventure_mode` before updating.
- Resolve the current season from `community_settings.current_season_id` or the active season.
- Only when the new value differs from the previous value, call `private.track_analytics_event` with:
  - `event_name = 'adventure_mode_toggled'`
  - `season_id = <current season>`
  - `properties = { "enabled": <new>, "previous_enabled": <old> }`
  - `source = 'server'`
- Preserve the existing `coalesce(p_enabled, false)` fallback and auth requirement.

### Retention job

Add a daily `pg_cron` job:

```sql
select cron.schedule(
  'analytics-retention',
  '15 3 * * *',
  'delete from public.analytics_events where occurred_at < now() - interval ''365 days'';'
);
```

The `occurred_at` BRIN index turns this into an index-assisted range scan instead of a daily full-table scan. Batch the delete only if the table ever reaches millions of rows.

## Event catalog

Emitted in PR A:

| Event | Source | Emitted from | Properties |
| --- | --- | --- | --- |
| `app_opened` | client | `AppLayout` | `mode`, `language` |
| `leaderboard_viewed` | client | `LeaderboardPage` | `mode` |
| `event_viewed` | client | `EventDetailPage`, `PublicEventPage` when a session exists | `surface`, `status`; `event_id` core |
| `share_started` | client | `ShareLinkButton` call sites | `target`, `channel` |
| `notification_opened` | client | `NotificationItem` | `kind` |
| `whats_new_viewed` | client | `WhatsNewPage` | `version` |
| `retired_character_viewed` | client | `ProfilePage`, `MePage` | `surface`; `season_id` core |
| `adventure_mode_toggled` | server | `set_adventure_mode` | `enabled`, `previous_enabled` |

Reserved for PR B; catalog entries only, no emit, no dashboard row:

| Event | Source | Properties |
| --- | --- | --- |
| `leaderboard_searched` | client | `query_length`, `result_count`, `mode` |
| `leaderboard_help_opened` | client | `topic`, `mode` |

Allowed property values:

- `mode`: `standard`, `adventure`
- `language`: `en`, `zh-CN`
- `surface`: `member_event`, `public_event`, `own_profile`, `other_profile`, `leaderboard`, `notifications`
- `status`: `published`, `completed`
- `target`: `event`, `community_join`, `feedback`, `other`
- `channel`: `native`, `copy`, `whatsapp`, `telegram`, `email`
- `kind`: the existing notification kind values
- `topic`: `points`, `ranks`
- `enabled` / `previous_enabled`: boolean
- `version`: string
- `query_length` / `result_count`: integer

Do not add events for joins, RSVPs, titles, level-ups, or stage-ups. Derive them from the ledger.

## Metrics and dashboard

`public.admin_pilot_insights(p_season_id uuid default null)`:

- `security definer`, `stable`, `set search_path = public, private`.
- Requires `private.is_admin()`; `revoke all` from `public` and `anon`, `grant execute` to `authenticated` (the inner check denies non-admins).
- Resolves the requested season, else `community_settings.current_season_id`, else the active season, else the most recent season by `starts_at desc`.
- Uses `community_settings.time_zone` for weekly buckets, with ISO weeks starting Monday (`date_trunc('week', occurred_at at time zone tz)`).
- Returns a single `jsonb` object; when no season exists, returns `season: null` with zeroed metrics instead of raising.

Suggested shape:

```ts
export interface PilotInsights {
  generated_at: string;
  season: { id: string; label: string; name: string; status: string; starts_at: string; ends_at: string } | null;
  totals: {
    profiles: number;
    participants: number;
    participation_rate: number;
    joins: number;
    events: number;
    completed_events: number;
    points: number;
  };
  weekly: Array<{ week_start: string; active_members: number; joined_members: number; app_opens: number }>;
  retention: {
    d7: { eligible: number; returned: number; rate: number };
    d14: { eligible: number; returned: number; rate: number };
    cohorts: Array<{ cohort_week: string; cohort_size: number; week_1: number; week_2: number; week_4: number }>;
  };
  modes: {
    standard: number;
    adventure: number;
    toggled_to_adventure: number;
    toggled_to_standard: number;
  };
  event_funnel: { viewed: number; rsvp: number; joined: number; completed_events: number };
  event_rows: Array<{
    event_id: string;
    title: string;
    starts_at: string;
    status: string;
    viewed: number;
    rsvp: number;
    joined: number;
  }>;
  shares: Array<{ channel: string; count: number }>;
  notifications: {
    delivered: number;
    read: number;
    clicked: number;
    by_kind: Array<{ kind: string; delivered: number; read: number; clicked: number }>;
  };
  progression: {
    titles_awarded: number;
    titles_read: number;
    level_ups: number;
    stage_ups: number;
    celebrations_acknowledged: number;
  };
  features: {
    leaderboard_views: number;
    whats_new_views: number;
    whats_new_viewers: number;
    retired_card_views: number;
  };
}
```

Definitions:

- **Active:** any `analytics_events` row, non-revoked attendance `point_awards` row, or notification `read_at` in the period.
- **Weekly active:** distinct `profile_id` with activity in the community-timezone ISO week (Monday start).
- **Latest weekly active:** the most recent complete ISO week in the season; if no week is complete yet, the current week-to-date, labelled as such.
- **Joined members (weekly):** distinct `profile_id` with at least one non-revoked attendance `point_awards` row in that community-timezone ISO week (event joins, not new signups).
- **Participation:** profiles with at least one non-revoked attendance award divided by profiles created before `least(now(), season.ends_at)`; staff included (see Staff).
- **Join total (`totals.joins`):** count of non-revoked attendance `point_awards` rows in the season; `participants` is the distinct-profile count.
- **D7 return (week-1 retention):** among profiles first active at least 14 days ago (so the full days 7–13 window is observable), the share with any activity on days 7–13 after that first activity. Example: first activity Jan 1 → window Jan 8–14 → included in the denominator from Jan 15.
- **D14 return (week-2 retention):** same, on days 14–20 after first activity; require first active at least 21 days ago so the window is complete (Jan 15–21 in the example, eligible from Jan 22).
- **First active:** `profiles.created_at`, or the earliest tracked activity if earlier. "Activity" uses the Active definition above.
- **Cohort retention:** cohort by the ISO week of `profiles.created_at`; `week_1`, `week_2`, `week_4` mean activity in the 7-day windows starting 7, 14, and 28 days after that profile's `created_at`. Include a cohort row only once every member's window is complete.
- **Mode split:** current `profiles.adventure_mode`; label as current mode, not historical. Toggles come from `adventure_mode_toggled`.
- **Event funnel:** distinct profiles per event: `event_viewed` (client), RSVP `event_participants.rsvp_status = 'going'`, join `point_awards` with `source = 'attendance'` and `revoked_at is null`, completed `events.status = 'completed'`. Season-level funnel numbers are distinct profiles across the season; `event_rows` are distinct per event.
- **Notifications:** delivered/read from `notifications` created during the season window; clicked from `notification_opened` grouped by `properties->>'kind'`.
- **Progression:** `profile_titles`, `notifications` kinds `title`/`level_up`, `progression_celebrations` and `celebrated_at`.
- **Feature usage:** distinct profiles and total events for `leaderboard_viewed` (season-filtered), `whats_new_viewed` (date-window, global), and `retired_character_viewed` (date-window, all seasons, because retired cards belong to past seasons).
- **Staff:** include all profiles; show a note that organizer/admin accounts are included.

## Frontend

### Analytics client

Create `src/lib/analytics.ts`:

- `ANALYTICS_SESSION_KEY = "community-quest-analytics-session"`.
- `getAnalyticsSessionId()`: read/write `sessionStorage`; fall back to a module-level UUID.
- Typed payload map:

```ts
type AnalyticsPayloads = {
  app_opened: { mode: "standard" | "adventure"; language: string };
  leaderboard_viewed: { mode: "standard" | "adventure" };
  event_viewed: { surface: "member_event" | "public_event"; status: "published" | "completed" };
  share_started: { target: "event" | "community_join" | "feedback" | "other"; channel: "native" | "copy" | "whatsapp" | "telegram" | "email" };
  notification_opened: { kind: NotificationKind };
  whats_new_viewed: { version: string };
  retired_character_viewed: { surface: "own_profile" | "other_profile" };
  adventure_mode_toggled: { enabled: boolean; previous_enabled: boolean };
  leaderboard_searched: { query_length: number; result_count: number; mode: "standard" | "adventure" };
  leaderboard_help_opened: { topic: "points" | "ranks"; mode: "standard" | "adventure" };
};
```

- `track(name, properties, options?)`: no-op when Supabase is unconfigured; sends `session_id`, optional `event_id`, optional `season_id`, and `config.appVersion`; catches and ignores errors.
- `trackOnce(key, name, properties, options?)`: module-level `Set` guard plus optional `sessionStorage` key for per-session events. Use for `app_opened` and `leaderboard_viewed` (key includes the mode).
- `usePageView(name, properties, options?)`: `useEffect` + `useRef` guard so React StrictMode does not double-count. Re-run when `options.key` changes; pass the record id (event id, character id) as the key so route-param changes re-emit.
- Pass the retired character's season id through `options.seasonId` for `retired_character_viewed`, because the current season may already be the next one.
- Do not add a vendor SDK or global autocapture.

### Instrumentation points

- `src/app/layouts/AppLayout.tsx`: `app_opened` once per session when a session and profile exist; include current mode and language.
- `src/features/leaderboard/LeaderboardPage.tsx`: `leaderboard_viewed` once per mode per session via `trackOnce("leaderboard_viewed:" + mode, ...)` with mode.
- `src/features/events/EventDetailPage.tsx`: `event_viewed` with `surface: "member_event"` and event status; key the page view on the event id.
- `src/features/events/PublicEventPage.tsx`: `event_viewed` with `surface: "public_event"` only when `session` exists; key on the event id.
- `src/components/ShareLinkButton.tsx`: add optional `analyticsTarget` prop; track `share_started` before native share, and on each fallback menu selection with `native`/`copy`/`whatsapp`/`telegram`/`email`.
- `src/features/events/EventShare.tsx`, `src/features/join/JoinQr.tsx`, `src/features/feedback/AdminFeedbackPage.tsx`: pass the appropriate target.
- `src/features/notifications/NotificationItem.tsx`: track `notification_opened` with `notification.kind` in the link `onClick`, covering both the bell and the notifications page.
- `src/features/whatsNew/WhatsNewPage.tsx`: `whats_new_viewed` with `config.appVersion`.
- `src/features/profile/ProfilePage.tsx` and `MePage.tsx`: track `retired_character_viewed` once per retired character, keyed on the character id, with own/other surface.
- Do not instrument search/help yet.

### Insights page

- New `src/features/admin/PilotInsightsPage.tsx`.
- Add a lazy route in `src/app/App.tsx` under `/organizer/admin/insights` with `RequireAdmin`.
- Add `{ to: "/organizer/admin/insights", labelKey: "organizer.insights", icon: BarChart3, adminOnly: true }` to `src/features/organizer/OrganizerLayout.tsx` and extend its `labelKey` union.
- Add `swrKeys.pilotInsights(seasonId)`, `fetchPilotInsights`, and `usePilotInsights` in `src/lib/api.ts`; refresh every 60s or on focus.
- Add `PilotInsights` types to `src/types/domain.ts` and the RPC/table types to `src/types/db.ts`.
- Use `useCurrentSeason` + `useSeasons` and select `currentSeason ?? seasons?.[0] ?? null`, matching the leaderboard.
- Sections:
  1. Header with season label/dates, season status badge, and refresh action.
  2. Scorecard cards: members, participants, participation rate, latest weekly active, D7 return, D14 return.
  3. Mode split card with counts and bars; note current-mode classification.
  4. Weekly activity table/bars for the season.
  5. Retention cohort table.
  6. Event funnel table with viewed, RSVP, joined, and status per event.
  7. Notification engagement card: delivered, read rate, clicked, top kinds.
  8. Progression card: titles awarded/read, level-ups, stage-ups, celebrations acknowledged.
  9. Feature usage card: leaderboard views, What's New views/viewers, retired card views.
  10. Privacy note: aggregates only, staff included, 365-day raw retention.
- Use existing `PageHeader`, `Card`, `Badge`, `EmptyState`, `ErrorState`, `LoadingBlock`, and `formatDate`. Use CSS bars/tables; no chart library.
- Add i18n keys in `en.ts` and `zh-CN.ts`: `organizer.insights` plus an `insights.*` namespace for the labels above, empty/no-season text, privacy note, and staff note.

## Tasks

1. Add the analytics migration: event table, catalog, helpers, public RPC, admin RPC, mode-toggle event, retention cron, composite indexes plus the `occurred_at` BRIN index, RLS/grants.
2. Add SQL tests in `supabase/tests/analytics_events.test.sql` for:
   - member and guest inserts
   - signed-out/anon denial
   - direct select denial
   - unknown event rejection
   - disallowed/nested/oversized property rejection
   - event-id season derivation
   - rate limit behavior
   - catalog contains exactly the expected emitted + reserved event names
   - non-admin denial and admin success for `admin_pilot_insights`
   - seeded metrics for participation, weekly activity, retention, funnel, notifications, and mode toggles
   - `set_adventure_mode` writes exactly one toggle event
   - profile deletion cascades the member's analytics rows
3. Add `src/lib/analytics.ts` and `src/lib/analytics.test.ts` for session id persistence, typed tracking, no-op when unconfigured, error swallowing, `trackOnce`, StrictMode-safe page views, `leaderboard_viewed` deduped per mode per session, and the TS payload map matching the expected event-name list.
4. Add the instrumentation points listed above.
5. Add `PilotInsights` types, `swrKeys.pilotInsights`, `fetchPilotInsights`, and `usePilotInsights`.
6. Build `PilotInsightsPage`, route, nav item, and i18n keys; add a component test with mocked hooks for loading, error, empty, and populated states.
7. Update `README.md` with the new route and a short first-party analytics/event-catalog note.
8. Update `AGENTS.md` with analytics rules: add new events to both the SQL catalog and TS payload map, no PII/free text, prefer ledger-derived facts over duplicate events.
9. Add a `CHANGELOG.md` `[Unreleased] ### Added` entry for the admin pilot insights page and analytics foundation. No member-facing release note is required because the feature is admin-only.

## Validation

```bash
npm run db:test
npm run typecheck
npm run lint
npm test
npm run build
```

Manual checks:

- Member and guest calls to `track_event` insert with the correct `profile_id`, `season_id`, and `source`.
- Signed-out calls are denied; authenticated direct selects from `analytics_events` are denied.
- Unknown events, disallowed keys, nested objects, and oversized payloads are rejected.
- Toggling Adventure Mode from `src/features/profile/AdventureToggle.tsx` writes one `adventure_mode_toggled` event with previous and new values.
- Opening the leaderboard emits `leaderboard_viewed` once per mode per session; an event, a notification, What's New, a retired card, and each share channel emit the expected event once.
- React StrictMode does not double-count page views in development.
- Non-admin `/organizer/admin/insights` access redirects/denies; admin access renders the scorecard.
- Empty season, no analytics data, and RPC error states render cleanly.
- Weekly buckets use the community time zone.
- The retention job is scheduled, deletes only rows older than 365 days, and uses the `occurred_at` BRIN index (no sequential scan).
- No PII or free text appears in `analytics_events`.

## Verify after deploy

Run after `npm run db:push` against the pilot project.

Migration, schema, and grants:

```sql
-- migration is applied
select version from supabase_migrations.schema_migrations order by version desc limit 5;

-- table indexes include the occurred_at BRIN
select indexname, indexdef
from pg_indexes
where schemaname = 'public' and tablename = 'analytics_events'
order by indexname;

-- RLS on, no policies, no anon/authenticated table privileges
select relrowsecurity from pg_class where oid = 'public.analytics_events'::regclass;
select count(*) as policies from pg_policies
where schemaname = 'public' and tablename = 'analytics_events';
select privilege_type from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'analytics_events'
  and grantee in ('anon', 'authenticated');  -- expect no rows

-- retention job scheduled and healthy
select jobid, jobname, schedule, command, active
from cron.job where jobname = 'analytics-retention';
select status, return_message, start_time
from cron.job_run_details
where jobname = 'analytics-retention'
order by start_time desc limit 5;
```

Live traffic and storage:

```sql
-- event volume and smoke-test rows (match profile_id/season_id/source)
select event_name, source, count(*)
from public.analytics_events
group by event_name, source
order by count(*) desc;

-- sample properties for PII review
select event_name, properties from public.analytics_events limit 20;

-- footprint after the first days of traffic
select
  pg_size_pretty(pg_total_relation_size('public.analytics_events')) as total,
  pg_size_pretty(pg_relation_size('public.analytics_events')) as heap,
  pg_size_pretty(pg_indexes_size('public.analytics_events')) as indexes;

-- seq_scan should stay ~0 once the BRIN index exists
select seq_scan, idx_scan, n_live_tup
from pg_stat_user_tables where relname = 'analytics_events';
```

Confirm the BRIN is actually used before the first cron run (staging or `rollback`-wrapped on prod):

```sql
explain (analyze, buffers)
delete from public.analytics_events
where occurred_at < now() - interval '365 days';
```

Behavior checks:

- `npm run db:remote` lists the analytics migration.
- Signed-out `track_event` calls fail; member and guest calls insert with the expected `profile_id`, `season_id`, and `source`.
- Opening the app emits one `app_opened` per session; the leaderboard emits at most one `leaderboard_viewed` per mode per session; event, notification, What's New, retired card, and each share channel emit once.
- Toggling Adventure Mode writes exactly one `adventure_mode_toggled` with `enabled` and `previous_enabled`.
- Non-admin `/organizer/admin/insights` redirects/denies; admin sees the scorecard, and `generated_at`/season match the active season.
- `analytics_events` contains no email, display name, IP, user agent, search text, or feedback text.
- After the first `03:15` retention run, rows older than 365 days are gone and `seq_scan` did not jump; watch Supabase DB size/memory for the first week (expect tens of MB at pilot scale).

## Risks and limitations

- Historical page views do not exist; ledger-derived joins, RSVPs, points, and notifications cover the past.
- Mode split uses current `profiles.adventure_mode`, not historical mode at each activity. Toggles are actionable only from PR A forward.
- Small-sample rates are descriptive, not causal. Label mode comparisons accordingly.
- Client events can be missed on navigation or blocked; authoritative ledger facts are the primary source.
- `leaderboard_viewed` is counted at most once per mode per session, so "leaderboard views" means sessions with a view, not raw page loads.
- Public signed-out traffic is not measured, so the event funnel starts at member/guest sessions.
- Search/help metrics remain zero/absent until PR B.
- The dashboard includes staff; the note makes this explicit.
- If event volume grows, add daily aggregates later; do not add them preemptively.

## Out of scope

- PR B leaderboard search, rank card, pagination, and help dialogs.
- Third-party analytics, session replay, heatmaps, or consent banners.
- Signed-out public visitor tracking.
- Per-organizer or ownership-scoped insights.
- Season selector, CSV export, or scheduled email reports.
- Survey-based belonging/fairness/progression-clarity metrics.
- Backfilling historical page views.
