# Admin User Directory and 360 Detail

## Goal

Ship two read-only admin surfaces:

1. **User directory** at `/organizer/admin/users` with search, role/identity filters, sorting, server-side pagination, and an admin-only email column.
2. **User 360 detail** at `/organizer/admin/users/:profileId` showing identity, current character, season history, titles, event/award history, feedback submissions, and recent audit entries.

No role changes, account deletion, deactivation, or CSV export in this iteration.

## Scope

### In scope

- New admin-only SQL RPCs for directory and detail data.
- New admin-only routes and navigation entry under the organizer console.
- Read-only UI for both pages with loading, empty, and error states.
- English and Simplified Chinese translations.
- SQL integration tests for authorization and returned data.
- README route/security documentation and `CHANGELOG.md` Unreleased entries.

### Out of scope

- Editing users, roles, or admin emails.
- Deactivate/soft-delete/hard-delete user flows.
- CSV export.
- Feedback triage actions and a standalone full audit-log viewer.
- New tables or columns.
- Version bump or release tagging; changes go under `## [Unreleased]`.

## Current constraints

- `profiles` is readable by authenticated users, but `auth.users.email`, `auth.identities`, `app_feedback`, and admin-only audit views are not a client Data API surface.
- Existing `admin_app_feedback()` is the precedent: `security definer`, `set search_path = public, private`, `private.is_admin()` guard, revoke from `public, anon`, grant execute to `authenticated`.
- Admin identity is currently driven by `community_settings.admin_emails`; the profile role is authoritative at request time through `private.is_admin()`. The UI must not assume a cached `isAdmin` value is enough.
- Guest vs permanent identity is ambiguous: `profiles.joined_as_guest` is historical, while `auth.users.is_anonymous` is the current state. Filters use the current `is_anonymous` state; the UI may also show the historical "joined as guest" badge.
- The organizer console already uses `RequireOrganizer`; admin-only pages use the nested `RequireAdmin` guard.

## Design decisions

- Use two new `SECURITY DEFINER` RPCs rather than exposing auth tables or issuing many client-side queries:
  - `public.admin_user_directory(...)` returns typed rows for the list.
  - `public.admin_user_detail(p_profile_id uuid)` returns one JSONB object for the 360 view.
- Directory filtering, sorting, and pagination happen in SQL. Clamp `p_limit` to `1..100` and `p_offset` to `>= 0`.
- Directory identity filter values are `all`, `guest`, and `permanent`, based on `auth.users.is_anonymous`.
- Directory sort values are `name`, `joined`, `points`, and `last_seen`; default `name`.
- Return email only to admins. Guests show "Guest / no email".
- The detail page is read-only and uses the same RPC boundary as the directory.
- Detail sections are capped (events/awards 100, feedback 50, audit 25) and labeled as "latest N"; no section pagination in this iteration.

## Data contract

### `public.admin_user_directory`

Signature:

```sql
public.admin_user_directory(
  p_search text default null,
  p_role public.app_role default null,
  p_identity text default 'all',
  p_sort text default 'name',
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  display_name text,
  role public.app_role,
  adventure_mode boolean,
  joined_as_guest boolean,
  profile_created_at timestamptz,
  account_created_at timestamptz,
  email text,
  email_confirmed_at timestamptz,
  is_anonymous boolean,
  providers text[],
  last_sign_in_at timestamptz,
  current_season_id uuid,
  current_season_label text,
  positive_points integer,
  level integer,
  stage text,
  season_rank integer,
  total_count bigint
)
```

Behavior:

- Raise `Admin access required` unless `private.is_admin()`.
- Validate `p_identity` and `p_sort`; raise on invalid values.
- Current season: `community_settings.current_season_id`, falling back to the newest `active` season.
- Rank: `row_number() over (order by positive_points desc, created_at asc, id asc)` across current-season characters.
- Search matches `profiles.display_name` or `auth.users.email` with `ilike`, case-insensitive.
- Role filter applies `profiles.role`.
- Identity filter: `guest` = `coalesce(auth.users.is_anonymous, false)`; `permanent` = the inverse.
- Providers: aggregated `auth.identities.provider` values, or `[]` when none.
- `total_count` uses `count(*) over()` over the filtered set before limit/offset.
- Sorting must use static `CASE` expressions, not dynamic SQL.
- Cast `auth.users.email` to `text` (existing feedback migration needed this).

### `public.admin_user_detail`

Signature:

```sql
public.admin_user_detail(p_profile_id uuid)
returns jsonb
```

Return `null` when the profile does not exist. Otherwise return:

```jsonc
{
  "profile": { /* profiles row */ },
  "identity": {
    "email": "text|null",
    "email_confirmed_at": "timestamptz|null",
    "is_anonymous": true,
    "providers": ["email", "google"],
    "last_sign_in_at": "timestamptz|null",
    "account_created_at": "timestamptz|null"
  },
  "current_season": {
    "season": { /* seasons row */ },
    "character": { /* characters row */ },
    "rank": 1,
    "attended_events": 0
  },
  "season_history": [
    { "season_id": "...", "season_label": "S1", "season_name": "...", "season_status": "active",
      "starts_at": "...", "ends_at": "...", "character_id": "...", "status": "active",
      "positive_points": 0, "points_final": null, "level": 1, "stage": "novice",
      "rank_final": null, "total_stat_points": 4, "stat_totals": {}, "retired_at": null,
      "snapshot": {} }
  ],
  "titles": [
    { "profile_title_id": "...", "title_id": "...", "code": "...", "name": "...", "kind": "common",
      "bonus_points": 1, "stat_mode": "all", "stat_code": null, "event_id": null,
      "event_title": null, "season_id": "...", "season_label": "S1",
      "awarded_at": "...", "awarded_by": null, "awarded_by_name": null }
  ],
  "event_history": [
    { "event_id": "...", "event_title": "...", "season_id": "...", "season_label": "S1",
      "starts_at": "...", "ends_at": "...", "status": "published", "rsvp_status": "going",
      "attendance_status": "attended", "joined_at": "..." }
  ],
  "awards": [
    { "award_id": "...", "source": "attendance", "points": 10, "created_at": "...",
      "revoked_at": null, "revoked_reason": null, "event_id": "...", "event_title": "...",
      "title_id": null, "title_name": null, "character_id": "...", "season_id": "...",
      "awarded_by": null, "awarded_by_name": null }
  ],
  "feedback": [
    { "id": "...", "message": "...", "page_path": "/events", "created_at": "..." }
  ],
  "recent_audit": [
    { "id": "...", "action": "...", "entity_type": "...", "entity_id": "...",
      "metadata": {}, "created_at": "...", "actor_id": "...", "actor_name": "..." }
  ]
}
```

Behavior:

- Raise `Admin access required` unless `private.is_admin()`.
- `current_season` uses the same season resolution as the directory; `rank` and `attended_events` are for that season's character.
- `season_history` includes active and retired characters across all seasons, newest season first.
- `titles` joins `profile_titles`, `titles`, `seasons`, and the optional event and awarding profile.
- `event_history` comes from `event_participants` joined to events and seasons, newest first, limit 100.
- `awards` comes from the profile's characters' `point_awards`, including revoked rows, newest first, limit 100, with optional event and title names.
- `feedback` comes from `app_feedback` for the profile, newest first, limit 50.
- `recent_audit` matches `actor_id = p_profile_id`, `entity_type = 'profile' and entity_id = p_profile_id`, or `metadata->>'profile_id' = p_profile_id::text`; newest first, limit 25.
- Do not return feedback or audit data to non-admins under any path.

### Grants

Both functions:

```sql
revoke all on function ... from public, anon;
grant execute on function ... to authenticated;
```

No table grants change. All access goes through the RPCs.

## Implementation tasks

### 1. Migration

Create `supabase/migrations/20261205120000_admin_user_directory.sql`:

- Add `public.admin_user_directory(...)` and `public.admin_user_detail(...)`.
- Use `language plpgsql`, `stable`, `security definer`, `set search_path = public, private`.
- Guard with `private.is_admin()`.
- Add supporting indexes if query plans show a need:
  - `point_awards (character_id, created_at desc)` for detail awards and existing history.
  - `event_participants (profile_id, created_at desc)` for detail event history.
  - `audit_logs (actor_id, created_at desc)` for actor-based audit lookup.
- Do not add tables or columns.

### 2. SQL integration test

Add `supabase/tests/admin_user_directory.test.sql` following the existing rolled-back `do $$ ... $$;` pattern:

- Create admin, organizer, member, guest, and Google-identity users with profiles.
- Create an active season, characters with different points, an event, participants, titles, awards, feedback, and audit rows.
- Assert:
  - Organizer/member calls raise `Admin access required`.
  - Anon cannot execute either function.
  - Admin sees email, role, providers, current-season points/rank, and total count.
  - Name/email search, role filter, identity filter, sort, limit, and offset behave correctly.
  - Guest rows return a null email.
  - Detail returns non-empty season history, titles, event history, awards, feedback, and recent audit.
  - Detail returns `null` for an unknown profile.
  - Non-admin detail calls leak no email or feedback.
- Keep the transaction rolled back at the end.

### 3. Types

In `src/types/db.ts`:

- Add `AdminUserDirectoryRow`, `AdminUserDirectoryParams`, `AdminUserDirectoryResult`.
- Add `AdminUserDetail` and its nested section types, reusing `Character`, `Season`, `Title`, `PointAward`, `AuditLog`, and `Profile` where practical.
- Add both functions to `Database["public"]["Functions"]` with matching args/returns.

### 4. API layer

In `src/lib/api.ts`:

- Add `swrKeys.adminUserDirectory(params)` (stable serialized key) and `swrKeys.adminUser(profileId)`.
- Add `fetchAdminUserDirectory(params)` returning `{ rows, total }`.
- Add `fetchAdminUserDetail(profileId)` returning `AdminUserDetail | null`.
- Add `useAdminUserDirectory(params)` with `keepPreviousData: true` and no polling.
- Add `useAdminUserDetail(profileId)` with `keepPreviousData: false`.
- Use the existing `unwrap()` error handling where appropriate; handle a null detail explicitly.

### 5. Directory page

Create `src/features/admin/UserDirectoryPage.tsx`:

- `PageHeader` with admin eyebrow, "Users" title, and a read-only description.
- Filter bar in a `Card`:
  - Debounced search input by display name or email.
  - Role select: all, member, organizer, admin.
  - Account select: all, guest, permanent.
  - Sort select: name, joined, points, last seen.
  - Refresh button and result count.
- Responsive row list rather than a dense table:
  - Initials/avatar block, display name, email or guest label.
  - Role badge, guest/permanent badge, "You" badge for the signed-in admin.
  - Current season points/rank, joined date, last sign-in.
  - Link to `/organizer/admin/users/:profileId`.
- Pagination: previous/next with "Showing X–Y of N"; reset to page 1 when filters change.
- `LoadingBlock`, `EmptyState`, and `ErrorState` with retry.
- Keep all controls read-only; no role or delete actions.

### 6. Detail page

Create `src/features/admin/UserDetailPage.tsx`:

- Back link to the user directory and `PageHeader` with display name, role, email, and joined date.
- Actions: refresh and a link to the existing public profile `/profile/:id`.
- Sections, each in a `Card` with an empty state:
  1. Identity/account: email, confirmation, providers, current guest/permanent state, joined-as-guest history, account created, last sign-in.
  2. Current season: avatar, season label/dates, points, level, stage, rank, attended events, stat totals.
  3. Season history: season, status, points/final points, rank/final rank, level/stage, retired date.
  4. Titles: title name (localized when common), event, points/stat, season, awarded date.
  5. Event history: event title linking to `/events/:id`, date, RSVP/attendance status.
  6. Awards: source, points, event/title, created date, revoked badge and reason.
  7. Feedback: message, page path, created date.
  8. Recent audit: action, entity, actor, date, and collapsible metadata.
- Show "latest N" notes where sections are capped.
- Use `formatDateTime`, `localizedTitleName`, `stageName`, and `statShort` for consistent formatting.
- Handle null detail with an `EmptyState` ("Member not found").

### 7. Routing and navigation

In `src/app/App.tsx`:

- Lazy-load both pages.
- Add nested routes under `/organizer`:
  - `admin/users` wrapped in `RequireAdmin`.
  - `admin/users/:profileId` wrapped in `RequireAdmin`.

In `src/features/organizer/OrganizerLayout.tsx`:

- Add an admin-only `Users` link to `/organizer/admin/users` with a `Users` or `UserCog` icon.
- Extend the `labelKey` union with `"organizer.users"`.

### 8. i18n

- Add `organizer.users` to `en.ts` and `zh-CN.ts`.
- Add a complete `adminUsers` section in both locales covering:
  - Directory title/description, search, filters, sort labels, result/shown counts, previous/next, refresh, empty/error text.
  - Role and account labels, guest/no-email, joined-as-guest, "You".
  - Detail section titles, empty states, latest-N notes, revoked label, source labels, audit metadata, not-found text, public-profile link.
- Keep `zh-CN.ts` structurally identical to `en.ts`; the file uses `satisfies TranslationShape<typeof en>`.

### 9. Documentation and changelog

- README: add both routes to the route table and note that the directory/detail RPCs are admin-only and are the only path to email, feedback, and audit data.
- `CHANGELOG.md`: add two bullets under `## [Unreleased]` → `### Added`:
  - Admin-only user directory with search, role/identity filters, sorting, and pagination.
  - Admin-only 360 user detail with identity, progression, titles, event/award history, feedback, and recent audit.

### 10. Validation

Run:

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`
- `supabase test db` (or the specific new test against a local stack)

Manual smoke:

- Sign in as an admin; open `/organizer/admin/users`; verify search, filters, sort, pagination, and email visibility.
- Open a member, a guest, an organizer, and an admin; verify detail sections and null/empty handling.
- Sign in as an organizer; confirm the nav link is hidden and direct URLs show the admin guard.
- Confirm a guest with no email displays "Guest / no email" and cannot be found by email search.
- Confirm revoked awards and deleted event/title references render safely.

Optional e2e:

- Add `e2e/admin-users.spec.ts` asserting that `/organizer/admin/users` and a detail URL redirect to `/login` when unauthenticated.

## Security and guardrails

- Every read is gated by `private.is_admin()` inside the RPC; hidden nav is not the security boundary.
- `SECURITY DEFINER` functions use a fixed `search_path` and revoke execute from `public, anon`.
- No service-role key or direct `auth` schema access from the browser.
- No dynamic SQL; validate filter/sort values and use static `CASE` ordering.
- Clamp pagination to avoid unbounded result sets.
- Do not return feedback or audit rows for non-admin callers.
- Keep detail arrays capped and labeled.

## Edge cases

- Admin demoted mid-session: RPC denies; show the RPC error and retry after profile refresh.
- Guest linked to email: `is_anonymous` is false, so the account filters as permanent while the historical joined-as-guest badge remains visible.
- Missing current season or character: directory shows null points/rank; detail current-season section shows an empty state.
- Deleted events/titles: `point_awards.event_id` may be null; show "Deleted event" or omit the link.
- Empty display names: show "Unnamed member".
- Never-signed-in accounts: `last_sign_in_at` is null; show a dash.
- Large detail payload: capped sections keep the response bounded; split into sub-RPCs later if needed.
- Offset beyond the last page: the row list may be empty; reset the page when the total changes.

## Risks

- Reading `auth.users` and `auth.identities` couples the RPCs to Supabase auth internals. This is already accepted by `admin_app_feedback`; keep the queries minimal and cast `email` to `text`.
- The detail JSON shape is a new client contract; add TS types and SQL tests together to keep them aligned.
- Aggregate queries over `auth.identities`, characters, and awards may need the suggested indexes as the pilot grows; verify with `EXPLAIN` before adding them.
- Admin role changes remain SQL-managed outside this feature; the page must not imply that roles can be edited yet.

## Follow-ups (not this iteration)

- Role management and the admin-email list editor.
- Deactivate/soft-delete/hard-delete.
- CSV export.
- Standalone audit-log viewer and feedback triage.
- User editing and impersonation.
