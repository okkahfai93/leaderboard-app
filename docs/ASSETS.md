# Asset Organization

Community Quest keeps source art, shipped assets, and fixed public files in separate lanes. The separation is what keeps the production build limited to approved, referenced assets.

## Lanes

| Lane          | Purpose                                                                       | Built? | Rule                                                                 |
| ------------- | ----------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------- |
| `art/`        | Raw generations, master sheets, blockouts, prompts, unused SFX, brand masters | No     | Never import from `art/`; never copy it into `public/`.              |
| `src/assets/` | Approved sprites, stat icons, and sound effects used by the app               | Yes    | Import files directly so Vite emits only what the module graph uses. |
| `public/`     | Fixed-URL root files: favicons, PWA icons, manifest, headers, OneSignal service worker | Yes    | Allowlisted only. Generated art must not go here.                    |

`docs/` may hold preview copies for documentation, such as `docs/assets/avatars/t0` used by `docs/overview.html`. Those copies are not part of the app build.

## Layout

```text
art/
  avatar/
    paths/                  raw renders, master sheets, blockouts
    prompts/<path>/         manifests and prompt text per path
    processed/              pipeline summaries
      native/t<n>/          keyed 1024x1024 masters
  brand/                    icon and brand masters
  sfx/                      unused or raw sound masters
src/assets/
  sprites/
    avatars/t<n>/           approved 512x512 derivatives
    stat-icons/             stat chip icons
  sfx/                      shipped sound effects
public/                     fixed-URL files only
```

## Naming

- Avatar derivative: `src/assets/sprites/avatars/<tier>/<primary>-<secondary>.png`.
- Avatar source: `art/avatar/paths/<path>/costume-<tier>/<rank-slug>.png`.
- Avatar manifest: `art/avatar/prompts/<path>/costume-<tier>.json`.
- Sound effect: `src/assets/sfx/<event>-<variant>.mp3`.
- Docs preview: `docs/assets/avatars/<tier>/<path>.png`.

## Publishing

```bash
npm run assets:avatars
npm run assets:icons
```

`assets:avatars` keys the approved native render, writes the 1024x1024 master under `art/avatar/processed/native/`, writes the 512x512 derivative under `src/assets/sprites/avatars/`, and regenerates the static-import maps in `src/features/profile/t<n>-avatars.ts`.

The app imports the maps and the icons and sound files directly. Vite content-hashes them into `dist/assets/`, so the old `?v=` cache-buster is no longer used.

## Build guard

```bash
npm run check:assets   # before build: public allowlist, imports, dimensions, sizes
npm run check:dist     # after build: no public sprites, emitted media sizes
```

The production build runs both checks. In particular:

- `public/` may contain only the fixed allowlist.
- Every file in `src/assets/` must be imported or explicitly expected.
- Every shipped avatar must be a 512x512 PNG under 200 KB.
- `dist/sprites` must not exist.
- Emitted files under `dist/assets/` must stay under 250 KB each.

Keep the avatar derivative under 200 KB. If palette compression causes visible banding or alpha fringe, fall back to full RGBA PNG and trim the palette or dimensions instead of shipping the 1024x1024 native render.

## Size expectations

The native avatar masters are about 7.7 MB and stay in `art/`. The shipped 512x512 set is under 1 MB for the current pilot coverage. If the approved library eventually grows to every path, costume, and animation frame, the build-size report will show when local-only delivery needs to be revisited.
