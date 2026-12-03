# Hide community identity editing in the organizer console

## Goal

Hide the **Community identity** card (community name, join slug, Adventure Mode default) from `/organizer/season` for every user, while keeping the code, API, schema, and data intact. Full group/community creation and management will be built later; this change only removes the current editing surface from view.

## Decisions

- Hidden for **everyone**, including admins.
- Keep a build-time switch so the card can be restored without rewriting it: `VITE_SHOW_COMMUNITY_IDENTITY`, default `false`.
- No database migration, RLS change, grant change, or data change.
- Community name, slug, and Adventure Mode default remain **database-managed via SQL** until the future management feature ships.
- Keep the join QR card: it is a sharing surface, not community management.
- Non-admin organizers get a read-only season page and no Save button (they have nothing editable once the card is hidden).
- Admins keep editing the current season name/start/end; Save only updates the season when the flag is off.

## Implementation

### 1. Add the switch

- `src/lib/config.ts`: add to `config`:
  ```ts
  showCommunityIdentity: String(env.VITE_SHOW_COMMUNITY_IDENTITY || "false").trim() === "true",
  ```
- `.env.example`: document the variable:
  ```
  # Temporary: set to true to show community name/slug/Adventure Mode default
  # editing in the organizer console. Hidden until proper community management ships.
  VITE_SHOW_COMMUNITY_IDENTITY=false
  ```
- Default must remain `false`; flipping it to `true` restores the old behavior.

### 2. Change `src/features/organizer/SeasonPage.tsx`

- Import `config` and read `const showCommunityIdentity = config.showCommunityIdentity;`.
- Keep the existing state and effects for `name`, `slug`, and `adventureDefault` so the hidden path stays functional.
- Wrap the existing **Community identity** `<Card>` in `{showCommunityIdentity && (...)}`.
- Adjust the layout wrapper:
  - flag on: keep `grid gap-4 lg:grid-cols-[1fr_360px]`.
  - flag off: render the season card full width (drop the two-column class).
- Save behavior:
  - Add `const canSave = showCommunityIdentity || seasonEditable;`.
  - Render the Save button only when `canSave`.
  - Validate the slug only when `showCommunityIdentity`.
  - Call `updateCommunitySettings` only when `showCommunityIdentity`.
  - When the flag is off, save only `updateSeason` and keep the existing refresh/toast flow.
- Header copy:
  - flag on: keep `"Season and community"` / `"Season and community settings"` and the current description.
  - flag off: eyebrow `"Season"`, title `"Season settings"`, description `"The season starts and rolls over automatically every 12 weeks; admins can adjust the current window."`
- Keep `JoinQrCard` in the page header.

### 3. Remove stale “community” references from surrounding UI

- `src/features/organizer/OrganizerOverviewPage.tsx`:
  - Quick link: label `"Season"`, body `"The auto-running season window. Admins can adjust the current dates."`
  - Next-rollover copy: `"Admins can extend the end date from Season."`
- `src/features/organizer/OrganizerLayout.tsx`: subtitle to `"Organizer console · one auto-running season"`.
- Confirm nothing else links to the hidden card or promises community editing.

### 4. Sync docs and changelog

- `README.md`:
  - Roles/security section: state that community name, join slug, and the Adventure Mode default are database-managed until community management ships.
  - Add a short SQL fallback, e.g.:
    ```sql
    update public.community_settings
    set name = 'Community Quest', slug = 'community-quest', adventure_mode_default = false
    where id = true;
    ```
  - Seasons section: change `**Season & community**` to `**Season**`; note the slug is database-managed.
  - Route table: `/organizer/season` becomes “Auto-running season window (admins edit dates); community identity is database-managed.”
- `docs/PRD.md` §6.4: change the step-1 label `**Season & community**` to `**Season**`.
- `CHANGELOG.md` under `[Unreleased] > Changed`: note that community identity editing is hidden behind `VITE_SHOW_COMMUNITY_IDENTITY` (default off) and remains database-managed.

## Files expected to change

- `src/lib/config.ts`
- `.env.example`
- `src/features/organizer/SeasonPage.tsx`
- `src/features/organizer/OrganizerOverviewPage.tsx`
- `src/features/organizer/OrganizerLayout.tsx`
- `README.md`
- `docs/PRD.md`
- `CHANGELOG.md`

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- Manual, signed in as a non-admin organizer:
  - `/organizer/season` shows no “Community identity”, “Community name”, “Join slug”, or Adventure-default checkbox.
  - Season fields are read-only and there is no Save button.
  - Join QR still renders and points at `/join/<current-slug>`.
- Manual, signed in as an admin:
  - Season name/start/end are editable and Save updates the season.
  - No community identity controls appear.
- Regression check for the hidden path:
  - Run with `VITE_SHOW_COMMUNITY_IDENTITY=true`, confirm the card, slug validation, Adventure default, and save behavior return.

## Out of scope

- Implementing group or community creation/management.
- Multi-community or tenant schema changes.
- Changing RLS, grants, or the `updateCommunitySettings` API.
- Removing `JoinQrCard`, the join page, or slug-based join URLs.
- Member-level Adventure Mode toggling.

## Risks

- With the UI hidden, changing the community name or slug requires SQL. The README SQL snippet is the operational path; changing the slug still invalidates previously shared join links.
- UI hiding is not an authorization boundary: staff sessions can still call the existing update API. That is intentional; only the editing surface is being hidden.
- The flag is read at build time, so toggling it requires a rebuild.
- Re-enabling the flag later restores the card, but the surrounding overview/layout copy may need to be switched back to “Season & community” wording at that time.
