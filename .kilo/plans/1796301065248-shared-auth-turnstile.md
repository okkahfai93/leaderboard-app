# Shared single Turnstile widget for auth methods

## Goal

Stop the Cloudflare Turnstile challenge from re-running when a visitor switches between the name-only and email auth methods. Own one Turnstile widget and one token in `AuthPanel`, pass the token down to the forms, and mount the widget only once a name/email form is open.

## Context (current code)

- The old tabbed join UI is gone. `JoinPage` now renders `AuthPage` → `AuthPanel`; `LoginPage` and `PublicEventPage` also use `AuthPanel`.
- `GuestJoinForm` and `MagicLinkForm` each still import `Turnstile`, hold their own `captchaToken` state/ref, and render their own widget (`GuestJoinForm.tsx:2,22-24,82-93`; `MagicLinkForm.tsx:2,29-31,120-131`).
- `AuthPanel` conditionally mounts those forms (`guestOpen` / `emailOpen`, `AuthPanel.tsx:38-39,50-86`). Expanding email while guest is open currently produces two widgets; toggling methods remounts widgets and re-challenges.
- Supabase is configured with Turnstile as the auth CAPTCHA provider (`supabase/config.jsonc:248-252`). Supabase OAuth (`GoogleSignInButton`) does not accept a captcha token, so Google stays captcha-free.
- Turnstile tokens are single-use and expire (~5 min). One fresh token per actual auth request is required; reuse across UI switches is safe until submit/expiry.

## Decisions

- One widget owns the token per `AuthPanel` instance. Google never uses it.
- Mount the widget only when `config.turnstileSiteKey` is set **and** a gated form is open (`guestOpen || emailOpen`). Once mounted it stays at the same tree position, so expanding/switching methods does not remount or re-challenge. Google-only visitors on collapsed panels never see it.
- Keep the widget at the bottom of the `AuthPanel` stack (stable slot; no remount on method changes).
- Forms no longer render a widget; they receive `{ required, token, reset }` via props.
- Keep resetting after every real auth attempt (success or failure). Do not reset on local validation errors.

## Affected files

- New: `src/features/auth/useCaptcha.ts`
- `src/features/auth/AuthPanel.tsx`
- `src/features/auth/GuestJoinForm.tsx`
- `src/features/auth/MagicLinkForm.tsx`
- New: `src/features/auth/AuthPanel.test.tsx`

## Implementation tasks

### 1. Add `useCaptcha`

Create `src/features/auth/useCaptcha.ts`:

```ts
export interface CaptchaControls {
  required: boolean;
  token: string | null;
  reset: () => void;
}

export function useCaptcha(): {
  ref: RefObject<TurnstileInstance | null>;
  required: boolean;
  token: string | null;
  setToken: (token: string | null) => void;
  clear: () => void;
  reset: () => void;
  controls: CaptchaControls;
}
```

Behavior:

- `required = config.turnstileSiteKey.length > 0`.
- `reset()` sets token to `null` then calls `ref.current?.reset()`; safe when the widget is unmounted.
- `clear()` only nulls the token (for `onExpire` / `onError`).
- `controls` is the `{ required, token, reset }` bundle passed to forms.

### 2. Make `AuthPanel` own the widget

- Call `const captcha = useCaptcha()`.
- Pass `captcha={captcha.controls}` to `GuestJoinForm` and `MagicLinkForm`.
- Render one widget at the end of the panel's returned stack, after `{email}`:

```tsx
{captcha.required && (guestOpen || emailOpen) && (
  <div className="flex justify-center">
    <Turnstile
      ref={captcha.ref}
      siteKey={config.turnstileSiteKey}
      options={{ theme: "dark" }}
      onSuccess={captcha.setToken}
      onExpire={captcha.clear}
      onError={captcha.clear}
    />
  </div>
)}
```

- Import `Turnstile` and `config` in `AuthPanel`; remove nothing else.
- Do not move the widget based on which form is open. A stable sibling position (after `{email}`) is what prevents remounts.
- `PublicEventPage` renders one `AuthPanel` per branch, so each action still gets its own widget; the two branches are mutually exclusive.

### 3. Update `GuestJoinForm`

- Add required prop `captcha: CaptchaControls`; remove `useRef`, `Turnstile`/`TurnstileInstance`, `config`, local `captchaToken` state, `captchaRef`, and the widget JSX.
- Destructure `{ required: captchaRequired, token: captchaToken, reset: resetCaptcha }`.
- Keep the existing pre-submit check (`captchaRequired && !captchaToken`).
- Pass `captchaToken` to `signInAnonymously` as today.
- In `finally`, replace `setCaptchaToken(null); captchaRef.current?.reset();` with `resetCaptcha();`.
- Keep `onAuthenticated` called after `signInAnonymously` succeeds; reset still runs in `finally`.

### 4. Update `MagicLinkForm`

- Same prop/removal changes as `GuestJoinForm`.
- Keep the existing pre-submit check and `captchaToken` use in `signInWithOtp`.
- Replace the local reset lines in `finally` with `resetCaptcha();`.
- Keep the `sentTo` success state; the shared widget remains mounted because `emailOpen` stays true.

### 5. Add regression test

Create `src/features/auth/AuthPanel.test.tsx`:

- Mock `@/lib/config` with a non-empty `turnstileSiteKey` and `authCallbackUrl`.
- Mock `@/lib/supabase` with `auth.signInAnonymously` / `auth.signInWithOtp` spies.
- Mock `@marsidev/react-turnstile` with a stub that renders `data-testid="turnstile"`, exposes a `reset` ref, and calls `onSuccess("test-token")` once on mount.
- Tests:
  1. Join panel (`order="guest-first"`, `emailCollapsed`): exactly one widget; click `Use email instead`; still exactly one widget; name and email fields both visible.
  2. Collapsed event panel (`order="google-first"`, `guestCollapsed`, `emailCollapsed`): zero widgets; click `Join with a name`; one widget; click `Use email instead`; still one widget.
  3. Submit the guest form after the stub succeeds; assert `signInAnonymously` was called with `captchaToken: "test-token"` (verifies the token plumbing).
- Use `fireEvent` from `@testing-library/react` (no `@testing-library/user-event` dependency).

## Edge cases

- **Token consumed but auth fails** (rate limit, disabled anonymous sign-in): `finally` resets; next attempt gets a fresh challenge. Expected.
- **Token expires while typing**: `onExpire` nulls the shared token; the form shows "Complete the bot check" until the widget re-solves.
- **Both forms open**: both receive the same token, but only one submit happens; the post-submit reset clears it for both.
- **Google selected**: no token needed; widget still visible because a name/email form is open. This is intentional (one stable mount); do not unmount it on Google click.
- **Success path**: reset may run as the panel unmounts; `ref.current?.reset()` must stay optional-chained.
- **Dev StrictMode**: may still double-mount once on first render (`src/main.tsx:8`); production is unaffected. Out of scope.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- Manual (set `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA`):
  - `/join/community-quest`: one widget on load; expand email; widget count stays one and does not re-run.
  - `/login`: exactly one widget.
  - Event RSVP/join panels: no widget while both name/email are collapsed; expanding either mounts one, and expanding the other keeps the same one.
  - Submit name-only and email flows; confirm each auth call carries a token and a failure gets a fresh challenge.

## Out of scope

- Changing Supabase CAPTCHA config or the Turnstile provider.
- Adding captcha to Google OAuth.
- Redesigning `AuthPanel` layout or making the collapsible sections mutually exclusive.
- Fixing StrictMode double-mount in development.
