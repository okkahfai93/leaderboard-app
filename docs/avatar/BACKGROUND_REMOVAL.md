# Background Removal Strategy

This is the current post-process pipeline for approved costume hero renders. It keeps the keyed native master at 1024x1024 and publishes a 512x512 app derivative. It removes the flat field (magenta `#FF00FF` by default, or the green `#00FF00` fallback) or a noisy saturated green screen, keeps the character's cast/ground shadow, and leaves interior transparent pixels as-is (no hole filling). It does not remap path colours, though the PNG encoder may use a compact palette for the app derivative.

Script: `scripts/process-avatar-sprites.mjs`

## Inputs and outputs

| Item               | Path                                                                |
| ------------------ | ------------------------------------------------------------------- |
| Approved manifests | `art/avatar/prompts/*-costume-t<N>.json`                            |
| Source renders     | `art/avatar/paths/<path>/costume-t<N>/<hero>.png`                   |
| Native masters     | `art/avatar/processed/native/t<N>/<path>.png`                       |
| App assets         | `src/assets/sprites/avatars/t<N>/<path>.png`                        |
| Processing summary | `art/avatar/processed/t<N>.json`                                    |
| Generated app map  | `src/features/profile/t<N>-avatars.ts`                              |

The script scans the prompt directory for every costume tier (`t0`-`t3`), reads each manifest with `status: "approved"`, and writes native masters, 512x512 app derivatives, a summary, and a static-import app map per tier. A future completed tier is picked up automatically once its approved manifest and source image exist. A manifest may set `background_strategy` to `background-key` or `chroma-key` to override the automatic key selection. Tiers with no approved manifests are skipped, so an existing app map for those tiers is left untouched.

## Why not remove the most common colour globally

The background is flat, but a global colour key is risky:

- The most common colour can be a large coat or armour area, not the field.
- Character greys can sit close to the key and would be punched out.
- Enclosed metal, eyes, and highlights can match the field and still be part of the character.

Instead, magenta renders use a **border-connected flood fill**. A pixel is removed only when it is within the key tolerance and connected to the canvas edge. Enclosed character colours are never reached from the outside. Green-screen renders are covered below: a global chroma key is used when the character has no saturated green, and a border-connected green flood is used when it does.

## Per-image key selection

The generation field is chosen per path (see [Sprite Codex](SPRITE_CODEX.md#key-field-colour-per-path)): `#FF00FF` by default, or the `#00FF00` fallback when a path palette sits too close to magenta. Whatever the field, the saved render rarely lands on the target exactly, so the key is scanned per image instead of hardcoded:

1. Read the four corner blocks, each 10% of the image width and height (`102x102` at `1024`).
2. Count exact RGB values across those corner blocks.
3. Use the most frequent exact RGB as the image's key colour.
4. Record it as `key_color` in the tier's `art/avatar/processed/t<N>.json`.

The scan handles any flat field. A green fallback field then takes the chroma path below; the default magenta field stays on the exact-colour flood with no despill, so the path palette must keep clear of its 24-unit exclusion zone.

The corners are used rather than a thin border band because they are the most reliable pure-field region: the feet, props, and the ground shadow can reach the mid-edges but not the corners.

## Green-screen renders

When more than half of the corner samples are strongly green, the script switches from the exact-colour flood to a chroma key. Some renders arrive with a noisy green screen instead of the requested flat field, so an exact RGB key would leave most of the field behind.

1. Mark a pixel as screen when `G > 60` and `G - max(R, B) > 12`.
2. Group marked pixels into 8-connected components and remove a component when it touches the border or contains a strongly green pixel (`G - max(R, B) >= 100`). The second condition clears enclosed screen gaps, such as the gap beside the coat, while the character's teal eyes and pendant stay below the strong threshold.
3. Despill opaque pixels within 2 px of removed screen by clamping `G` to `max(R, B)`, which clears green edge fringe.
4. Record `strategy: "chroma-key"` and `despilled_pixels` in the summary. The scanned corner colour is still recorded as `key_color`.

### Green renders with green character colours

A global chroma mark is unsafe when the character itself is green-dominant, as with the `dex-str` teal hair and mint streaks. Those pixels satisfy the chroma predicate and would be keyed out of the silhouette. Such a manifest sets `"background_strategy": "background-key"` to force the border-connected flood instead of auto-selecting the chroma key.

For a green field in this mode the flood accepts a pixel when it is within the 12-unit key exclusion zone **or** is strongly green (`G > 60` and `G - max(R, B) >= 80`). The green pass removes the noisy corner field that exact RGB misses, while remaining border-connected so enclosed character greens are never reached. After the flood, enclosed screen components are removed when they contain a pixel inside the key exclusion zone, which clears green gaps trapped between the body, belt, and props without touching the character's green highlights. Opaque pixels within 2 px of removed screen are despilled by clamping `G` to `max(R, B)`.

## Removal and cleanup

1. **Flood fill.** Start from every border pixel and walk 8-connected. Remove pixels that fall inside the key's **12-unit exclusion zone**: all three channels within `12` of the scanned key (a per-channel box, not a Euclidean radius). This is half the 24-unit palette rule, applied around the scanned key rather than a fixed hex.
2. **Residual key cleanup.** After the flood, remove any remaining opaque pixel whose Euclidean RGB distance from the key is within `10` (`BACKGROUND_CLEANUP_TOLERANCE`), regardless of connectivity to the border. This clears near-key fringe left inside the silhouette; with hole filling disabled, these removals show up as the remaining interior transparent pixels.
3. **Transparent RGB.** Set removed pixels to `rgba(0,0,0,0)` so the high-res PNG has no grey or black fringe when composited.
4. **Detached specks.** Remove tiny opaque components, and remove small components in the bottom 15% of the canvas that are detached shadow fragments. Keep the main character component, the ground shadow, and mid-body accessories.
5. **Interior pixels.** Leave interior transparent pixels as they are; hole filling is disabled. The script counts remaining interior holes for the summary but does not treat them as a failure.

The cast/ground shadow is deliberately left in place: it is part of the character render, not the flat background field, and can sit outside the 12-unit exclusion zone.

Current T0 keys (`Key tol` is the per-channel flood zone for grey renders, the green-dominance threshold for the forced green flood, and the chroma threshold for the auto chroma render; `Cleanup tol` is the global Euclidean pass):

| Path      | Key                | Key tol           | Cleanup tol | Interior holes remaining |
| --------- | ------------------ | ----------------- | ----------- | ------------------------ |
| `str-dex` | `#9D9C9C`          | 12                | 10          | 108                      |
| `dex-str` | `#05FC05` (green)  | 12 + 80 dominance | 10          | 1                        |
| `str-int` | `#7F7F84`          | 12                | 10          | 360                      |
| `int-str` | `#88898D`          | 12                | 10          | 186                      |
| `int-dex` | `#02FB05` (chroma) | 12 dominance      | n/a         | 1                        |
| `int-cha` | `#949494`          | 12                | 10          | 12                       |

## Validation

The script rejects a native output if:

- It is not exactly 1024x1024 RGBA.
- Any corner is opaque.
- A full-width opaque row remains (ground-line check).
- The source silhouette, props, feet, or mid-body accessories are damaged.

It rejects an app derivative if it is not exactly 512x512. The summary also records the source/output SHA-256, output byte size, dimensions, key strategy, key colour, key tolerance, transparent pixel count, despilled pixel count, removed speck count, remaining hole count, and opaque bounding box for both outputs.

## Reuse for future paths

1. Add the approved `*-costume-t<N>.json` manifest and its source render.
2. Set the manifest `status` to `approved`.
3. Run `node scripts/process-avatar-sprites.mjs`.

The script regenerates, for each tier with approved manifests:

- the keyed 1024x1024 native master in `art/avatar/processed/native/t<N>/`,
- the 512x512 app derivative in `src/assets/sprites/avatars/t<N>/`,
- the processing summary,
- and the static-import app map in `src/features/profile/t<N>-avatars.ts`.

Vite content-hashes the imported derivatives, so a reprocessed sprite gets a fresh filename and does not stay stuck on a cached old image.
