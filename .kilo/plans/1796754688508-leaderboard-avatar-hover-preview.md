# Leaderboard avatar hover preview

## Goal

In Adventure mode, hovering a leaderboard avatar (podium or ranked list) opens a popover that shows the same avatar enlarged, with a gentle floating motion. Clicking still navigates to the profile; touch behavior is unchanged.

## Current state

- Adventure leaderboard renders avatars on podium cards (`src/features/leaderboard/LeaderboardPage.tsx:36`) and ranked rows (`src/features/leaderboard/LeaderboardPage.tsx:145`).
- Standard-mode leaderboard rows render no avatars at all, so there is nothing to hover there.
- `Avatar` (`src/features/profile/Avatar.tsx`) chooses a tier sprite or the procedural SVG from `seed`, `stage`, `stats`, and fills its parent.
- A Radix popover wrapper already exists (`src/components/ui/popover.tsx`). `@radix-ui/react-hover-card` is not installed.
- Podium cards use `overflow-hidden`, so an in-flow zoom would be clipped. Use the existing popover portal to escape it.

## Decisions

- Scope: leaderboard only. Do not add avatars to standard mode, and do not change participants/events/profile pages.
- Trigger: pointer hover for mouse/pen only. Ignore `pointerType === "touch"` so tapping an avatar still navigates without a flash; no keyboard-focus trigger because the preview is a decorative duplicate of the small avatar.
- Motion: the popover card stays fixed; the enlarged avatar loops a gentle bob:
  - `translateY(0) → -6px → 0` with `rotate(-1.2deg) → 1.2deg → -1.2deg`
  - 3.2s `ease-in-out`, infinite
  - disabled under `prefers-reduced-motion: reduce`
- The preview is non-interactive: `pointer-events-none`, `role="presentation"`, `aria-hidden`, and no autofocus. It must never intercept clicks on the avatar/link.
- Use the installed Radix Popover with controlled `open`, not a new dependency. This gives portal rendering, collision flipping, and the existing `zoom-in-95` entrance.
- Timings: open after 120ms hover, close after 120ms pointer leave, so sweeping down the list does not flicker.

## Tasks

1. Add `src/features/profile/AvatarHoverPreview.tsx`.
   - Props: `AvatarProps` from `Avatar.tsx` (`seed`, `stage`, `focus?`, `stats?`, `className?`, `label?`). Render the normal small `Avatar` itself so call sites do not need to duplicate avatar props.
   - State: `open`, plus refs for open/close timers. Clear opposing timers on enter/leave and clear both on unmount.
   - `onPointerEnter`: return early for `pointerType === "touch"`; otherwise clear the close timer and schedule `setOpen(true)` after 120ms.
   - `onPointerLeave`: clear the open timer and schedule `setOpen(false)` after 120ms.
   - Structure:
     - `<Popover open={open} onOpenChange={setOpen}>`
     - `<PopoverAnchor asChild><span className="block h-full w-full" …hover handlers>` wrapping `<Avatar {...props} />`.
     - `<PopoverContent side="top" align="center" sideOffset={8} collisionPadding={8}>`.
   - `PopoverContent` overrides: `pointer-events-none w-auto rounded-2xl border border-border/70 bg-popover/95 p-2 shadow-xl backdrop-blur`, `role="presentation"`, `aria-hidden="true"`, `onOpenAutoFocus`/`onCloseAutoFocus` prevent default.
   - Inside the content, render `<div className="avatar-preview-float h-40 w-40 sm:h-48 sm:w-48"><Avatar {...previewProps} /></div>`. Keep `object-contain` sizing from `Avatar`.
   - Do not render a `PopoverTrigger` button; the row is already a link and a nested button is invalid.

2. Replace the avatar usages in `src/features/leaderboard/LeaderboardPage.tsx`.
   - Podium (`:36`): render `<AvatarHoverPreview seed={entry.character.avatar_seed} stage={entry.character.stage} stats={entry.character.stat_totals} />` directly in the existing sized `div` (`h-24 w-20`, first place `h-28 w-24`).
   - Ranked list (`:145`): same replacement inside the existing `h-11 w-11 rounded-full border … overflow-hidden` wrapper. The small avatar remains clipped; the portal preview is not.
   - Import `AvatarHoverPreview` from `@/features/profile/AvatarHoverPreview` and remove the now-unused `Avatar` import if no other usage remains in the file.

3. Add motion CSS in `src/index.css`, after the existing QR animation block (`:144-165`) and before the achievement styles.
   - `.avatar-preview-float` with `transform-origin: center`, the 3.2s infinite animation, and `will-change: transform`.
   - `@keyframes avatar-preview-float` with the translate/rotate values above.
   - Add `.avatar-preview-float { animation: none; }` inside a `@media (prefers-reduced-motion: reduce)` block, matching the file's existing convention.

4. Add `src/features/profile/AvatarHoverPreview.test.tsx` following the existing Vitest + Testing Library style (`Avatar.test.tsx`). Cover:
   - Preview is absent initially.
   - `fireEvent.pointerEnter(trigger, { pointerType: "mouse" })` plus fake timers opens the preview after the delay.
   - `pointerLeave` plus the close delay removes it.
   - A `pointerType: "touch"` enter does not open it.
   - Use a `data-testid` on the trigger span and on the popover avatar wrapper for stable queries.

5. Update `CHANGELOG.md` under `## [Unreleased]` → `### Added` with one user-facing bullet, e.g. "Leaderboard avatars show a gently floating enlarged preview on hover."

## Edge cases

- Fast pointer sweeps: opposing timers are cleared; no popover pile-up or flicker.
- Popover near the top of the list flips below the avatar via Radix collision handling; it stays inside the viewport.
- Clicking the avatar or row still navigates. Because the preview is `pointer-events-none`, it cannot steal the click or keep itself open.
- The enlarged sprite uses the same cached 1024px asset as the small avatar, so no new fetch or resolution change is needed.
- Unmounting mid-hover clears timers.
- Escape and outside interactions close the preview through `onOpenChange`; the next hover reopens it.
- Dark/light themes use existing `popover`/`border` tokens.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npx vitest run src/features/profile/AvatarHoverPreview.test.tsx` (or `npm test`)
- Manual `npm run dev` check in Adventure mode:
  - Hover podium and list avatars: enlarged popover appears above the avatar without clipping.
  - Move away: closes after the short delay.
  - Click avatar/row: profile navigation still works.
  - Touch emulation: tap navigates, no preview.
  - Enable "reduce motion" in devtools: preview appears without float.

## Out of scope

- Avatars in standard-mode leaderboard rows.
- Hover previews on other pages (participants, events, profile, admin).
- Adding `@radix-ui/react-hover-card` or any other dependency.
- Showing name/stats in the preview; it shows the avatar only.
