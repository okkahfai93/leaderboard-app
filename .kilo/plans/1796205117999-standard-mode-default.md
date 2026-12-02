# Standard Mode Default and Gamified UI Gating

## Goal

Make **Standard Mode** the default for new members and the community default, and make Standard Mode viewer-centric: a Standard viewer must not see any gamified surfaces for themselves or for other members.

Standard Mode should expose only functional features: RSVP, attendance/no-show, event and season management, points, and rank. Hide levels, stats (including event primary/secondary stats), season numbers/season framing, titles, achievements, avatars, stat mappings, stat growth previews, and title-assignment UI.

Adventure Mode remains opt-in and keeps the current gamified UI.

## Decisions

- Existing profiles keep their current `adventure_mode` value. Only defaults change.
- The community default flips to Standard, so new members start in Standard.
- Standard organizers also see no game UI. Attendance/no-show, base points, RSVP, and event/season management remain.
- Standard views hide `S1`/season names/retired-season framing. Organizer season setup may still show the season record it manages.
- Standard leaderboard is one flat list: rank, display name, points. No podium, avatars, levels, stages, stats, titles, or achievements for any member.
- Standard profile shows display name, points, rank, attended-event count, and award history with generic point entries. No title/achievement names, levels, stats, avatars, or season labels.
- If a Standard organizer updates attendance for a member who already has a title, preserve the existing title assignment/bonus invisibly. Standard Mode must not silently remove points; it only hides the UI.
- Standard organizers cannot create or assign new titles, and cannot access stat mappings.

## Implementation Tasks

### 1. Add viewer-mode helper

- Add a small hook, e.g. `src/lib/useAdventureMode.ts`:
  - `const { profile } = useAuth(); return profile?.adventure_mode ?? false;`
- Use this hook for **viewer-centric** gating. Do not gate on the target member's `profile.adventure_mode` for public/leaderboard surfaces.
- In Adventure Mode, retain the current per-entry behavior where appropriate (e.g. only members with Adventure Mode show character stats).

### 2. Database defaults and migration

Create `supabase/migrations/20261202001100_standard_mode_default.sql`:

- `alter table public.profiles alter column adventure_mode set default false;`
- `alter table public.community_settings alter column adventure_mode_default set default false;`
- `update public.community_settings set adventure_mode_default = false where id = true;`
- Replace `public.ensure_profile()` and `private.handle_new_user()` with versions using a `false` fallback:
  - `v_default boolean := false;`
  - `coalesce(v_default, false)`
  - Copy the latest function bodies from `20261202000900_guest_join.sql` and `20261202001000_oauth_display_name.sql` so display-name/OAuth behavior is preserved.
- Update `public.set_adventure_mode` to use `coalesce(p_enabled, false)`.
- Do **not** update existing `profiles.adventure_mode` rows.
- Update `supabase/seed.sql` to insert `adventure_mode_default = false`.

### 3. Leaderboard

`src/features/leaderboard/LeaderboardPage.tsx`

- Read viewer mode with `useAdventureMode()`.
- When viewer is Standard:
  - Render a single flat card/list with rank, display name, and points only.
  - Do not render the podium, `Avatar`, `StatSummary`, `stageLabel`, levels, titles, achievements, or "Standard Mode" per-row label.
  - Use generic copy: `Leaderboard`, `Members`, `No members ranked yet`, etc.
  - Remove season label/number from the eyebrow, description, retired banner, and empty state. Keep event/leaderboard dates only if useful and non-season-numbered.
- When viewer is in Adventure Mode, keep the current gamified leaderboard behavior.

### 4. Profile and award history

`src/features/profile/CharacterSheet.tsx`

- Use viewer mode inside the component (or pass it explicitly) so a Standard viewer always gets the simplified card, even when viewing an Adventure Mode member.
- Simplified card:
  - Display name, points, rank, attended-event count.
  - Remove titles, title count, season label/number, level, stage, stats, avatar, retired title, and progression hints.
- `StandardPanel`: remove `Titles` metric and `TitlesSection`. Keep Points, Rank, Events.
- `SeasonCard`: show final points, final rank, events only. Remove titles, retired title, and season label/number.
- Adventure Mode viewing an Adventure Mode member keeps the current Character Card and CharacterSheet.

`src/lib/api.ts` and types

- Extend `fetchCharacterBundle` to return an `attendedEvents` count for the character, using active attendance awards (`point_awards` where `source = 'attendance'` and `revoked_at is null`) or attended participants.
- Update the inline return type and `CharacterBundle` in `src/types/domain.ts`.
- Pass the count into `CharacterSheet`.

`src/features/profile/MePage.tsx`

- Standard header: `My profile`; remove season/character/level/title copy.
- Standard award history: keep points and event title where applicable, but never render `title_name`, `Achievement`, title/auto source labels, or title/achievement icons. Use generic `Points award` for non-attendance rows.
- Keep the Adventure Mode toggle.
- Make the bottom mode explainer conditional or generic.

`src/features/profile/ProfilePage.tsx`

- Use viewer mode for the header description and footer explainer.
- Standard copy: `Member profile. Points and rank.`
- Empty state should avoid season/character language.

### 5. Events

`src/features/events/EventCard.tsx`

- Standard: hide primary/secondary `StatChip`s. Keep event type name, dates, location, RSVP/attendance status, and points copy.

`src/features/events/EventDetailPage.tsx`

- Standard:
  - Eyebrow shows only event type name; no `STR/DEX/INT/CHA`.
  - Hide `Stat growth preview`.
  - Hide the `Award options`/title card and `TitleLegend`.
  - Hide the Adventure Mode card.
  - Attended copy: points appear on the profile/leaderboard; no stats/title mention.
  - Organizer roster: hide `Avatar` for Standard viewers; use a neutral initial/placeholder.
- Keep RSVP, attendance status, event dates/location, and roster actions.

### 6. Organizer console

`src/features/organizer/OrganizerLayout.tsx`

- Standard: hide the `Mappings` nav item.

`src/features/organizer/MappingsPage.tsx`

- Standard: render an Adventure-Mode-only empty state or redirect to `/organizer`. Do not expose stat mappings.

`src/features/organizer/OrganizerOverviewPage.tsx`

- Standard: hide the `Mappings` quick link.
- Rename `Characters` to `Members`.
- Remove character/level language from checklist and overview copy.

`src/features/organizer/OrganizerEventsPage.tsx`

- Standard: hide primary/secondary `StatChip`s.
- Event form type selector: show only type names, not stat suffixes.
- Replace stat-profile copy with functional event-management copy.

`src/features/organizer/AttendancePage.tsx`

- Standard:
  - Hide stat chips, `TitleLegend`, `Custom title` button/dialog, title selector, level/stage, avatars, and title names in the event award list.
  - Keep attendance award, no-show, points, and revocation.
  - Preserve existing `participant.title_id` invisibly when awarding, so existing title bonuses are not cleared.
  - Show total points without naming the hidden title.
  - Remove stats/level/stage from revoke toast copy.

`src/features/organizer/ClosePage.tsx`

- Standard: hide level/stage badges and character-card language.
- Rename `Characters` to `Members`.
- Keep close-season functionality and final standings.

`src/features/organizer/SeasonPage.tsx`

- Keep the Adventure Mode default setting, but update copy to say Standard is the default for new members.
- Keep season label/name here because this is the organizer-managed season record.

### 7. Layout and join copy

`src/app/layouts/AppLayout.tsx`

- Standard: nav label `Profile` instead of `Character`; use a neutral icon if desired.
- Standard: menu item `My profile`.
- Standard footer: generic community/points/events copy; no Adventure Mode/season/character explainer.

`src/features/join/JoinPage.tsx`

- Use `settings.adventure_mode_default` to choose copy.
- Standard default: no `Level 1`, character, story-card, or Adventure Mode language.
  - Example: join the community, RSVP to events, earn points, climb the leaderboard.
  - Buttons: `Go to my profile`, `Make my profile`.
- Adventure default: keep current gamified copy.

`src/features/profile/AdventureToggle.tsx`

- Update `StandardModeHint` to say Standard hides stats, levels, titles, achievements, and avatars, while points and rank still count.
- Keep the toggle available so members can opt into Adventure Mode.

### 8. Documentation

After implementation, update the relevant docs so they do not contradict the new default:

- `README.md`: Characters and Adventure Mode section and routes/behavior notes.
- `docs/PRD.md`: group default policy line and Standard Mode description.
- `docs/ADVENTURE_PROGRESSION.md`: Standard Mode surface table/notes.
- `CHANGELOG.md`: add a concise entry if the project uses it for user-facing changes.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`

Manual checks:

- New member with no profile override lands in Standard Mode.
- Existing Adventure Mode profile remains Adventure after the migration.
- Standard viewer cannot see any other member's stats, level, stage, titles, achievements, or avatar on the leaderboard, public profile, or event pages.
- Standard leaderboard shows only rank, name, and points.
- Standard organizer console hides mappings and title UI, but attendance/no-show and event/season management work.
- Updating attendance as a Standard organizer preserves an existing title bonus.
- Toggling Adventure Mode on restores the current gamified surfaces without changing points or rank.
- Season close still writes cards/standings, and Standard Season Cards show only points/rank/events.

## Risks / Edge Cases

- **Viewer vs. target mode:** All public and leaderboard gating must use the viewer's mode. A Standard viewer must not see an Adventure member's stats.
- **Hidden points:** Existing title bonuses still count toward points. Do not clear them when a Standard organizer records attendance.
- **Active character event count:** `attended_events` only exists in retired snapshots. Add an active-character count instead of showing `—`.
- **Flash of Standard UI:** `profile` is initially null; treating null as Standard is acceptable because Standard is the default.
- **Organizer season setup:** Season labels remain visible there as functional management data, not as member-facing seasonal framing.
