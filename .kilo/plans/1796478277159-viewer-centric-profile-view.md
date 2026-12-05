# Viewer-Centric Profile Viewing

## Answer

Yes. `adventure_mode` is a personal display preference, and the current profile behavior is inconsistent with the rest of the app. `CHANGELOG.md` already records that Adventure Mode viewers see every leaderboard entry, including Standard Mode members. The `/profile/:id` page should follow the same rule: the **viewer's** mode decides what they see on every profile, and the **target's** mode must not gate another member's view.

After this change:

- Adventure viewer + any target -> full character view.
- Standard viewer + any target -> standard points/rank/events view.
- A member's own `adventure_mode` remains their personal default and controls their own app experience and navigation, not what other people are allowed to see.

No database migration is needed. Progression and character data are already computed for every member regardless of mode.

## Current Cause

- `src/features/profile/CharacterSheet.tsx:120` renders the retired character card only when `viewerAdventure && profile.adventure_mode`.
- `src/features/profile/CharacterSheet.tsx:129` falls back to `StandardPanel` when `!viewerAdventure || !profile.adventure_mode`.
- `src/features/profile/ProfilePage.tsx:66-71` describes the target as an "Adventure Mode member" or "Standard Mode member" based on the target's flag, and can contradict a character view.
- `src/features/leaderboard/LeaderboardPage.tsx` already renders purely from `useAdventureMode()` (viewer), not the target's flag.

## Decisions

- Public profile rendering is viewer-centric. Target `profile.adventure_mode` no longer affects the rendered profile.
- Retired profiles use the viewer's mode too: Adventure viewer sees `CharacterCard`, Standard viewer sees `SeasonCard`.
- Keep `AdventureToggle` and `set_adventure_mode` unchanged; they remain self-only.
- Do not repurpose `adventure_mode` as a privacy/visibility field. If per-member hiding is ever wanted, add a separate field.
- Keep all points, rank, stats, and character data unchanged; this is presentation only.

## Implementation Tasks

1. **`src/features/profile/CharacterSheet.tsx`**
   - In the retired-character branch, replace `viewerAdventure && profile.adventure_mode` with `viewerAdventure`.
   - In the active-character branch, replace `if (!viewerAdventure || !profile.adventure_mode)` with `if (!viewerAdventure)`.
   - Remove all target-mode checks from this component. `profile` is still needed for display names and data.
   - Verify both branches compile with `profile.adventure_mode` unused.

2. **`src/features/profile/ProfilePage.tsx`**
   - Stop branching the header description on `bundle.profile.adventure_mode`.
   - When `adventure` is true, use one neutral member-profile description that does not claim the target is Standard or Adventure.
   - Keep Standard description as the existing `profile.memberProfile` behavior.
   - Keep the loading, rank, empty-state, and footer behavior driven by `adventure`.

3. **`src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts`**
   - Add a neutral Adventure-viewer description key, for example `profile.memberCharacter`:
     - en: `Member profile. Points, rank, stats, level, and avatar.`
     - zh-CN: `成员资料。积分、排名、属性、等级和头像。`
   - Remove `profile.adventureMember` and `profile.standardMember` if grep confirms they are no longer used.
   - Keep both locale files key-for-key identical; `src/i18n/index.test.ts` enforces this.

4. **Documentation**
   - `README.md` Characters and Adventure Mode section: add that an Adventure viewer sees the character view for every member, matching the leaderboard, and that a member's own mode does not gate other viewers.
   - `docs/ADVENTURE_PROGRESSION.md` Section 7.2: add the same clarification next to the existing viewer-centric sentence.
   - `CHANGELOG.md`: add a user-facing entry under `## [Unreleased]` -> `### Changed`, for example: "Profiles now follow the viewer's Adventure/Standard preference, so Adventure Mode viewers see character sheets for every member, matching the leaderboard."

5. **Tests**
   - Add `src/features/profile/CharacterSheet.test.tsx` (mock `@/lib/useAdventureMode`, seed i18n through the existing test setup):
     - Viewer Adventure + target `adventure_mode: false` with an active character -> character UI is rendered (avatar, level, stats), and Standard-only panel content is absent.
     - Viewer Standard + target `adventure_mode: true` -> only points/rank/events Standard panel is rendered.
     - Retired character -> Adventure viewer gets the Character Card; Standard viewer gets the Season Card.
   - Keep tests focused on presentation, not database behavior.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`

Manual checks:

- Sign in as an Adventure Mode member and open a Standard Mode member's `/profile/:id` -> full character view.
- Sign in as a Standard Mode member and open an Adventure Mode member's profile -> standard points/rank/events view.
- Open your own `/profile/:id` in both modes -> matches your own mode as before.
- Retired-season profile follows the viewer's mode.
- Leaderboard behavior and all points/rank values are unchanged.

## Risks and Edge Cases

- **Privacy semantics change:** a Standard Mode member's stats become visible to any Adventure Mode viewer. This is the requested behavior and matches the existing leaderboard rule; document it explicitly so the mode is not mistaken for a privacy control.
- **Inactive target:** an Adventure viewer may see the "No character yet" empty state for a Standard member who has not joined an event. This is acceptable and uses existing copy.
- **Self-view:** when viewing your own profile, viewer and target modes are the same, so existing behavior is preserved.
- **No migration or backfill:** existing `profiles.adventure_mode` values remain untouched.
