# App Feedback with Admin-Only Inbox

## Goal

Add general in-app feedback: a signed-in member can submit a plain-text message about the app, and only `admin` accounts can read submissions. This is **app feedback**, not per-event feedback.

## Locked Decisions

- Submission content: required message only, plus an automatically captured page path. No rating, category, or contact email field.
- Submitters: any signed-in profile, including name-only guests. Unauthenticated visitors are redirected to sign in.
- Admin visibility: admins see the submitter's display name and account email (email is null for anonymous guests).
- Admin actions: read-only inbox. No status, filtering, notes, delete, or moderation in this MVP.
- Member surface: `/feedback`, linked from the account menu and the app footer.
- Admin surface: `/organizer/feedback`, reachable from an admin-only item in the existing organizer console.
- Enforcement: server-side RLS/privilege checks are authoritative; hiding UI is secondary.
- Event feedback (PRD EVT-10/EVT-11) remains out of scope.

## Current State and Prerequisites

- `public.app_role` already includes `admin`; `src/types/db.ts` already includes it, `AuthProvider` exposes `isAdmin`, and `RequireOrganizer` allows admins. These changes are currently uncommitted in the working tree.
- If implementation starts from a checkout without that admin work, land `20261202001400_admin_role.sql`, `20261202001500_auto_season_admin.sql`, and the matching `AppRole`/`isAdmin`/guard changes first.
- `RequireAdmin` does not exist yet.
- No feedback table, API, route, or UI exists.
- `supabase/tests/rls.test.sql` already has uncommitted admin-related assertions; update its `plan(...)` count rather than overwriting those changes.

## Implementation Tasks

### 1. Database migration

Create `supabase/migrations/20261202001600_app_feedback.sql`.

Table:

```sql
create table public.app_feedback (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  message text not null,
  page_path text,
  created_at timestamptz not null default now(),
  constraint app_feedback_message_length check (char_length(btrim(message)) between 1 and 2000),
  constraint app_feedback_page_path_length check (page_path is null or char_length(page_path) <= 300)
);
```

- Add `app_feedback_created_at_idx` on `(created_at desc)` for the inbox.
- Add `app_feedback_profile_id_idx` on `(profile_id)` for FK/cascade lookups.
- Enable RLS.
- Revoke all table privileges from `public`, `anon`, and `authenticated`. The table is not a direct Data API surface; reads and writes go through the RPCs below.

Submission RPC:

- `public.submit_app_feedback(p_message text, p_page_path text default null) returns public.app_feedback`
- `security definer`, explicit `set search_path = public, private`.
- Require `auth.uid()`.
- Trim `p_message`; reject empty or over 2000 characters.
- Trim `p_page_path`; reject over 300 characters.
- Ensure the caller has a profile (call `public.ensure_profile()` or otherwise guarantee the FK) before inserting.
- Insert `profile_id = auth.uid()` and return the inserted row.
- Revoke execute from `public` and `anon`; grant execute to `authenticated`.

Admin list RPC:

- `public.admin_app_feedback()` returning `table (id uuid, message text, page_path text, created_at timestamptz, submitter_name text, submitter_email text)`
- `security definer`, explicit `set search_path = public, private`.
- Reject callers where `private.is_admin()` is false with `Admin access required`.
- Join `public.app_feedback` to `public.profiles` for `display_name` and `auth.users` for the current email.
- Return newest first, limited to the 200 most recent rows.
- Revoke execute from `public` and `anon`; grant execute to `authenticated`.

Do not add an update/delete RPC or table grant; the inbox is read-only.

### 2. Types

In `src/types/db.ts`:

```ts
export interface AppFeedback {
  id: string;
  profile_id: string;
  message: string;
  page_path: string | null;
  created_at: string;
}

export interface AdminAppFeedbackRow {
  id: string;
  message: string;
  page_path: string | null;
  created_at: string;
  submitter_name: string;
  submitter_email: string | null;
}
```

- Add `app_feedback` to `Database["public"]["Tables"]`.
- Add both RPCs to `Database["public"]["Functions"]`:
  - `submit_app_feedback`: `{ p_message: string; p_page_path?: string | null }` returning `AppFeedback`.
  - `admin_app_feedback`: no args, returning `AdminAppFeedbackRow[]`.

### 3. API client

In `src/lib/api.ts`:

- Add `adminFeedback: "admin-app-feedback"` to `swrKeys`.
- Add `submitAppFeedback(input: { message: string; pagePath?: string | null }): Promise<AppFeedback>` calling `submit_app_feedback`.
- Add `fetchAdminAppFeedback(): Promise<AdminAppFeedbackRow[]>` calling `admin_app_feedback` and using `unwrap`.
- Add `useAdminAppFeedback()` using `liveSwrOptions` so the inbox refreshes while open.
- Do not add a direct `.from("app_feedback")` query.

### 4. Admin guard

In `src/features/auth/guards.tsx`, add `RequireAdmin`:

- Show `FullPageSpinner` while auth/profile loads.
- Redirect to `/login` when there is no session.
- Render a permission-denied `EmptyState` when `profile?.role !== "admin"`.
- Otherwise render children.
- Keep `RequireOrganizer` allowing both `organizer` and `admin`.

### 5. Member feedback page

Create `src/features/feedback/FeedbackPage.tsx`:

- `PageHeader` with title `Send feedback` and copy that submissions are read only by admins.
- `Card` containing a `Textarea`, character counter (`max 2000`), and submit button.
- Disable submit while empty/over limit or while saving.
- On submit, call `submitAppFeedback({ message: trimmed, pagePath: window.location.pathname })`.
- Use the existing `toast` pattern: success message, then clear the textarea.
- Show a short privacy note: the admin can see the submitter's name/email and the captured page.
- Use `LoadingBlock`/`ErrorState` only if additional data is introduced; the form itself does not need a data fetch.

### 6. Admin feedback inbox

Create `src/features/feedback/AdminFeedbackPage.tsx`:

- Use `useAdminAppFeedback()`.
- `PageHeader` eyebrow `Admin only`, title `App feedback`, and a refresh action using `mutate`.
- Loading: `LoadingBlock`.
- Error: `ErrorState` with retry.
- Empty: `EmptyState` with `No feedback yet` and copy that member submissions appear here.
- List each submission newest first in a `Card`/row:
  - message as plain text
  - submitter display name
  - submitter email or `Guest / no email`
  - page path in a muted monospace style
  - timestamp via `formatDateTime`
- Read-only: no buttons that mutate a submission.
- Do not add filters, status tabs, or pagination in this MVP.

### 7. Routes and navigation

In `src/app/App.tsx`:

- Import `RequireAdmin`, `FeedbackPage`, and `AdminFeedbackPage`.
- Add `/feedback` under `AppLayout` wrapped in `RequireAuth`.
- Add `feedback` under the existing `/organizer` route wrapped in `RequireAdmin`.

In `src/app/layouts/AppLayout.tsx`:

- Add a `Send feedback` item to the account dropdown linking to `/feedback`.
- Add a footer link to `/feedback`.

In `src/features/organizer/OrganizerLayout.tsx`:

- Read `isAdmin` from `useAuth()`.
- Add an admin-only `Feedback` nav link to `/organizer/feedback` using an inbox/message icon.
- Keep the link hidden from organizers, not just blocked by the route guard.

### 8. Docs

- `README.md`: add `/feedback` and `/organizer/feedback` to the routes table; document that app feedback is admin-only; change the out-of-scope wording from `feedback` to `event feedback`.
- `docs/README.md`: add app feedback to the built-today list and keep event feedback in deferred.
- `CHANGELOG.md`: add an Unreleased `Added` entry for app feedback and the admin-only inbox.
- Do not edit `_deprecated/`.

## Validation

### Database

Create `supabase/tests/app_feedback.test.sql` (transaction + rollback) covering:

- A signed-in member can submit a message; the row belongs to `auth.uid()`.
- An anonymous Supabase guest can submit.
- Empty and over-2000-character messages are rejected.
- A member cannot call `admin_app_feedback()` (`Admin access required`).
- An admin can list submissions and sees message, page path, display name, email, and timestamp.
- An organizer cannot call `admin_app_feedback()`.
- Direct `select`/`insert` on `public.app_feedback` is denied to `authenticated`.
- `anon` cannot execute `submit_app_feedback`.

Update `supabase/tests/rls.test.sql`:

- Add assertions that RLS is enabled on `app_feedback`, table privileges are absent for `anon`/`authenticated`, and the two RPC execute grants are correct.
- Increase `plan(...)` to match the exact number of assertions.

Run with local Supabase:

```bash
supabase db reset
supabase test db
```

### Application

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

### Manual checks

- Signed-in member sees `Send feedback` in the account menu and footer, submits successfully, and can submit again later.
- Name-only guest can submit.
- Organizer cannot see the admin Feedback nav item or open `/organizer/feedback`.
- Admin sees the Feedback nav item, opens `/organizer/feedback`, and sees name, email, page path, message, and timestamp.
- Submissions are not visible on any member, leaderboard, profile, or event surface.
- Anonymous visitor opening `/feedback` is redirected to login.

## Risks and Edge Cases

- **Admin-role dependency:** the feature depends on the existing admin work; starting from a checkout without it requires landing that work first.
- **Email exposure:** email is returned only by the admin-checked RPC, never stored on `app_feedback` and never exposed through a table query.
- **XSS:** messages are rendered as plain React text, never as HTML or Markdown.
- **Abuse:** authenticated-only submission and DB length checks are the only limits; rate limiting is out of scope.
- **Scale:** the inbox returns at most 200 rows and has no pagination/search; acceptable for the pilot.
- **Read-only:** admins cannot mark feedback handled in this version. Add status/moderation later if the pilot needs triage.
- **Event feedback:** per-event ratings and comments remain unimplemented and out of scope.
