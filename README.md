# Community Quest

A one-group, one-week pilot that tests whether visible character growth increases participation beyond a points-only leaderboard. The complete loop is:

**Join → RSVP → attend → earn points → grow stats/level → see a character → retire it into a card.**

The implementation follows `docs/ADVENTURE_PROGRESSION.md` and `.kilo/plans/1796120241516-community-quest-mvp.md`. The full documentation map is in `docs/README.md`; product scope and requirements are in `docs/PRD.md`.

## Stack

- React 19 + Vite + TypeScript
- Tailwind CSS + shadcn-style Radix primitives
- SWR for data fetching and focus/interval revalidation
- Supabase Postgres, Auth (Google, email magic link, and name-only guest sessions), and RLS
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

Only public browser credentials belong here:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

Never put `SUPABASE_SERVICE_ROLE_KEY` or a database password in the SPA. The Cloudflare build environment should contain only the two public variables above.

### Seeded organizer

`supabase/seed.sql` inserts `organizer@example.com` as `community_settings.organizer_email`. The profile bootstrap trigger promotes that email to `organizer` the first time it signs in with a magic link or Google. Change the value before a real pilot:

```sql
update public.community_settings
set organizer_email = 'you@example.com'
where id = true;
```

The currently linked pilot project is configured for the project owner's account. There is no role-management UI by design.

### Magic links

- Local email lands in Inbucket at http://localhost:54324.
- Hosted projects use Supabase's built-in SMTP by default. It is rate-limited and sometimes spam-filtered; add custom SMTP (for example Resend) before the pilot if deliverability is a risk.
- Add every deployed origin to **Authentication → URL Configuration** (`site_url` and redirect allow list). The callback is `/auth/callback`.
- This repo's local config allows `http://localhost:5173/**` and `http://127.0.0.1:5173/**`. Add the Cloudflare Worker URL before deploying.

### Guest join

The public join QR opens a name-only guest option first. Guest entry uses Supabase anonymous sign-ins, so no email is collected:

- Local config enables `auth.enable_anonymous_sign_ins`.
- Hosted projects must enable **Authentication → Providers → Anonymous sign-ins**.
- Anonymous guests use the `authenticated` database role, so existing RLS and RPCs apply unchanged.
- A guest session is stored on that device. Guest claiming/merge is still out of scope, so guests who need a portable identity should use Google or the email link instead.

### Google sign-in

- The sign-in page offers "Continue with Google" and the join page has a Google tab. Both call `signInWithOAuth({ provider: 'google' })` and return through `/auth/callback`.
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

The integration SQL suite can run against the linked project inside a transaction that always rolls back:

```bash
supabase db query --remote -f supabase/tests/progression_integration.sql
```

It verifies award composition, stat rounding, caps, idempotency, self-award rejection, revocation, season close, and member RLS.

## Scoring

| Award | Points |
| --- | ---: |
| Attendance | +10 |
| Volunteer | +15 |
| Judge | +25 |
| Organizer | +25 |
| MVP | +15 |
| Custom event title | 0–30 |
| No-show | 0 (recorded, no subtraction) |

Rules enforced in the database:

- One title per member per event.
- Base + title ≤ 40 points per event.
- Custom title bonus ≤ 30.
- Organizers cannot assign a bonus title to themselves.
- Attendance is idempotent through `dedupe_key`.
- Revocation updates the ledger row and recomputes the character from active rows.

Stat growth uses the event-type profile:

```text
primary_share = 100 - secondary_share
stat_delta    = points × 0.25 × share / 100
```

Default secondary share is 30%. Values are stored as `numeric(10,2)` and recomputed from the ledger.

Levels use the pilot thresholds `L2 10, L3 25, L4 45, L5 70, L6 100, L7 135, L8 175`. Only Novice and Apprentice are visible stages in the MVP.

## Characters and Adventure Mode

- Standard Mode is the default for new members and the community default. Existing profiles keep their current `adventure_mode` value.
- Gating is **viewer-centric**: a Standard viewer does not see stats, levels, stages, titles, achievements, or avatars for any member, including Adventure Mode members.
- Stats, level, and stage are seasonal and derive from positive active awards.
- A character retires at season close into an immutable snapshot. The account keeps titles and the retired card.
- Adventure Mode is a **member-level display toggle**. It changes rendered surfaces only. Points, stats, levels, awards, and retirement compute for everyone.
- In Standard Mode the leaderboard is a flat rank/name/points list, and the season artifact shows only points, rank, and events. Adventure Mode shows the full leaderboard and Character Card.
- The member-level toggle is stored in `profiles.adventure_mode`; `set_adventure_mode` never touches progression tables.

## Security model

- RLS on every public table, deny by default.
- Members read leaderboard/profile data and update only their own display name and Adventure Mode flag through column grants.
- Members insert/update RSVPs only through `rsvp_event`.
- All scoring writes go through `SECURITY DEFINER` RPCs:
  - `ensure_profile`, `ensure_character`
  - `rsvp_event`, `award_attendance`, `mark_attendance`
  - `revoke_award`, `close_season`
  - `set_adventure_mode`, `create_event_title`
- Clients have no write grants on `point_awards`, `characters`, `profile_titles`, or `audit_logs`.
- Organizers manage seasons, events, event types, and community settings through RLS-restricted writes.
- Privileged helpers live in the `private` schema.
- `audit_logs` records awards, revocations, season close, title creation, attendance changes, and profile bootstrap.

## Routes

| Route | Purpose |
| --- | --- |
| `/join/:slug` | Public join page: name-only guest join or magic-link request |
| `/login`, `/auth/callback` | Magic-link sign-in and callback |
| `/leaderboard` | Ranked standings; flat rank/name/points list in Standard Mode |
| `/events`, `/events/:id` | Schedule and RSVP |
| `/me` | Own profile or character, toggle, award history |
| `/profile/:id` | Member profile or character card |
| `/organizer` | Organizer overview |
| `/organizer/season` | Community identity and season window |
| `/organizer/events` | Event CRUD and type selection |
| `/organizer/mappings` | Per-event-type stat mappings (Adventure Mode only) |
| `/organizer/attendance/:eventId` | Roster, awards, custom titles, revocation |
| `/organizer/close` | Preview and close season |

## Deploying to Cloudflare Workers

- Build command: `npm run build`
- Output directory: `dist`
- Deploy command: `npx wrangler deploy` (or `npm run deploy`)
- Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`), set as build-time variables. Vite inlines them at build time, so changing them requires a rebuild.
- `wrangler.jsonc` enables Workers Static Assets with `not_found_handling: "single-page-application"`, so `/join/:slug` and `/auth/callback` resolve to `index.html`.
- Do not add a catch-all `_redirects` rule such as `/* /index.html 200`; Workers Static Assets rejects it as an infinite loop.
- Add `https://your-worker.your-subdomain.workers.dev/**` to Supabase Auth redirect URLs.
- No WebSocket server and no Node runtime are required. If realtime is ever added, use Supabase Realtime directly from the client; Workers cannot host a WebSocket server.

## Out of scope for this MVP

No guest claiming/merge, OAuth providers beyond Google, tournaments, brackets, match scoring, feedback, announcements, waitlists, plus-ones, reminders, permanent event URLs, personal QR codes, projector mode, realtime standings, full badge catalog, new-season creation, multi-group support, or diminishing returns/stat caps. Fields such as `secondary_share`, `conversion_rate`, `stat_profile`, `dedupe_key`, and `stage_thresholds` are present so those rules can be added later without a data migration.

## Project layout

```text
src/
  app/            providers, router, layouts
  components/     shared UI and shadcn-style primitives
  features/
    auth/         magic link, guest join, callback, guards, bootstrap
    join/         public join page and QR
    leaderboard/  seasonal standings
    events/       schedule, detail, RSVP
    profile/      character sheet, cards, avatar, toggle
    organizer/    season, events, mappings, attendance, close
  lib/            Supabase client, SWR/API, scoring, formatting
  types/          database and domain types
supabase/
  migrations/     schema, helpers, RPCs, RLS
  seed.sql        pilot community, season, mappings, titles, events
  tests/          pgTAP and integration SQL
```
