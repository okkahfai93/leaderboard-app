# Off-Site Notifications with OneSignal Web Push

## Goal

Deliver Community Quest notifications when the member is **not on the site**, using OneSignal Web Push, while keeping the existing in-app notification center as the source of truth.

Scope:

- Push for the confirmed time-critical kinds: RSVP event reminders, season started, season ended.
- OneSignal Web SDK v16 (Custom Code setup) with identity linked to the Supabase `profiles.id` (`external_id`).
- Server-side generation and dispatch so users who never open the app still get reminders.
- Contextual opt-in (no automatic permission prompt) and a settings surface on `/notifications`.
- Clean no-op when OneSignal is not configured, so local/dev and unconfigured deploys are unaffected.

Non-goals:

- Push for `release`, `level_up`, `title`, `tier_up`, or `event_published` (achievements and new-event notices stay in-app).
- Email/SMS channels.
- OneSignal In-App Messages, Journeys, or a OneSignal-hosted prompt/bell UI.
- Per-kind notification preferences, organizer-authored pushes, native mobile apps.
- OneSignal Identity Verification (JWT) in this iteration; documented as a follow-up.

## Task list (ordered)

1. Add migration `supabase/migrations/20261212000000_push_notifications.sql`:
   - delivery columns + partial index on `public.notifications`;
   - `private.push_kinds` and `private.push_config` tables with locked grants;
   - `public.claim_push_batch`, `public.mark_push_delivered`, `public.mark_push_failed` (service_role only);
   - extract `private.insert_time_based_notifications(p_profile_id uuid)`;
   - refactor `public.sync_notifications` to call it;
   - add `public.generate_scheduled_notifications()`;
   - enable `pg_cron`/`pg_net` and schedule the generation and dispatch jobs.
2. Update `src/types/db.ts` `notifications` Row/Insert/Update with `pushed_at`, `push_attempts`, `push_last_error`.
3. Add `public/OneSignalSDKWorker.js`; allowlist it in `scripts/check-assets.mjs`; update `docs/ASSETS.md`; add `Cache-Control: no-cache` for it in `public/_headers`.
4. Add `VITE_ONESIGNAL_APP_ID` to `.env.example`, `src/lib/config.ts`, and the README env table.
5. Implement `src/lib/onesignal.ts` (lazy SDK load, idempotent init, identity, language, permission, foreground/click handlers) with tests.
6. Add `OneSignalProvider` and mount it in `src/app/providers.tsx`; add `PushOptInCard` on `NotificationsPage` and the RSVP-"going" toast in `EventDetailPage`.
7. Create `supabase/functions/push-dispatch/index.ts` + `messages.ts`; declare it in `supabase/config.jsonc` with `verify_jwt: false`.
8. Add the `push` i18n namespace to `en.ts` and `zh-CN.ts`.
9. Add DB tests `supabase/tests/push_notifications.test.sql`.
10. Add `docs/PUSH_NOTIFICATIONS.md` (dashboard setup, secrets, config row, cron, iOS, troubleshooting).
11. Update `CHANGELOG.md` `[Unreleased] ### Added` and add a member-facing `src/content/releaseNotes.ts` entry.
12. Run validation (`db:test`, `typecheck`, `lint`, `test`, `build`) and manual QA below.

Open questions: none. Push kinds are confirmed as `event_reminder`, `season_started`, `season_ended`.

## Decisions

- **Provider:** OneSignal Web Push v16. Chosen by the user over raw VAPID/FCM for the dashboard, segmentation, retries, and native-app path later.
- **Integration type:** OneSignal **Custom Code** so prompts, service-worker path, and `init` options live in code, not the dashboard.
- **Identity:** `OneSignal.login(profile.id)` on profile load; `OneSignal.logout()` on sign-out. Re-login on every page load (OneSignal best practice).
- **Push kinds (confirmed):** allowlist table `private.push_kinds` seeded with `event_reminder`, `season_started`, `season_ended`. Do not push `event_published`, `release`, `level_up`, `title`, or `tier_up`.
- **Generation gap fix:** the existing time-based notifications are only created by the client-triggered `sync_notifications()` RPC, so an off-site user never gets an `event_reminder` row. Add a server-side `generate_scheduled_notifications()` cron that creates the same rows for all affected profiles, reusing the same dedupe keys.
- **Dispatch:** a `push-dispatch` Edge Function claims undelivered push-worthy rows, groups them, and calls the OneSignal REST API. Scheduled by `pg_cron` + `pg_net`.
- **Idempotency:** reuse `dedupe_key` and the existing `unique (profile_id, dedupe_key)` constraint; add `pushed_at` / `push_attempts` / `push_last_error` for delivery state and capped retries.
- **Prompting:** never auto-prompt. Prompt from an explicit button on `/notifications` and after an RSVP of "going".
- **Foreground behavior:** suppress the OS banner while the site is visible; the in-app bell already covers it. Click on a push invalidates the notification SWR cache.
- **Localization:** client calls `OneSignal.User.setLanguage(i18n.language)`; the dispatcher sends `headings`/`contents` with `en` and `zh-CN`; enable both languages in OneSignal. Push copy mirrors `notifications.kinds.*`.
- **Secrets:** OneSignal REST API key is an Edge Function secret only. The function URL and a dispatch token live in a private DB config row (works locally; no-op until set).

## Architecture

```mermaid
flowchart TB
  subgraph Client
    SDK["OneSignal Web SDK v16<br/>init + login(profile.id)"]
    SW["/OneSignalSDKWorker.js"]
    UI["/notifications opt-in card<br/>+ RSVP going prompt"]
  end

  subgraph Postgres
    N[("public.notifications")]
    Gen["generate_scheduled_notifications()"]
    Claim["claim_push_batch()"]
    Mark["mark_push_delivered() / mark_push_failed()"]
    CronGen["pg_cron: every 5 min"]
    CronDispatch["pg_cron + pg_net: every 1 min"]
    Config[("private.push_config")]
    Kinds[("private.push_kinds")]
  end

  Edge["Edge Function: push-dispatch"]
  OS["OneSignal REST API"]

  UI --> SDK
  SDK --> SW
  Gen --> N
  CronGen --> Gen
  CronDispatch --> Config
  CronDispatch -->|POST| Edge
  Edge --> Claim --> N
  Claim --> Kinds
  Edge --> OS
  OS -->|push| SW
  Edge --> Mark --> N
```

## Data model

Migration `supabase/migrations/20261212000000_push_notifications.sql`, after `20261211000000_analytics_events.sql`.

### Delivery columns

```sql
alter table public.notifications
  add column pushed_at timestamptz,
  add column push_attempts integer not null default 0,
  add column push_last_error text;

create index notifications_push_pending_idx
  on public.notifications (kind, created_at)
  where pushed_at is null;
```

### Configuration tables

```sql
create table private.push_kinds (
  kind public.notification_kind primary key
);
insert into private.push_kinds (kind) values
  ('event_reminder'),
  ('season_started'),
  ('season_ended')
on conflict do nothing;

create table private.push_config (
  id boolean primary key default true check (id),
  dispatch_url text,
  dispatch_token text,
  updated_at timestamptz not null default now()
);
insert into private.push_config default values on conflict do nothing;
```

Revoke all grants on both tables from `public`, `anon`, and `authenticated`. Only `postgres` and `service_role` read them. The dispatch URL/token are set by an operator after the function deploys (documented below); the cron job no-ops while they are null, so local resets stay quiet.

### Claim / mark RPCs

Create as `security definer`, `set search_path = public, private`, in `public` (so PostgREST exposes them to the Edge Function), revoke all from `public`, `anon`, `authenticated`, and grant execute only to `service_role`.

`public.claim_push_batch(p_limit integer default 200) returns setof public.notifications`

- Join `private.push_kinds` to filter allowlisted kinds.
- Filter `pushed_at is null`, `push_attempts < 3`, `created_at > now() - interval '30 minutes'`, and `(expires_at is null or expires_at > now())`.
- Order by `created_at`, clamp limit to 1..500.
- Claim atomically with `for update of n skip locked`, then increment `push_attempts` and return the claimed rows.
- The 30-minute recency window prevents a backlog blast on first deploy or after downtime.

`public.mark_push_delivered(p_ids uuid[])` — set `pushed_at = now()`, `push_last_error = null` for the given undelivered rows.

`public.mark_push_failed(p_ids uuid[], p_error text)` — set `push_last_error = left(coalesce(p_error, ''), 500)`; leave `pushed_at` null. Rows stop retrying once `push_attempts >= 3`.

## Server-side generation

Today `public.sync_notifications(p_release_version)` both creates release rows and the time-based rows (season started/ended, published events, reminders), and it only runs from `NotificationWatcher` in the browser. Off-site users never trigger it.

Refactor:

1. Extract the time-based insert block into `private.insert_time_based_notifications(p_profile_id uuid)`, preserving current SQL and dedupe keys exactly:
   - `season_started:<season_id>` when the active season started within 7 days.
   - `season_ended:<season_id>` with `rank_final`/`points_final` when the latest completed season ended within 14 days and the profile has a character in it.
   - `event_published:<event_id>` (keep current in-app behavior; never pushed).
   - `event_reminder:<event_id>` for `rsvp_status = 'going'`, `attendance_status = 'registered'`, published, starting within 24 hours.
   - All inserts keep `on conflict (profile_id, dedupe_key) do nothing` and the same `expires_at` values.
2. `public.sync_notifications` keeps the `release:<version>` insert and per-user cleanup, then calls `private.insert_time_based_notifications(auth.uid())`. Behavior is unchanged.
3. Add `public.generate_scheduled_notifications()`:
   - `security definer`, no `auth.uid()` requirement, revoke from `public`/`anon`/`authenticated`.
   - Build a bounded candidate set: profiles with a going/registered event starting within 24h, profiles with a character in an active season started within 7 days, and profiles with a character in the latest completed season ended within 14 days.
   - Call `private.insert_time_based_notifications(profile_id)` for each candidate.
   - Run the same bounded cleanup as `sync_notifications` once per run (expired > 30 days, read > 180 days).
   - Returns the number of candidates processed.

Schedule generation with `pg_cron` (extension already used in this repo):

```sql
create extension if not exists pg_cron;
do $$
begin
  if exists (select 1 from cron.job where jobname = 'push-generate-notifications') then
    perform cron.unschedule('push-generate-notifications');
  end if;
end $$;
select cron.schedule(
  'push-generate-notifications',
  '*/5 * * * *',
  'select public.generate_scheduled_notifications();'
);
```

The existing client `sync_notifications` remains as a catch-up path; identical dedupe keys prevent duplicates.

## Dispatch Edge Function

New `supabase/functions/push-dispatch/index.ts`, declared in `supabase/config.jsonc` with `"verify_jwt": false` (the caller is cron, not a user) and protected by a header token.

Environment secrets:

- `ONESIGNAL_APP_ID`
- `ONESIGNAL_REST_API_KEY`
- `APP_ORIGIN` (e.g. `https://quest.example.com`)
- `PUSH_DISPATCH_TOKEN`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`), matching the existing functions.

Behavior:

1. Reject unless `x-push-dispatch-token` equals `PUSH_DISPATCH_TOKEN`; return 401 otherwise. No CORS needed (server-to-server).
2. Create a service-role client; call `rpc("claim_push_batch", { p_limit: 200 })`.
3. If empty, return `{ sent: 0 }`.
4. Group claimed rows by `(kind, season_id, payload->>'event_id')` so one OneSignal message targets all recipients of the same event/season.
5. For each group, `POST https://api.onesignal.com/notifications` with:
   - `Authorization: Key <ONESIGNAL_REST_API_KEY>`
   - `app_id`, `target_channel: "push"`, `include_aliases: { external_id: [profile ids] }`
   - `headings` and `contents` as `{ en, "zh-CN" }` from a small `messages.ts` module mirroring `notifications.kinds.*`
   - `url` (see below), `chrome_web_icon: "${APP_ORIGIN}/icons/icon-192.png"`
   - `collapse_id` from the dedupe key (e.g. `event_reminder:<event_id>`) so repeat runs replace instead of stack
   - `ttl`: 21600 (6h) for reminders, 86400 for season kinds; `priority: 10` for reminders
   - `data: { kind, notification_ids: [...] }` for debugging and optional click analytics
6. On 2xx, call `mark_push_delivered` with the group's notification ids. On failure, call `mark_push_failed` with a truncated status/error string. Handle OneSignal `200` responses that report invalid aliases by marking those ids failed so they do not retry silently.
7. Return counts (`groups`, `delivered`, `failed`). Never log payloads or profile identifiers beyond counts.

Deep links:

- `event_reminder` → `${APP_ORIGIN}/events/<event_id>`
- `season_started` → `${APP_ORIGIN}/events`
- `season_ended` → `${APP_ORIGIN}/me`
- fallback → `${APP_ORIGIN}/notifications`

Example payload:

```json
{
  "app_id": "ONESIGNAL_APP_ID",
  "target_channel": "push",
  "include_aliases": { "external_id": ["profile-uuid-1", "profile-uuid-2"] },
  "headings": { "en": "Coming up: {{event}}", "zh-CN": "即将开始：{{event}}" },
  "contents": { "en": "You're going. Starts soon.", "zh-CN": "你已报名，活动即将开始。" },
  "url": "https://quest.example.com/events/event-uuid",
  "chrome_web_icon": "https://quest.example.com/icons/icon-192.png",
  "collapse_id": "event_reminder:event-uuid",
  "ttl": 21600,
  "priority": 10,
  "data": { "kind": "event_reminder", "notification_ids": ["notif-uuid"] }
}
```

The server substitutes the event title from the row payload into `headings`/`contents`; it never sends free-form user text beyond the existing event title.

### Scheduling dispatch

`pg_cron` + `pg_net` (add `create extension if not exists pg_net;`). The job only fires when `private.push_config` has been configured:

```sql
do $$
begin
  if exists (select 1 from cron.job where jobname = 'push-dispatch') then
    perform cron.unschedule('push-dispatch');
  end if;
end $$;
select cron.schedule(
  'push-dispatch',
  '* * * * *',
  $$
  select net.http_post(
    url := c.dispatch_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-push-dispatch-token', c.dispatch_token
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000
  )
  from private.push_config c
  where c.dispatch_url is not null and c.dispatch_token is not null;
  $$
);
```

Operator setup after deploy (documented in `docs/PUSH_NOTIFICATIONS.md`):

```sql
update private.push_config
set dispatch_url = 'https://<project-ref>.supabase.co/functions/v1/push-dispatch',
    dispatch_token = '<same value as PUSH_DISPATCH_TOKEN>',
    updated_at = now();
```

If the team prefers the Dashboard, the same function can instead be scheduled from Supabase Edge Functions → Cron; the `pg_cron` job is the in-repo, reproducible default.

## Client integration

### Config

- `src/lib/config.ts`: add `onesignalAppId: String(env.VITE_ONESIGNAL_APP_ID || "").trim()`.
- `.env.example`: add `VITE_ONESIGNAL_APP_ID=` with a comment (public, safe in the browser).
- `README.md`: add the env row and a short push note.
- Empty app ID means the SDK is never loaded and every helper no-ops.

### SDK module

New `src/lib/onesignal.ts`:

- `isOneSignalConfigured`.
- Lazy-inject `https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js` once (`defer`), initialize `window.OneSignalDeferred`.
- Declare minimal types for the SDK surface used (`init`, `login`, `logout`, `User.setLanguage`, `User.addTags`, `User.PushSubscription.{id,optedIn,optIn,optOut,addEventListener}`, `Notifications.{requestPermission,isPushSupported,permission,addEventListener}`, `Slidedown.promptPush`).
- `initOneSignal()` guarded by a module-level promise for idempotency:
  ```ts
  await OneSignal.init({
    appId: config.onesignalAppId,
    ...(import.meta.env.DEV ? { allowLocalhostAsSecureOrigin: true } : {}),
    autoResubscribe: true,
    welcomeNotification: { disable: true },
    notifyButton: { enable: false },
    promptOptions: { slidedown: { prompts: [{ type: "push", autoPrompt: false }] } },
    notificationClickHandlerMatch: "origin",
    notificationClickHandlerAction: "navigate",
  });
  ```
- Register once:
  - `foregroundWillDisplay`: if `document.visibilityState === "visible"`, `event.preventDefault()` and `invalidateNotifications()`.
  - `click`: `invalidateNotifications()` (optionally track `notification_opened` later using `data.kind`).
- `loginOneSignal(profileId)`: `init` then `await OneSignal.login(profileId)`; set language.
- `logoutOneSignal()`: `await OneSignal.logout()`.
- `setOneSignalLanguage(lang)`: `OneSignal.User.setLanguage(lang)`.
- `enableOneSignalPush()`: guard `isPushSupported()`, `await OneSignal.Notifications.requestPermission()`, then `await OneSignal.User.PushSubscription.optIn()`.
- All helpers swallow errors after `init` (like `NotificationWatcher`); never throw into render.

### Provider

New `src/features/notifications/OneSignalProvider.tsx`:

- Uses `useAuth().profile` and `i18n.language`.
- Effect on `profile?.id`: `loginOneSignal(id)`; on sign-out: `logoutOneSignal()`.
- Effect on language: `setOneSignalLanguage(language)`.
- Subscribes to `PushSubscription` `change` and `Notifications` `permissionChange` to expose `{ configured, supported, permission, optedIn }`.
- Exposes `enablePush()` and `refresh()`.
- Mount in `src/app/providers.tsx` beside `NotificationWatcher`, inside `AuthProvider`. No rendering.

### Opt-in UX

- New `src/features/notifications/PushOptInCard.tsx`:
  - Renders at the top of `NotificationsPage` when `configured`.
  - Unsupported (iOS without install): short "Add to Home Screen" hint, no button.
  - Permission denied: explain how to re-enable in browser settings, no native prompt.
  - Otherwise: a button that calls `enablePush()`.
- `EventDetailPage.updateRsvp`: after a successful `going` RSVP, if push is supported and not opted in, show a non-blocking Sonner toast with an action label that calls `enablePush()`. Do not prompt on load or on `not_going`.
- Use existing `Card`, `Button`, `Badge`, icons, and i18n patterns.

### Service worker and build guard

There is no APK: this is a web SPA/PWA served by Cloudflare. Web Push has no app package to bundle into, and browsers require the worker to be **same-origin**, so the OneSignal CDN URL cannot be registered directly. The correct setup is a local loader (served from this site) that imports the CDN worker.

- Add a thin same-origin loader at `public/OneSignalSDKWorker.js`. Keep only this one-line loader; the downloaded SDK bundle does not need to be committed:
  ```js
  importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
  ```
  This is "local loader + CDN worker", not a choice between the two. The page SDK (`OneSignalSDK.page.js`) is also loaded from the CDN by `src/lib/onesignal.ts`.
- If the downloaded file has a different name (for example `OneSignalSDK-v16-ServiceWorker`), rename it to `OneSignalSDKWorker.js` and keep only the `importScripts(...)` line. Do not ship the full downloaded SDK bundle in `public/`.
- `scripts/check-assets.mjs`: add `"OneSignalSDKWorker.js"` to `PUBLIC_ALLOW` or the build fails.
- `docs/ASSETS.md`: extend the `public/` allowlist wording to include the OneSignal service worker (fixed-URL root file, not generated art).
- `public/_headers`: add `Cache-Control: no-cache` for `/OneSignalSDKWorker.js` so updates propagate.
- The SDK requests `/OneSignalSDKWorker.js` at scope `/` by default; Cloudflare static assets serve it from `dist/`. Do not add a second service worker at `/` while this exists.
- Verify after deploy: the URL returns the file with `content-type: application/javascript` and no redirect.

## OneSignal dashboard and secrets

Document in `docs/PUSH_NOTIFICATIONS.md`:

1. Create a production app and a separate localhost app.
2. Settings → Push & in-app setup → Web → **Custom Code**. Site name, Site URL (exact origin), default icon (`/icons/icon-192.png` is 192×192, acceptable; a 256×256 upload is optional).
3. Enable **Auto Resubscribe**.
4. Keys & IDs → copy the App ID (build env) and REST API Key (Edge Function secret).
5. Enable multi-language messaging for `en` and `zh-CN` so the localized `contents`/`headings` are used.
6. Do not enable auto prompts or the notify button; the app controls prompting.
7. iOS: the existing `site.webmanifest` satisfies the manifest requirement; users must Add to Home Screen on iOS 16.4+. Surface the hint in the opt-in card.

Edge Function secrets:

```bash
supabase secrets set \
  ONESIGNAL_APP_ID=... \
  ONESIGNAL_REST_API_KEY=... \
  APP_ORIGIN=https://quest.example.com \
  PUSH_DISPATCH_TOKEN=...
```

Never expose the REST API key to the browser. Only `VITE_ONESIGNAL_APP_ID` is public.

## i18n

Add a `push` namespace to both `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts` (the key-shape test requires parity):

- `push.title`, `push.description`
- `push.enable`, `push.enabling`, `push.enabled`, `push.enabledToast`
- `push.unsupportedTitle`, `push.unsupportedBody` (Add to Home Screen)
- `push.blockedTitle`, `push.blockedBody` (browser settings)
- `push.rsvpPrompt`, `push.rsvpAction`
- `push.error`

The dispatcher's `messages.ts` is separate (Deno runtime). Keep it minimal and add a comment pointing at the matching i18n keys; note the duplication risk.

## Analytics

- No new app analytics event names. Reuse OneSignal's delivery/click reporting for push.
- Optional follow-up: on OneSignal `click`, read `data.kind` and call the existing `track("notification_opened", { kind })`. If added, it uses the existing catalog entry; do not add a new event name.
- Per `AGENTS.md`, any future new event must be added to `private.analytics_event_catalog`, `AnalyticsPayloads`, `ANALYTICS_EVENT_NAMES`, and the event-name test together.

## Tests

Database (`supabase/tests/push_notifications.test.sql`):

- New columns and partial index exist.
- `claim_push_batch` / `mark_push_delivered` / `mark_push_failed` are not executable by `anon` or `authenticated`; executable by `service_role`.
- Claim selects only allowlisted, unexpired, recent rows with `push_attempts < 3`; increments attempts; skips `push_attempts >= 3` and old rows.
- Mark delivered sets `pushed_at`; mark failed records a truncated error.
- `generate_scheduled_notifications` creates idempotent `event_reminder` rows for going/registered users inside 24h, skips `not_going` and out-of-window events, creates `season_started`/`season_ended` rows, and repeat calls are no-ops.
- After the refactor, existing `sync_notifications` tests still pass.

Frontend:

- `src/lib/onesignal.test.ts`: no-op when the app ID is empty; init runs once; `login`/`logout`/`setLanguage`/permission calls are queued and dispatched; errors are swallowed; foreground event suppresses only when visible.
- `src/features/notifications/OneSignalProvider.test.tsx`: logs in when a profile appears, logs out on sign-out, updates language, exposes states.
- `src/features/notifications/PushOptInCard.test.tsx`: supported/enabling/enabled/blocked/unsupported states and the enable handler.

Run:

```bash
npm run db:test
npm run typecheck
npm run lint
npm test
npm run build
```

`npm run build` includes `check:assets`, which validates the new `public/` allowlist entry.

Manual QA:

- Unconfigured build: no OneSignal script request, no prompt, app unchanged.
- Desktop Chrome: opt-in from `/notifications`, receive an `event_reminder` with the tab closed; click opens `/events/:id`.
- RSVP "going" within 24h: reminder row generated by cron, push delivered, in-app inbox shows the same row.
- Season start/end: push delivered to members with characters; deep links land on `/events` and `/me`.
- Sign out: `OneSignal.logout()` runs; no further pushes to that browser for the old profile.
- Language switch: subsequent pushes use the selected language when localization is enabled.
- On-site: no OS banner while the tab is visible; the bell updates.
- iOS installed PWA on 16.4+: opt-in works; uninstalled iOS shows the Add to Home Screen hint.
- User A cannot receive User B's pushes (external_id identity), acknowledging the impersonation caveat below.

## Rollout

1. Apply the DB migration locally and run `npm run db:test`.
2. Deploy the `push-dispatch` function and set its secrets; declare it in `supabase/config.jsonc`.
3. Configure the OneSignal app and add `VITE_ONESIGNAL_APP_ID` to the build environment.
4. Deploy the client with the service worker; confirm `/OneSignalSDKWorker.js` is served as JavaScript from the origin.
5. Set `private.push_config` so the dispatch cron starts firing; watch OneSignal delivery and `push_last_error`.
6. Push stays dark until the app ID is present; the cron no-ops until the config row is set. Deploy order is therefore safe either way, but prefer DB → function → client → config.

## Risks and limitations

- **Client-only generation gap:** fixed by the server generation cron; without it, off-site users would never get reminders.
- **Identity impersonation:** a signed-in user could call `OneSignal.login(otherProfileId)` and receive that profile's pushes. Payloads contain only event titles and season results, but this is still a privacy leak. Mitigate later with OneSignal Identity Verification (JWT); document now.
- **iOS opt-in:** requires a Home Screen-installed PWA on iOS 16.4+; adoption will be low. Email remains the reliable fallback (future work).
- **Push fatigue:** default allowlist is intentionally narrow (reminders + seasons). Users can opt out via browser/OS.
- **Service worker scope:** only one worker can own `/`. Adding a future PWA worker requires moving OneSignal to a subdirectory and setting `serviceWorkerPath`/`serviceWorkerParam`.
- **Duplicate notifications:** reuse the existing dedupe keys; the client `sync_notifications` path and server generation cannot double-insert.
- **OneSignal free tier:** subscriber limits may apply; monitor usage.
- **Localization drift:** dispatcher copy is duplicated in Deno; keep it minimal and reference the i18n keys.
- **Cron/observability:** `pg_net` responses are stored in `net._http_response`; check it plus OneSignal message reports. The claim recency window bounds backlog.
- **Secrets:** REST key only in Edge Function secrets; dispatch token in a private table. Never in `VITE_*`.

## Out of scope

- Email/SMS delivery.
- Push for achievement/title/level/release/new-event kinds.
- Per-kind preferences, quiet hours, digests.
- Organizer-authored push campaigns from the app.
- Identity Verification JWT.
- Native iOS/Android apps.
