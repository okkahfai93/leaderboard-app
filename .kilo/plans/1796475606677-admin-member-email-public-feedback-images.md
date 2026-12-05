# Admin Member Email Attach, Public Feedback, Feedback Images, and Resolution Archive

## Goal

Ship four related capabilities:

1. Admins can edit a member's display name and attach or replace the member's login email. Attaching a confirmed email converts a name-only guest into a permanent account and promotes the profile to organizer (or admin when the email is in `community_settings.admin_emails`).
2. A public feedback link lets signed-in members and signed-out visitors submit feedback. Signed-out visitors use a name-only anonymous session, matching the existing guest-join model.
3. Feedback accepts up to 3 images per submission, stored privately in Supabase Storage and viewed by admins through signed URLs.
4. Admins can resolve feedback with an optional note. Resolved feedback moves to an Archive view and can be restored to Open. Resolution metadata is retained and audited.

## Decisions Locked

- Admin email changes are admin-attested and confirmed immediately (`email_confirm: true`). Every change is audited.
- Admins edit display name and email only. Role is server-derived and never directly editable.
- Email changes for accounts that have a non-email OAuth identity (for example Google) are blocked; the provider owns that address. An admin also cannot change another admin's email from this UI.
- Public feedback uses `signInAnonymously()` with the existing Turnstile CAPTCHA. The visitor enters a display name and an optional contact email. The contact email is stored on the feedback row; it does not attach an identity.
- Feedback images: maximum 3, 5 MB each, PNG/JPEG/WebP, private bucket, admin signed URLs.
- Feedback resolution is admin-only. Store `resolved_at`, `resolved_by`, and an optional `resolution_note` (max 1000 characters). The admin inbox has Open and Archive tabs. Restoring clears the resolution fields; the audit log retains resolve/restore history.
- Reusing an email that already belongs to another account is rejected. Account merge/claiming remains out of scope.
- No release version bump; update `CHANGELOG.md` under `Unreleased`.

## Architecture

### Admin member email attach

The SPA only has the anon key, so it cannot call the Supabase Admin API. Add one Supabase Edge Function, `admin-member-email`, using the service-role key that Supabase injects into Edge Functions.

Flow:

1. Admin submits the target profile id and new email from the admin user detail page.
2. Client calls `supabase.functions.invoke("admin-member-email", { body: { profileId, email } })`.
3. Edge Function validates the caller JWT, loads the caller's own profile with a caller-scoped client, and rejects non-admins.
4. Service-role client loads the target auth user and app profile.
5. Reject when the target has a non-email/anonymous OAuth provider, or when the target is a different admin.
6. Call `auth.admin.updateUserById(profileId, { email, email_confirm: true })`. GoTrue creates/updates the email identity and clears `is_anonymous` for anonymous users.
7. Call the service-role-only RPC `admin_finalize_member_email` to reconcile the app role and write an app audit row.
8. Return the updated profile and revalidate admin directory/detail SWR caches.

If step 7 fails after the email update, return a partial-failure error. The role will still promote on the member's next `ensure_profile()` call; finalize is safe to retry (audit rows may duplicate).

### Public feedback link

- Add public route `/feedback/public` outside `AppLayout`.
- Signed-in visitors see the composer immediately.
- Signed-out visitors see name, optional contact email, message, images, and Turnstile. Submitting first calls `supabase.auth.signInAnonymously({ options: { captchaToken, data: { display_name } } })`, then uploads images and submits feedback.
- The admin feedback inbox gets a share dialog with the public URL and a QR code.

### Feedback images

- Private bucket `feedback-images`.
- Object path: `<auth.uid()>/<uuid>.<ext>`.
- Upload directly from the browser with the current session (anonymous guests use the `authenticated` role).
- Store object paths in `app_feedback.image_paths`.
- Admins generate short-lived signed URLs for display.
- On a failed feedback insert after uploads, delete the uploaded objects.

### Feedback resolution and archive

- `app_feedback` gains `resolved_at`, `resolved_by`, and `resolution_note`.
- Admin RPCs resolve and restore entries. Resolve accepts an optional note; restore clears the resolution fields.
- `admin_app_feedback(p_view)` filters server-side: `open` (default) or `archive`. This prevents old resolved rows from crowding open rows out of the 200-row limit.
- Resolve and restore actions write audit rows with the feedback id, admin actor, note, and previous state.
- The admin inbox shows Open and Archive tabs. Archive rows show resolver, resolved time, and note; open rows show a Resolve action.

## Ordered Tasks

### 1. Database: feedback fields, RPCs, and storage

Create `supabase/migrations/20261205140000_feedback_public_images.sql`:

- Add to `public.app_feedback`:
  - `contact_email text`
  - `image_paths text[] not null default '{}'`
  - `resolved_at timestamptz`
  - `resolved_by uuid references public.profiles (id) on delete set null`
  - `resolution_note text`
- Add constraints:
  - `contact_email` length <= 254.
  - `cardinality(image_paths) <= 3`.
  - `resolution_note` length <= 1000.
- Add an index for the inbox views: `(resolved_at nulls first, created_at desc)` or separate partial indexes for open and resolved.
- Replace `public.submit_app_feedback` with:
  - `p_message text`, `p_page_path text default null`, `p_contact_email text default null`, `p_image_paths text[] default '{}'`.
  - Trim message and page path as today.
  - Normalize contact email to trimmed lowercase; validate a basic email shape and length.
  - Normalize image paths, reject empty entries, reject more than 3, reject paths longer than 300 chars, and require each path to start with `auth.uid()::text || '/'`.
  - Keep `ensure_profile()` and the existing owner insert.
- Drop and recreate `public.admin_app_feedback(p_view text default 'open')` because its signature and return type change. Add `profile_id uuid`, `contact_email text`, `image_paths text[]`, `resolved_at timestamptz`, `resolved_by uuid`, `resolver_name text`, and `resolution_note text` to the return table. Validate `p_view` as `open` or `archive`; filter by `resolved_at is null` or not. Preserve the admin check, ordering, limit, and grants.
- Replace `public.admin_user_detail(uuid)` to include `contact_email`, `image_paths`, `resolved_at`, `resolved_by`, `resolver_name`, and `resolution_note` in the `feedback` JSON array.
- Re-grant execute as appropriate: `submit_app_feedback` to `authenticated`; `admin_app_feedback` and `admin_user_detail` to `authenticated`; never `anon`.

Create `supabase/migrations/20261205141000_feedback_storage.sql`:

- Insert/update the `feedback-images` bucket in `storage.buckets`:
  - `public = false`
  - `file_size_limit = 5242880`
  - `allowed_mime_types = {image/png,image/jpeg,image/webp}`
- Policies on `storage.objects`:
  - Insert: `bucket_id = 'feedback-images'` and first folder segment equals `auth.uid()::text`.
  - Select: same bucket and (owner folder or `private.is_admin()`).
  - Delete: same bucket and (owner folder or `private.is_admin()`).
- No update/upsert policy.

Create `supabase/migrations/20261205142000_admin_member_email.sql`:

- `public.admin_update_member_profile(p_profile_id uuid, p_display_name text)`:
  - Check `private.is_admin()`.
  - Validate display name length 1-60.
  - Update `profiles.display_name` only.
  - Write `private.audit(...)` with action `admin_update_member_profile`.
  - Return the profile.
  - Grant execute to `authenticated`.
- `public.admin_finalize_member_email(p_profile_id uuid, p_actor_id uuid, p_old_email text, p_new_email text)`:
  - Verify `p_actor_id` is an admin.
  - Call `private.promote_member_with_permanent_identity(p_profile_id)`.
  - Call `private.sync_admin_roles()` so `admin_emails` remains authoritative.
  - Write `private.audit(...)` with action `admin_attach_member_email`, entity `profile`, metadata `{ profile_id, old_email, new_email }`.
  - Return the updated profile as jsonb.
  - Revoke from `public`, `anon`, and `authenticated`; grant execute only to `service_role`.

Create `supabase/migrations/20261205143000_feedback_resolution.sql`:

- `public.admin_resolve_feedback(p_feedback_id uuid, p_note text default null)`:
  - Check `private.is_admin()`.
  - Reject unknown feedback ids.
  - Trim the note and reject notes longer than 1000 characters.
  - Set `resolved_at = now()`, `resolved_by = auth.uid()`, and `resolution_note`.
  - Write `private.audit(...)` with action `admin_resolve_feedback` and metadata `{ feedback_id, note }`.
  - Return the updated feedback row.
  - Grant execute to `authenticated`.
- `public.admin_reopen_feedback(p_feedback_id uuid)`:
  - Check `private.is_admin()`.
  - Reject unknown feedback ids.
  - Clear `resolved_at`, `resolved_by`, and `resolution_note`.
  - Write `private.audit(...)` with action `admin_reopen_feedback` and metadata `{ feedback_id, previous_resolved_at, previous_resolved_by, previous_note }`.
  - Return the updated feedback row.
  - Grant execute to `authenticated`.

### 2. Edge Function

Create `supabase/functions/admin-member-email/index.ts`:

- Import `@supabase/supabase-js` at the pinned project version (`npm:@supabase/supabase-js@2.120.0`).
- Handle `OPTIONS` with permissive CORS headers and `POST` only.
- Validate `profileId` as a UUID and normalize the email.
- Require `Authorization`; create a caller-scoped client with the anon key and the caller's header.
- Call `auth.getUser()` and load `profiles.role` for the caller. Reject unless `role === "admin"`.
- Use a service-role client to:
  - `auth.admin.getUserById(profileId)`.
  - Load the target `profiles.role`.
  - Reject if target is a different admin.
  - Reject if target identities include any provider other than `anonymous` or `email`.
  - Capture `oldEmail`.
- Call `auth.admin.updateUserById(profileId, { email, email_confirm: true })`.
- Call `rpc("admin_finalize_member_email", { p_profile_id, p_actor_id, p_old_email, p_new_email })`.
- Return `{ profile }` and map known errors:
  - Duplicate email -> actionable "email already belongs to another account".
  - Missing target -> 404.
  - Non-admin -> 403.
  - Missing auth -> 401.
- Never return or log the service-role key.

Document local and hosted deployment in `README.md`:
- `supabase functions serve admin-member-email`
- `supabase functions deploy admin-member-email`

### 3. Types and client API

Update `src/types/db.ts`:

- `AppFeedback`: add `contact_email: string | null`, `image_paths: string[]`, `resolved_at: string | null`, `resolved_by: string | null`, `resolution_note: string | null`.
- `AdminAppFeedbackRow`: add `profile_id`, `contact_email`, `image_paths`, `resolved_at`, `resolved_by`, `resolver_name`, `resolution_note`.
- `AdminUserFeedbackRow`: add `contact_email`, `image_paths`, `resolved_at`, `resolved_by`, `resolver_name`, `resolution_note`.
- `Database.public.Functions.submit_app_feedback`: add the new optional args.
- `Database.public.Functions.admin_app_feedback`: add the `p_view` arg.
- `Database.public.Functions.admin_resolve_feedback` and `admin_reopen_feedback`.

Update `src/lib/api.ts`:

- `submitAppFeedback` accepts `contactEmail` and `imagePaths`.
- `attachMemberEmail(profileId, email)` calls `supabase.functions.invoke`.
- `updateMemberDisplayName(profileId, displayName)` calls the new RPC.
- `fetchAdminAppFeedback(view)` passes `p_view`.
- `resolveAppFeedback(feedbackId, note)` and `reopenAppFeedback(feedbackId)` call the new RPCs.
- Invalidate open/archive feedback caches after resolve/restore.
- `fetchFeedbackImageUrls(paths)` calls `supabase.storage.from("feedback-images").createSignedUrls(paths, 3600)` and returns a path-to-URL map.
- Add `useFeedbackImageUrls(paths)` with an SWR key derived from the paths; do not revalidate on focus.
- Invalidate admin detail and directory caches after member edits.

Add helpers:

- `src/lib/feedback-share.ts`: `publicFeedbackUrl()` returning `${window.location.origin}/feedback/public`.
- `src/lib/feedback-images.ts`: constants for max count/size, accepted MIME types, extension helper, and validation used by the composer.

### 4. UI

Shared composer `src/features/feedback/FeedbackComposer.tsx`:

- Message textarea with the existing 2000-character limit.
- Optional contact email field.
- Image picker with previews, 3-image maximum, 5 MB per-file validation, and accepted MIME types.
- Member mode: submit with the current session.
- Public mode: if no session, name field plus Turnstile (use `useCaptcha` and the existing `Turnstile` setup). After anonymous sign-in, upload and submit.
- Upload images sequentially, then submit feedback.
- On insert failure, delete uploaded objects.
- Success and error toasts; success state for the public page.

Refactor `src/features/feedback/FeedbackPage.tsx` to use the shared composer. Keep its current page shell.

Add `src/features/feedback/PublicFeedbackPage.tsx`:

- Minimal public shell with logo, theme/language controls, and community name from `useSettings()`.
- Google/email sign-in entry point for visitors who prefer a permanent identity, redirecting back to `/feedback/public`.
- Composer in public mode.
- Success view with a "send another" action.

Add `src/features/feedback/FeedbackImages.tsx`:

- Given `image_paths`, fetch signed URLs and render a small thumbnail grid.
- Open originals in a new tab; show a clear placeholder for missing/unavailable objects.

Update `src/features/feedback/AdminFeedbackPage.tsx`:

- Add a "Share public feedback" dialog with copy-link and QR code, modeled on `EventShare`.
- Add Open and Archive tabs backed by `useAdminAppFeedback(view)`.
- Link submitter names to `/organizer/admin/users/:profileId`.
- Show account email and contact email distinctly.
- Render `FeedbackImages`.
- Open rows: Resolve action opens a dialog with an optional note, then invalidates both views.
- Archive rows: show resolver name, resolved time, and note, with a Restore action that invalidates both views.
- Add a loading/disabled state per row while resolving or restoring.

Update `src/features/admin/UserDetailPage.tsx`:

- Add a "Member settings" card/dialog with:
  - Display name input and save.
  - Email input and save with an explicit warning that the email is marked confirmed by the admin.
  - Read-only email with an explanation when a non-email OAuth provider exists.
  - Warning when editing an admin's own email because it can demote the account.
- Show feedback images in the feedback section.
- Show a resolved/open badge, resolver, resolved time, and resolution note on each feedback row.
- Revalidate detail and directory after saves.

Add route in `src/app/App.tsx`:

- Lazy-load `PublicFeedbackPage`.
- Add `<Route path="/feedback/public" element={<PublicFeedbackPage />} />` outside `AppLayout`, next to the other public routes.

### 5. Internationalization

Add matching keys to `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts` for:

- Feedback composer contact email, image upload, limits, errors, and public-page copy.
- Public feedback share text and copy/QR labels.
- Admin inbox Open/Archive tabs, resolve dialog, resolution note, restore action, resolver/time/note labels.
- Admin member settings, email warning, OAuth-managed explanation, success/error messages.
- Admin inbox contact email and image labels.

The `TranslationShape` type requires both locale objects to stay in sync.

### 6. Tests

Extend `supabase/tests/app_feedback.test.sql`:

- Anonymous guest can submit with `contact_email` and owned `image_paths`.
- Empty and over-length contact email are rejected.
- Paths not prefixed by the caller's id are rejected.
- More than 3 paths are rejected.
- `admin_app_feedback('open')` returns `profile_id`, `contact_email`, and `image_paths`.
- Non-admin cannot call admin feedback functions.

Add `supabase/tests/feedback_resolution.test.sql`:

- Non-admin cannot resolve or reopen feedback.
- Admin resolves with a note; `resolved_at`, `resolved_by`, and `resolution_note` are set.
- `admin_app_feedback('open')` excludes resolved rows; `admin_app_feedback('archive')` includes only resolved rows.
- Invalid `p_view` is rejected.
- Reopen clears the resolution fields and writes an audit row.
- Notes longer than 1000 characters are rejected.
- Resolve/reopen write audit rows with the feedback id and actor.

Add `supabase/tests/admin_member_email.test.sql`:

- Non-admin cannot call `admin_update_member_profile`.
- Admin can update display name and an audit row is written.
- `admin_finalize_member_email` promotes a guest as an organizer.
- An email in `admin_emails` promotes to admin.
- Removing the admin email demotes the profile back to organizer.
- Non-admin `p_actor_id` is rejected.

Add frontend unit tests:

- `src/lib/feedback-share.test.ts` for URL generation.
- `src/lib/feedback-images.test.ts` for count, size, and MIME validation.

Manual checks:

- Upload to `feedback-images/<own uid>/...` succeeds; another user's folder is denied.
- Admin signed URLs work; non-admin signed URL creation is denied.
- Edge Function returns 401 without auth, 403 for non-admin, 409/422 for duplicate email, and 200 on success.

### 7. Validation commands

Run:

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`
- `supabase db reset`
- `supabase test db`

If a local Edge Function cannot be exercised automatically, document a manual `supabase functions serve` check in `README.md`.

### 8. Documentation and changelog

Update `README.md`:

- Admin member editing, the required Edge Function deployment, and its security rules.
- Public feedback route `/feedback/public` and the anonymous-session/CAPTCHA behavior.
- Admin feedback resolution, resolution notes, and the Open/Archive inbox tabs.
- `feedback-images` bucket, limits, and storage policies.
- Route table entry for the public feedback page.

Update `CHANGELOG.md` under `## [Unreleased]`:

- `### Added`: admin member name/email editing, public feedback link, feedback images, and feedback resolution/archive.
- `### Changed`: feedback submission now supports optional contact email and image paths; admin inbox shows them and splits Open/Archive with resolution metadata.
- `### Security`: admin-attested email confirmation, service-role-only role finalization, private image bucket, and audit logging for member and feedback changes.

## Security and Failure Rules

- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the SPA. Only the Edge Function uses it.
- The Edge Function must authorize the caller before touching the Admin API; do not trust a client-supplied role.
- `admin_finalize_member_email` is service-role-only and re-checks the actor as an admin.
- Role remains server-owned. Do not add a client-writable `role` column or a UI role editor.
- Block email changes for OAuth-managed accounts and for other admin accounts.
- Marking an email confirmed is an admin attestation; show a clear warning and audit old/new values.
- Reusing an existing account email fails safely; no merge is performed.
- If finalize fails after the email change, return a partial-failure message. The profile role will reconcile on the next `ensure_profile()` call.
- Public feedback requires a real anonymous session and Turnstile, so the existing auth rate limit and CAPTCHA protect the endpoint.
- Feedback resolution is admin-only, audited, and never deletes the entry. Restoring clears resolution fields but the audit log retains the history.
- The Open/Archive filter runs server-side so resolved rows cannot hide open rows from the 200-row inbox limit.
- Image uploads are limited by both client validation and bucket configuration. Admin signed URLs are short-lived.
- Failed feedback inserts delete uploaded objects. A future cleanup job can remove any other orphaned objects (out of scope now).
- During migration, drop/recreate `admin_app_feedback` and preserve its grants because the return type changes.

## Out of Scope

- Merging a guest profile into an existing account whose email already exists.
- Changing emails owned by Google or another OAuth provider.
- Editing or deleting feedback message content; moderation workflows beyond resolve/restore.
- Submitter-visible resolution status or notifications.
- Feedback image transcoding or EXIF stripping.
- Guest claiming/merge flows and multiple communities.
- A release version bump.

## Open Assumptions

- The public link is `/feedback/public`.
- Optional contact email on feedback is enough for follow-up; it does not create or modify a member identity.
- Admins should be able to edit their own email with a warning, but not another admin's.
- Image limits are 3 files, 5 MB each, and PNG/JPEG/WebP.
- Feedback is resolved by admins only. The archive is an admin inbox tab, not a separate route, and resolved rows remain visible in the member's admin detail.
- Restoring an archived entry clears its resolution fields; audit history preserves the prior state.
