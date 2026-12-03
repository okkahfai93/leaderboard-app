# Add English and Simplified Chinese UI support

## Goal

Make Community Quest usable in English (`en`) and Simplified Chinese (`zh-CN`). The language applies to all static UI, validation, toasts, dialogs, accessibility labels, and date/number/recurrence formatting. It does not translate user-authored or database-authored content.

## Decisions

- **Preference:** detect the browser on first visit (`zh*` → `zh-CN`, otherwise `en`), persist the choice in `localStorage`, and let the member override it with an in-app switcher. No database migration.
- **Tooling:** add `i18next` and `react-i18next`; use `date-fns`'s existing `zh-CN` locale for date formatting.
- **Scope:** translate UI plus built-in catalog items that have stable codes (stages, stat names, title kinds, seeded event types, common/auto titles). Keep event titles, descriptions, locations, community names, display names, season names, custom titles, and organizer-created content exactly as entered.
- **No localized routes:** keep existing paths and QR/share URLs unchanged. Do not add `/en` or `/zh` prefixes.
- **Fallback:** missing or unsupported languages fall back to English. `localStorage` failure degrades to an in-memory language only.

## Out of scope

- Localized database columns/content tables.
- Localized Supabase auth emails or dashboard-managed templates.
- Translating raw errors returned by Supabase/Postgres; only client-side fallback, validation, and UI errors are translated.
- Snapshot titles and retired-card titles already stored in English. New retirements keep storing whatever title names existed at retirement.
- RTL support and languages other than English and Simplified Chinese.
- Third-party widget strings and provider consent screens (Cloudflare Turnstile, Google consent) and browser-native control UI; these follow their own locale.

## Architecture

Create:

```text
src/i18n/
  index.ts          # i18next init, detection, persistence, setAppLanguage
  i18next.d.ts      # typed translation keys
  types.ts          # TranslationShape helper
  locales/en.ts
  locales/zh-CN.ts
  catalog.ts        # code-based catalog helpers and hooks
src/components/LanguageSwitcher.tsx
```

Resource shape:

```text
common, nav, language, auth, join, events, leaderboard, profile,
character, achievements, feedback, organizer, recurrence, catalog,
validation, errors, meta
```

Use nested keys and full sentences, for example:

```text
nav.leaderboard
events.status.completed
events.rsvp.goingNotJoined
auth.magicLink.sent
organizer.events.deleteThisAndFollowing
catalog.eventTypes.sports
catalog.titles.helper
catalog.stages.novice
```

`en.ts` is the source of truth. `zh-CN.ts` must satisfy `TranslationShape<typeof en>` so TypeScript fails if a key is missing. Augment `i18next` `CustomTypeOptions` with the English resource so `t("...")` keys are checked. Keep locale files data-only (no imports from `format.ts`, `scoring.ts`, or components) to avoid initialization cycles.

Initialization requirements:

- `initImmediate: false`, inline resources, `fallbackLng: "en"`, `supportedLngs: ["en", "zh-CN"]`, `returnNull: false`, `interpolation.escapeValue: false`.
- Initialize before React renders (`src/main.tsx`) and in the test setup.
- Set `<html lang>` and the meta description on initialization and whenever the language changes.
- Export `setAppLanguage(language)` that calls `i18n.changeLanguage`, persists to `localStorage`, and updates document metadata.
- Ignore invalid stored values and unavailable storage.

## Known implementation traps

These are the specific places where a naive string replacement will break behavior:

- **Do not compare localized text.** `EventCard`, `EventDetailPage`, and `OrganizerEventsPage` currently compare `describeRecurrence(...) !== "Does not repeat"`. Add a locale-independent predicate such as `hasRepeatPattern(rrule)` or `isRecurringSeries(series)` in `recurrence.ts` and use that for rendering decisions.
- **No module-scope translated labels.** `OrganizerLayout` links, `OrganizerOverviewPage` quick links, `TitleChip` kind labels, and `AchievementCelebration` copy are module constants. Convert them to translation keys or compute them inside the component with `useTranslation`. Also remove or localize the English `STAT_META` display fields; keep only structural fields such as color and stat code there.
- **Defaults must resolve inside the component.** `AuthPanel`, `GuestJoinForm`, `MagicLinkForm`, `GoogleSignInButton`, `EventShare`, `FullPageSpinner`, and `ErrorState` use default parameter strings. Replace those with optional props plus `t(...)` defaults inside the render path, otherwise they are frozen in English. Apply the same rule to state initializers such as the revoke-reason default so opening a dialog uses the current language.
- **Every component that renders localized helpers must subscribe.** Components calling `formatDate`, `describeRecurrence`, `stageLabel`, `homeLabel`, `catalog` helpers, or any `i18n.t` call need `useTranslation()` so a language switch re-renders them.
- **Event type select needs the code.** The `EventForm` prop type in `OrganizerEventsPage` currently exposes only `name`; add `code` (or pass full `EventType`) so the select can use catalog translation.
- **Title translation needs the code.** Extend the `TitleChip` title pick type with `code`; retired snapshot titles remain raw strings.
- **Use locale-aware ranks.** Replace hardcoded `#{place}` and similar rank formatting with `formatOrdinal` where rank text is shown.
- **Keep parsing locale-independent.** `recurrence.ts` uses an `en-CA` `Intl.DateTimeFormat` to extract numeric wall-clock parts. Leave that formatter and the numeric `HH:mm` parsing untouched; only localize the human-readable labels and summaries.
- **Audit full-page states.** Loading and error shells on `JoinPage`, `PublicEventPage`, `CallbackPage`, and `SetupPage` need a language switch even when the main page content is unavailable.

## Implementation tasks

### 1. Add dependencies and i18n foundation

- Install `i18next` and `react-i18next`.
- Create the files above.
- Implement language detection from `localStorage` key `community-quest-language`, then `navigator.languages`/`navigator.language`, defaulting to `en`.
- Wrap the app with `I18nextProvider` in `src/app/providers.tsx`; import the i18n module before rendering in `src/main.tsx`.
- Add `src/i18n/i18next.d.ts` to the TypeScript include path (already covered by `src`).

### 2. Add the language switcher

- `LanguageSwitcher` renders the current language and a compact dropdown with `English` and `简体中文` (each written in its own language).
- Include a translated accessible label and stable test-friendly names.
- Mount it:
  - `AppLayout` header, before the account/sign-in controls.
  - `AuthPage` and `PublicEventPage` headers.
  - `JoinPage`, `PublicEventPage`, `CallbackPage`, and `SetupPage` loading/fallback/error states.
- Do not add a language item inside the signed-in account dropdown unless needed; the header switch must work for signed-out and signed-in users.

### 3. Localize shared utilities

- `src/lib/format.ts`: use the active language for `date-fns` locale, date/time patterns, `formatDistanceToNowStrict`, `Intl.NumberFormat`, and ordinals.
  - English keeps the current patterns.
  - Chinese uses `yyyy年M月d日`, `HH:mm`, `yyyy年M月d日 EEE HH:mm`, and ordinal `第N`.
- `src/components/DateTimePicker.tsx` and `src/components/ui/calendar.tsx`: pass/use the date-fns locale, localize placeholders, `aria-label="Time"`, and month dropdowns.
- `src/lib/recurrence.ts`: localize `describeRecurrence` output, weekday labels, ordinal words, and thrown validation messages. Keep English wording compatible with existing regex-based tests. Add `hasRepeatPattern`/`isRecurringSeries` so UI visibility checks never compare translated text.
- `src/lib/modeHome.ts`: localize `homeLabel` and `homeCtaLabel`; keep `homePath` unchanged.
- `src/lib/scoring.ts`: keep stat colors/short codes structural; move display names to `catalog` and localize `stageLabel`.
- `src/lib/api.ts`: translate the local `"No data returned"` and `"Authentication required"` errors. Leave Supabase error messages untouched.
- `src/lib/event-share.ts` inherits localized format helpers.

### 4. Add catalog translation helpers

In `src/i18n/catalog.ts`:

- Translate event type names by `event_type.code` when a catalog entry exists; otherwise return the stored `name`.
- Translate title names by `title.code` when a catalog entry exists; otherwise return the stored `name`.
- Translate stat names/short names, stage names, and title kinds by code.
- Provide a translated `General` fallback when an event has no type.
- Ensure callers subscribe to language changes with `useTranslation` so catalog labels re-render.

Add catalog entries for the seeded values:

- Event types: `sports`, `activity`, `board_game`, `bible_study`, `volunteer`, `social`, `challenge`.
- Common/auto titles: `helper`, `host`, `first_step`, `apprentice`.
- Stages: `novice`, `apprentice`, `adept`, `veteran`, `champion`, `awakened`.
- Stats: `str`, `dex`, `int`, `cha`.

Starting Chinese catalog copy (adjust for natural tone, but keep the codes stable):

| Codes | Simplified Chinese |
| --- | --- |
| `sports`, `activity`, `board_game`, `bible_study`, `volunteer`, `social`, `challenge` | 运动、体能活动、桌游、查经、志愿服务、社交、挑战 |
| `helper`, `host`, `first_step`, `apprentice` | 帮手、主持人、第一步、学徒 |
| `novice`, `apprentice`, `adept`, `veteran`, `champion`, `awakened` | 新手、学徒、熟练者、资深者、冠军、觉醒者 |
| `str`, `dex`, `int`, `cha` | 力量/力、敏捷/敏、智力/智、魅力/魅 |
| `common`, `event`, `auto` title kinds | 称号、活动称号、成就 |

### 5. Localize shared components

Update every visible literal, placeholder, `title`, `aria-label`, status label, empty state, and toast:

- `src/app/layouts/AppLayout.tsx` (nav, account menu, feedback prompt, footer)
- `src/components/States.tsx`
- `src/components/StatChip.tsx`
- `src/components/TitleChip.tsx` (add `code` to the title pick type so names can translate)
- `src/components/Logo.tsx`
- `src/components/ErrorBoundary.tsx` (use the i18n instance in the class render or convert to a translated wrapper)
- `src/features/join/JoinQr.tsx`
- `src/features/achievements/AchievementCelebration.tsx` and `AchievementPreviewButton.tsx`
- `src/features/profile/Avatar.tsx` (procedural avatar `aria-label`)
- `src/components/PageHeader.tsx` and `AppVersion.tsx` need no copy changes.
- Extend `tailwind.config.ts` font stacks with CJK fallbacks so Chinese headings/body do not fall back to arbitrary browser fonts. Prefer system stacks (`"PingFang SC"`, `"Microsoft YaHei"`, `"Noto Sans CJK SC"`, and a serif equivalent for `font-display`) over downloading large CJK web fonts.

### 6. Localize app shell and auth/public surfaces

- `src/app/NotFoundPage.tsx`, `HomeRedirect.tsx`, `src/features/auth/guards.tsx`
- `src/features/auth/AuthPage.tsx`, `AuthPanel.tsx`, `GoogleSignInButton.tsx`, `GuestJoinForm.tsx`, `MagicLinkForm.tsx`, `LinkEmailForm.tsx`, `LinkGoogleButton.tsx`, `AccountCard.tsx`, `CallbackPage.tsx`, `LoginPage.tsx`, `SetupPage.tsx`
- `src/features/join/JoinPage.tsx`
- `src/features/events/PublicEventPage.tsx`
- `src/features/auth/AuthProvider.tsx` and `useUserIdentities.ts`: translate local fallback errors only.
- Translate the client-mapped auth errors in `GoogleSignInButton`, `GuestJoinForm`, `LinkEmailForm`, and `LinkGoogleButton`; leave unknown provider/server messages unchanged.
- `src/features/events/EventShare.tsx`
- Keep route destinations and query parameters unchanged.

### 7. Localize member surfaces

- `src/features/leaderboard/LeaderboardPage.tsx`
- `src/features/events/EventsPage.tsx`, `EventCard.tsx`, `EventDetailPage.tsx`
- `src/features/profile/MePage.tsx`, `ProfilePage.tsx`, `CharacterSheet.tsx`, `AdventureToggle.tsx`
  - Translate the code-generated retired-title fallback (`{season.label} Adventurer`); stored snapshot title names remain unchanged.
- `src/features/feedback/FeedbackPage.tsx`, `AdminFeedbackPage.tsx`
- Include badge/status text (`Joined`, `Going`, `Not joined`, `Completed`, `Published`, `Revoked`), metric labels, empty states, toasts, and narrative copy.

### 8. Localize organizer surfaces

- `src/features/organizer/OrganizerLayout.tsx`
- `src/features/organizer/OrganizerOverviewPage.tsx`
- `src/features/organizer/SeasonPage.tsx`
- `src/features/organizer/OrganizerEventsPage.tsx`
- `src/features/organizer/MappingsPage.tsx`
- `src/features/organizer/ParticipantsPage.tsx`
- Translate recurrence form labels/options, validation messages, dialog copy, quick-event copy, delete/edit scopes, title assignment/revoke copy, and all toasts.
- Update the `EventForm` `types` prop to include `code` (or accept full `EventType[]`) and use catalog helpers for event type names, stat names, Helper/Host title names, and stages.

### 9. Tests

- Add `i18n` initialization to `src/test/setup.ts`; reset the language to English before each test and clear language storage so existing English assertions stay stable.
- Add `src/i18n/languages.test.ts` for detection, persistence, and `<html lang>` updates.
- Add a runtime parity test that recursively compares `en` and `zh-CN` key paths and rejects empty values.
- Add one UI integration test that switches to `zh-CN` and asserts translated output (for example `DateTimePicker` placeholder or `States`).
- Update `src/lib/modeHome.test.ts` if label helpers now depend on i18n.
- Update `src/lib/recurrence.test.ts` only if the default English wording changes; preserve current English strings.
- Add a recurrence predicate test that a one-off series is not rendered as recurring after switching to `zh-CN`.
- Set `locale: "en-US"` in `playwright.config.ts` for stable defaults.
- Add `e2e/i18n.spec.ts`: open `/login`, switch to `简体中文`, assert translated heading, reload, and assert the choice persisted.

### 10. Documentation and changelog

- Add an `## [Unreleased]` `### Added` bullet to `CHANGELOG.md` describing English/Simplified Chinese UI support, browser detection, persisted switching, and localized built-in catalog labels.
- Update `README.md`:
  - Stack list includes `i18next`/`react-i18next`.
  - Add a short Languages section documenting detection, the switcher, supported locales, and what is not translated.
  - Add `src/i18n` to the project layout.
- Do not bump the package version.

## Translation copy conventions

- Translate whole sentences; never concatenate translated fragments.
- Use named interpolation (`{{name}}`, `{{count}}`, `{{date}}`, `{{email}}`).
- Use `Trans` from `react-i18next` when a sentence contains inline `<strong>`/`<code>` markup.
- Use i18next plural keys (`_one`/`_other`) for English count-sensitive copy; Chinese can reuse the same text for both. Prefer neutral count phrasing where natural. If typed `t` rejects a plural key, use a small `formatCount` helper around `i18n.t` rather than weakening `CustomTypeOptions` globally.
- Keep brand `Community Quest`, the community name, route paths, URLs, IANA time zones, and stored content unchanged.
- Use natural Simplified Chinese punctuation and labels (for example 排行榜, 活动, 积分, 等级, 称号, 赛季, 冒险模式, 标准模式).

## Validation

Run:

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

Manual checks:

- Audit remaining string literals in `src` for user-visible text, including `placeholder`, `aria-label`, `title`, toast calls, thrown validation errors, select options, and empty/error copy. Ignore developer-only messages, console output, URLs, and stored content.
- `/join/community-quest` in English and Chinese; switch, reload, confirm persistence.
- `/login`, `/` (events and leaderboard modes), `/events`, `/events/:id`, `/me`, `/profile/:id`, `/feedback`, `/organizer/*`.
- Calendar month/weekday labels, date range formatting, relative dates, recurrence summaries, and organizer recurrence validation.
- Mobile header/footer/nav and all dialogs/toasts.
- Check Chinese heading and `eyebrow` letter-spacing/line wrapping; adjust `html[lang="zh-CN"]` CSS only if the Latin tracking makes Chinese labels look too loose.
- Confirm `<html lang>` changes between `en` and `zh-CN` and that event/community content is unchanged.
- Confirm unsupported stored language values fall back to English.

## Risks and limitations

- Missing Chinese keys are prevented at compile time by the shape check and caught at runtime by the parity test; runtime fallback remains English.
- A language switch does not rewrite an already-open toast or a stored error string.
- PWA manifest metadata and the static `index.html` description remain English/brand; the runtime updates the document language and meta description only after the app loads.
- Retired character snapshots and `snapshot.titles` remain in their stored language by design.
- Supabase auth emails, provider consent screens, and server-returned error text remain outside the app's localization.
