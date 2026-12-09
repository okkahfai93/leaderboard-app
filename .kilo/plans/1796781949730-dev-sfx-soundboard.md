# Dev SFX Soundboard + Digimon Evolve SFX

## Goal

Add a second dev-only control to `DevPreviewDock`: an "SFX" popover that lists every sound effect and plays it on click. Include the existing Achievement chime, Tier up, and Digivolve sounds, plus a new synthesized "Digimon evolve" sound that is distinct from the existing Digivolve SFX.

## Current Context

- Dev controls live in `src/features/dev/DevPreviewDock.tsx`, rendered from `src/app/providers.tsx`, and only render under `import.meta.env.DEV`.
- Existing SFX are synthesized with Web Audio (no audio files):
  - `src/lib/achievementSound.ts` → `playAchievementChime()`
  - `src/lib/tierUpSound.ts` → `playTierUpSound()`
  - `src/lib/digivolveSound.ts` → `playDigivolveSound()`
- All use the shared `getAudioContext()` from `src/lib/webAudio.ts`, resume a suspended context, wrap playback in `try/catch`, and fail silently.
- Dev-only labels elsewhere are hardcoded English (`Tier up`, `Digivolve`), so no i18n work is required.
- `src/components/ui/popover.tsx` is available.
- No audio asset files exist in `public/`; keep the new SFX procedural.

## Decisions

- SFX list contains all four sounds: Achievement chime, Tier up, Digivolve, Digimon evolve.
- UI is a `Popover` anchored to a new "SFX" button in the dev dock, opening upward (`side="top"`) so it does not run off the bottom of the viewport.
- Clicking a row plays immediately and keeps the popover open so sounds can be compared.
- The new evolve SFX is a separate `src/lib/evolveSound.ts` with `playEvolveSound()`, not a change to `playDigivolveSound()`.
- No production behavior changes; everything stays behind `import.meta.env.DEV`.

## Implementation Tasks

1. Create `src/lib/evolveSound.ts` with `playEvolveSound()`:
   - Follow the existing sound-module conventions: import `getAudioContext`, return early when unavailable, resume a suspended context, and wrap everything in `try/catch` with the existing "Audio is decorative" comment style.
   - Target ~3.2–3.6s so it reads as a full evolution sequence, distinct from the shorter Digivolve arpeggio.
   - Layer these parts, keeping peak gains modest (≤ 0.06):
     - **Riser:** two detuned `sawtooth` oscillators starting ~130 Hz, exponentially rising to ~1046 Hz over ~1.8s, through a `lowpass` filter whose frequency sweeps ~400 → 6000 Hz, with a slow gain swell and release.
     - **Accelerating arpeggio:** `triangle` notes at shortening intervals (e.g. 392, 523.25, 659.25, 783.99, 987.77, 1174.66 Hz) from ~0.1s to ~1.1s.
     - **Data whoosh:** a short white-noise `AudioBufferSourceNode` (~0.8–1s buffer) through a `bandpass` filter sweeping ~300 → 4000 Hz near the climax, with a quick fade in/out.
     - **Resolution:** a sustained major chord around ~2s (e.g. 587.33, 739.99, 880, 1174.66 Hz) for ~1.2s, plus a quiet high shimmer sine (~2349.32 Hz) with tremolo, all releasing by ~3.4s.
   - Stop every node after its envelope ends so nothing rings past the sequence.

2. Create `src/features/dev/SfxPreview.tsx`:
   - Start with `if (!import.meta.env.DEV) return null;` to match the other dev components.
   - Define a local `SFX_ITEMS` array of `{ id, label, icon, play }` using `playAchievementChime`, `playTierUpSound`, `playDigivolveSound`, `playEvolveSound`.
     - Labels: `Achievement chime`, `Tier up`, `Digivolve`, `Digimon evolve`.
     - Icons from `lucide-react`, e.g. `Sparkles`, `TrendingUp`, `Flame`, `Zap`.
   - Render:
     - `PopoverTrigger asChild` → `Button` `type="button"` `variant="outline"` `size="sm"`, using a `Music`/`Volume2` icon plus text `SFX`; match the dock's `bg-background/80 backdrop-blur` outline styling.
     - `PopoverContent side="top" align="start" className="w-64 p-2"`, with a small "Sound effects" heading and one full-width `variant="ghost"` `justify-start` button per item that calls `item.play()` on click.
   - Keep rows keyboard-accessible (real buttons with visible text). No playing/active state is required.

3. Update `src/features/dev/DevPreviewDock.tsx`:
   - Import `SfxPreview` and render `<SfxPreview />` alongside the existing preview controls.

4. Changelog:
   - Do not add a `CHANGELOG.md` entry. This is dev-only tooling with no user-facing app change, which the repo changelog rules exclude.

## Out of Scope

- Wiring the new evolve sound into any real progression event (stage-ups still use the Tier up SFX).
- Changing existing SFX, the Digivolve overlay, or production celebration behavior.
- Audio assets, mute preferences, or volume controls.
- Preventing overlapping playback when a row is clicked repeatedly.

## Validation

1. `npm run typecheck`
2. `npm run lint`
3. `npm run dev`, then in the dock:
   - Click `SFX`; the popover opens above the button and the list shows all four entries.
   - Click each row; the matching sound plays and the popover stays open.
   - Confirm `Digimon evolve` is audibly distinct and longer than `Digivolve`.
   - Confirm no console errors if the audio context is initially suspended.
4. Confirm production build excludes the controls from the UI (`npm run build`; `DevPreviewDock` renders nothing when `import.meta.env.DEV` is false).
