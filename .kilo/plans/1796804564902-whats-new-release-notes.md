# In-App "What's New" Update Notes

## Goal

Add a member-facing update-notes page that summarizes shipped changes in plain language, separate from the technical `CHANGELOG.md`, and never mentions admin-only tooling. Members and organizers should be able to see what changed since earlier builds without reading release jargon.

## Decisions

- **Source of truth:** a curated, typed module at `src/content/releaseNotes.ts`. Do not parse or import `CHANGELOG.md` at runtime.
- **Audience:** member-visible and organizer-visible changes only. Exclude admin console work, admin feedback inbox, admin email attachment, user directory, security/RLS/migrations, backend correctness, internal art pipelines, and dev-only tooling. Organizer changes appear only when they affect the organizer experience.
- **History:** backfill `0.8.0`, `0.7.1`, `0.7.0`, `0.6.4`, `0.6.3`, `0.6.2`, `0.6.1`, and `0.6.0`. Show the current `Unreleased` items at the top as an unversioned "Latest updates" group.
- **Surface:** a lazy-loaded `/whats-new` page, linked from the footer version, the account menu, and a subtle unread dot. No auto-opening modal or popup.
- **Language:** write English copy now; structure every entry with an optional `zhCN` field so Chinese can be added later. If the app is in Chinese and a note has no Chinese copy, fall back to English. Page chrome (title, labels, menu item) is localized through the existing i18n catalog.
- **Maintenance:** add a rule to the Release section of `AGENTS.md` so every future version bump also adds an in-app note.

## Files

New:

- `src/content/releaseNotes.ts`
- `src/features/whatsNew/WhatsNewPage.tsx`
- `src/stores/whatsNew.ts`
- `src/content/releaseNotes.test.ts`
- `src/features/whatsNew/WhatsNewPage.test.tsx`

Update:

- `src/app/App.tsx` — add the lazy route inside `AppLayout`; no `RequireAuth`.
- `src/components/AppVersion.tsx` — render the version as a link to `/whats-new` and show the unread dot.
- `src/app/layouts/AppLayout.tsx` — add a "What's new" account-menu item with the unread dot.
- `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts` — UI labels only; release-note copy lives in the content module.
- `AGENTS.md` — add the release-notes step to the Release checklist.
- `README.md` — add `/whats-new` to the Routes table.
- `CHANGELOG.md` — add one `[Unreleased] ### Added` entry for the new page.

## Data model

```ts
export type ReleaseNoteCategory = "added" | "changed" | "fixed" | "removed";

export type ReleaseNoteEntry = {
  category: ReleaseNoteCategory;
  en: string;
  zhCN?: string;
};

export type ReleaseNotesGroup = {
  /** "unreleased" for the latest group, otherwise the version without a leading "v". */
  id: string;
  /** null for the Unreleased group. */
  version: string | null;
  /** ISO date, or null for the Unreleased group. */
  date: string | null;
  entries: ReleaseNoteEntry[];
};

export const RELEASE_NOTES: ReleaseNotesGroup[] = [
  // newest first
];

export const LATEST_RELEASE_ID = RELEASE_NOTES[0]?.id ?? "";
```

Rules:

- The first group is always `id: "unreleased"` until the next version bump replaces it with a real version.
- Version groups use semver strings such as `"0.8.0"` and ISO dates such as `"2026-12-08"`.
- Each group has 1–6 entries. Prefer the member's experience over implementation details.
- Use category labels in the UI: `added` → "New", `changed` → "Improved", `fixed` → "Fixed", `removed` → "Removed".

## Proposed English copy

Use this as the initial content. Refine wording only if it stays plain-language and user-facing.

### Latest updates (`unreleased`)

- **New:** Your character now gets a new look at every stage, with more hand-drawn avatars across the paths.
- **Improved:** Reaching a new stage now triggers a short celebration.
- **Improved:** Hover over a leaderboard avatar to see a larger, gently floating preview.
- **Improved:** The top three on the Adventure leaderboard now stand on separate gold, silver, and bronze plinths.

### 0.8.0 — 2026-12-08

- **Improved:** Characters now change costume as they grow, with four costumes and the stage names Novice, Adept, Champion, and Awakened.
- **Improved:** Novice characters on the first six paths now use hand-drawn avatars.
- **Improved:** Your stats now show as a four-corner diamond chart; hover over it to see the exact values.
- **Improved:** Stages are spaced more evenly, at roughly four events apart.
- **Improved:** Profiles now match your chosen view: Adventure Mode shows character sheets for everyone, while Standard Mode keeps profiles simple.
- **Improved:** Share messages are warmer, include the event date, and keep Copy link inside the Share menu.

### 0.7.1 — 2026-12-05

- **New:** New title celebrations congratulate you the next time you open the app.
- **New:** Share community and event links through your phone's share sheet, with WhatsApp, Telegram, and email options elsewhere.
- **New:** You can send feedback from a public link before signing in, and attach up to three screenshots.
- **Improved:** Navigation is simpler: Home now holds Events and Leaderboard, with Profile and Organizer in the header.
- **Improved:** Organizers can give themselves an event title after joining and now see RSVP-only guests separately.
- **Improved:** QR codes gently pulse to catch the eye.

### 0.7.0 — 2026-12-05

- **New:** The app opens in a light theme by default, with a switch to return to dark mode whenever you like.

### 0.6.4 — 2026-12-04

- **Improved:** Organizers now see only the events they created and get quicker defaults for new events.
- **Fixed:** Sign-in now explains when the bot check is unavailable instead of showing a raw error.

### 0.6.3 — 2026-12-04

- **New:** Organizers can undo an accidental join while keeping the member's RSVP, so they can join again.

### 0.6.2 — 2026-12-04

- **Fixed:** Cards and panels have cleaner spacing, especially on wider screens.

### 0.6.1 — 2026-12-03

- **New:** Recurring events appear as one entry with a timeline, and organizers can expand a series to manage each date.
- **Improved:** Joining opens when an event starts and stays open until an organizer marks it complete; RSVP is available earlier.
- **Improved:** Pages load faster thanks to smaller initial downloads.

### 0.6.0 — 2026-12-03

- **New:** The app is now available in English and Simplified Chinese, with a language switch that remembers your choice.
- **New:** Each event can now build particular stats, with a live preview of how 10 points will be shared.
- **Improved:** Recurring events keep their stat settings on every date.
- **Improved:** Chinese text now uses clean, consistent fonts.

## UI behavior

### Route

Add a lazy import in `src/app/App.tsx` and a sibling route inside the `AppLayout` route group:

```tsx
<Route path="/whats-new" element={<WhatsNewPage />} />
```

Place it before the wildcard route. It must be reachable without signing in because public join, event, and feedback pages use `AppVersion` in their footers.

### Page

`WhatsNewPage` should:

- Render `PageHeader` with an eyebrow, title, and short description.
- Render groups newest first. The first group gets a "Latest" badge; versioned groups show `v{version}` and a localized date.
- Group entries by category in the order New, Improved, Fixed, Removed, using localized section labels and semantic `<ul>` lists.
- Use existing `Card`, `Badge`, `PageHeader`, and spacing conventions.
- Subscribe with `useTranslation()` so switching language re-renders the page. Choose note copy with `entry.zhCN` when the active language is `zh-CN`, otherwise `entry.en`.
- Mark the latest release as seen when the page mounts.

### Unread state

Use a small Zustand store in `src/stores/whatsNew.ts`:

- Storage key: `community-quest-whats-new-seen`.
- State: `seenId: string | null`, `markSeen(id: string)`.
- Initialize from `localStorage`, ignoring storage errors.
- `hasUnread = seenId !== LATEST_RELEASE_ID`.
- `markSeen` writes to storage and updates the store so every mounted link clears together.
- Treat storage failure as a normal in-memory session: the dot clears for the current session and may return after reload.

### Links

- `AppVersion` renders the version text as a `Link` to `/whats-new` with `aria-label` from `whatsNew.open`, plus a small dot when unread. Keep the existing tiny footer styling, but ensure the link is keyboard-focusable.
- Add a "What's new" item to the account dropdown in `AppLayout`, using a `Megaphone` or `Sparkles` icon and the same unread dot. Place it after Feedback and before Organizer.
- The unread dot must not rely on color alone: include visually hidden text such as "New updates".

## i18n keys

Add to both `en.ts` and `zh-CN.ts` (Chinese values should be real translations, not English placeholders):

- `whatsNew.title`
- `whatsNew.description`
- `whatsNew.latest`
- `whatsNew.version`
- `whatsNew.open`
- `whatsNew.unread`
- `whatsNew.new`
- `whatsNew.improved`
- `whatsNew.fixed`
- `whatsNew.removed`
- `whatsNew.empty`
- `nav.whatsNew`

Keep release-note body copy out of the locale files so it does not become a second, unruly translation catalog.

## Tasks

1. Create `src/content/releaseNotes.ts` with the model and the English copy above.
2. Create `src/stores/whatsNew.ts` with the localStorage-backed seen state.
3. Create `src/features/whatsNew/WhatsNewPage.tsx` using the existing page/card/i18n patterns.
4. Add the lazy route in `src/app/App.tsx`.
5. Update `src/components/AppVersion.tsx` to link to `/whats-new` and show the dot.
6. Add the account-menu item in `src/app/layouts/AppLayout.tsx`.
7. Add the UI translation keys to both locale files.
8. Add `src/content/releaseNotes.test.ts`:
   - ids are unique
   - the first id is `unreleased`
   - every entry has non-empty English copy
   - versioned groups have semver versions and ISO dates
   - groups are ordered newest first, with `unreleased` first
9. Add `src/features/whatsNew/WhatsNewPage.test.tsx`:
   - renders the latest group
   - marks the latest release as seen on mount
   - uses English fallback when the active language is `zh-CN` and `zhCN` is missing
   - does not render admin terms from the excluded entries
10. Update `AGENTS.md` Release section with:
    - add a member/organizer-facing entry to `src/content/releaseNotes.ts` for each release
    - keep admin tooling and backend/security internals out of it
11. Add the route to `README.md`.
12. Add the `CHANGELOG.md` entry under `[Unreleased] ### Added`.

## Validation

Run:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Manual checks:

- Open `/whats-new` signed in and signed out; the page renders inside the standard layout.
- Footer version links to `/whats-new` on a public page.
- The unread dot appears, clears after visiting the page, and stays cleared after reload.
- Switching to Chinese keeps the page working and falls back to English note copy where no `zhCN` exists.
- The account menu item appears and does not show admin-only entries.
- The page is readable at 360 px and keyboard navigation reaches the links.
- No admin console or security wording appears in the rendered notes.

## Risks

- **Content drift:** the `AGENTS.md` rule is the safeguard; a future test could compare the newest package version to the newest note group, but that is out of scope for this change.
- **Version mismatch:** keeping `unreleased` as its own id means the unread dot returns when the next real version replaces it, which is desired.
- **Localized copy:** English now, Chinese later is intentional; the optional `zhCN` field and fallback make later translation a content-only change.
- **Bundle size:** the page is lazy-loaded and the data module is small; no new dependency is needed.

## Out of scope

- Parsing or importing `CHANGELOG.md`.
- Chinese translations of release-note body copy.
- Auto-opening a modal or dialog on a new version.
- Admin-facing release notes.
- Backend, schema, or scoring changes.
