# Single Community, Auto-Running Seasons, and Admin Role

## Goal

Remove the community-groups concept. The product is one implicit community, a list of events, and one global seasonal leaderboard. Seasons create, close, and roll over automatically. Organizers no longer set up a season before creating events. A real `admin` role can rename the current season and edit its start/end dates.

## Locked decisions

- No groups, group membership, group selection, or per-group leaderboards.
- One implicit community; one global seasonal leaderboard.
- Seasons auto-provision and auto-roll over every 12 weeks via `pg_cron`.
- No manual season setup and no manual close UI.
- Admin is a real role above organizer.
- Admin emails live in `community_settings.admin_emails text[]` and are managed by SQL. The database trigger assigns `admin` when a non-anonymous sign-up email matches. The list is authoritative: updating it promotes and demotes existing profiles.
- Admin can edit the current season name, start, and end. Label stays automatic. Organizers see those fields read-only.
- The next season starts at the rollover time and runs 12 weeks; the admin can edit its dates afterward.
- One community join slug remains. Event links use the event UUID, not a human-readable slug. There is no group slug and no slug-redirect history.
- Tournament group stages keep the word “group”; only community/tenant groups are removed.

## Current state and contradictions

- The database already has no `groups` table. `community_settings` is a singleton and there is one active season (`supabase/migrations/20261202000000_init.sql:46`).
- The leaderboard is already global within the community and season-scoped (`src/features/leaderboard/LeaderboardPage.tsx:63`).
- Setup friction is the explicit season form: `/organizer/events` blocks when no active season exists (`src/features/organizer/OrganizerEventsPage.tsx:88-100`) and `SeasonPage` creates the season (`src/features/organizer/SeasonPage.tsx:102-123`).
- The app has only `member` and `organizer` roles (`src/types/db.ts:3`), but the PRD already describes an `admin` role.
- The PRD, progression design, README, and pitch still describe groups as a sharing/guest/multi-tenant scope.

## 1. Database migrations

Create two migrations after `20261202001300_title_only_rebalance.sql`.

### Migration A: `20261202001400_admin_role.sql`

- Only add the enum value:
  - `alter type public.app_role add value if not exists 'admin';`
- Do not use `'admin'` in this migration. Keep the enum change in its own migration so the value is committed before later migrations use it.

### Migration B: `20261202001500_auto_season_admin.sql`

#### Community and admin data

- Add `community_settings.admin_emails text[] not null default '{}'`.
- Keep `organizer_email` for compatibility but stop using it for role assignment.
- If no community row exists, insert the default singleton:
  - name `Community Quest`, slug `community-quest`, `adventure_mode_default = false`.
- If `admin_emails` is empty and `organizer_email` is set, seed `admin_emails` from it.
- Backfill existing profiles whose `auth.users.email` matches `admin_emails` to `role = 'admin'`.

#### Role helpers

- Add `private.is_admin()` returning `current_role() = 'admin'`.
- Update `private.is_staff()` to return true for `organizer` or `admin`.
- Add `private.role_for_email(p_email text, p_is_anonymous boolean) returns public.app_role`:
  - anonymous → `member`
  - email in `community_settings.admin_emails` → `admin`
  - otherwise non-anonymous → `organizer`
  - compare case-insensitively with `lower()`; treat null or empty `admin_emails` as no admins
- Update `private.handle_new_user()` and `public.ensure_profile()` to use `role_for_email`.
- Update the guest-promotion branch in `ensure_profile`: a guest with a permanent identity becomes `admin` if their email matches, otherwise `organizer`.
- Add `private.sync_admin_roles()` and a trigger on `community_settings` after update of `admin_emails`:
  - promote matching non-anonymous profiles to `admin`
  - demote admins no longer in the list to `organizer`
  - leave members and guests alone
- Revoke execute on all new private helpers from `public`, `anon`, and `authenticated`.
- Grant execute on `private.is_admin()` to `anon, authenticated` so RLS policies can use it.

#### Season lifecycle

- Extract the body of `public.close_season` into `private.close_season_internal(p_season_id uuid, p_actor_id uuid)`:
  - keep the existing recompute, rank, snapshot, retire, season-status, and audit behavior
  - remove the staff check from the internal function
  - derive the audit action from `p_actor_id`: non-null → `close_season`, null → `auto_close_season`
- Rewrite `public.close_season(p_season_id uuid)`:
  - admin-only (`private.is_admin()`)
  - call `close_season_internal`
  - then call `private.ensure_active_season()` so a manual close still leaves a current season
  - keep the RPC for operations, but remove it from the UI
- Add `private.ensure_active_season() returns jsonb`:
  - lock the `community_settings` row with `for update`
  - read `current_season_id`; if it is null or points to a completed season, select the newest active season
  - if a usable season exists, set `current_season_id` to it
  - if that season is active and `ends_at > now()`, return it unchanged
  - if that season is active and `ends_at <= now()`, close it with `close_season_internal(id, null)` and then create the next season
  - if no usable season exists, create the next season
  - create the next season:
    - label `S<N>` where N is the next season number
    - name `Season <N>`
    - `starts_at = now()`, `ends_at = now() + interval '12 weeks'`
    - `status = 'active'`, `created_by = null`
  - set `community_settings.current_season_id` to the new season
  - audit `auto_rollover_season` with previous and new season ids
  - return `{ season_id, created, closed_season_id }`
  - make it idempotent and safe to call concurrently
- Add rollover locking:
  - `close_season_internal` keeps its `select ... for update` on the season row
  - `private.ensure_character_for` and `public.join_event` select the season row `for share` and re-check `status = 'active'` and `ends_at > now()` before writing
  - this prevents a character or award from being written after the season is closed
- Revoke execute on `private.ensure_active_season()` from `public`, `anon`, and `authenticated`; the cron job runs as `postgres`.

#### Cron

- Enable Supabase Cron / `pg_cron` before applying:
  - hosted: enable Cron under Dashboard → Integrations → Cron
  - local: ensure the extension is available, then let the migration run `create extension if not exists pg_cron;`
- Schedule `private.ensure_active_season()` every 5 minutes:
  - job name `auto-season-rollover`
  - schedule `*/5 * * * *`
  - command `select private.ensure_active_season();`
  - `cron.schedule` with the same job name replaces an existing job, so re-application is idempotent
- Verify after deploy that `cron.job` contains the job and that `cron.job_run_details` shows successful runs.
- If the extension cannot be enabled, stop the rollout: seasons will not roll over automatically.

#### RLS and grants

- `community_settings`:
  - revoke insert/update from `authenticated`
  - grant update on `name`, `slug`, `adventure_mode_default` to `authenticated`
  - keep the `is_staff()` update policy
  - do not grant select or update on `admin_emails` to `anon` or `authenticated`
- `seasons`:
  - revoke insert/update from `authenticated`
  - grant update on `name`, `starts_at`, `ends_at` to `authenticated`
  - replace organizer create/update policies with an admin-only update policy using `private.is_admin()`
  - drop the organizer create-season policy; seasons are created by the definer function
- `profiles`:
  - keep role changes server-only; do not add client update grants
- `join_event`:
  - reject when `v_season.status <> 'active'` or `v_season.ends_at <= now()`
- `public_event_preview`:
  - `joinable` must require `v_season.status = 'active'` and `v_season.ends_at > now()`

#### Seed

- Set `admin_emails` to the pilot admin email in `supabase/seed.sql`.
- Make the seed season insert idempotent or reuse the auto-created season so `supabase db reset` does not conflict with the migration defaults.
- Attach seeded events to `community_settings.current_season_id` rather than selecting a season by label.
- Update seed comments to explain that seasons auto-run and `organizer_email` is deprecated.

## 2. Rollout and first admin bootstrap

Apply migration A, then migration B. On a fresh hosted project:

1. Enable Supabase Cron before deploying.
2. Set the first admin list with SQL (SQL editor or service role):
   ```sql
   update public.community_settings
   set admin_emails = array['owner@example.com', 'ops@example.com'];
   ```
   The trigger promotes existing matching profiles immediately. Future non-anonymous sign-ups with those emails become `admin`.
3. If the admin has not signed up yet, setting the list is enough; the sign-up trigger assigns `admin`.
4. Verify the cron job:
   ```sql
   select jobname, schedule, command, active
   from cron.job
   where jobname = 'auto-season-rollover';
   ```
5. Verify the current season:
   ```sql
   select id, label, name, starts_at, ends_at, status
   from public.seasons
   where status = 'active';
   ```
6. On an existing deployment, migration B seeds `admin_emails` from `organizer_email` if the list is empty. Replace the placeholder value before relying on admin access.
7. Announce the first rollover: an already-expired active season will close on the first cron run and a new season will start. Old standings and snapshots remain in the database but are not browsable in the app.

If `admin_emails` is empty, no account is admin. The SQL list is the only way to create the first admin.

## 3. Types and API client

- `src/types/db.ts`: `AppRole = "member" | "organizer" | "admin"`.
- `src/features/auth/AuthProvider.tsx`:
  - `isOrganizer` is true for `organizer` or `admin`
  - add `isAdmin: profile?.role === "admin"`
- `src/features/auth/guards.tsx`:
  - `RequireOrganizer` allows `admin`
  - update access copy to say admin or organizer
- `src/lib/api.ts`:
  - remove `createSeason`
  - change `updateSeason` to accept only `name`, `startsAt`, `endsAt`
  - remove the `closeSeason` wrapper if it becomes unused
  - keep `fetchSettings` selecting only `id,name,slug,adventure_mode_default,current_season_id`
  - keep `fetchCurrentSeason` fallback behavior
- Update all `profile?.role === "organizer"` UI checks to use `isOrganizer` or include `admin`.

## 4. Frontend behavior

### SeasonPage

- Remove the “Create 12-week season” flow and `createSeason` import.
- Keep the community identity card for name, slug, and Adventure Mode default.
- Make season label read-only.
- For admins, make season name, start, and end editable; for organizers, render them read-only.
- Save community settings for all staff, and save season fields only for admins.
- Replace the completed-season setup warning with a short note that seasons roll over automatically.
- Update the page title/copy to “Season and community settings” and explain the 12-week auto cadence.

### OrganizerEventsPage

- Remove the “No active season” empty state and the link to season setup.
- Use the current season; if it is genuinely missing, show an error/retry state, not a create-season CTA.
- Keep quick-event and new-event flows unchanged.

### OrganizerOverviewPage

- Remove the “Create the season” empty state.
- Remove the “Close season” quick link and checklist item.
- Remove the “Community identity and join slug” checklist item.
- Show the current season and the next rollover date.
- Update quick links and copy to “Season & community”, “Events”, “Stat mappings”.

### OrganizerLayout and routing

- Remove the Close nav link.
- Update the subtitle to “Organizer console · one community, one auto-running season”.
- Replace the `/organizer/close` route with a redirect to `/organizer/season` for old bookmarks.
- Remove the `ClosePage` import and delete `src/features/organizer/ClosePage.tsx`.

### Member surfaces

- `LeaderboardPage`: remove the “Set up the season” CTA; empty state should point to events or the join link.
- `EventsPage`: remove “No season yet” setup copy; use admin-aware organizer checks.
- `JoinPage`: keep the settings error as a fallback; the migration guarantees a community row.
- `SetupPage`: replace `organizer_email` wording with `admin_emails` and SQL-managed admin setup.

## 5. Documentation

Keep tournament “groups” terminology. Remove only community/tenant groups.

### `docs/PRD.md`

- Add a short “Product model” statement: one implicit community, events, one global seasonal leaderboard, no group selection.
- Remove group creation/management, group membership, group pages/settings, group-scoped roles, and group-scoped data from the functional requirements.
- Replace pilot-scope language with one community and a 12-week auto-running season; remove “one group” and “one-week season” wording.
- Sharing:
  - one stable community join URL using the community slug
  - each published event has a stable public URL using the event UUID
  - remove human-readable event slugs and group/event slug-redirect requirements
  - state that changing the community slug invalidates previously shared links until redirects are added later
- Guest access is scoped to the community, not a group.
- Adventure Mode default is community-wide.
- Feed targeting is by event or the whole community, never by group.
- Update user stories, glossary, and FAQ: replace group with community; remove group creation, membership, and group-rename questions.
- Update data requirements: no groups table, no `group_id`, no group slugs; the community is a singleton.
- Remove `group_id` from analytics events entirely; do not replace it with a constant unless a later requirement needs it.
- Add the admin role: admin and organizer both access the organizer console; only admin can edit the current season name, start, and end; admin emails are SQL-managed. Do not add a moderator role in this change.
- Update the release plan: remove group URLs and multi-group work; add auto-running seasons, no manual close UI, and the admin role.
- Remove or rephrase the “Group default policy” remaining question.
- Add “group creation, membership, and per-group leaderboards” to non-goals.

### `docs/ADVENTURE_PROGRESSION.md`

- Replace “group owner” with “admin”.
- Replace “group default mode” with “community default mode”.
- Note that seasons auto-create and roll over.

### `docs/README.md`

- Replace “one-group” with “one-community”.
- Replace deferred “multi-group support” with “multiple communities/groups are not in the model”.
- Add admin role and the 12-week auto-season lifecycle to the current-build summary.
- Remove any claim that the pilot uses a one-week season or manual season close.

### `README.md`

- Update the organizer/admin role section: non-anonymous accounts are organizers; emails in `community_settings.admin_emails` are admins; the list is SQL-managed.
- Add the first-admin bootstrap SQL and note that an empty list means no admin.
- Update the routes and commands sections: `/organizer/season` is settings, `/organizer/close` redirects, seasons auto-run every 12 weeks.
- Update the security model for admin-only season updates, column-level grants, and SQL-managed admin emails.
- Update “Out of scope” to say no group selection, no group-scoped leaderboards, and no human-readable event slugs.
- Document that changing the community slug invalidates old join links until redirects are added.
- Document the cron verification query and how to inspect `cron.job_run_details`.

### `docs/pitch.html`

- Replace “including at least one group in Standard Mode” with community/cohort wording.
- Update season setup copy to say seasons run automatically and admins can rename/edit dates.
- Keep generic uses such as “study groups” and tournament group stages.

### `CHANGELOG.md`

- Add an entry for the single-community model, auto seasons, and admin role.

## 6. Validation

### Database

- Run `supabase db reset` and `supabase test db`.
- Add or update SQL tests:
  - non-anonymous sign-up with an admin email becomes `admin`
  - non-anonymous sign-up without an admin email becomes `organizer`
  - anonymous sign-up stays `member`
  - changing `admin_emails` promotes and demotes existing profiles
  - organizer cannot update season name/start/end
  - admin can update season name/start/end
  - organizer cannot update `admin_emails`
  - `anon` and `authenticated` cannot select `admin_emails`
  - `ensure_active_season()` creates S1 when no season exists
  - expired active season is closed, characters retire, and S2 is created
  - a completed current season with an existing active season reuses that active season instead of creating another
  - repeated `ensure_active_season()` calls are idempotent
  - `join_event` rejects an event whose season has ended
  - `ensure_character_for` rejects a character after the season is closed
  - `public_event_preview.joinable` is false for an ended season
  - retired snapshots remain unchanged
  - cron job exists with the expected schedule
- Manually run `select private.ensure_active_season();` and verify the return and audit log.

### Application

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- E2E/manual:
  - fresh database: organizer opens the console and can create an event immediately
  - organizer cannot edit season name/dates
  - admin can rename the season and change start/end
  - setting an end date in the past triggers rollover on the next cron run
  - after rollover, the leaderboard is empty for the new season and the old season remains in the database
  - no Close link or season-create CTA remains

## Risks and notes

- `pg_cron` is required. Verify the extension, `cron.job`, and `cron.job_run_details` on local and hosted Supabase; without it, seasons do not roll over.
- If `admin_emails` is empty, no one is admin. Document the SQL update and the sync trigger.
- The `admin_emails` list is authoritative. Removing an email demotes that profile to organizer; adding one promotes it. Role changes apply on the next request/profile refresh.
- Rollover is irreversible. Admins can extend the current end date before it passes.
- There is no maintenance/pause mode and no gap between seasons. Extend the end date to delay rollover.
- There is no archive UI; old seasons remain in the database but are not browsable from the app.
- Cron audits use a null actor because there is no signed-in user.
- Changing the community slug invalidates previously shared join links. Slug redirects are not part of this change.
- Event public links use the event UUID; there are no human-readable event slugs.
- Tournament group stages and generic “study groups” wording are intentionally unchanged.
- Do not read, search, or edit `_deprecated/`.

## Open questions

None. The decisions above are locked for this implementation.
