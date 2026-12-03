# Tighten the pilot overview page

## Goal

Rework `docs/overview.html` (currently 1,212 lines / ~50 KB) into a shorter, accurate presentation page: consolidate 12 sections into ~7, remove dead CSS/JS, fix layout and accessibility bugs, and stop claiming six avatar stages are live when only two render.

Decisions already made:
- **Six-stage ladder = design preview.** Keep the visual, but label it as design exploration and correct every "visible / live / shipped" claim.
- **Consolidate to ~7 sections.** Merge duplicates rather than deleting the story.
- Single-file page; no build step, no framework.

Do not touch `_deprecated/`.

## Key findings (evidence)

**False "six stages shipped" claims** — the app renders only Novice and Apprentice:
- `src/features/profile/Avatar.tsx:28-30` maps only `apprentice` → stage 2; all other stages → 0.
- `docs/AVATAR_ART.md:35` and `:126` state the pilot implements Novice and Apprentice only.
- Page claims to fix: `:418` (hero lead), `:426` (`6 Visible stages`), `:607` ("The full ladder is live in the pilot"), `:797` (`6 visible stages` chip), `:824` (Phase 1 "six stages").

**Other accuracy issues:**
- `:888` metric says members "customize their character" — no avatar customizer exists (seed is generated; identity editor only renames).
- `:418` "Levels unlock titles" — only the cosmetic Apprentice auto-title is level-gated; event titles are organizer-assigned.
- `:433` hero pill says `Adept · Lv 5` but `mountHero` builds stage index 2 (Apprentice-like), `:1061`.
- `:1094-1107` `mountEvo` applies the "awake" style to index ≥4, so Champion (index 4) is styled as Awakened.
- `:1084-1092` level ladder bar heights (`18,24,34,50,68,82,90`) do not correspond to the real thresholds (`src/lib/scoring.ts:38-49`); the chart is misleading.

**Layout bug:**
- `:139` `.mode-panels` is 2 columns but `:504/:514` only one panel is ever visible (`.hidden` at `:141`) → the visible panel sits at half width with an empty column.

**Dead / duplicated code:**
- Unused tokens `--green` `:22`, `--pink` `:23`.
- Unused `.bracket` `:237-238`; unused `.g5` `:167,360,374` (no element uses `g5`).
- Dead `icons.feedback` key `:1114` (no `data-icon="feedback"` card).
- Duplicate content: Events (`:620-739`) and Season (`:743-779`) repeat rollover/ops; Art (`:783-808`) repeats Evolution (`:603-616`); the "Pilot workflow" feed (`:732-738`) repeats the ops cards; Idea has 6 cards.
- Nav omits the Progression section (`#exp` at `:576`), so it is only reachable by scroll.

**Accessibility / metadata gaps:**
- No `description`, Open Graph/Twitter tags, `theme-color`, or favicon (`docs/assets/app-icon-master.jpg` exists).
- Sticky nav (`:73-78`) with no `scroll-margin-top` on sections → anchor jumps hide headings.
- `.nav-links{display:none}` at ≤760px (`:373`) leaves mobile with **no navigation** and no menu.
- No `:focus-visible` styles for links/buttons; no skip link.
- Decorative preview SVGs (evolution grid, generator) are announced as images; should be `aria-hidden`.
- `IntersectionObserver` is assumed (`:1189`); if unavailable, `.reveal` elements stay at opacity 0 and all JS stops.

## Target structure (~7 sections)

1. **Hero** — corrected lead, 3 CTAs, 4 stats (keep `∞ procedural looks`, change `6 visible stages`).
2. **The idea** — 3 cards (growth over comparison, identity over a number, visible reward). Fold "many paths / fair onboarding / seasonal rhythm" into one closing line.
3. **Modes** — Standard default vs Adventure opt-in toggle (keep; it is the differentiator). Fix half-width panel.
4. **Progression** — merge `#stats` + `#exp` + `#evolve` + `#art`: 4 stat cards, character sheet, level curve, six-stage **design preview** (clearly labeled), procedural note + generator behind a "design exploration" caption.
5. **Event operations** — merge `#events` + `#season`: RSVP, Join, Titles & undo, Recurring, Admin/feedback, Rollover; keep the compact season-lifecycle strip; drop the duplicate feed.
6. **Roadmap** — trim Phase 1 bullets from 12 to ~6; keep Phase 2/3.
7. **Ask** — merge metrics (8 → 5) into the closing CTA.

Nav becomes: Idea · Modes · Progression · Events · Roadmap · Live app.

## Ordered tasks

1. **Head/meta** (`<head>`, before `:7`)
   - Add `meta name="description"`, `og:title`, `og:description`, `og:type=website`, `twitter:card=summary_large_image`, `meta name="theme-color" content="#060a16"`, and `<link rel="icon" href="assets/app-icon-master.jpg">`.
   - Add `scroll-padding-top:80px` on `html` (near `:29`).

2. **Nav + a11y scaffolding**
   - Add a skip link as first body child and `:focus-visible` rules for `a`, `.btn`, `.mode-switch`, `.gen`/button.
   - Add `scroll-margin-top:84px` to `section` (`:157`).
   - Fix mobile nav: at ≤760px do not `display:none` the links; render them as a horizontally scrollable row under the brand and hide only the version tag. (Replace `:373`.)
   - Update nav links to the 7-section set; remove links to merged/removed IDs (`#season`, `#art`).

3. **Hero corrections** (`:414-440`)
   - Rewrite lead: avatar "evolves from Novice to Apprentice in the pilot, with four later forms in design"; keep stats/language/Standard-default points.
   - Change `6 Visible stages` → `6 Planned stages` (or `2 Live avatar forms`); adjust `∞ Procedural looks` only if needed.
   - Change `Levels unlock titles` to "organizers award titles; some achievements unlock at levels".
   - Align the stage pill with the rendered stage: use `Apprentice · Lv 3` (or build the hero at index 3 and keep `Adept`). Prefer `Apprentice · Lv 3` to match what renders.

4. **Idea** (`:444-482`): delete three cards; keep growth, identity, visible reward. Merge seasonal rhythm into the section's closing paragraph.

5. **Progression merge** (replace `:534-616` and `:783-808`)
   - Move `#art` procedural paragraph + generator into this section under a caption like **"Avatar design exploration — later forms are not in the pilot build."**
   - Keep stat cards (`mountStats`), character sheet (`:542-571`), and level ladder.
   - Correct the evolution heading/copy: six-stage **design ladder**; two forms render today; link `AVATAR_ART.md` stays.
   - Change chips `6 visible stages` → `6 planned stages`; keep stage-name chips as the design ladder.
   - Fix `mountEvo` awake style to index 5 only (`:1106`).
   - Rewrite `mountLadder` (`:1084-1092`) to compute bar heights from `DEFAULT_LEVEL_THRESHOLDS` (0,10,20,35,50,65,80,95,110,120) and label all 10 levels, or clearly mark the chart "illustrative".

6. **Events + Season merge** (replace `:620-779`)
   - Keep four core cards: RSVP, Join & participation, Titles & undo join, Recurring events. Add one **Admin & feedback** card (merge `:704-730`, keep the 0.6.4 permanent-delete and ownership lines) and one **Season rollover** card.
   - Keep the 5-step lifecycle strip (`mountFormats`).
   - Delete the "Pilot workflow" feed block (`:732-738`) and its CSS/JS.
   - Update the "kept thin" paragraph to list: RSVP, join, recurring series, titles, celebrations, app feedback, auto seasons.

7. **Roadmap** (`:812-875`): cut Phase 1 bullets to ~6 (auth/auto-join, EN/ZH, events+series, join awards+undo, titles+celebration, Standard/Adventure, rollover cards). Keep Phase 2/3 four-to-six bullets each. Keep the three version stamps (`:409`, `:839`, `:914`) consistent; do not bump the version unless doing a release.

8. **Metrics + Ask** (`:879-910`): merge; keep 5 metrics; reword `:888` to "view their character" (drop "customize") and `:893` to "Members stay in their chosen mode or try the other".

9. **CSS/JS cleanup**
   - Remove `--green`, `--pink`, `.bracket`, `.g5`, all `.feed*` rules, `icons.feedback`, and the feed-icon block in `mountOpsIcons` (`:1128-1132`).
   - Fix `.mode-panels` (`:139`) to a single column (only one panel shows at a time).
   - Guard `IntersectionObserver`: if unsupported, add `.in` to every `.reveal` and continue.
   - Add `aria-hidden="true"` (or `focusable="false"`) to decorative SVGs in `mountEvo` and `mountGen`; keep labels on hero/sheet avatars.
   - Remove now-unused `mountGen` only if the design preview is dropped; otherwise keep it with the new caption.

10. **Changelog** — add an `## [Unreleased]` → `### Changed` bullet: tightened the pilot overview (accuracy, layout, accessibility). Do not touch version stamps or `package.json` unless the user asks for a release.

## Validation

- Open `docs/overview.html` directly; confirm no console errors and all nav links reach the correct section with the heading not hidden under the sticky nav.
- Check at 375px, 768px, and 1200px: nav is usable on mobile, no horizontal clipping of hero chips, mode panel is full width, grids do not orphan.
- Toggle Adventure Mode and "Generate new characters"; confirm the panel swaps cleanly and the generator is labeled as design exploration.
- Tab through the page: visible focus rings, skip link works, toggle announced correctly.
- `grep -n "six stages\|full ladder is live\|Visible stages\|customize their character" docs/overview.html` returns only corrected design-preview wording.
- `grep -n "v0.6.4" docs/overview.html` still shows exactly the expected stamps (nav, roadmap, footer) if no release.
- Optional: load with JS disabled — content should still be readable (the reveal fallback requires the JS guard, not full no-JS support).

## Out of scope

- Changing the app's avatar rendering, stage thresholds, or scoring.
- Version bump/release commit/tag.
- Rewriting `PRD.md`, `AVATAR_ART.md`, or `docs/README.md` (only fix the overview; those docs already state two forms).
- Running Prettier on `overview.html` (it would explode the deliberately compact CSS).
