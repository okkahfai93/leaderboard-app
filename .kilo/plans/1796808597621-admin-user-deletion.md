# Admin User Deletion

## Goal

Let an admin permanently delete a **member or organizer** account and all app data tied to it, while preserving community content and audit history. The delete must be admin-only, irreversible, and must remove the member's uploaded feedback images as well as every cascading database row.

## Decisions

- **Targets:** members and organizers only. Admin accounts are protected and cannot be deleted from the UI.
- **Confirmation:** the admin must type `DELETE` in the dialog. Show the target name and email.
- **Community content:** keep seasons, events, event series, and titles created by the user. Their `created_by` becomes `NULL` per the existing schema. Those events become admin-only to manage.
- **Audit:** preserve all existing `audit_logs` rows. The new deletion entry stores the target `profile_id`, role, and deleted-row counts only — no email or display name.
- **Storage:** delete every `feedback-images` object under `<profileId>/`, plus any paths referenced by the member's `app_feedback.image_paths`, before deleting the auth user.
- **Entry point:** a danger-zone card on `/organizer/admin/users/:profileId` only. No delete action in the directory table.
- **Implementation shape:** a new `admin-delete-member` Edge Function (service-role work: storage cleanup + trusted deletion) plus a `service_role`-only `admin_delete_member` RPC for the atomic database cleanup and auth-user delete. This mirrors the existing `admin-member-email` / `admin_finalize_member_email` split.

## Current context

- `public.profiles.id` references `auth.users(id) on delete cascade` (`supabase/migrations/20261202000000_init.sql:20`).
- Cascades already exist for characters, point awards (via characters), event participants, profile titles, app feedback, progression celebrations, and notifications.
- Authorship and audit references already use `ON DELETE SET NULL` (`supabase/migrations/20261202000400_fk_set_null.sql`).
- The SPA has no access to the service-role key; account/storage operations must run in an Edge Function. The existing pattern is `supabase/functions/admin-member-email/index.ts`.
- The admin detail page is already guarded by `RequireAdmin` (`src/app/App.tsx:186`).
- `adminUsers` copy lives in `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts`.
- The newest migration is currently `20261210000000_notifications.sql`; create the new migration with a **later** timestamp (for example `20261210000100_admin_delete_member.sql`) so hosted `db push` does not apply it out of order.

## Data deletion matrix

| Data | Result |
| --- | --- |
| `auth.users` | Deleted; cascades `auth.sessions`, identities, and refresh tokens |
| `public.profiles` | Cascaded from `auth.users` |
| `characters` | Cascaded |
| `point_awards` | Cascaded via `characters` |
| `event_participants` | Cascaded |
| `profile_titles` | Cascaded (titles awarded to the user) |
| `app_feedback` | Cascaded (message, contact email, image paths) |
| `progression_celebrations` | Cascaded |
| `notifications` | Cascaded when the table exists |
| `feedback-images/<uid>/*` | Deleted by the Edge Function before the DB delete |
| `seasons.created_by`, `events.created_by`, `event_series.created_by`, `titles.created_by` | `SET NULL`; content stays |
| `profile_titles.awarded_by`, `point_awards.awarded_by/revoked_by`, `audit_logs.actor_id`, `app_feedback.resolved_by` | `SET NULL` |
| `community_settings.admin_emails` | Target email removed case-insensitively if present |
| `audit_logs` | Preserved; new `admin_delete_member` entry with profile id, role, counts |

Outstanding access tokens are not retroactively invalidated; they remain valid until `exp`. Sessions and refresh tokens are removed.

## Implementation

### 1. Migration: `public.admin_delete_member`

Create a new migration after the newest existing migration, e.g. `supabase/migrations/20261210000100_admin_delete_member.sql`.

RPC signature:

```sql
create or replace function public.admin_delete_member(
  p_profile_id uuid,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
```

Behavior:

1. Verify `p_actor_id` has `profiles.role = 'admin'`; raise `Admin access required` otherwise. Follow the actor check pattern in `public.admin_finalize_member_email` (`supabase/migrations/20261205142000_admin_member_email.sql:63`).
2. Raise `Cannot delete your own account` if `p_profile_id = p_actor_id`.
3. Lock and load the target profile with `for update`; raise `Member not found` if absent.
4. Raise `Admin accounts cannot be deleted here` if `target.role = 'admin'`.
5. Read the target email from `auth.users`.
6. If the email is non-null, remove a case-insensitive match from `community_settings.admin_emails` using `update ... where id = true` and `unnest` / `array_agg`.
7. Count the rows that will cascade **before** deleting: `characters`, `point_awards` (via characters), `event_participants`, `profile_titles`, `app_feedback`, `progression_celebrations`. Do **not** count `notifications` so the RPC does not depend on that migration.
8. Write the audit entry with `private.audit(p_actor_id, 'admin_delete_member', 'profile', p_profile_id, jsonb_build_object('profile_id', p_profile_id, 'role', target.role, 'deleted', v_counts))`. No email or display name.
9. `delete from auth.users where id = p_profile_id;` — this cascades the profile and all child rows atomically with steps 6–8.
10. Return a `jsonb` summary: `profile_id`, `role`, `deleted` counts.

Permissions:

```sql
revoke all on function public.admin_delete_member(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.admin_delete_member(uuid, uuid)
  to service_role;
```

Acceptance criteria:

- The function exists and is executable only by `service_role`.
- A non-admin `p_actor_id` raises.
- An admin target raises.
- Deleting a member removes `auth.users`, `profiles`, and all cascading rows in one transaction.
- `admin_emails` no longer contains the target email after deletion.
- One `audit_logs` row with action `admin_delete_member` exists after deletion.

### 2. Edge Function: `supabase/functions/admin-delete-member/index.ts`

Model it on `supabase/functions/admin-member-email/index.ts` (CORS, JSON helpers, env checks, JWT verification, error codes).

Flow:

1. Accept `POST` with `{ profileId }`; reject other methods and invalid UUIDs.
2. Read `SUPABASE_URL`, `SUPABASE_ANON_KEY`/`SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`/`SUPABASE_SECRET_KEY`.
3. Create a caller client with the `Authorization` header and call `auth.getUser()`.
4. Load the caller's profile and require `role = 'admin'`; return `403 forbidden` otherwise.
5. Create a service client.
6. Load the target auth user via `auth.admin.getUserById(profileId)` and the target profile. Return `404 member_not_found` if either is missing.
7. Reject `profileId === user.id` (`409 cannot_delete_self`) and `targetProfile.role === 'admin'` (`409 admin_protected`). This must happen **before** any storage deletion.
8. Collect feedback image paths:
   - Select `image_paths` from `app_feedback` for the profile and flatten them.
   - List all objects in `feedback-images` under the `<profileId>/` prefix, paginating until fewer than the page limit. The app writes a flat `<uid>/<objectId>.<ext>` layout.
   - Union and dedupe the two path sets.
9. Remove the paths in batches with `service.storage.from("feedback-images").remove(...)`. If removal fails, return `502 storage_delete_failed` and do **not** delete the account.
10. Call `service.rpc("admin_delete_member", { p_profile_id: profileId, p_actor_id: user.id })`.
11. Map known errors:
    - `Admin access required` → `403 forbidden`
    - `Member not found` → `404 member_not_found`
    - `Admin accounts cannot be deleted here` → `409 admin_protected`
    - `Cannot delete your own account` → `409 cannot_delete_self`
    - storage/owner/foreign-key errors → `409 storage_objects_remain` with a message to remove remaining Storage objects
    - anything else → `502 delete_failed`
12. Return `200 { deleted: true, profileId, ...rpcResult }`.

Acceptance criteria:

- A non-admin caller gets `403` and no storage is touched.
- An admin target gets `409` and no storage is touched.
- A member with feedback images loses the folder and the feedback rows.
- A member with events keeps the events; their `created_by` is `NULL`.
- The function never exposes the service-role key to the SPA.

### 3. SPA API

In `src/lib/api.ts`:

- Add `deleteMember(profileId: string): Promise<{ profileId: string }>`.
- Invoke `supabase.functions.invoke("admin-delete-member", { body: { profileId } })`.
- Reuse the existing Edge Function error parsing from `attachMemberEmail` (read the response body's `error` when present); extracting a small shared helper is acceptable but not required.
- Throw when the response is missing `deleted: true`.
- Use `invalidateAll()` after success so the leaderboard, event RSVP counts, public profiles, admin directory, and feedback inbox all refresh.
- No change to `src/types/db.ts` is required because the SPA does not call the new RPC directly.

### 4. UI

Create `src/features/admin/MemberDeleteCard.tsx`:

- Props: `profile: Profile`, `identity: AdminUserIdentity`, optional `onDeleted?: () => void`.
- If `profile.role === "admin"`, render a compact destructive-styled card with `deleteAdminProtectedTitle` / `deleteAdminProtectedBody` and no delete button. This documents the policy where an admin might look for the action.
- For members/organizers:
  - Card title "Danger zone" with a `Trash2` icon and destructive border.
  - Copy explains that the account, profile, characters, points, titles, RSVPs, feedback, uploaded images, and notifications are deleted; events/series/titles/season they created are kept but become unowned; the action cannot be undone.
  - "Delete user" destructive button.
  - `Dialog` (matching `MemberEditCard`) with:
    - Title: `Delete {{name}} permanently?`
    - Description with the member name and email (or the guest label).
    - Destructive `Alert` with the full deletion/retention summary.
    - `Input` + `Label` requiring the exact text `DELETE`.
    - Cancel and destructive confirm buttons. Confirm is disabled until the text matches and while the request is in flight.
    - Spinner and `deleting` label while running.
  - On success: `toast.success`, `invalidateAll()`, then `navigate("/organizer/admin/users", { replace: true })` (or call `onDeleted` if provided).
  - On failure: `toast.error` with the server message; keep the dialog open so the admin can retry or cancel.
  - Reset the confirmation text whenever the dialog closes.

Integrate in `src/features/admin/UserDetailPage.tsx` after the final content grid:

```tsx
<MemberDeleteCard profile={profile} identity={identity} />
```

i18n keys under `adminUsers` in both `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts`:

- `deleteTitle`
- `deleteDescription`
- `deleteKeptNote`
- `deleteButton`
- `deleteDialogTitle`
- `deleteDialogBody`
- `deleteConfirmLabel`
- `deleteConfirmPlaceholder`
- `deleteConfirmAction`
- `deleting`
- `deleteSuccess`
- `deleteFailed`
- `deleteAdminProtectedTitle`
- `deleteAdminProtectedBody`

Keep the Chinese copy equivalent and natural; do not reuse the existing event-delete wording.

### 5. Tests

Add `supabase/tests/admin_delete_member.test.sql` (transaction + rollback, similar to `supabase/tests/admin_member_email.test.sql`):

- Create an admin, a member, and an organizer through `auth.users` so the profile trigger runs.
- Give the member a character, point award, event participant row, profile title, app feedback, and progression celebration.
- Assert a non-admin `p_actor_id` is rejected with `Admin access required`.
- Assert an admin target is rejected with `Admin accounts cannot be deleted here`.
- Delete the member and assert:
  - `auth.users` and `profiles` rows are gone.
  - Child rows are gone.
  - `auth.users` for the admin and organizer remain.
  - Events/series/titles/season they created remain with `created_by IS NULL`.
  - `community_settings.admin_emails` no longer contains the member's email.
  - One `audit_logs` row exists with `action = 'admin_delete_member'`, `actor_id = admin`, `entity_id = member`, and no email/display name in `metadata`.
- Assert `has_function_privilege('authenticated', 'public.admin_delete_member(uuid,uuid)', 'execute')` is false and `service_role` is true.
- Do not create `storage.objects` rows in this SQL test; storage cleanup is covered by the Edge Function smoke check.

Add `src/features/admin/MemberDeleteCard.test.tsx`:

- Admin profile renders the protected notice and no delete button.
- Member profile renders the danger zone and opens the dialog.
- Confirm is disabled until `DELETE` is typed.
- Successful confirm calls `deleteMember(profile.id)` and the success path; failure shows an error and does not navigate.
- Mock `@/lib/api`, `sonner`, and navigation following the existing Vitest component-test patterns.

Manual Edge Function smoke check:

1. Start local Supabase and serve `admin-delete-member`.
2. As an admin, delete a seeded member that has a feedback image.
3. Confirm the response is `200`, the `feedback-images/<uid>/` folder is empty, the profile/auth user are gone, and an audit row exists.
4. Repeat as a member (expect `403`) and against an admin profile (expect `409`).

### 6. Documentation and changelog

- `README.md`: add an "Admin member deletion" subsection near the existing admin email attach section. Document the `admin-delete-member` deploy (`supabase functions deploy admin-delete-member`), local serve command, admin-protection rule, storage cleanup, retained community content, preserved audit history, and the JWT-expiry caveat. Update the function list in the project layout.
- `README.md` security notes: mention that deletion goes through the Edge Function plus the `service_role`-only `admin_delete_member` RPC.
- `CHANGELOG.md`: add an `### Added` entry under `## [Unreleased]` (or the current unreleased section) following `AGENTS.md`, for example: "Admins can permanently delete a member or organizer from the user detail page, including uploaded feedback images and cascading account data."
- Do **not** add a `src/content/releaseNotes.ts` entry; admin tooling stays out of the in-app What's new page.

## Validation

Run from the repo root:

```bash
npm run typecheck
npm run lint
npm run test
npm run db:reset
npm run db:test
npm run build
```

Then apply the migration and deploy the function:

```bash
supabase db push
supabase functions deploy admin-delete-member
```

## Rollout

1. Apply the migration to the target environment.
2. Deploy the Edge Function.
3. Verify in the admin UI with a disposable member that has a character and a feedback image.
4. Confirm the audit entry and the preserved event/season rows with `created_by IS NULL`.

## Risks and notes

- **Non-atomic storage step:** Storage objects are removed before the database transaction. If the DB delete fails afterward, the member remains but their feedback images are already gone. Preflight checks minimize this; retrying the deletion is safe.
- **Direct auth delete:** The RPC deletes from `auth.users` so the cleanup is atomic. Supabase allows direct deletes and cascades sessions/identities. If a local/version check shows this is blocked, fall back to `auth.admin.deleteUser()` followed by a `service_role`-only cleanup RPC, accepting the same non-atomic caveat.
- **Orphaned events:** Deleting an organizer leaves their events with `created_by = NULL`; only admins can manage those events afterward. The UI copy must state this.
- **Existing JWTs:** Deleting the user stops new tokens and removes refresh tokens, but an already-issued access token remains valid until `exp`.
- **Migration order:** The new migration must sort after the newest existing migration; `supabase migration new` may generate an earlier timestamp because the notifications migration is dated 2026-12-10.
- **RPC exposure:** Keep `admin_delete_member` executable by `service_role` only. The Edge Function is the sole entry point and must verify the caller's admin role before touching storage.

## Out of scope

- Deleting admin accounts or the currently signed-in admin.
- Soft deletion, bans, or account deactivation.
- Reassigning event ownership to the deleting admin.
- Scrubbing existing audit history or legal/audit records.
- Deleting storage objects outside the `feedback-images` bucket.
- A delete action in the user directory list.
