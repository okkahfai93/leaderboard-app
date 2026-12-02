# Achievement Celebration for Event Joins

## Goal

Replace the ordinary “Joined event” success toast with a full-screen, congratulatory achievement celebration whenever a member newly joins an event. This is the first achievement use case; the celebration component and trigger API should be reusable for future achievements.

## Confirmed decisions

- **Presentation:** full-screen overlay with a dimmed backdrop, centered achievement card, and confetti/sparkle animation.
- **Triggers:** every successful new event join, from:
  - the Join button on `/events/:id`
  - the Join button on the public `/e/:eventId` page
  - automatic joins after Google, magic-link, or guest authentication
- **Do not trigger:** `already_joined`, `revoked`, or failed join requests.
- **Standard Mode:** show the same celebration even though achievements are normally hidden in Standard Mode. This is an explicit exception for the join moment.
- **Scope:** every new event join, not just a member’s lifetime first event.
- **Preview:** add a small development-only “Preview achievement” button with sample data so the visual effect can be inspected without joining an event or touching the database. It must not render in production builds.
- **Sound:** synthesize a short chime with the Web Audio API; no audio asset or new dependency. Add a mute button and remember the preference.
- **No backend/schema changes.** The existing `JoinEventResult` already provides `points`, `level_up`, `character`, and `already_joined`.

This first pass is visual-first. Achievement definitions, real badge names, and reward logic can be changed later; keep copy and sample data easy to edit.

## Behavior

Successful new join:

1. Backend `join_event` returns `already_joined: false`, `revoked: false`.
2. Caller opens the celebration with the event title and result data.
3. Overlay appears above the app with confetti, a trophy/achievement medallion, and:
   - eyebrow: `Achievement unlocked`
   - heading: `Congratulations!`
   - body: `You joined {event title}`
   - reward chip: `+{points} points`
   - optional line when `level_up`: `Level up · Level {character.level}`
   - primary action: `Continue`
4. Overlay auto-dismisses after roughly 6 seconds, with a visible progress bar.
5. A short synthesized chime plays when the overlay appears if sound is enabled.
6. A small mute/unmute button sits in the card corner. The choice persists in `localStorage` and defaults to sound on.
7. `Continue`, Escape, or backdrop click dismisses it early.
8. If another join celebration is triggered while one is open, queue it and show it after the current one is dismissed.

Keep the existing info/error toasts for “already joined”, revoked points, and failed joins. Remove the old success toast for new joins to avoid showing both.

## Files

### Add

**`src/stores/achievementCelebration.ts`**

- Zustand store (Zustand is already a dependency and `src/stores/` is currently empty).
- Payload:
  ```ts
  type AchievementCelebrationInput = {
    eventTitle: string;
    points: number;
    levelUp: boolean;
    level: number;
  };
  ```
- State: `current`, `queue`, `soundEnabled` (initialized from `readAchievementSoundPreference()`).
- Actions:
  - `celebrateAchievement(input)` — assign an id, append to queue, and make it current if nothing is showing.
  - `dismissAchievement()` — clear current and advance to the next queued celebration.
  - `setSoundEnabled(enabled)` — update state and persist via `writeAchievementSoundPreference()`.
- Export a stable helper `celebrateAchievement(input)` that calls the store action, so pages do not need hooks.

**`src/features/achievements/AchievementCelebration.tsx`**

- Mounted once globally; reads `current` and `dismissAchievement` from the store.
- Use Radix Dialog primitives (`@radix-ui/react-dialog` is already installed) rather than the shared `DialogContent`:
  - gives focus trapping, Escape handling, and body scroll lock
  - keeps the custom full-screen overlay and confetti outside the transformed card
- Structure:
  - portal
  - overlay with dark/amber radial backdrop
  - full-screen `pointer-events-none` confetti layer
  - centered card (`max-w-md`) with gold gradient border, glow, and trophy medallion
  - `DialogPrimitive.Title` and `Description` for accessibility
  - top-right mute/unmute icon button (`Volume2` / `VolumeX` from `lucide-react`) with an accessible label
- Play the chime with `playAchievementChime()` when `current.id` changes and `soundEnabled` is true. Do not replay when only the sound toggle changes.
- Do not fail the celebration if audio playback is blocked.
- Confetti:
  - no new dependency
  - render a fixed deterministic array (about 24–32 pieces) with CSS custom properties for left position, delay, duration, drift, rotation, color, and size
  - use palette colors consistent with the app: amber, cyan, emerald, violet
- Card entrance: scale/pop + fade, with a subtle medallion ring pulse.
- Auto-dismiss:
  - `useEffect` keyed by `current.id` with a ~6s timeout
  - progress bar using a CSS animation with the same duration
- Reduced motion:
  - hide confetti and disable card/ring animations under `prefers-reduced-motion: reduce`
  - keep the dialog functional and dismissible
- Use the existing `Button` component for the gold `Continue` action.
- Ensure the overlay sits above the app header, mobile nav, and shared dialogs (use a high z-index such as `z-[100]`).

**`src/features/achievements/AchievementPreviewButton.tsx`**

- Development-only trigger:
  - return `null` unless `import.meta.env.DEV` is true
  - fixed floating button, e.g. bottom-left or bottom-right with enough offset to avoid the mobile nav
  - calls `celebrateAchievement` with centralized sample data such as event title `Community Game Night`, `points: 10`, `levelUp: true`, `level: 4`
- Keep the sample payload in one constant so it is easy to tweak or replace later.
- Mount it next to the celebration in `providers.tsx`.

**`src/lib/achievementSound.ts`**

- Synthesized celebration chime using the Web Audio API:
  - lazily create one `AudioContext`; never create it during module import
  - export `playAchievementChime()` that resumes the context if suspended, schedules a short ascending arpeggio, and returns silently if the browser blocks playback
  - use a low master gain and short exponential fade-out to keep it pleasant
  - keep notes, timing, and volume in one `CHIME` constant near the top for easy tweaking
- Export `readAchievementSoundPreference()` / `writeAchievementSoundPreference()` with `localStorage` wrapped in try/catch. Default is enabled.
- Browser autoplay note: the chime works after a click (preview button, manual join). Auto-joins after an OAuth/magic-link redirect may have no recent gesture, so playback can be blocked; fail silently rather than showing an error.

**`src/stores/achievementCelebration.test.ts`**

- Verify the first celebration becomes current.
- Verify a second celebration queues while one is current.
- Verify dismiss advances to the queued celebration and empties when done.
- Verify toggling sound updates state and writes the localStorage preference.

### Modify

**`src/index.css`**

- Add celebration keyframes and classes:
  - card entrance/pop
  - confetti fall with drift and rotation
  - medallion ring/glow pulse
  - progress-bar shrink
  - `prefers-reduced-motion` overrides
- Keep the existing Sonner overrides intact.

**`src/app/providers.tsx`**

- Render `<AchievementCelebration />` next to `<Toaster />`.
- Render `<AchievementPreviewButton />` next to them; the button self-guards with `import.meta.env.DEV`.
- Mounting here makes the celebration available on both app routes and public event routes, and the preview button available during local development.

**`src/features/events/EventDetailPage.tsx`**

- Import `celebrateAchievement`.
- In `join()`, replace:
  ```ts
  toast.success("Joined event", { ... });
  ```
  with a celebration payload using `data.event.title`, `result.points`, `result.level_up`, and `result.character.level`.
- Leave the revoked and already-joined branches unchanged.
- Leave error handling unchanged.

**`src/features/events/PublicEventPage.tsx`**

- Import `celebrateAchievement`.
- In `joinNow(showToast = true)`, move the success celebration outside the `showToast` condition:
  ```ts
  if (result.revoked) {
    toast.error(...);
  } else if (result.already_joined) {
    if (showToast) toast.info("You already joined this event");
  } else {
    celebrateAchievement({ eventTitle: data?.title ?? "this event", ... });
  }
  ```
- This ensures auto-joins after Google/magic-link/guest authentication still celebrate, while repeat joins remain quiet when `showToast` is false.
- Keep RSVP and error behavior unchanged.

## Edge cases

- **Already joined:** no overlay; keep the existing info toast.
- **Revoked participation:** no overlay; keep the existing error toast.
- **Join failure:** no overlay; keep the existing error toast.
- **Auto-join after authentication:** celebrate, because it is a real new join.
- **Duplicate triggers:** store queue prevents overlapping overlays.
- **Very long event titles:** truncate or clamp the title inside the card.
- **Level-up join:** show the level line only when `level_up` is true.
- **Standard Mode:** no gating; same celebration copy and visuals.
- **Multiple quick joins:** queued celebrations display sequentially.

## Easy to tweak later

- Keep the overlay copy in a small constants object at the top of `AchievementCelebration.tsx`:
  - eyebrow, heading, body template, level-up template, button label, duration
- Keep the preview payload in one constant in `AchievementPreviewButton.tsx`.
- Keep all celebration animations in one clearly grouped `src/index.css` block.
- Keep the chime notes, timing, and volume in one `CHIME` constant in `src/lib/achievementSound.ts`.
- The store API (`celebrateAchievement({ eventTitle, points, levelUp, level }`) is intentionally generic so later achievements can reuse it or be extended without changing the visual component.
- Real achievement names, badge catalogs, and backend reward details are deliberately deferred.

## Out of scope

- Real data-driven achievement definitions or badge names.
- Backend changes, migrations, or returning auto-title names from `join_event`.
- Haptic feedback.
- Showing this celebration for RSVP, title assignment, or other award types.
- Persisting “already celebrated” state across reloads.

## Validation

1. Run `npm run typecheck`.
2. Run `npm run lint`.
3. Run `npm test` and confirm the new store test passes.
4. Manual checks:
   - Join from `/events/:id` and confirm the overlay appears once and the old success toast is gone.
   - Join from `/e/:eventId` with a signed-in member and confirm the overlay appears.
   - Join via guest name on the public event page and confirm the overlay appears after authentication.
   - Join via Google/magic-link redirect (`?join=1`) and confirm the auto-join celebrates.
   - Repeated join shows only the “already joined” info toast.
   - Revoked event shows the error toast and no overlay.
   - `Continue`, Escape, backdrop click, and 6-second timeout all dismiss correctly.
   - Click the dev preview button and confirm the chime plays, then mute and preview again to confirm silence.
   - Reload after muting and confirm the preference persists.
   - Confirm auto-join still works when the browser blocks audio; there should be no visible error.
   - Standard Mode still shows the celebration.
   - Toggle reduced motion and confirm the overlay appears without confetti/motion.
