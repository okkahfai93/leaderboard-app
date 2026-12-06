# Unify common and event titles into one presentation type

## Goal

Treat custom event titles and common titles as the same visible title type: one icon, one chip tone, one legend entry, one "Titles" group, and one user-facing label. Automatic titles remain the separate "Achievement" type.

## Decisions

- **Presentation only.** Keep the persisted `title_kind` enum and all SQL unchanged. `event` still means event-scoped (`event_id` set), `common` still means reusable, and `auto` still means cosmetic.
- **Shared styling:** common and event titles both use the Crown icon and the existing amber title chip tone.
- **Achievements stay separate:** `auto` keeps the Star icon, muted tone, "Achievement" label, cosmetic copy, and its own profile group.
- **No loss of event context:** event titles still show their event name/link where that already happens (admin title list, event pages, assignment pickers). Only the "Event title" type label/icon split disappears.

## Implementation tasks

1. **Refactor `src/lib/titles.ts`**
   - Replace the per-kind display model with a per-display-type model:
     - `TitleDisplayType = "title" | "achievement"`.
     - `TITLE_TYPES = ["title", "achievement"]`.
     - `TITLE_TYPE_META`:
       - `title`: kinds `["common", "event"]`, icon `Crown`, amber tone, `labelKey: "catalog.titleKinds.common"`, `groupKey: "common.titles"`, `legendKey: "titleChip.legendTitle"`.
       - `achievement`: kinds `["auto"]`, icon `Star`, muted tone, `labelKey: "catalog.titleKinds.auto"`, `groupKey: "common.achievements"`, `legendKey: "titleChip.legendAchievement"`.
   - Add `titleTypeOf(kind: TitleKind): TitleDisplayType` returning `"achievement"` for `auto` and `"title"` for `common`/`event`.
   - Remove now-unused imports/fields (`Award`, per-kind bonus range fields if nothing consumes them) and keep the persisted-kind rules documented in the file comment.

2. **Update `src/components/TitleChip.tsx`**
   - Resolve chip meta with `TITLE_TYPE_META[titleTypeOf(title.kind)]`.
   - Render `TitleLegend` from `TITLE_TYPES` so the legend shows exactly two entries: Title and Achievement.
   - Remove the unused `showKind` prop and its `titleKindLabel` tooltip, or map it through `titleTypeOf` if kept. Prefer removing dead code.

3. **Update `src/features/profile/CharacterSheet.tsx`**
   - Build `TitlesSection` groups from `TITLE_TYPES` instead of `TITLE_KINDS`.
   - Common and event titles appear together under the existing "Titles" heading; `auto` stays under "Achievements".

4. **Update `src/i18n/catalog.ts`**
   - Make `titleKindLabel(kind)` map `event` to the `common` label so admin badges read "Title" for both common and event rows:
     - `titleKindLabel("event")` → `catalog.titleKinds.common`
     - `titleKindLabel("common")` → `catalog.titleKinds.common`
     - `titleKindLabel("auto")` → `catalog.titleKinds.auto`

5. **Update `src/features/organizer/ParticipantsPage.tsx`**
   - Remove the `· ${t("organizer.titleLabel")}` suffix appended when `title.kind === "event"` in the existing-title picker (~line 809).
   - For icon consistency, use the same Crown icon for the add-title dialog header/button instead of `Award`; remove the unused import if nothing else uses it. Assigned title chips already use Crown.

6. **Clean up translations in both locales**
   - `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts`: remove keys that no longer have a consumer:
     - `catalog.titleKinds.event`
     - `profile.eventTitles`
     - `titleChip.legendEvent`
   - Grep first to confirm no other references. Keep `catalog.titleKinds.common`, `catalog.titleKinds.auto`, and `titleChip.legendTitle` / `legendAchievement`.
   - Both locale files must keep identical key paths (`src/i18n/index.test.ts` enforces this).

7. **Update `docs/TITLES.md`**
   - In section 1, state that `common` and `event` render as the same "Title" UI type (Crown/amber, "Title · 1–3 bonus"), while `event` differs only in scope (one event, `event_id` set).
   - Update section 4 to note the event kind remains a data/scoping distinction, not a separate visible icon type.

8. **Update `CHANGELOG.md`**
   - Add one bullet under `## [Unreleased]` → `### Changed`:
     - "Custom event titles now render as the same Crown/amber title type as common titles, sharing one legend and profile group instead of a separate Event title icon."

## Out of scope

- SQL migrations, enum changes, RPC changes, seed changes, or removing `kind = 'event'`.
- Merging `event_id` into common titles or lowering event-scoping validation.
- Changing automatic achievement behavior, awarding, or celebration copy.
- Rewriting the profile card or other places that already use Crown/amber for titles.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- Manual checks:
  - Profile with common + event + auto titles shows one Crown/amber "Titles" group and a separate Star/muted "Achievements" group.
  - Event detail and participant pages show a two-entry legend (Title, Achievement).
  - Admin user detail shows "Title" for both common and event title rows; event name still appears as context where present.
  - Existing-title picker no longer adds an "Event title" suffix.
- Grep `src/` and `docs/` for `legendEvent`, `eventTitles`, `Event title`, and `catalog.titleKinds.event`; remaining hits should be intentional (SQL/error messages or data-domain documentation), not UI type labels.

## Risks

- Removing translation keys can break direct key access; this plan removes only keys with no remaining consumer after the refactor.
- The event kind is still required by assignment validation; changing only the display layer must not affect `kind === "event"` checks outside presentation code.
