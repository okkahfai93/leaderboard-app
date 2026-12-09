# Asset Organization and Build-Size Guard

## Goal

Give the project three explicit asset lanes so generated art, unused source files, and shipped runtime assets cannot mix. Keep the production build limited to approved, referenced assets; ship 512 px avatar derivatives instead of 1024 px masters; and make it mechanically difficult to regress.

Current state that motivates the change:

- `public/sprites` is copied wholesale into `dist` (7.8 MB), regardless of use.
- Avatar PNGs are 1024×1024 (~450–590 KB each) but the largest UI use is a 192 px hover preview.
- Source art is split between `docs/avatar/assets/generated` (39 MB) and top-level `assets/`.
- `assets/sfx/2.mp3` and `3.mp3` are unused; only `1.mp3` is imported.
- Stat icons and the tier-up sound are referenced by `public/` URLs rather than imported modules.

## Decisions

- Delivery is local only; no object storage or CDN dependency.
- Shipped avatars are 512×512 derivatives. Native 1024×1024 renders stay in the non-built source tree.
- Non-shipped source art moves to a top-level `art/` tree.
- `public/` is reserved for fixed-URL root assets only.
- Added assets must be imported from `src/assets/`; Vite emits only what the module graph references.

## Target layout

```text
art/                                  # source only; never imported, never copied to dist
  README.md
  avatar/
    paths/                            # raw generated renders, master sheets, blockouts
    prompts/                          # manifests and prompt text
    processed/                        # pipeline summaries
      native/t<n>/<path>.png          # keyed 1024x1024 masters
  brand/
    app-icon-master.jpg
  sfx/                                # unused or raw sound masters
    2.mp3
    3.mp3
src/assets/                           # shipped; Vite hashes and emits only imported files
  sprites/
    avatars/t<n>/<path>.png           # approved 512x512 derivatives
    stat-icons/<stat>.png
  sfx/
    tier-up.mp3
public/                               # fixed root URLs only; everything here is copied to dist
  _headers
  apple-touch-icon.png
  favicon-32.png
  favicon.ico
  favicon.svg
  icons/                              # PWA icons referenced by site.webmanifest
  site.webmanifest
docs/assets/avatars/t0/               # docs-only preview copies for docs/overview.html
```

Rules:

- `art/` is source only. Nothing under `art/` may be imported by `src/` or copied into `public/`.
- `src/assets/` is the only lane for shipped images and sound. Import files directly; do not use string URLs.
- `public/` may contain only the fixed allowlist above. New generated files must not be dropped into `public/`.
- `docs/` may hold preview copies for documentation, but those copies are not part of the app build.
- `_deprecated/` stays untouched.

## Implementation tasks

1. **Move source assets into `art/`**
   - `git mv docs/avatar/assets/generated art/avatar` and remove the now-empty `docs/avatar/assets`.
   - `git mv assets/app-icon-master.jpg art/brand/app-icon-master.jpg`.
   - `git mv assets/sfx/2.mp3 art/sfx/2.mp3` and `git mv assets/sfx/3.mp3 art/sfx/3.mp3`.
   - `git mv assets/sfx/1.mp3 src/assets/sfx/tier-up.mp3` (create `src/assets/sfx`).
   - Remove the top-level `assets/` directory if empty.
   - Rewrite path strings inside `art/avatar/**` from `docs/avatar/assets/generated/` to `art/avatar/`. Do not rewrite historical strings that point into `_deprecated/`.

2. **Move shipped sprites into `src/assets/`**
   - `git mv public/sprites/avatars src/assets/sprites/avatars`.
   - `git mv public/sprites/stat-icons src/assets/sprites/stat-icons`.
   - Remove `public/sprites` if empty.

3. **Rework `scripts/process-avatar-sprites.mjs`**
   - Replace the public output directory with:
     - `ART_DIR = art/avatar`
     - `PROMPTS_DIR = art/avatar/prompts`
     - `PROCESSED_DIR = art/avatar/processed`
     - `NATIVE_DIR = art/avatar/processed/native`
     - `APP_AVATARS_DIR = src/assets/sprites/avatars`
   - Keep the existing keying, speck removal, hole reporting, and 1024×1024 validation unchanged.
   - Write the keyed native master to `art/avatar/processed/native/t<n>/<path>.png`.
   - Write the shipped derivative to `src/assets/sprites/avatars/t<n>/<path>.png`:
     - Resize the keyed master to 512×512 with a high-quality downscale.
     - Keep alpha.
     - Use maximum PNG compression; start with palette PNG (128 colours, no dither) and fall back to full RGBA PNG if visual QA shows banding or alpha fringe.
     - Target under 200 KB per file.
   - Extend the per-tier summary JSON with `app_output`, `app_output_sha256`, and `app_dimensions: "512x512"`; keep `dimensions: "1024x1024"` for the master.
   - Replace the `t<n>-avatars.json` URL maps with generated `src/features/profile/t<n>-avatars.ts` modules containing static imports:
     ```ts
     import chaDex from "@/assets/sprites/avatars/t0/cha-dex.png";

     export const t0AvatarSources = {
       "cha-dex": chaDex,
     } as const;
     ```
   - Generate keys in sorted order for deterministic output.
   - Preserve the current partial-run behavior: if a tier has no approved manifests, do not overwrite that tier's existing `t<n>-avatars.ts`.
   - Delete the obsolete `t<n>-avatars.json` files after the TS files are generated and verified.

4. **Update runtime imports**
   - `src/features/profile/avatarPath.ts`:
     - Import the four generated `t<n>-avatars.ts` modules.
     - Keep `T0_AVATAR_SRC` exported for existing tests and callers.
     - Widen `AvatarSourceMap` to a readonly record as needed for `as const` maps.
     - Remove the JSON imports.
   - `src/components/StatChip.tsx`:
     - Replace the four `/sprites/stat-icons/*.png` strings with static imports from `@/assets/sprites/stat-icons/*.png`.
     - Keep the `STAT_ICON` record shape.
   - `src/lib/tierUpSound.ts`:
     - Import `tierUpSfxUrl` from `@/assets/sfx/tier-up.mp3`.
   - `src/features/profile/Avatar.tsx`:
     - Change the rendered `width`/`height` from `1024` to `512` to match the derivative.

5. **Update tests**
   - `src/features/profile/avatarPath.test.ts`:
     - Stop asserting `/sprites/...?v=<hash>` URLs.
     - Assert returned URLs contain the tier and path key.
     - Read shipped files from `src/assets/sprites/avatars/<tier>/<path>.png`.
     - Assert 512×512 dimensions instead of 1024×1024.
     - Import tier maps from the generated `t<n>-avatars.ts` modules.
   - `src/features/profile/Avatar.test.tsx`:
     - Replace the old URL regexes with assertions that the rendered `src` contains the expected tier/path key.
   - `AvatarHoverPreview.test.tsx` needs no behavior change.

6. **Add the asset guard**
   - Add `sharp` as an explicit devDependency (`^0.35.5`); it is currently only present through `miniflare`.
   - Add `scripts/check-assets.mjs` with two modes:
     - Default (pre-build):
       - Walk `public/` and fail on any path outside the fixed allowlist.
       - Verify each `src/assets/sprites/avatars/t<n>/<path>.png` is imported by the matching `t<n>-avatars.ts`.
       - Verify the four stat icons and `src/assets/sfx/tier-up.mp3` exist and no unexpected files are present.
       - Read PNG headers and fail if any shipped avatar is not 512×512 or exceeds 200 KB.
       - Fail if `public/sprites` or a top-level `assets/` directory exists.
     - `--dist` (post-build):
       - Fail if `dist/sprites` exists.
       - Print total `dist` size and the largest emitted files.
       - Fail if any emitted image or audio file exceeds 250 KB.
   - Add package scripts:
     ```json
     "assets:avatars": "node scripts/process-avatar-sprites.mjs",
     "assets:icons": "node scripts/generate-icons.mjs",
     "check:assets": "node scripts/check-assets.mjs",
     "check:dist": "node scripts/check-assets.mjs --dist",
     "build": "npm run check:assets && tsc --noEmit && vite build && npm run check:dist"
     ```
   - Update `scripts/generate-icons.mjs` to read `art/brand/app-icon-master.jpg` and use maximum lossless PNG compression for the generated icons.

7. **Update documentation and project instructions**
   - Add `docs/ASSETS.md` covering the three lanes, naming rules, publishing commands, the 512 px derivative rule, and the build guard.
   - Add `.kilo`-agnostic project guidance to `AGENTS.md`: generated/source art belongs in `art/`; shipped assets belong in `src/assets/` and must be imported; `public/` is allowlisted.
   - Add `art/README.md` with a short "do not import or build this tree" warning and a pointer to `docs/ASSETS.md`.
   - Update `docs/README.md` with the new asset document.
   - Update `README.md` project layout with `art/`, `src/assets/`, `public/`, and `scripts/`.
   - Update `docs/avatar/USAGE_GUIDE.md`, `docs/avatar/SPRITE_CODEX.md`, and `docs/avatar/BACKGROUND_REMOVAL.md`:
     - Replace `docs/avatar/assets/generated/...` paths with `art/avatar/...`.
     - Describe the 1024×1024 master plus 512×512 app derivative.
     - Replace `public/sprites/...` app paths with `src/assets/sprites/...`.
     - Document that Vite content hashes replace the old `?v=` cache-buster.
   - Add a `CHANGELOG.md` entry under `## [Unreleased]` → `### Changed` noting that avatar, stat-icon, and sound assets now ship as referenced content-hashed files and generated source art stays outside the build.

## Validation

Run:

```bash
npm install
npm run assets:avatars
npm run assets:icons
npm run check:assets
npm run typecheck
npm run lint
npm test
npm run build
du -sh dist dist/assets dist/icons
```

Expected outcomes:

- `npm run assets:avatars` regenerates native masters and 512 px derivatives, then writes `src/features/profile/t<n>-avatars.ts`.
- `npm run build` succeeds and runs both asset checks.
- `dist/sprites` no longer exists.
- Avatar files in `src/assets` are 512×512 and remain under 200 KB each.
- The sprite payload in `dist` drops from about 7.8 MB to roughly 0.5–1.5 MB depending on compression.
- `dist` contains only hashed emitted assets, the PWA icons, root metadata, and the worker output.
- No references remain to `public/sprites`, `docs/avatar/assets/generated`, or `assets/sfx/1.mp3` outside `_deprecated/`.

Manual checks:

- Profile page renders T0 avatar sprites; leaderboard hover previews render T1–T3.
- Stat chips still show the four stat icons.
- Tier-up celebration still plays the sound.
- `docs/overview.html` still displays its docs-local preview copies.
- Transparent edges, outline crispness, and palette quality are acceptable on the 512 px derivatives.

## Risks and edge cases

- **Palette compression can damage alpha edges.** Inspect transparent corners and outlines at 2× zoom. Fall back to full RGBA PNG if palette mode shows artifacts.
- **Asset imports change URLs.** Old `/sprites/avatars/...` URLs and `?v=` hashes disappear; ensure no external or hard-coded references rely on them.
- **Generated TS maps must remain deterministic.** Sort keys and keep partial-run behavior so a one-tier regeneration does not erase other tiers.
- **`sharp` must be explicit.** Relying on the transitive copy from `miniflare` is fragile across installs.
- **Build guards must not block legitimate growth.** Per-file limits catch accidental 1024 px or raw assets; total payload is reported, not hard-capped.
- **Git moves of large binaries can be slow.** Use `git mv` to preserve history and verify the old directories are gone.
- **Docs previews can go stale.** `docs/assets/avatars/t0` is intentionally docs-only; regenerate it manually from the new derivatives if the sprites change.
- **Local-only delivery has a future ceiling.** If all paths, costumes, and animation frames eventually ship locally, deployment size will grow; the build guard and size report will show when to revisit object storage.

## Out of scope

- Object storage, CDN delivery, signed URLs, or runtime asset fetching.
- Git LFS, history rewriting, or removing large blobs from existing git history.
- Re-rendering or restyling sprite art.
- Animation frame generation and delivery.
- Optimizing the JavaScript/CSS bundle.
- Version bump, release notes, tag, or commit.
