# Minimal shared auth flow for join, login, and event pages

## Goal

Replace the verbose, duplicated `/login` and `/join/:slug` marketing layouts with one minimal auth UI, and apply the same primitives to the public event page, which is the primary QR entry path.

## Decisions already made

- Keep both URLs. `/join/:slug` and `/login` render the same shared auth shell with different context. Do not break QR links, bookmarks, or `/login` redirects.
- Remove all marketing columns, feature bullets, season explanations, and repeated helper boxes. Layout is logo + one heading + one subtitle + auth card.
- Join page (`/join/:slug`): name-only guest is the primary path; Google is secondary; email is hidden behind a link. Keep the optional display-name field only in signup contexts.
- Login page (`/login`): Google is primary, email form is visible, no guest option, no display-name field. Add a subtle `New here? Join with a name` link to `/join/:slug`.
- Event pages (`/e/:eventId`, `/e/:eventId/rsvp`, `/e/:eventId/join`): Google is primary; name-only guest is behind a secondary link; email is hidden behind a link. Preserve the existing post-auth RSVP/join actions.
- Fix the cached-session race on public pages: do not show auth forms until `useAuth().loading` is false, and make the public-event fetch viewer-aware so a restored session cannot receive an anonymous/stale payload.
- After a guest joins from `/join`, redirect straight to the session home (or `from`) instead of showing the current `You are already in` interstitial. A signed-in visitor to either auth URL redirects the same way.
- Preserve `from` through login: pass it as `postAuthRedirect` to Google and email, not only reading it in `LoginPage`.

## Affected files

- `src/features/auth/LoginPage.tsx`
- `src/features/join/JoinPage.tsx`
- `src/features/events/PublicEventPage.tsx`
- `src/features/auth/MagicLinkForm.tsx`
- `src/features/auth/GuestJoinForm.tsx`
- `src/features/auth/GoogleSignInButton.tsx`
- `src/lib/api.ts` (`usePublicEvent`)
- New: `src/features/auth/AuthPage.tsx` (shared shell)
- New: `src/features/auth/AuthPanel.tsx` (shared method stack)
- `e2e/pilot.spec.ts`
- `README.md` (route/auth behavior wording only)

## Implementation tasks

### 1. Add `AuthPanel`

Create `src/features/auth/AuthPanel.tsx` as the single arrangement of Google, guest, and email forms.

Suggested API:

```ts
type AuthOrder = "guest-first" | "google-first";

interface AuthPanelProps {
  order?: AuthOrder;
  showGuest?: boolean;
  guestCollapsed?: boolean;
  guestSubmitLabel?: string;
  googleLabel?: string;
  emailSubmitLabel?: string;
  showDisplayName?: boolean;
  postAuthRedirect?: string;
  onGuestAuthenticated?: () => void | Promise<void>;
  emailCollapsed?: boolean;
}
```

Behavior:

- `google-first`: render `GoogleSignInButton` first, then a divider, then the optional guest action, then the email trigger/form.
- `guest-first`: render `GuestJoinForm` first, then a divider, then `GoogleSignInButton`, then the email trigger/form.
- `showGuest={false}` hides the guest path (login).
- Collapsed paths render a `type="button"` text/outline control with `aria-expanded`, then expand in place. Use `Skeleton`/existing `Button`/`Link` primitives; no new dependency.
- Keep one divider maximum per layout. Avoid multiple "or" separators.
- Do not duplicate auth logic; reuse `GuestJoinForm`, `GoogleSignInButton`, and `MagicLinkForm`.

### 2. Add `AuthPage`

Create `src/features/auth/AuthPage.tsx` for the common visual shell:

```tsx
<AuthPage
  mode="login" | "join"
  communityName={string}
  communitySlug={string}
  from?: string
/>
```

Layout:

```text
centered viewport
  Logo
  Card (max-w-sm)
    heading
    one-line subtitle
    AuthPanel
    one footer link
```

- No left-column marketing content, feature lists, badges, or explainer boxes.
- Login:
  - Heading: `Sign in`
  - Subtitle: `Continue with Google or email.`
  - Panel: `google-first`, `showGuest={false}`, `emailCollapsed={false}`, display name off, `postAuthRedirect={from}`.
  - Footer: `New here? Join with a name` → `/join/${communitySlug}`.
- Join:
  - Heading: `Join ${communityName}` (fall back to `Community Quest`).
  - Subtitle: `Use a name, Google, or email.`
  - Panel: `guest-first`, guest visible with `Join with my name`, Google secondary, email collapsed, display name on, `postAuthRedirect={from}` if supplied.
  - Footer: `Already a member? Sign in` → `/login`.
- Use the existing `Logo`, `Card`, `CardContent`, and typography tokens. Keep the page inside `min-h-[calc(100vh-5rem)]` and a `max-w-sm` card.

### 3. Rewire `LoginPage`

- Read `session`, `loading`, and `location.state.from` as today.
- While `loading`, show the existing spinner.
- If `session`, `<Navigate to={from ?? homePath(false)} replace />`.
- Otherwise render `AuthPage mode="login"` with `settings?.name ?? config.communityName`-style fallbacks and `settings?.slug ?? config.communitySlug`.
- Remove all marketing/feature content and the `Back to the join page` button; the footer join link replaces it.
- Confirm `from` is passed into both Google and email flows via `AuthPanel` → `postAuthRedirect`.

### 4. Rewire `JoinPage`

- Keep slug/settings validation and the current concise error cards.
- Add `loading` from `useAuth()`.
- Order guards to prevent auth-form flash:
  1. `loading` or settings loading → spinner.
  2. settings error / missing settings → existing error card.
  3. slug mismatch → existing mismatch card.
  4. `session` → `<Navigate to={homePath(profile?.adventure_mode ?? settings.adventure_mode_default ?? false)} replace />`.
  5. otherwise → `AuthPage mode="join"`.
- Remove the `You are already in` card.
- Remove tabs and the marketing column.

### 5. Update auth forms

`MagicLinkForm`:

- Change `showDisplayName` default to `false` so login can never accidentally ask for it.
- Signup callers (`AuthPage` join, event join/RSVP) pass `showDisplayName`.
- Trim helper copy to one short line; keep the success `Check your inbox` state but reduce it to the email address and a `Use a different email` action.
- Keep validation, Turnstile, and redirect behavior unchanged.

`GuestJoinForm`:

- Remove the trailing "Prefer a profile that follows you..." paragraph; the panel's Google/email options replace it.
- Keep one field hint such as `No email needed. Saved on this device.`
- Keep `onAuthenticated`, captcha, and error handling unchanged.

`GoogleSignInButton`:

- Add a `variant?: "outline" | "gold"` prop (default `"outline"`) and forward it to `Button`.
- Use `gold` where Google is the primary action (login, event page), `outline` on the join page.
- Keep concise error handling.

### 6. Update `PublicEventPage`

- Read `loading` from `useAuth()`.
- Replace both unauthenticated `Tabs` blocks (RSVP and join) with one `AuthPanel` configured as:
  - `order="google-first"`
  - guest enabled and collapsed
  - email collapsed
  - `showDisplayName`
  - `postAuthRedirect={rsvpRedirect | joinRedirect}`
  - `onGuestAuthenticated={() => saveRsvp("going")}` for RSVP, or `() => joinNow(false)` for join
  - labels:
    - RSVP: Google `RSVP with Google`, guest `RSVP going`, email `RSVP and send link`
    - Join: Google `Join with Google`, guest `Join event · +10`, email `Join and send link`
- While `authLoading`, defer the public-event fetch and show the existing full-page spinner instead of any auth form or action button. This prevents cached-session users from seeing the sign-in form.
- On `/e/:eventId/join`, auto-join signed-in users when the viewer is loaded and the event is joinable. New guests auto-join through the same effect after auth; Google/email keep the `?join=1` post-auth redirect. The base `/e/:eventId` route keeps its one-tap join button.
- Reduce the pre-panel heading/paragraph to one short line. Keep event details, badges, stat preview, and points copy outside the auth card.
- Remove now-unused `Tabs` imports if nothing else uses them on the page.

### 7. Fix the public-event viewer race

`public_event_preview` derives `viewer` from `auth.uid()`. Update `usePublicEvent` so it does not fetch as anonymous before session restore, and refetches when the authenticated user changes.

Implemented approach: add an `enabled` parameter and defer the fetch until auth loading resolves.

```ts
export function usePublicEvent(eventId: string | null | undefined, enabled = true) {
  return useSWR(
    isSupabaseConfigured && eventId && enabled ? swrKeys.publicEvent(eventId) : null,
    () => fetchPublicEvent(eventId!),
    detailSwrOptions,
  );
}
```

In `PublicEventPage`:

```ts
const { session, profile, loading: authLoading } = useAuth();
const { ... } = usePublicEvent(eventId, !authLoading);

if (authLoading || isLoading) return <FullPageSpinner label="Loading event" />;
```

This guarantees a cached session is present when the viewer payload is fetched. Keep the existing `refresh()` calls after join/RSVP.

### 8. Update tests and docs

`e2e/pilot.spec.ts`:

- Join test:
  - Assert heading `Join Community Quest`.
  - Assert the name field and `Join with my name` are visible.
  - Assert the Google button is visible.
  - Assert email is hidden, click `Use email instead`, then assert email and `Join and send link` are visible.
- Login test:
  - Assert heading `Sign in`.
  - Assert Google and email form are visible.
  - Assert no guest/name field.
  - Update the removed `No password needed` assertion to match the new short helper text (or keep a one-line helper).
- Add or extend a cached-session scenario if the local E2E setup allows seeding auth; otherwise document it as a manual check.

`README.md`:

- Update the routes/auth wording to say `/login` and `/join/:slug` share the minimal auth shell and `/join` remains the QR target.
- Keep the guest-join and provider setup sections; remove references to tabs if any.

## Copy rules

- No sentence about seasons, Adventure Mode, stats, or points on `/login` or `/join`.
- One heading and one subtitle per page.
- Event pages keep event-specific copy only.
- Errors stay short; use the existing `Alert` components but avoid extra explanatory paragraphs.
- Guest helper: one line about the session staying on the device.
- Email success: email address + `Use a different email`; no long deliverability text.

## Edge cases

- Cached session + `/e/:eventId/join`: no auth flash; action card shows `Join event` (or joined/revoked/closed state) once auth resolves.
- Cached session + `/join/:slug`: redirect home without rendering the join form.
- Expired/invalid session: auth resolves to no session, then the correct panel renders.
- Guest join on `/join`: session set → redirect; do not show the old confirmation card.
- Google/email on `/login` from a protected route: return to `from` after callback.
- Google/email on `/join`: no `postAuthRedirect` unless a caller supplies one; callback uses the mode-aware home.
- Event RSVP/join auth: preserve the existing immediate `saveRsvp`/`joinNow` callback so guests are not asked to act twice.
- Slug mismatch and settings failure keep working and stay concise.
- Adventure Mode users land on `/leaderboard`; Standard Mode users land on `/events`.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run test:e2e` if the local Supabase stack and env are available
- Manual:
  - Anonymous `/join/community-quest`: guest-first layout, email collapsed, Google visible.
  - Anonymous `/login`: Google-first, email visible, no guest, join link works.
  - Anonymous `/e/:eventId/join` and `/e/:eventId/rsvp`: Google-first, guest/email expand, actions fire after auth.
  - Seeded session on event page: no auth form flash; viewer state is correct on first render after auth resolves.
  - Seeded session on `/join`: redirects home.
  - Mobile width: card fits, collapsed controls are reachable, no horizontal scroll.

## Out of scope

- Changing award, RSVP, guest-session, or provider business logic.
- Guest claiming/merge.
- Auto-joining from the base `/e/:eventId` or `/e/:eventId/rsvp` routes; only the explicit `/e/:eventId/join` route auto-joins.
- New OAuth providers.
- Redesigning the organizer or profile surfaces.
