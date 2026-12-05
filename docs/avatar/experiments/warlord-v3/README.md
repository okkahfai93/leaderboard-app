# Warlord v3 — from-scratch 64x64 category-layer build

Bespoke front-view Warlord built over the **locked LPC male body, head, and hair**.
Gear is authored as separate 64x64 category layers in `compose.py`; nothing is
vector-scaled and the build is deterministic.

> Note: `docs/avatar/experiments/style-reference.png` was not present when this
> build was made. The palette, shade budget, and outline rules from the plan were
> used directly as the style target. No image-generation agent was used.

## Locked identity

Source frame: **walk, row 2, column 0** (front-facing) from:

- `body/bodies/male/walk.png`
- `head/heads/human/male/walk.png`
- `hair/long/adult/walk.png`

`layers/00-body.png`, `layers/01-head.png`, and `layers/02-hair.png` are the
uncropped LPC frame copied pixel-for-pixel. They are never recolored or shifted.

## Measured LPC anchors (64x64 frame coordinates)

Derived by scanning non-transparent body/head/hair pixels; recorded before gear
was drawn.

| Landmark | Anchor |
| --- | --- |
| Head bbox | x21–43, y15–36 |
| Hair bbox | x20–44, y14–37 |
| Body bbox | x17–47, y32–62 |
| Shoulder line | y35 (outer shoulder x18 / x45 by y38) |
| Neck / gorget band | y34–38 |
| Waist | y49 |
| Hip / belt | y51 |
| Hands | left (19,47), right (45,47) |
| Knee | y55 |
| Ankle | y59 |
| Feet baseline | y61 |
| Canvas centre | x31.5 |

`reference/landmark-overlay.png` draws these bands over the base. An 8x preview is
in `previews/landmark-overlay-8x.png`.

## Layer stack (lowest first)

`10-cape-bg` → `00-body` → `25-greaves` → `26-boots` → `21-cuirass` →
`22-pauldrons` → `23-gauntlets` → `24-belt-tassets` → `12-mantle` →
`11-cape-fg` (empty placeholder) → `20-gorget` → `01-head` → `30-shield` →
`02-hair` → `31-sword`.

Head and hair draw after the gorget/mantle so the face is never covered. Hair
draws after the shield. The sword draws last so the grip sits in the hand.

## Art rules used

- Palette in `palette.json`; 3–4 shades per material, light from top-left.
- 1px highlight on top/left rims, 1px shadow on bottom/right, 1px dark outer
  outline on silhouettes/major overlaps.
- Banded facets on large plates (no smooth gradients), panel lines, rivets, and
  small gem accents.
- Cape is split into two flanks from y53 down so the LPC leg gap stays readable.
- Shield is a 15px-wide heater (17px including outline), held on the left forearm.
- Sword is angled up/outward from the right hand; the grip lands at the right-hand
  anchor.

## Build

```bash
python3 docs/avatar/experiments/warlord-v3/compose.py \
  --assets /tmp/kilo/lpc-repo/spritesheets \
  --out docs/avatar/experiments/warlord-v3
```

`--assets` also accepts `LPC_ASSETS`. Outputs:

- `output/warlord-v3-64.png` (native)
- `output/warlord-v3-256.png` (4x nearest)
- `previews/composite-64.png`, `composite-8x.png`, `card-128.png`
- `previews/silhouette-64.png`, `silhouette-8x.png`
- `previews/comparison.png` (LPC / v2 / v3)

## Verification

Two consecutive builds produce identical hashes:

```text
warlord-v3-64.png   d95a960dc01b0841ad3344204fd96c66f67ca1c400d2551f07437c2e137c5a7c
warlord-v3-256.png  4db5570599f0e8912b5219c7612a2d3f4aac5018e98ca0aac551f610305aefdc
```

- `layers/00-body.png`, `01-head.png`, `02-hair.png` are pixel-identical to the
  `reference/*-64.png` LPC crops.
- Composite bbox: `(15, 14, 55, 63)` vs LPC Warlord `(15, 14, 48, 64)`. Left and
  top match; the extra right edge is the raised sword tip.
- Shield bbox: `(15, 36, 32, 57)`, 233 opaque pixels.
- Sword bbox: `(37, 26, 55, 54)`.

## Status

- Silhouette + full-color previews generated.
- Approved for integration; copied to `docs/avatar/assets/lpc/tiers/warlord-detail.png`
  and wired into the Warlord tier card.
- The v3 idle turntable block and CSS were removed. `warlord-idle.gif` remains on
  disk but is no longer referenced.
- `npm run lint`, `npm run typecheck`, and the Playwright page check pass.
