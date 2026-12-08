# Wire completed T0 sprites into the app avatar

## Goal

Replace the procedural SVG avatar with the six approved T0 pixel-art heroes for Novice characters. The delivered assets keep their native 1024x1024 resolution, with the grey background, detached shadow specks, and interior transparent holes removed. Every other path or stage keeps the existing procedural avatar.

> Delivery update: the final implementation does not downscale, grid-sample, or palette-quantise the sprites. All six are delivered at 1024x1024 RGBA with transparent backgrounds, and the app serves those full-resolution PNGs directly.

## Confirmed decisions

- Use the six approved T0 paths only: `str-dex`, `dex-str`, `str-int`, `int-str`, `int-dex`, `int-cha`.
- Uncovered paths (`str-cha`, `dex-int`, `dex-cha`, `cha-str`, `cha-dex`, `cha-int`) keep the procedural SVG avatar.
- Use T0 art only when `avatarStageValue(stage) === 0`. This includes legacy `apprentice`, which already maps to Novice. Adept, Champion, and Awakened keep the procedural avatar until their art exists.
- Break tied stats with a deterministic order derived from `avatar_seed`, not a fixed stat order.
- Do not add a database column or migration. Derive the path from the character's current `stat_totals` and `avatar_seed` on every render.
- Do not edit the approved 1024x1024 source PNGs or the approved manifests. Record delivery metadata in a separate summary file.

## Asset mapping

| Path | Source hero | Delivered app asset |
| --- | --- | --- |
| `str-dex` | `docs/avatar/assets/generated/paths/str-dex/costume-t0/squire.png` | `public/sprites/avatars/t0/str-dex.png` |
| `dex-str` | `docs/avatar/assets/generated/paths/dex-str/costume-t0/cutpurse.png` | `public/sprites/avatars/t0/dex-str.png` |
| `str-int` | `docs/avatar/assets/generated/paths/str-int/costume-t0/oathsworn.png` | `public/sprites/avatars/t0/str-int.png` |
| `int-str` | `docs/avatar/assets/generated/paths/int-str/costume-t0/acolyte.png` | `public/sprites/avatars/t0/int-str.png` |
| `int-dex` | `docs/avatar/assets/generated/paths/int-dex/costume-t0/apprentice-clerk.png` | `public/sprites/avatars/t0/int-dex.png` |
| `int-cha` | `docs/avatar/assets/generated/paths/int-cha/costume-t0/charmspeaker.png` | `public/sprites/avatars/t0/int-cha.png` |

## Task 1 — Process the sprites

Create `scripts/process-avatar-sprites.mjs`, following the existing `scripts/generate-icons.mjs` sharp import style. Run it with `node scripts/process-avatar-sprites.mjs`. `sharp` is already resolved in the current workspace and used by `generate-icons.mjs`; if a clean install omits it, add `sharp` `0.35.5` to `devDependencies`.

For every approved `*-costume-t0.json` manifest discovered in `docs/avatar/assets/generated/prompts/`:

1. Read the manifest, resolve `source_image`, and assert the source is a 1024x1024 lossless PNG.
2. Load the source as RGBA through sharp.
3. Scan the 16px border band and use the most frequent exact RGB as that image's key colour. This adapts to the `#808080` field and its small render variations instead of hardcoding one key for every image:
   - `str-dex` `#9D9C9C`
   - `dex-str` `#939292`
   - `str-int` `#7F7F84`
   - `int-str` `#88898D`
   - `int-dex` `#91918F`
   - `int-cha` `#949494`
4. Remove the background with an 8-connected flood fill from every border pixel using RGB distance tolerance around 72. Do not do a global colour key; only remove background connected to the border so enclosed grey metal stays intact. The `#808080` 24-unit rule is a palette-generation constraint; the actual key is scanned because the rendered field has slight variation.
5. Zero the RGB channels of transparent pixels so the high-res PNG has no grey/black fringe when composited.
6. Remove detached opaque specks left by the key: drop tiny components, and drop small components in the bottom 15% of the canvas that are shadow fragments. Keep the main character component and mid-body accessories.
7. Fill every interior transparent hole that is not connected to the canvas border. Seed the fill from valid opaque boundary colours (excluding dark outline and background-like pixels), propagate the nearest colour inward, and use a coat-toned fallback only if a hole has no valid seed. Apply this to every path, not just `int-dex`.
8. Re-scan the output and fail validation if any interior holes remain.
9. Save lossless RGBA PNG at the native 1024x1024 resolution to the delivered app asset path above. Do not crop, resize, grid-sample, or palette-quantise.

Also write `docs/avatar/assets/generated/processed/t0.json` with one entry per path: source path, source SHA-256, output path, output SHA-256, dimensions, scanned key colour, key tolerance, transparent pixel count, removed speck count, filled hole/pixel count, remaining hole count, and opaque bounding box.

### Processing validation

Reject an output and fix the script if any of these fail:

- Exactly 1024x1024 with an alpha channel.
- All four corners are transparent.
- No full-width opaque row remains (ground-line check).
- No detached shadow specks remain under the feet.
- No interior transparent holes remain.
- The source silhouette, props, feet, and mid-body accessories are intact.

Do a manual visual pass on all six outputs before wiring them in. The script auto-discovers approved T0 manifests so future completed paths reuse the same background, speck, and hole cleanup without editing the path list.

## Task 2 — Add path selection

Create `src/features/profile/avatarPath.ts`.

- Generate `src/features/profile/t0-avatars.json` from the processed approved paths and import it as `T0_AVATAR_SRC`, mapping each path to `/sprites/avatars/t0/<path>.png`.
- Export `avatarPath(stats, seed): string` returning an ordered `primary-secondary` key from the 12 possible distinct pairs.
- Build a seeded tie-break order with the existing FNV-1a + mulberry32 approach used in `Avatar.tsx`, seeded by `seed ?? "wanderer"`.
- Sort `STAT_KEYS` by stat value descending, then by the seeded order for ties; take the first two distinct stats. If all stats are tied (including the all-zero season start), the seeded order picks both the primary and secondary.
- Do not create same-stat paths. Two different stats are always selected.
- Export `t0AvatarSrc(stats, seed)` returning a URL only when `stats` is present and the derived path has a generated T0 asset. Return `undefined` for missing stats or paths that have not been approved yet.
- Keep the helper pure and independent of React.

## Task 3 — Wire the Avatar component

Modify `src/features/profile/Avatar.tsx`.

- Keep all existing hooks unconditional. Compute `spriteSrc` after the existing hooks.
- Use the T0 sprite only when `stageValue === 0` and `t0AvatarSrc(stats, seedValue)` returns a URL.
- Render the sprite as an `<img>` with:
  - `src={spriteSrc}`
  - `alt={label ?? t("avatar.spriteLabel", { stage: stageName(stage) })}`
  - `className={cn("h-full w-full object-contain", className)}`
  - `draggable={false}`
  - `loading="lazy"` and `decoding="async"`
- Otherwise keep the existing procedural SVG exactly as it works today, including `focus` and `avatarStageValue`.
- Add `avatar.spriteLabel` to both locales:
  - English: `"T0 pixel-art character at {{stage}} stage"`
  - Chinese: `"{{stage}}阶段的 T0 像素角色"`
- Leave `avatar.label` unchanged for the procedural fallback.

All current avatar surfaces use this component, so this covers the leaderboard, podium, profile/character sheet, retired character cards, event detail, organizer participants, and admin user detail.

## Task 4 — Tests

Add `src/features/profile/avatarPath.test.ts`:

- `{ str: 5, dex: 3, int: 2, cha: 2 }` returns `str-dex` regardless of seed.
- `{ str: 3, dex: 3, int: 1, cha: 1 }` returns either `str-dex` or `dex-str`, never a pair involving `int` or `cha`.
- All-equal stats produce a stable result for the same seed and more than one primary stat across a set of seeds.
- `t0AvatarSrc` returns the six expected URLs and `undefined` for `str-cha` and for missing stats.

Keep the existing `src/features/profile/Avatar.test.ts` stage tests and add `src/features/profile/Avatar.test.tsx` for the component cases:

- Novice + `str-dex` stats renders an image with `src="/sprites/avatars/t0/str-dex.png"`.
- `apprentice` also renders the T0 image.
- Adept + the same stats renders the procedural SVG.
- Novice + uncovered `str-cha` stats renders the procedural SVG.

Update `src/features/profile/CharacterSheet.test.tsx` to expect the new sprite alt text instead of `"Procedural character at Novice stage"` for the covered Novice case, and keep the Standard-view assertions.

Add a small test that every `T0_AVATAR_SRC` URL resolves to an existing file under `public/`.

## Task 5 — Changelog

Add one bullet under `## [Unreleased]` in `### Changed`:

- Novice characters on the six completed T0 paths now use the full-resolution transparent pixel-art avatars; other paths and later stages keep the procedural avatar.

## Files changed

- New: `scripts/process-avatar-sprites.mjs`
- New: `public/sprites/avatars/t0/*.png` (six files)
- New: `docs/avatar/assets/generated/processed/t0.json`
- New: `docs/avatar/assets/generated/processed/t0/*.png` (high-res delivery copies)
- New: `docs/avatar/BACKGROUND_REMOVAL.md` (background removal strategy)
- New: `src/features/profile/avatarPath.ts`
- New: `src/features/profile/t0-avatars.json` (generated app path map)
- New: `src/features/profile/avatarPath.test.ts`
- Modified: `src/features/profile/Avatar.tsx`
- New: `src/features/profile/Avatar.test.tsx`
- Modified: `src/features/profile/CharacterSheet.test.tsx`
- Modified: `src/i18n/locales/en.ts`
- Modified: `src/i18n/locales/zh-CN.ts`
- Modified: `CHANGELOG.md`

## Validation

Run:

1. `node scripts/process-avatar-sprites.mjs`
2. Inspect all six PNGs at full resolution for transparency, shadow/ground-line removal, feet, props, and silhouette.
3. `npm run typecheck`
4. `npm run lint`
5. `npm test`
6. `npm run build`
7. Open the app on a Novice covered path and confirm the sprite appears on the leaderboard, character sheet, and participant lists; confirm an uncovered path and an Adept character still show the procedural avatar.

## Risks and notes

- The derived path can change as stats change, so the sprite can change mid-season. That follows the documented primary/secondary stat model and requires no stored state.
- The six uncovered T0 paths will look less finished until their art is approved. This is intentional; do not map them to a nearby path.
- `str-int` contains a full-width ground line and `dex-str` / `int-str` contain soft drop shadows. The background key removes the ground line and detached shadow fragments; any soft contact shadow that is connected to the main figure may remain.
- If the flood fill eats pale metal that touches the background, lower the tolerance or protect enclosed regions; do not patch pixels in the approved source.
- The delivered files are 1024px, so the browser downscales them for avatar slots; keep default image smoothing rather than forcing pixelated rendering.

## Acceptance criteria

- Six transparent 1024x1024 PNGs exist under `public/sprites/avatars/t0/`, with no interior transparent holes.
- The processor auto-discovers approved T0 manifests so future completed paths reuse the same cleanup pipeline.
- A Novice character on each covered path shows the correct T0 sprite, not the SVG.
- Adept/Champion/Awakened characters and all uncovered paths still show the procedural SVG.
- Path selection is deterministic for a given stats object and seed, and all-equal stats distribute across paths.
- Typecheck, lint, tests, and build pass.
- The changelog records the app-visible change.
