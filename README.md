# Community Quest

A 12-week community season that tests whether visible character growth increases participation beyond a points-only leaderboard. The complete loop is:

**Join → earn base points → grow stats/level → receive optional titles → retire into a card.**

The implementation follows `docs/ADVENTURE_PROGRESSION.md`. The full documentation map is in `docs/README.md`; product scope and requirements are in `docs/PRD.md`.

## Stack

- React 19 + Vite + TypeScript
- Tailwind CSS + shadcn-style Radix primitives
- SWR for data fetching and focus/interval revalidation
- Supabase Postgres, Auth (Google, email magic link, and name-only guest sessions), Storage (private feedback images), and RLS
- Cloudflare Workers (Static Assets) for the SPA

## Quick start

```bash
npm install

# Local Supabase (requires Docker)
supabase start
supabase db reset

cp .env.example .env
# Set VITE_SUPABASE_URL and either VITE_SUPABASE_ANON_KEY or
# VITE_SUPABASE_PUBLISHABLE_KEY from `supabase status`.

npm run dev
```

Open http://localhost:5173/join/community-quest.

If the project is already linked to a hosted Supabase project, `supabase db push` applies migrations. `supabase db reset` is local-only and re-runs `supabase/seed.sql`.

### Environment

Vite inlines `VITE_*` values into the bundle at build time, so they are public and must be present in the Cloudflare build environment before `npm run build` runs. Changing any of them requires a rebuild and redeploy, not just a restart.

#### Client build variables (Cloudflare Pages or Workers)

Defined in `src/lib/config.ts`; these are the only variables the browser reads.

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Hosted project URL, for example `https://<project-ref>.supabase.co`. |
| `VITE_SUPABASE_ANON_KEY` or `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes (either) | Public anon or publishable key. The app accepts either name. |
| `VITE_TURNSTILE_SITE_KEY` | Yes when Supabase CAPTCHA is enabled | Cloudflare Turnstile site key. When set, the widget renders and sign-in requires a token. |
| `VITE_COMMUNITY_NAME` | No | Static community name before the settings query resolves. Defaults to `Community Quest`. |
| `VITE_COMMUNITY_SLUG` | No | Static community slug before the settings query resolves. Defaults to `community-quest`. |
| `VITE_SHOW_COMMUNITY_IDENTITY` | No | `true` re-enables the community identity editor and join QR. Defaults to `false`. |
| `VITE_ONESIGNAL_APP_ID` | No | OneSignal Web Push app ID. Leave empty to disable browser push. Requires `public/OneSignalSDKWorker.js`; see [Push notifications](docs/PUSH_NOTIFICATIONS.md). |

Minimal production build environment:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
VITE_TURNSTILE_SITE_KEY=your-turnstile-site-key
```

Never put `SUPABASE_SERVICE_ROLE_KEY` or a database password in the SPA. Only public `VITE_*` values belong in Cloudflare.

Browser push is optional. When `VITE_ONESIGNAL_APP_ID` is set, the app loads the OneSignal Web SDK, links `profiles.id` as the OneSignal external ID, and sends event reminders and season start/end pushes from a Supabase Edge Function. The service worker lives at `public/OneSignalSDKWorker.js`. Dashboard, secrets, dispatch cron, and troubleshooting are documented in [docs/PUSH_NOTIFICATIONS.md](docs/PUSH_NOTIFICATIONS.md).

`VITE_TURNSTILE_SITE_KEY` is optional only when Supabase CAPTCHA is disabled. If Supabase CAPTCHA is enabled but this variable is missing, the client hides the Turnstile widget and sends no token, so guest and email auth fail with `no captcha token found`.

#### Server-side variables (never in the client build)

These belong to Supabase Auth or the Supabase CLI. On a hosted project set them in the Supabase dashboard; locally the Supabase CLI reads them from `.env`.

| Variable | Where it is set | Notes |
| --- | --- | --- |
| `TURNSTILE_SECRET_KEY` | Supabase Dashboard → Authentication → Attack Protection | Server-side counterpart to `VITE_TURNSTILE_SITE_KEY`; the two must match. |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` | Supabase Dashboard → Authentication → Providers → Google | Supabase Auth performs the OAuth exchange; the browser never reads it. |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET` | Supabase Dashboard → Authentication → Providers → Google | Server-side secret; never expose it to the client. |
| `SUPABASE_ACCESS_TOKEN` | CI only, for `supabase link` / `supabase db push` | Authenticates the CLI, unrelated to the app build. |
| `SUPABASE_DB_PASSWORD` | CI only, for `supabase db push` | Database password; never exposed to the client. |

Google is a special case worth noting: the browser only calls `signInWithOAuth({ provider: "google" })`, which redirects to the Supabase Auth server. The Google client ID and secret therefore live in Supabase, and adding the Google client ID to Cloudflare Pages has no effect because no client code reads it.

### Organizer and admin roles

Non-anonymous sign-ups (email magic link or Google) are `organizer` accounts. Name-only guest sessions are `member`. A member with a permanent identity — a confirmed email or a linked Google account — is promoted to `organizer`, including existing accounts that were verified before this rule existed. Anonymous guests with no permanent identity stay `member`.

This automatic promotion is temporary. A future release may replace it with an application-and-approval flow. Admins can also attach or replace a member's login email manually from **Users → user detail**; the email is marked confirmed immediately, the account becomes permanent, and the role is reconciled to organizer (or admin when the email is in `admin_emails`). OAuth-managed emails and other admins' emails are protected.

Admins sit above organizers. The authoritative admin list is `community_settings.admin_emails text[]`, managed directly by SQL. A non-anonymous sign-up whose email matches the list becomes `admin`; updating the list promotes and demotes existing profiles through a trigger. Organizers and admins both use the organizer console, but only admins can edit the current season name, start, and end.

Bootstrap the first admin after signing up (SQL editor or service role):

```sql
update public.community_settings
set admin_emails = array['owner@example.com', 'ops@example.com'];
```

An empty list means no account is an admin. The legacy `organizer_email` column has been removed, so `admin_emails` is the only admin-email setting. The seed sets `admin_emails` to `admin@example.com` for local use.

The admin-only user directory and 360 detail pages read through `admin_user_directory` and `admin_user_detail`. Those RPCs are the read path for account email, sign-in providers, member feedback, and recent audit entries; both check `private.is_admin()` server-side and are not executable by anonymous callers. Email changes use the separate `admin-member-email` Edge Function.

#### Admin member email attach

Attaching an email uses the Supabase Admin API, which requires the service-role key and therefore cannot run in the SPA. The `admin-member-email` Edge Function verifies the caller's JWT and admin role, blocks OAuth-managed and other admin accounts, calls `auth.admin.updateUserById({ email, email_confirm: true })`, then runs `admin_finalize_member_email` to reconcile the role and write an audit entry. `admin_finalize_member_email` is executable only by `service_role` and refuses to remove the last admin.

Apply the migrations first, then deploy the function. It is declared under `functions` in `supabase/config.jsonc`, so the GitHub integration deploys it automatically on push to the production branch (and a function directory without a declaration is skipped). To deploy manually:

```bash
supabase functions deploy admin-member-email
```

For local development, run `supabase functions serve admin-member-email` alongside `supabase start`. Supabase injects `SUPABASE_URL`, `SUPABASE_ANON_KEY` (or `SUPABASE_PUBLISHABLE_KEY`), and `SUPABASE_SERVICE_ROLE_KEY` into Edge Functions; never copy the service-role key into the SPA or `VITE_*` variables.

#### Admin member deletion

Admins can permanently delete a member or organizer from the admin user detail page. The `admin-delete-member` Edge Function verifies the caller's JWT and admin role, blocks admin targets and self-deletion, removes every object under the member's `feedback-images/<uid>/` folder, then calls `admin_delete_member`. That `service_role`-only finalizer removes a stale `admin_emails` entry, writes an audit entry with no personal data, and deletes `auth.users`, which cascades the profile, characters, points, titles, RSVPs, feedback, and notifications. Community content the member created (events, event series, titles, seasons) is kept with `created_by` set to `NULL`; those events become admin-only to manage. Existing audit history is preserved. Deleting an auth user removes sessions and refresh tokens, but an already-issued access token remains valid until it expires.

Apply the migrations first, then deploy the function. Like `admin-member-email`, it is declared under `functions` in `supabase/config.jsonc` for automatic deployment by the GitHub integration. To deploy manually:

```bash
supabase functions deploy admin-delete-member
```

For local development, run `supabase functions serve admin-delete-member` alongside `supabase start`.

Community name, join slug, and the Adventure Mode default are database-managed until community management ships. The organizer console hides their editor and the community join QR unless the build sets `VITE_SHOW_COMMUNITY_IDENTITY=true`:

```sql
update public.community_settings
set name = 'Community Quest', slug = 'community-quest', adventure_mode_default = false
where id = true;
```

### Seasons and cron

Seasons create and roll over automatically every 12 weeks. `private.ensure_active_season()` runs every five minutes through `pg_cron`; it closes an expired season, retires characters, writes snapshots, and creates the next season. There is no manual season-create or close UI.

Enable Supabase Cron before deploying:

- Hosted: **Dashboard → Integrations → Cron**.
- Local: the migration runs `create extension if not exists pg_cron`.

Verify the job and recent runs:

```sql
select jobname, schedule, command, active
from cron.job
where jobname = 'auto-season-rollover';

select jobid, status, start_time, return_message
from cron.job_run_details
order by start_time desc
limit 10;
```

To delay a rollover, an admin extends the current season's end date from **Season**. The community slug is database-managed; changing it invalidates previously shared join links until slug redirects are added later.

### Purging seasonal data (destructive)

`supabase/scripts/purge-events-and-points.sql` is a one-off, maintenance-only runbook that removes all seasonal competition data while preserving accounts and profile identity. It is not a migration, so it never runs on deploy, `supabase db push`, or `supabase db reset`. Normal app operations must never use it.

| Keep | Purge |
| --- | --- |
| `auth.users`, `profiles`, roles, display names, `adventure_mode` | `seasons`, `events`, `event_series`, `event_participants` |
| `community_settings`, thresholds | `point_awards`, `characters` |
| Common/auto `titles` catalog | Event-scoped `titles`, all `profile_titles` |
| `app_feedback`, `audit_logs` | Active and retired character cards |

Auth users and profiles survive, so sign-in and identity keep working, but every earned title, character, season, event, and point is permanently removed. The retained common/auto title catalog is available for future awards. `audit_logs` are kept and may reference purged entity IDs.

Take a verified, restorable backup first, confirm the target project ref, database name, and profile count, and prefer a quiet window. Run as the database owner (`postgres`) through the Supabase SQL editor or the linked CLI; the app, the Data API, `anon`, and `authenticated` cannot and must not run it.

Record this read-only preflight before executing:

```sql
select
  current_database() as database,
  current_user as role,
  (select count(*) from auth.users) as auth_users,
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.app_feedback) as app_feedback,
  (select count(*) from public.seasons) as seasons,
  (select count(*) from public.events) as events,
  (select count(*) from public.event_series) as event_series,
  (select count(*) from public.event_participants) as event_participants,
  (select count(*) from public.point_awards) as point_awards,
  (select count(*) from public.characters) as characters,
  (select count(*) from public.profile_titles) as profile_titles,
  (select count(*) from public.titles where kind = 'event') as event_titles,
  (select count(*) from public.titles where kind in ('common', 'auto')) as catalog_titles;
```

Rehearse by running the file with the final `commit;` replaced by `rollback;`, then review the results. To execute for real:

```bash
supabase db query --remote -f supabase/scripts/purge-events-and-points.sql
```

The runbook locks `community_settings`, deletes in dependency order, and creates a fresh active 12-week `S1` season. Its postflight assertions roll the whole transaction back if preserved-row counts change or seasonal rows remain. After a committed run, confirm seasonal tables are empty, exactly one active `S1` season exists, `community_settings.current_season_id` points at it, and an existing account can still sign in. Recovery after `commit` requires the pre-run backup; do not write a reverse script.

### Magic links

- Local email lands in Inbucket at http://localhost:54324.
- Hosted projects use Supabase's built-in SMTP by default. It is rate-limited and sometimes spam-filtered; add custom SMTP (for example Resend) before launch if deliverability is a risk.
- Add every deployed origin to **Authentication → URL Configuration** (`site_url` and redirect allow list). The callback is `/auth/callback`.
- This repo's local config allows `http://localhost:5173/**` and `http://127.0.0.1:5173/**`. Add the Cloudflare Worker URL before deploying.

### Guest join

The public join QR opens a name-only guest option first. Guest entry uses Supabase anonymous sign-ins, so no email is collected:

- Local config enables `auth.enable_anonymous_sign_ins`.
- Hosted projects must enable **Authentication → Providers → Anonymous sign-ins**.
- Anonymous guests use the `authenticated` database role, so existing RLS and RPCs apply unchanged.
- A guest session is stored on that device. Guest claiming/merge is still out of scope, so guests who need a portable identity should use Google or the email link instead. Admins can attach an email manually from the user detail page.

### Public feedback, images, and archive

- `/feedback` is the signed-in feedback form. `/feedback/public` is the shareable public link; admins can copy it or show its QR from **Organizer → Feedback**.
- A signed-out visitor enters a display name and an optional contact email. Submitting creates a name-only anonymous session through the same CAPTCHA-protected path as guest join, then writes feedback through `submit_app_feedback`.
- Feedback accepts up to 3 images (PNG, JPEG, or WebP, 5 MB each). Objects live in the private `feedback-images` bucket at `<auth.uid()>/<uuid>.<ext>`; admins view short-lived signed URLs. Upload and delete are limited to the owner's folder; read is limited to the owner or `private.is_admin()`.
- Admins resolve feedback with an optional note. Resolved entries move to the Archive tab; restoring clears the resolution fields and returns the item to Open. Every resolve and restore writes an audit entry.
- `admin_app_feedback('open' | 'archive')` is the only read path. The Open and Archive filters run server-side so resolved rows cannot crowd open rows out of the 200-row limit.
- The `feedback-images` bucket is created by migration and needs no manual dashboard setup. Storage costs apply to uploaded images; keep the bucket/file limits in place.

### CAPTCHA (Turnstile)

- Supabase CAPTCHA is configured as Cloudflare Turnstile in `supabase/config.jsonc` (`auth.captcha`).
- The public site key comes from `VITE_TURNSTILE_SITE_KEY`; the secret stays in the Supabase dashboard or `TURNSTILE_SECRET_KEY` for local CLI config.
- Keep the Cloudflare Turnstile widget allowlist, the site key hostnames, and the Supabase secret on the same Turnstile widget. A hostname or key mismatch fails differently from a missing token.
- The widget only renders when `VITE_TURNSTILE_SITE_KEY` is set. If it is missing from a build while Supabase CAPTCHA is enabled, guest and email auth are rejected by Supabase with `no captcha token found`.

### Google sign-in

- The sign-in and join pages share one minimal auth shell. Google is the primary action on sign-in and public event pages; name-only guest is primary on the community join page. Both Google and email call `signInWithOAuth({ provider: 'google' })` or `signInWithOtp` and return through `/auth/callback`.
- Hosted projects: enable **Authentication → Providers → Google**, store the OAuth client ID and secret there, and add every deployed origin plus `/auth/callback` to the redirect allow list.
- Local projects: set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET` in `.env`. Register `http://127.0.0.1:54321/auth/v1/callback` as an authorized redirect URI in Google Cloud.
- Keep the nonce check and "allow users without an email" disabled for Google; Google returns an email for the requested scopes.

## Commands

```bash
npm run dev          # Vite dev server
npm run build        # typecheck + production build
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint
npm test             # Vitest unit tests
npm run test:e2e     # Playwright (requires a running app + Supabase)
supabase db reset    # local schema + seed
supabase test db     # pgTAP RLS tests (local)
```

The integration SQL suites can run against the linked project inside transactions that always roll back:

```bash
supabase db query --remote -f supabase/tests/progression_integration.sql
supabase db query --remote -f supabase/tests/admin_season_integration.sql
```

They verify award composition, stat rounding, caps, idempotency, organizer self-assignment after joining, revocation, season close, admin role assignment, auto-season rollover, and member RLS.

## Scoring

| Award | Points |
| --- | ---: |
| Joining an event | +10 |
| Optional title | +1 to +3 |
| Automatic cosmetic title | 0 |

Rules enforced in the database:

- Each event awards the base 10 points once when a member joins.
- A member may receive up to two titles per event, with a combined title cap of +6, so one event awards at most 16 points.
- Each manual title converts at 25%. Single-stat titles add 0.25/0.50/0.75 to that stat; the Helper title spreads its 1 point across all four stats (+0.06 each).
- Auto titles remain 0 points and add no stats.
- Organizers may assign titles to themselves after joining the event; the same per-event title caps still apply.
- RSVP is informational only and never changes points.
- RSVP-only members cannot receive titles and appear in a separate RSVP list on organizer event views.
- Newly awarded titles, including automatic titles, trigger a congratulations celebration the next time the member signs in or loads the app.
- Joining is idempotent through `dedupe_key`; a revoked participation is not revived by joining again.
- Revocation updates the ledger row and recomputes the character from active rows.
- Undo join deletes the event's attendance and title awards, keeps the RSVP, and recomputes the character, so the member can join again while the event is open. The revoke/restore correction flow is temporarily disabled.

Stat growth uses each event's own primary and secondary stats, or an even all-round split when both are unset (a General event):

```text
primary_share   = secondary ? 60 : 100
secondary_share = secondary ? 40 : 0
stat_delta      = points × 0.25 × share / 100
```

A typed 10-point event with a primary and secondary allocates 6 points to the primary and 4 to the secondary (+1.50 / +1.00 after 25% conversion). A primary-only event gives all growth to that stat. A General event splits 10 points into 0.63 per stat. Values are stored as `numeric(10,2)` and recomputed from the ledger.

Levels use the 12-week thresholds `L2 10, L3 20, L4 35, L5 50, L6 65, L7 80, L8 95, L9 110, L10 120`. Stages are Novice, Adept, Champion, and Awakened. Adept requires Level 4 and 14 displayed total stats; Champion requires Level 7 and 24; Awakened requires Level 10, 34 displayed total stats, and 12 joined events.

## Characters and Adventure Mode

- Standard Mode is the default for new members and the community default. Existing profiles keep their current `adventure_mode` value.
- Gating is **viewer-centric**: a Standard viewer does not see stats, levels, stages, titles, achievements, or avatars for any member, including Adventure Mode members. An Adventure Mode viewer sees the character view for every member, matching the leaderboard; a member's own mode does not gate what other viewers see.
- Stats, level, and stage are seasonal and derive from positive active awards. Every character starts at 1 in each stat (4 total baseline).
- A character retires at season close into an immutable snapshot. The account keeps titles and the retired card. Retired characters and snapshots keep the baseline they retired with.
- Adventure Mode is a **member-level display toggle**. It changes rendered surfaces only. Points, stats, levels, awards, and retirement compute for everyone.
- In Standard Mode the leaderboard is a flat rank/name/points list, and the season artifact shows only points, rank, and events. Adventure Mode shows the full leaderboard and Character Card.
- Standard Mode opens on `/events` and Adventure Mode opens on `/leaderboard`; both live under a single Home hub with Events and Leaderboard tabs. The header consolidates to Home, Profile/Character, and Organizer, while Feedback stays in the account menu and footer.
- The member-level toggle is stored in `profiles.adventure_mode`; `set_adventure_mode` never touches progression tables.

## Security model

- RLS on every public table, deny by default.
- Members read leaderboard/profile data and update only their own display name and Adventure Mode flag through column grants.
- Members insert/update RSVPs only through `rsvp_event`.
- Members mark their own title celebrations through `acknowledge_profile_titles`, which can update only their own pending `profile_titles` rows.
- All scoring writes go through `SECURITY DEFINER` RPCs:
  - `ensure_profile`, `ensure_character`
  - `join_event`, `rsvp_event`, `award_attendance`, `mark_attendance`
  - `assign_event_title`, `create_event_title`
  - `revoke_award`, `undo_event_join`, `close_season`
  - `character_progression`, `character_attended_events`
  - `set_adventure_mode`
- `public_event_preview` is a security-definer read granted to anonymous visitors. It exposes event details and counts only, never attendee names, emails, or award ids.
- App feedback is written through `submit_app_feedback` and read through the admin-checked `admin_app_feedback`; `app_feedback` has no Data API grants and is not readable or writable directly by `anon` or `authenticated`. Admin resolve/reopen RPCs and `admin_update_member_profile` also check `private.is_admin()`. Email identity changes go through the `admin-member-email` Edge Function and a `service_role`-only finalizer. Account deletion goes through the `admin-delete-member` Edge Function, which removes feedback images before calling the `service_role`-only `admin_delete_member` finalizer.
- Feedback images live in the private `feedback-images` bucket. Authenticated uploads/deletes are scoped to the caller's uid folder; reads are limited to the owner or admins through signed URLs.
- `community_settings.admin_emails` is never selectable or updatable by `anon` or `authenticated`; only SQL changes it. Season updates use column grants on `name`, `starts_at`, and `ends_at` plus an admin-only RLS policy.
- Clients have no write grants on `point_awards`, `characters`, `profile_titles`, or `audit_logs`.
- Organizers manage events through RLS-restricted writes. Community name, join slug, and the Adventure Mode default are database-managed until community management ships. Only admins can update season fields; seasons are otherwise created by the definer rollover function.
- Privileged helpers live in the `private` schema.
- `audit_logs` records joins, undo joins, revocations, season close, title creation, participation changes, and profile bootstrap.
- Pilot analytics are first-party. `analytics_events` has no Data API grants; clients write only through the validated `track_event` RPC, and admins read aggregates through `admin_pilot_insights`. The `private.analytics_event_catalog` allowlists event names, property keys, and enum-like values, rejects nested or oversized payloads, and bans PII/free text. Raw events are pruned after 365 days by `pg_cron`. Do not duplicate joins, RSVPs, titles, level-ups, or stage-ups; derive them from the existing ledger.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Mode-aware home: `/events` in Standard Mode, `/leaderboard` in Adventure Mode |
| `/join/:slug` | Public join page: name-only guest join, Google, or email |
| `/e/:eventId` | Public event landing: event details and organiser share entry |
| `/e/:eventId/rsvp` | Public RSVP-only landing for the event headcount link |
| `/e/:eventId/join` | Public join landing for the event points link; signed-in visitors join immediately once it is shared |
| `/login`, `/auth/callback` | Shared sign-in shell (Google or email) and callback |
| `/leaderboard` | Ranked standings; flat rank/name/points list in Standard Mode; Adventure Mode home |
| `/events`, `/events/:id` | Schedule, event detail, and joining; Standard Mode home |
| `/me` | Own profile or character, toggle, award history |
| `/profile/:id` | Member profile or character card |
| `/feedback` | Submit app feedback; readable only by admins |
| `/feedback/public` | Public feedback link for signed-in or anonymous visitors, with optional images |
| `/whats-new` | Plain-language update notes for members and organizers |
| `/notifications` | Signed-in notification center with unread state, filters, and mark-all-read |
| `/organizer` | Organizer overview |
| `/organizer/season` | Auto-running season window (admins edit dates); community identity and join QR are hidden behind `VITE_SHOW_COMMUNITY_IDENTITY` |
| `/organizer/events` | Event CRUD, quick events, and primary/secondary stat selection |
| `/organizer/participants/:eventId` | Participants, separate RSVP list, titles, undo join (correction temporarily disabled) |
| `/organizer/admin/users` | Admin-only user directory with search, filters, sorting, and pagination |
| `/organizer/admin/users/:profileId` | Admin-only 360 user detail: identity, editable name/email, progression, titles, events, awards, feedback, and recent audit |
| `/organizer/feedback` | Admin-only app feedback inbox with Open/Archive, resolution notes, images, and public-link sharing |
| `/organizer/admin/insights` | Admin-only pilot insights: participation, weekly activity, D7/D14 retention, cohorts, mode split, event funnel, notification engagement, progression, and feature usage |
| `/organizer/close` | Redirects to `/organizer/season` for old bookmarks |

## Deploying to Cloudflare

This repo deploys to **Cloudflare Workers Static Assets** via `wrangler.jsonc` and `npm run deploy`. The client build variables are the same if you host the SPA on **Cloudflare Pages** instead.

- Build command: `npm run build`
- Output directory: `dist`
- Deploy command: `npx wrangler deploy` (or `npm run deploy`)
- Build-time variables: set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`), and `VITE_TURNSTILE_SITE_KEY` when Supabase CAPTCHA is enabled, plus the optional `VITE_COMMUNITY_*` values. See [Environment](#environment). Vite inlines them at build time, so changing them requires a rebuild. Missing `VITE_TURNSTILE_SITE_KEY` hides the widget and breaks guest and email auth with `no captcha token found`.
- Server-side credentials (`TURNSTILE_SECRET_KEY`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET`) belong in the Supabase dashboard, not Cloudflare. They are not read by the client bundle.
- `wrangler.jsonc` enables Workers Static Assets with `not_found_handling: "single-page-application"`, so `/join/:slug` and `/auth/callback` resolve to `index.html`.
- Do not add a catch-all `_redirects` rule such as `/* /index.html 200`; Workers Static Assets rejects it as an infinite loop.
- Add `https://your-worker.your-subdomain.workers.dev/**` to Supabase Auth redirect URLs.
- No WebSocket server and no Node runtime are required. If realtime is ever added, use Supabase Realtime directly from the client; Workers cannot host a WebSocket server.

### Cloudflare Pages notes

If you deploy the same SPA to Pages rather than Workers:

- Set the same build-time variables from the [Environment](#environment) table under **Settings → Environment variables**. Only the public `VITE_*` values are needed.
- `not_found_handling` does not apply on Pages; add an SPA fallback so `/join/:slug` and `/auth/callback` resolve to `index.html`. `public/_headers` already ships the security headers.
- Add the Pages domain to the Supabase Auth redirect allow list and to the Turnstile widget hostname list.
- Do not add the Google client ID or Turnstile secret to Pages; those stay in Supabase.

## Out of scope for this MVP

No automatic guest claiming/merge (admins can attach an email manually), OAuth providers beyond Google, tournaments, brackets, match scoring, event feedback, announcements, waitlists, plus-ones, reminders, personal QR codes, projector mode, realtime standings, full badge catalog, manual season creation, group selection, group-scoped leaderboards, human-readable event slugs, multiple communities, or diminishing returns/stat caps. Fields such as `secondary_share`, `conversion_rate`, `stat_profile`, `dedupe_key`, and `stage_thresholds` are present so those rules can be added later without a data migration.

## Project layout

```text
src/
  app/            providers, router, layouts
  assets/         shipped sprites, stat icons, and sound effects imported by code
  components/     shared UI and shadcn-style primitives
  features/
    auth/         magic link, guest join, callback, guards, bootstrap
    join/         public join page and QR
    leaderboard/  seasonal standings
    events/       schedule, detail, public event landing, share
    feedback/     member/public feedback forms, images, admin inbox with archive
    profile/      character sheet, cards, avatar, toggle
    organizer/    season, events, participants
  lib/            Supabase client, SWR/API, scoring, formatting
  types/          database and domain types
art/              source-only avatar art, prompts, brand masters, and unused SFX
public/           fixed-URL favicons, PWA icons, site.webmanifest, and headers
scripts/          asset publishing, icon generation, and build-size checks
supabase/
  functions/      Edge Functions (admin-member-email, admin-delete-member)
  migrations/     schema, helpers, RPCs, RLS, storage bucket/policies
  seed.sql        community, auto-running season, titles, events
  tests/          pgTAP and integration SQL
```
