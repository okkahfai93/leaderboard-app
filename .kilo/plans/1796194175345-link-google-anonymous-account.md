# Link Google to an anonymous guest (private account view)

## Goal

- An anonymous name-only guest can link a Google identity to the **same** Supabase user, keeping the profile, points, character, and history.
- `/me` privately shows the member's email and a "Google linked" badge.
- `/profile/:id` stays unchanged; no email or identity data becomes public.

## Decisions

- **Private only.** Email and linked-provider status come from the session/identities API, not from `public.profiles`. No schema or RLS changes.
- **Anonymous-only link CTA.** The "Link Google" action is offered while `session.user.is_anonymous` is true, matching the request. Direct Google users see the badge; magic-link users see their email but no Google CTA.
- **Identity source of truth:** `supabase.auth.getUserIdentities()` for `/me`. Derive `googleLinked = identities.some(i => i.provider === 'google')`. Do not trust `session.user.is_anonymous` alone to hide the email form after linking, in case the session object lags.
- **Use `linkIdentity`, not `signInWithOAuth`.** This attaches Google to `auth.uid()` instead of signing into a different user.
- **Keep the guest-chosen display name.** Do not overwrite `profiles.display_name` with the Google name.
- **Return to `/me` after linking.** Use a `sessionStorage` flag because the redirect URL is already allow-listed; default callback destination stays `/leaderboard`.
- **No merge.** If the Google identity/email already belongs to another user, show an error; do not reassign rows.

## Prerequisites (deployment)

- Hosted project: enable **Authentication → Providers → Allow manual linking** (`GOTRUE_SECURITY_MANUAL_LINKING_ENABLED=true` when self-hosting). `linkIdentity()` fails without it.
- Google provider is already enabled, and `/auth/callback` is already in the redirect allow list from the magic-link flow.
- Local `supabase/config.jsonc` already has `"enable_manual_linking": true`; no local config change needed.
- No database migration.

## Implementation steps

1. **Extract the Google mark**
   - Move the inline SVG from `src/features/auth/GoogleSignInButton.tsx` into `src/components/GoogleMark.tsx`.
   - Import it in `GoogleSignInButton` and the new badge/button UI.

2. **Add `src/features/auth/useUserIdentities.ts`**
   - Read `session` from `useAuth()`.
   - When `session?.user.id` changes and a session exists, call `supabase.auth.getUserIdentities()`.
   - Ignore stale responses (request id / active flag).
   - Return `{ identities, googleLinked, loading, error, refresh }`.
   - Clear state on sign-out.

3. **Add `src/features/auth/LinkGoogleButton.tsx`**
   - On click call:
     ```ts
     await supabase.auth.linkIdentity({
       provider: "google",
       options: {
         redirectTo: authCallbackUrl(),
         queryParams: { prompt: "select_account" },
       },
     });
     ```
   - Before the call, set `sessionStorage.setItem("quest:post-auth-redirect", "/me")`.
   - Show a submitting state; clear it on error.
   - Error mapping:
     - manual linking disabled → "Manual linking is disabled for this project."
     - identity already exists / already linked → "That Google account is already linked to another member. Sign in with Google instead."
     - email already registered → "That Google email belongs to another account. Sign in with it instead."
     - otherwise surface the provider message.
   - Reuse the `Button` outline style and `GoogleMark`.

4. **Update `src/features/auth/CallbackPage.tsx`**
   - Check `error` / `error_description` **before** the `session` success branch. Today an existing anonymous session would hide a failed link callback.
   - On success:
     - Read `quest:post-auth-redirect`, accept only values starting with `/` and not `//`, navigate there, then remove the key.
     - Default remains `/leaderboard`.
   - On error:
     - Remove the redirect key.
     - Show the error UI; when a post-auth redirect key was present, label the action "Back to my character" and link to `/me`.

5. **Add `src/features/auth/AccountCard.tsx`**
   - Private card shown on `/me` only.
   - Email row: `session.user.email` or "No email yet"; show `Badge variant="success"` "Verified" when `email_confirmed_at`/`confirmed_at` is present.
   - Google row:
     - linked → `Badge variant="success"` with `GoogleMark` + "Google linked";
     - anonymous and not linked → `<LinkGoogleButton />`;
     - otherwise → muted "Not linked".
   - For anonymous users, render the email-link alternative inside this card (see next step) with copy: "Link Google or add an email so this character follows you to another device."
   - Copy must state the email is visible only to the member.

6. **Update `src/features/auth/LinkEmailForm.tsx`**
   - Add an `embedded` prop (or split out a form-only body) so `AccountCard` can render it without a nested `Card`.
   - Keep all existing behavior: validation, `updateUser({ email })`, confirmation message, error mapping.
   - Keep the standalone rendering path only if still needed.

7. **Update `src/features/profile/MePage.tsx`**
   - Replace the standalone `<LinkEmailForm />` (line ~65) with `<AccountCard />`.
   - Update the Profile card helper text "Email is private and never shown" to "Only you can see your email and linked sign-in methods."
   - Do not change `ProfilePage.tsx`.

8. **No other data changes**
   - No changes to `src/types/db.ts`, RLS, migrations, `AppLayout`, or `ProfilePage`.

## Edge cases and failure modes

- **Manual linking disabled:** `linkIdentity` rejects before redirect; the button shows the dashboard instruction.
- **Google identity already attached to another Supabase user:** GoTrue redirects back with an OAuth error. The callback page must show it instead of treating the existing guest session as success.
- **Email collision with an existing account:** show the error; do not merge or reassign data.
- **Success:** the refreshed session should have `is_anonymous: false`, a populated `email`, and a Google identity. The Account card hides the email/link CTA and shows the badge.
- **Stale session:** `googleLinked` from `getUserIdentities()` wins when deciding whether to hide the anonymous-only UI.
- **No identity/role rewrite:** `profiles.display_name` and `profiles.role` are untouched.
- **Organizer promotion:** not re-evaluated on link because the profile already exists. Out of scope; note it in the implementation summary if relevant.

## Out of scope

- Linking Google for already-permanent magic-link users.
- Unlinking Google.
- Merging a guest profile into a pre-existing account (PRD claim/merge flow).
- Public email or Google badge on `/profile/:id`.
- New profile columns, triggers, or RLS policies.
- Organizer role promotion on link.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Manual flow (local stack or linked remote):
  1. Guest join by name → `/me` shows "No email yet", Google not linked, Link Google CTA.
  2. Link Google → returns to `/me`, email shown, "Google linked" badge, email CTA gone.
  3. Sign out → sign in with Google → same profile, points, and history; badge still shown.
  4. Cancel Google consent → returns with an error, guest session and profile intact.
  5. Use a Google account already linked to another user → error shown, guest intact, no data moved.
  6. Email magic-link path still works; after confirmation the Account card shows the email.
  7. Open `/profile/:id` as another member → no email or Google badge.
  8. Confirm the `sessionStorage` redirect key is cleared after success and error.
