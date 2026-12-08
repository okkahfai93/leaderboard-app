# Podium arena spotlight background

## Goal

Replace the current too-subtle podium tint with a bold, CSS-only arena stage behind the Adventure top three: a strong gold spotlight and rays from above, a bright halo behind first place, a denser perspective floor grid, a vignette, and a rim-lit stage edge. Cards and podium ordering stay unchanged.

## Current state

- The first version is implemented at `src/features/leaderboard/LeaderboardPage.tsx:110-118` and `src/index.css:122-156`.
- It uses `.podium-stage`, `.podium-stage-grid`, and `.podium-stage-floor` at low opacities; the result reads as a faint tint rather than a stage.
- Podium cards are `Link`s using `.surface`, with first place raised and all cards lifting on hover. The outer stage wrapper must not clip card shadows or transforms.
- Light theme is the app default and uses warm amber accents; dark theme uses deep navy with gold primary accents. The backdrop must read clearly in both.
- The changelog entry under `## [Unreleased]` → `### Changed` currently calls the effect "subtle".

## Decisions

- Direction: Arena spotlight. Theme-aware colors, noticeably stronger than the current version, still purely CSS with no image assets or new dependencies.
- Static decoration only. No animation, so no reduced-motion branch is required.
- Keep a contained rounded stage panel rather than a full-bleed page background.
- Layer order, back to front:
  1. Base stage wash (warm ivory/amber in light, midnight navy in dark).
  2. Gold spotlight rays spreading from above center.
  3. Bright radial halo centered behind first place.
  4. Perspective floor grid rising from the bottom.
  5. Edge vignette.
  6. Thin rim-lit stage edge near the bottom.
  7. Podium cards.
- Clip only the decorative layer, not the outer wrapper, so hover lift and shadows stay intact.
- No copy or i18n changes. All decorative layers stay `aria-hidden` and `pointer-events-none`.

## Tasks

1. Replace the current stage styles in `src/index.css` (`:122-156`) with stronger arena layers:
   - `.podium-stage` (light): warmer, visibly tinted base, e.g. a strong amber radial from top center over an ivory-to-warm-beige linear gradient. Give the panel a warm gold border tint.
   - `.dark .podium-stage`: keep the deep navy base but raise the gold radial opacity enough to read clearly against dark cards.
   - `.podium-stage-rays`: `repeating-conic-gradient` rays originating above the top center, in gold at roughly `0.14-0.22` alpha, masked with `radial-gradient` / `-webkit-mask-image` to fade toward the sides and bottom. Tune separately for light and dark.
   - `.podium-stage-halo`: larger, stronger radial glow centered near `50% 10%` to light first place, with light/dark opacity variants.
   - `.podium-stage-floor-grid`: gold border-colored grid lines, about 34-40px columns, transformed with `perspective(...) rotateX(...)` and `transform-origin: bottom` to read as a floor; mask-fade toward the top and reduce opacity in light mode if it competes with cards.
   - `.podium-stage-vignette`: radial edge shading; warm brown in light, near-black in dark.
   - `.podium-stage-rim`: 1px horizontal gradient line with a soft gold glow near the panel bottom.
   - Remove `.podium-stage-grid` if no longer used.
   - Keep the existing `.dark` selector convention and token-based border colors.

2. Update the stage markup at `src/features/leaderboard/LeaderboardPage.tsx:110-118`:
   - Keep the outer `podium-stage relative isolate rounded-2xl border ... px-3 pb-4 pt-6 sm:px-5 sm:pt-8` wrapper.
   - Inside, keep one `aria-hidden pointer-events-none absolute inset-0 overflow-hidden rounded-2xl` decorative container and add the ray, halo, floor-grid, vignette, and rim layers as absolutely positioned children.
   - Keep the existing `relative grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end` and card mapping unchanged.
   - Optionally strengthen first place by adding a gold drop shadow to the existing `place === 1` branch in `PodiumCard` (for example `shadow-[0_24px_80px_-30px_rgba(251,191,36,0.8)]`); do not change card structure, ordering, or hover behavior.

3. Update the existing `CHANGELOG.md` `## [Unreleased]` → `### Changed` bullet to describe the stronger arena spotlight instead of a subtle backdrop.

## Edge cases

- Fewer than three entries: the spotlight and floor stay centered; do not assume three columns.
- Mobile stacked cards: keep the floor grid and glow visible but ensure card text and borders stay readable; tune padding if the halo crowds the top card.
- Light theme: avoid a washed-out white-on-white result; the base wash must be visibly warmer/darker than the page background.
- Dark theme: avoid gold bloom that obscures avatar edges; keep the halo behind the cards.
- First-place lift and card hover: outer wrapper has no `overflow-hidden`; only the decorative layer is clipped.
- Decorative layers must never intercept clicks; cards remain fully interactive links.
- No animation was introduced, so `prefers-reduced-motion` requires no change.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Manual `npm run dev` check with an Adventure-mode session:
  - Compare the new stage against the current version and confirm it reads as a clear arena, not a tint.
  - Check light and dark themes for contrast, bloom, and card readability.
  - Check desktop three-column and mobile stacked layouts.
  - Hover each podium card and confirm lift/shadows are not clipped and links navigate.
  - Verify a podium with fewer than three entries if available.
- Confirm Standard mode and the ranked list below the podium are unchanged.

## Out of scope

- Full-page/background-image treatment.
- Animated rays, particles, or shimmer.
- Structural pedestals/risers under the cards beyond the optional first-place shadow.
- Changes to podium data, ordering, avatar previews, or copy.
