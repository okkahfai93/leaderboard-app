---
name: sprite-tier-generation
description: Use when generating or revising tiered avatar sprite progressions, especially LPC (Universal LPC Spritesheet Character Generator) gear ladders that must keep one body, hair, face, and pose while upgrading clothing, armor, shields, and weapons from cloth/bone to steel/gilded. Triggers on avatar tier ladders, sprite progression sheets, LPC compositing, and fixes for tiers that look like different characters.
---

# Skill: sprite-tier-generation

Build a tier ladder by compositing gear onto one locked base character. The point
of a ladder is that tier 5 looks like tier 0 after growth, not a different
character. When LPC art is available, use LPC layers; do not substitute a
low-resolution generated sprite.

Reference implementation: `docs/avatar/v3.html` and the six composited images in
`docs/avatar/assets/lpc/tiers/`.

## When to use

Use this skill when any of these are true:

- You are creating or revising an avatar gear ladder, rank progression, or
  evolution strip.
- The project uses LPC / Universal LPC Spritesheet Character Generator art.
- Tiers currently have different bodies, body ratios, poses, or hairstyles and
  must be made consistent.
- You need to composite LPC body, hair, clothing, armor, weapon, and shield
  layers into a single 256x256 tier image.

Do not use this skill for a single avatar, a pair-archetype matrix, or a
non-tiered illustration. Those do not need a locked progression base.

## Core rule

One base, many kits.

- Keep body, head, hair, and pose identical in every tier.
- Change only clothing, armor, boots, shields, weapons, and small headwear.
- Do not replace hair with a helmet. Use a tiara, crown, circlet, or no headwear
  so the hairstyle stays readable.
- Do not use one archetype crop per tier. Those are different characters with
  different proportions and poses.
- Keep the same animation frame index for every layer. Mixing `idle` body with
  `walk` weapons breaks alignment and reads as a different pose.

## Inputs

- A local copy of the LPC spritesheets, ending at the `spritesheets` folder.
- Pillow (`PIL`) available to Python.
- An output folder such as `docs/avatar/assets/lpc/tiers/`.

If the LPC repo is not present:

```bash
git clone --depth 1 --filter=blob:none --sparse \
  https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator.git lpc-repo
cd lpc-repo
git sparse-checkout set \
  spritesheets/body spritesheets/head spritesheets/hair \
  spritesheets/torso spritesheets/legs spritesheets/feet \
  spritesheets/weapon spritesheets/shield spritesheets/shoulders \
  spritesheets/hat spritesheets/neck spritesheets/eyes
```

## Animation catalog

The LPC demo exposes 17 animation filters. Body sheets use 64x64 frames; the
grid below is from `body/bodies/male/`. A filter being listed does not guarantee
that every layer ships that animation, so confirm the file exists in each layer
you composite.

| Animation | Body grid | Tier use | Notes |
| --- | --- | --- | --- |
| Spellcast | 7x4 | Action variant | Magic weapons and tools only. |
| Thrust | 8x4 | Action variant | Some weapons use 192x192 attack sheets. |
| Walk | 9x4 | **Default** | Most widely supported; neutral weapon-bearing stance. |
| Slash | 6x4 | Action variant | Filter name 1-Handed Slash; body file is `slash.png`. |
| Shoot | 13x4 | Ranged variant | Bows and crossbows. |
| Hurt | 6x1 | Avoid for tiers | One row; row 2 is invalid. |
| Climb | 6x1 | Avoid for tiers | One row; row 2 is invalid. |
| Idle | 2x4 | Alternative default | Many weapons lack an idle sheet. |
| Jump | 5x4 | Avoid for tiers | Not a grounded tier pose. |
| Sit | 3x4 | Avoid for tiers | Not a standing tier pose. |
| Emote | 3x4 | Avoid for tiers | Not a neutral tier pose. |
| Run | 8x4 | Action variant | More motion than a tier reference needs. |
| Watering | item-specific | Avoid for tiers | Only for watering-can and tool sets. |
| Combat Idle | 2x4 | Alternative default | Verify every layer has combat idle. |
| 1-Handed Slash | 6x4 | Action variant | Body file is `slash.png`. |
| 1-Handed Backslash | 13x4 | Action variant | Body file is `backslash.png`. |
| 1-Handed Halfslash | 6x4 | Action variant | Body file is `halfslash.png`. |

For a tier ladder, use `walk` for every layer and the same frame for every
layer and tier. The default front-facing frame is row `2`, column `0`; verify
visually because row order can differ by sheet. The helper script defaults to
row 2, column 0 and 4x output.

Do not use one-row sheets (`hurt`, `climb`) with row 2. Do not composite
`attack_slash` or `attack_thrust` (often 192x192 frames) with a 64x64 body unless
you upscale the body to 192x192 first and verify hand alignment. For most
ladders, `walk` is the reliable choice; `idle` and `combat_idle` are alternatives
only when every layer supports them.

## Reference guides

Use the upstream guides before inventing colors, body offsets, or frame choices.

- LPC palette recolor guide:
  <https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator/blob/master/PALETTE_RECOLOR_GUIDE.md>
- ElizaWy body, animation, and palette guides at commit
  `f07f7f5892e67c932c68f70bb04472f2c64e46bc`:
  <https://github.com/ElizaWy/LPC/tree/f07f7f5892e67c932c68f70bb04472f2c64e46bc/Characters/_%20Guides%20%26%20Palettes>
  - `Body Guidelines/` has Feminine Thin and Masculine Thin templates for
    ankles, centerline, chest, elbows, hips, knees, neckline, shoulders, waist,
    and wrists. Use them to align new clothing or armor and to check that body
    landmarks did not move between tiers.
  - `Animation Guides/` has 24/30 FPS idle, walk, run, and jump loops plus
    combat 1h idle, slash, and backslash. Use them to choose a frame and verify
    the action; a static tier ladder still uses one neutral frame.
  - `Color Palettes/` has Eye, Hair, Metal, and Skin & Clothes ramp guides and
    `Ramps.json` with the exact ramp colors.
  - `HeadPlacement.json` and `Head Position Template.png` are head alignment
    references for custom heads or hair.

## Recommended tier map

This map produced a coherent cloth-to-gilded ladder for the v3 reference page.
All paths are relative to `spritesheets/`.

| Tier | Material | Torso | Legs / feet | Shoulders | Weapon | Shield | Headwear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Recruit | Cloth | recolored `torso/clothes/longsleeve/longsleeve/male/walk.png` | `legs/pants/male/walk.png`, `feet/sandals/male/walk.png` | none | bone-recolored `weapon/sword/longsword/walk/longsword.png` | none | none |
| Trooper | Padded | `torso/armour/leather/male/walk.png` | pants, `feet/boots/basic/male/walk.png` | `shoulders/epaulets/male/walk.png` | `weapon/polearm/spear/background/walk/spear.png` + `foreground/walk/spear.png` | `shield/round/walk.png` | none |
| Specialist | Leather | `torso/armour/leather/male/walk.png` | pants, basic boots | `shoulders/bauldron/male/walk.png` | `weapon/sword/arming/universal/bg/walk/bronze.png` + `fg/walk/bronze.png` | `shield/kite/male/walk/kite_gray.png` | none |
| Sergeant | Mail | `torso/chainmail/male/walk.png` | pants, `feet/boots/revised/male/walk.png` | `shoulders/pauldrons/male/walk.png` | `weapon/blunt/waraxe/walk/waraxe.png` | `shield/crusader/bg/walk.png` + `fg/walk.png` | none |
| Captain | Steel | `torso/armour/plate/male/walk.png` | `legs/armour/plate/male/walk.png`, `feet/armour/plate/male/walk.png` | `shoulders/pauldrons/male/walk.png` | `weapon/polearm/halberd/walk/halberd.png` | `shield/heater/revised/wood/bg/walk.png` + `wood/fg/walk.png` + `trim/bg/walk.png` + `trim/fg/walk.png` | `hat/formal/tiara/adult/walk.png` |
| Warlord | Gilded | `torso/armour/legion/male/walk.png` | plate legs, plate feet | `shoulders/pauldrons/male/walk.png` | `weapon/sword/longsword/walk/longsword.png` | `shield/heater/revised/wood/bg/walk.png` + `wood/fg/walk.png` + `pattern/cross/bg/walk.png` + `fg/walk.png` + `trim/bg/walk.png` + `trim/fg/walk.png` | `hat/formal/crown/adult/walk.png` |

Common identity layers for every tier:

```text
body/bodies/male/walk.png
head/heads/human/male/walk.png
hair/long/adult/walk.png
```

Choose one hair sheet and never change it between tiers.

## Layer order

Composite back to front:

1. Body
2. Head
3. Hair
4. Legs / pants
5. Feet / boots
6. Torso clothing
7. Armor
8. Shoulders
9. Weapon background
10. Weapon foreground
11. Shield background
12. Shield foreground
13. Headwear / crown

If a cape is used, draw it before the body. Long hair may overlap the shoulders;
that is acceptable and keeps the hairstyle consistent.

## Palette and recolor

LPC PNGs are often palette-indexed. Convert to RGBA first, then remap exact or
near-exact RGB values. Do not invent arbitrary colors; use the named ramps so
shadows and highlights stay on-model.

Named ramps from ElizaWy `Color Palettes/Ramps.json`:

| Use | Ramps |
| --- | --- |
| Skin | Porcelain, Ivory, Peach, Tan, Tawny, Honey, Bronze, Brown, Coffee |
| Eyes | Black, Blue, Brown, Gray, Green, Hazel, Purple |
| Hair | Ash Brown, Black, Blonde, Blue, Brown, Charcoal, Chestnut, Gray, Green, Orange, Pink, Platinum, Purple, Raven, Red, Ruby, Silver, Teal, Violet, White |
| Clothing | White, Dove, Pearl, Smoke, Charcoal, Ice, Silver, Gray, Shadow, Black, Oak, Leather, Chocolate, Umber, Soot, Beige, Linen, Sepia, Apricot, Salmon, Coral, Orange, Red Orange, Red, Garnet, Wine, Yellow, Tumeric, Amber, Lemon, Ochre, Mustard, Spring, Apple, Green, Emerald, Mint, Olivine, Fern, Swamp, Forest, Cyan, Cerulean, Teal, Neptune, Aegean, Denim, Cornflower, Powder, Midnight, Sky, Azure, Blue, Royal, Navy, Blue Violet, Lavender, Amethyst, Indigo, Purple, Periwinkle, Heather, Mauve, Pink, Cerise, Plum |
| Metal | Iron, Steel, Silver, Brass, Gold, Bronze, Copper |

Each ramp is ordered shadow -> highlight. Pick one ramp per material and use it
consistently across chest, arms, legs, and trim. The metal ladder maps naturally
to Iron -> Steel -> Silver -> Brass/Gold for the top tiers.

If you use the LPC generator's palette system at runtime:

- One source image plus a palette JSON, not one PNG per variant.
- Palettes support 1-32 colors and must include a `source` variant.
- All variants need the same color count.
- Matching uses tolerance +/-1 per RGB channel, so source art must use the exact
  palette colors or very close values.
- Add `recolors: { base, palette }` to the sheet definition. Built-in palette
  names include `body`, `hair`, `cloth`, `cloth-metal`, `metal`, `eye`, and `fur`.
- Verify with the generator's palette debug tools or a side-by-side comparison
  against the source variant.

The helper script includes two offline recolor maps used by the current ladder.
They are tuned approximations of the Linen and ivory/bone ramps for the approved
v3 look; for new ladders, derive the map from the exact `Ramps.json` values.

Linen shirt map:

```text
(229,230,199) -> (186,164,118)
(196,181,159) -> (150,128,88)
(77,74,93)    -> (92,72,50)
(255,255,255) -> (228,216,184)
```

Bone longsword map:

```text
(159,152,153) -> (205,190,148)
(134,126,127) -> (168,148,106)
(183,175,174) -> (230,216,178)
(126,112,104) -> (150,128,90)
(255,255,255) -> (246,237,210)
(58,49,58)    -> (74,58,38)
(43,28,29)    -> (58,42,28)
(195,151,83)  -> (128,86,48)
(217,183,92)  -> (158,112,64)
(174,118,75)  -> (112,72,42)
(196,181,159) -> (170,146,104)
```

If a recolor leaves a color untouched, inspect exact colors with
`collections.Counter(image.getdata())` and extend the map. Prefer mapping to the
nearest named ramp rather than picking colors by eye.

## Procedure

1. Confirm the base identity layers and one hair sheet. Do not change them per
   tier.
2. Pick the animation and frame. Default to `walk`, row 2, column 0 for every
   layer. Consult the ElizaWy Animation Guides for frame order and 24/30 FPS
   timing; do not mix animations.
3. Choose a named ramp for each material before recoloring. Use the ElizaWy
   `Ramps.json` values rather than picking colors by eye.
4. For each tier, assemble the layer list in back-to-front order. If you add
   custom clothing, armor, or hair, overlay the matching Body Guidelines
   template and check shoulders, waist, hips, knees, and ankles.
5. Crop each sheet to the same 64x64 frame, alpha-composite onto a transparent
   canvas, then resize to 256x256 with nearest-neighbor.
6. Write the images as `<tier>.png` in the output folder.
7. Wire the page to the images with alt text that names the pair, rank, armor,
   and weapon.
8. Verify that only gear changed. Compare head, hair, body silhouette, and
   stance across the six images.

## Helper script

`scripts/compose_lpc_tiers.py` encodes this exact six-tier build.

```bash
python3 .kilo/skills/sprite-tier-generation/scripts/compose_lpc_tiers.py \
  --assets /path/to/lpc-repo/spritesheets \
  --out docs/avatar/assets/lpc/tiers
```

Options:

- `--row` frame row, default `2`
- `--col` frame column, default `0`
- `--scale` output multiplier, default `4` (64x64 -> 256x256)
- `--only` comma-separated tier names to rebuild a subset

The script fails loudly if a required sheet is missing. It is hardcoded to the
`walk` animation for every layer; if you switch to `idle`, `combat_idle`, or an
attack, update every path and verify the file exists for every layer.

## Page integration

- Reference images as `assets/lpc/tiers/<tier>.png`.
- Keep one example path visible; do not generate all twelve pair ladders unless
  the user explicitly asks.
- Keep the pair matrix as an archetype reference and label it as such. It is not
  the lineage.
- Alt text pattern:
  `Vanguard Marshal at Sergeant tier: Chain hauberk and Iron axe`.
- State the progression rule in the page copy: cloth and bone at the lowest
  tier, steel or gilded plate and a masterwork weapon at the top, same ladder
  for every pairing, pair changes accent and weapon family only.

## Credits and attribution

LPC art is open, not attribution-free. Before shipping tier sprites in the app,
follow the LPC README:
<https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator/blob/master/README.md#licensing-and-attribution-credits>

Each image is licensed under one or more of CC0, CC-BY-SA, CC-BY, OGA-BY, or
GPL. Credit all authors except CC0-only artwork. The generator can export a
credits CSV or plain-text file for the selected assets; you can also distribute
`CREDITS.csv`.

A compliant app must either:

- Ship `CREDITS.csv` with the project, or
- Ship a composed list covering the assets actually used.

Make the credits discoverable in the app, not only in the repository: put them
on a Credits screen or behind a visible link. The README's suggested statement
includes the author list, the LPC/OpenGameArt source link, the license, and a
detailed credits link.

Check the per-asset licenses. CC-BY-SA and GPL impose share-alike terms on
derivative artwork; OGA-BY is the DRM-friendly option if the app ships on
platforms that use encryption or DRM. The README states it is your
responsibility to comply with the licenses of the artwork you use.

Do not treat the design-reference page credits as the app's credits. The app
needs its own accessible credits surface.

## Verification

- Open the page and check for console errors.
- Confirm every tier image loads (`complete && naturalWidth > 0`).
- Visually compare all tiers: the face, hair, body ratio, and stance must match.
- Confirm the lowest tier is visibly cloth/bone and the top tier is visibly
  steel/gilded with an upgraded weapon.
- Confirm shields and weapons are visible, not buried behind the body.
- If you recolored, compare each material to its named ramp and check the
  shadow-to-highlight order.
- If you added custom parts, overlay the ElizaWy Body Guidelines template and
  confirm the shoulders, waist, hips, knees, and ankles did not move.
- If animating, check the ElizaWy 24/30 FPS guide for frame order and loop
  timing.
- Keep attribution and the project's `CREDITS.csv` link.
- For app shipping, confirm the in-app credits surface is reachable, lists the
  used authors, and links or attaches `CREDITS.csv`.

## Failure modes

- Different body ratio or pose: you used different archetype crops or mixed
  `idle`/`walk`/attack sheets. Use one body sheet and one frame index.
- Hairstyle changes: a helmet or hood replaced the hair. Use a circlet, tiara,
  crown, or no headwear.
- Tier looks low-resolution: a custom 32x40 sprite was used instead of LPC
  sheets. Composite LPC art and upscale with nearest-neighbor.
- Weapon disappears: the walk pose holds some weapons low. Prefer the longsword,
  spear, halberd, or axe; verify the weapon is visible before shipping.
- Shield hides the armor: move the shield later in the layer order only after
  checking that it still reads as held, or choose a smaller shield.
- Weapon appears to clip through a heater shield: trim and pattern layers are
  transparent in the middle. Add `wood/bg` + `wood/fg` before the trim or
  pattern layers.
- Tier 1 and tier 2 look identical: change the shield and weapon, or recolor the
  padded layer, rather than changing the body.
- Colors look flat or off-model: arbitrary RGB values were used instead of a
  named ramp. Map the full shadow-to-highlight ramp from `Ramps.json`.
- Clothing or armor sits wrong on the body: check the ElizaWy Body Guidelines
  templates for waist, shoulder, hip, knee, and ankle alignment.
- Animation looks wrong: frame indices or FPS were mixed. Use one animation and
  one frame index from the ElizaWy Animation Guides.

## Do not

- Do not change hair, face, skin, or body proportions between tiers.
- Do not use a different LPC archetype per tier.
- Do not use low-resolution generated sprites when LPC art is requested.
- Do not mix animation sheets without verifying alignment.
- Do not drop the LPC attribution or CREDITS link.
- Do not ship LPC art in the app without accessible credits that follow the LPC README.
- Do not generate all twelve pair paths when one example path demonstrates the
  ladder.
