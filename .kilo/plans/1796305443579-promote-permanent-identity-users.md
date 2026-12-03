# Promote all permanent-identity members to organizer

## Goal

Make every existing and future account with a permanent identity — a confirmed email or a linked OAuth identity such as Google — an `organizer`. Name-only anonymous guests stay `member` until they confirm an email or link Google. Admin-listed emails remain `admin`.

This closes the current gap where only guests are promoted after confirming an identity, while existing verified members stay `member` forever.

## Current behavior (verified in code)

- New non-anonymous sign-ups already become `organizer` (or `admin` when the email is in `community_settings.admin_emails`): `supabase/migrations/20261202001500_auto_season_admin.sql:67-133`.
- `public.ensure_profile()` only promotes a profile when `role = 'member'` **and** `joined_as_guest = true` **and** `private.has_permanent_identity(...)`: `supabase/migrations/20261202001500_auto_season_admin.sql:161-172`.
- `private.has_permanent_identity()` is true for a confirmed email or any identity whose provider is not `anonymous`/`email` (e.g. Google): `supabase/migrations/20261202001200_participation_join.sql:24-40`.
- The frontend only reads the role (`AuthProvider` → `isOrganizer`); the role is server-owned and clients cannot update `profiles.role` (`supabase/tests/rls.test.sql:46-47`).
- `README.md:50` explicitly documents that existing verified members are not retroactively promoted.

## Decisions

- Scope: any profile whose auth user has a permanent identity (`private.has_permanent_identity`), regardless of `joined_as_guest`.
- Promotion target: `private.role_for_email(email, false)` so the `admin_emails` list still wins; otherwise `organizer`.
- Existing accounts: one-time backfill in the new migration.
- Future accounts: broaden the `ensure_profile()` promotion branch; new non-anonymous sign-ups already go through `handle_new_user()` and need no change.
- Anonymous guests with no permanent identity stay `member`.
- Unconfirmed email-only accounts stay `member` until the email is confirmed (new non-anonymous sign-ups are an exception; they are already organizer at profile creation and that behavior is unchanged).
- Do not add an `auth.users` update trigger. The app always calls `ensure_profile()` on session/profile load (`src/features/auth/AuthProvider.tsx:98-103`), and `submit_app_feedback` also calls it. The one-time backfill covers accounts that do not sign in again.

## Implementation tasks

1. Add `supabase/migrations/20261203000100_promote_permanent_identity_members.sql`:
   - Add a private helper used by both the backfill and `ensure_profile`:

     ```sql
     create or replace function private.promote_member_with_permanent_identity(p_user_id uuid)
     returns public.app_role
     language plpgsql
     security definer
     set search_path = public, private
     as $$
     declare
       v_role public.app_role;
       v_email text;
     begin
       select role into v_role from public.profiles where id = p_user_id;
       if v_role is distinct from 'member'::public.app_role
         or not private.has_permanent_identity(p_user_id)
       then
         return v_role;
       end if;

       select email into v_email from auth.users where id = p_user_id;

       update public.profiles
         set role = private.role_for_email(v_email, false)
         where id = p_user_id
         returning role into v_role;

       return v_role;
     end;
     $$;

     revoke all on function private.promote_member_with_permanent_identity(uuid)
       from public, anon, authenticated;
     ```

   - Backfill existing members:

     ```sql
     select private.promote_member_with_permanent_identity(p.id)
     from public.profiles p
     where p.role = 'member';
     ```

   - Replace `public.ensure_profile()` by copying the current body from `20261202001500_auto_season_admin.sql:136-199` verbatim, changing only the promotion branch:

     ```sql
     if found then
       if v_profile.role = 'member' then
         v_profile.role := private.promote_member_with_permanent_identity(auth.uid());
       end if;
       return v_profile;
     end if;
     ```

     Preserve the display-name fallback, `adventure_mode_default`, `joined_as_guest` insert, and existing grants. Re-assert `revoke all ... from public, anon` and `grant execute ... to authenticated` for `public.ensure_profile()`.

2. Update `README.md`:
   - Replace the “Existing verified members are not retroactively promoted” sentence in the Organizer and admin roles section.
   - Document that confirmed email / linked Google accounts are promoted to `organizer`, that anonymous name-only guests remain `member`, and that the backfill promotes existing accounts.
   - Note that removing an email from `admin_emails` demotes that account to `organizer`, not `member`.

3. Add a `CHANGELOG.md` entry under `## [Unreleased]`:
   - `### Changed`: existing accounts with a confirmed email or linked Google identity are now promoted to organizer, matching new sign-ups.

4. Add `supabase/tests/role_promotion.test.sql` (plain `begin; do $$ ... $$; rollback;` style like the existing tests) covering:
   - Admin-listed confirmed email demoted to `member` → helper/`ensure_profile` returns `admin`.
   - Confirmed email demoted to `member` → `organizer`.
   - Google identity (`auth.identities` provider `google`) demoted to `member` → `organizer`.
   - Unconfirmed email-only account demoted to `member` → stays `member`.
   - Anonymous guest with no identity → stays `member`.
   - Call `private.promote_member_with_permanent_identity(...)` directly to cover the same code path the migration backfill uses.
   - Use `request.jwt.claims` + `set local role authenticated` for the `ensure_profile()` cases, following `supabase/tests/progression_integration.sql:420-439`.

5. Review existing suites for assumptions that break:
   - `supabase/tests/app_feedback.test.sql:45` demotes a confirmed-email user to `member`, then `submit_app_feedback` calls `ensure_profile()`. The user will now be promoted, but the test only asserts feedback behavior and admin rejection, so it should still pass. Confirm.
   - `supabase/tests/progression_integration.sql:420-439` covers guest promotion and should still pass.
   - No frontend role assumptions change; `RequireOrganizer` already accepts `organizer` and `admin`.

## Validation

```bash
supabase db reset
supabase test db
supabase db query --remote -f supabase/tests/progression_integration.sql
supabase db query --remote -f supabase/tests/admin_season_integration.sql
supabase db query --remote -f supabase/tests/app_feedback.test.sql
supabase db query --remote -f supabase/tests/recurring_events.test.sql
supabase db query --remote -f supabase/tests/rls.test.sql
supabase db query --remote -f supabase/tests/role_promotion.test.sql
npm run lint
```

Post-migration spot check:

```sql
select p.role, count(*) from public.profiles p group by p.role order by p.role;
```

Confirm an existing confirmed-email member is `organizer`, a name-only guest is `member`, and an `admin_emails` match is `admin`. Optionally sign in as an existing verified member and verify the Organizer nav and console appear.

## Risks / notes

- This is a broad access change: every confirmed-email or Google user gains the organizer console and RLS-backed organizer write access (events, event types, participants, titles, mappings). That is the requested policy.
- There is no demotion path. Manually setting a permanent-identity profile to `member` will be undone by the next `ensure_profile()` call. If demotion is needed later, add an explicit `role_locked`/revocation concept; out of scope here.
- The backfill is idempotent (`update ... where role = 'member'`) and safe to rerun.
- New non-anonymous accounts are already organizer at profile creation even before email confirmation. This plan does not change that behavior; it only expands promotion to existing/other permanent-identity members.
- `admin_emails` remains authoritative and still demotes removed admins to `organizer`.

## Out of scope

- Adding an `auth.users`/`auth.identities` trigger for DB-level immediate promotion.
- Any UI change to the guest-first join flow.
- A role-demotion or `role_locked` feature.
