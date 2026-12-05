# Feedback contact email: guests only

## Goal

Show the optional contact email field in the feedback composer only when the submitter has no permanent sign-in identity. Signed-in members already have an account email that admins can see, so the field should be hidden for them.

## Decisions

- Treat a **guest** as a Supabase anonymous session (`session.user.is_anonymous === true`), matching the existing guest model in `AuthProvider` and `AppLayout`.
- Show the email field when there is no session **or** the session is anonymous.
- Hide the email field for non-anonymous signed-in members on both `/feedback` and `/feedback/public`.
- Do not change the `submit_app_feedback` RPC or database schema. This is a UI/UX change; the backend remains able to accept a contact email, and existing rows keep their data.
- Do not send a stale contact email from component state when the field is hidden (for example, a guest enters an email, then signs in before submitting).

## Changes

1. `src/features/feedback/FeedbackComposer.tsx`
   - Derive `isGuest` / `showContactEmail` from `session?.user?.is_anonymous`, e.g. `const showContactEmail = !session || Boolean(session.user.is_anonymous);`.
   - Render the contact email block (label, input, help text) only when `showContactEmail` is true.
   - Use `contactEmailHelp` for every visible case. Remove the `contactEmailHelpSignedIn` branch because the field is no longer rendered for signed-in members.
   - In `submit`, validate the email only when the field is visible. Submit `contactEmail: showContactEmail ? trimmedEmail || null : null` so hidden/stale state is never stored for signed-in members.
   - Optionally clear `contactEmail` when `showContactEmail` becomes false, so the value does not reappear if the session later becomes anonymous again.

2. `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts`
   - Remove the now-unused `feedback.contactEmailHelpSignedIn` key from both locales to keep the key-parity test and the `TranslationShape` type satisfied.
   - Keep `feedback.contactEmailLabel`, `feedback.contactEmailPlaceholder`, `feedback.contactEmailHelp`, and `feedback.contactEmailInvalid` unchanged.

3. `src/features/feedback/FeedbackComposer.test.tsx` (new)
   - Add a focused component test that mocks `useAuth`, `useCaptcha`, and the theme context (follow the mocking style in `src/features/auth/AuthPanel.test.tsx`).
   - Assert the contact email field is absent for a non-anonymous signed-in session.
   - Assert the field is present for an anonymous (guest) session.
   - Assert the field is present when there is no session in public mode.

4. `CHANGELOG.md`
   - Add a concise entry under `## [Unreleased]` describing that the optional feedback contact email is now shown only to signed-out visitors and guests.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test` (includes i18n key-parity checks and the new composer test)
- Manual checks:
  - Signed-in member on `/feedback`: no contact email field; submission succeeds without a contact email.
  - Signed-in member on `/feedback/public`: no contact email field; "Signed in as ..." still shows.
  - Signed-out visitor on `/feedback/public`: email field remains visible and optional.
  - Guest session on `/feedback`: email field is visible and the submitted value reaches the admin inbox.

## Out of scope

- Server-side rejection of contact emails from non-anonymous callers. If strict enforcement is later required, update `submit_app_feedback`, its SQL test, and the admin inbox expectations in a separate migration.
- Changes to how the admin inbox or 360 user detail displays contact emails.
