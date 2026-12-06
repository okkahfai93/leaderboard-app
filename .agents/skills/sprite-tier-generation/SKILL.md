---
name: sprite-tier-generation
description: Use when generating or revising tiered avatar sprite progressions, especially LPC (Universal LPC Spritesheet Character Generator) gear ladders that must keep one body, hair, face, pose, weapon family, and shield silhouette while upgrading clothing, armor, and weapon materials from cloth/bone to steel/gilded. Triggers on avatar tier ladders, sprite progression sheets, LPC compositing, and fixes for tiers that look like different characters.
---

# Skill: sprite-tier-generation

Build a tier ladder by compositing gear onto one locked base character. The point
of a ladder is that tier 5 looks like tier 0 after growth, not a different
character. When LPC art is available, use LPC layers; do not substitute a
low-resolution generated sprite.

Legacy reference: the LPC-derived ladder lives under `_deprecated/avatar/` as a
record of the approach. It is superseded by `docs/avatar/PATH_CODEX.md`, which
specifies a native 128x128 chibi style. Do not use the deprecated art as a
generation reference.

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
- Change only clothing, armor, boots, shields, weapons, small headwear, and a
  top-tier cape or mantle.
- Keep one weapon family from tier to tier. Upgrade its material; do not switch
  from sword to spear to axe.
- Keep the shield silhouette after it is introduced. Add a metal rim, pattern,
  or crest; do not switch shield types.
- Do not replace hair with a helmet. Use a subtle circlet/headband or no
  headwear so the hairstyle stays readable.
- Prefer a cape or shoulder mantle as the top-tier marker over a tall crown.
- Do not use one archetype crop per tier. Those are different characters with
  different proportions and poses.
- Keep the same animation frame index for every layer. Mixing `idle` body with
  `walk` weapons breaks alignment and reads as a different pose.

## Inputs

- A local copy of the LPC spritesheets, ending at the `spritesheets` folder.
- Pillow (`PIL`) available to Python.
- An output folder of your choosing, kept outside `_deprecated/`.

If the LPC repo is not present:

```bash
git clone --depth 1 --filter=blob:none --sparse \
  https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator.git lpc-repo
cd lpc-repo
git sparse-checkout set \
  spritesheets/body spritesheets/head spritesheets/hair \
  spritesheets/torso spritesheets/legs spritesheets/feet \
  spritesheets/weapon spritesheets/shield spritesheets/shoulders \
  spritesheets/cape spritesheets/hat spritesheets/neck spritesheets/eyes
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

This map produced the current v3 ladder: one body, one pose, one arming-sword
silhouette, and one heater-shield silhouette from tier to tier. All paths are
relative to `spritesheets/`.

| Tier | Material | Torso | Legs / feet | Shoulders | Arming sword | Heater shield | Cape / headwear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Recruit | Cloth | Beige-recolored `torso/clothes/longsleeve/longsleeve/male/walk.png` | `legs/pants/male/walk.png`, `feet/sandals/male/walk.png` | none | `ceramic` bg + fg | none | none |
| Trooper | Leather | `torso/armour/leather/male/walk.png` | pants, `feet/boots/basic/male/walk.png` | `shoulders/epaulets/male/walk.png` | `bronze` bg + fg | plain `wood` | none |
| Specialist | Reinforced leather | leather torso | pants, basic boots | `shoulders/bauldron/male/walk.png` | `iron` bg + fg | `wood` + iron `trim` | none |
| Sergeant | Mail | `torso/chainmail/male/walk.png` | pants, `feet/boots/revised/male/walk.png` | `shoulders/pauldrons/male/walk.png` | `steel` bg + fg | `wood` + steel `trim` | none |
| Captain | Steel | `torso/armour/plate/male/walk.png` | `legs/armour/plate/male/walk.png`, `feet/armour/plate/male/walk.png` | `shoulders/pauldrons/male/walk.png` | `silver` bg + fg | `wood` + silver `trim` + silver `pattern/cross` | none |
| Warlord | Gilded | `torso/armour/legion/male/walk.png` | plate legs, plate feet | `shoulders/pauldrons/male/walk.png` + red `shoulders/mantal/male/walk.png` | `gold` bg + fg | `wood` + gold `trim` + gold `pattern/cross` | red `cape/solid/bg` + `fg`, gold `cape/trim`, `neck/capeclip/male/walk/white.png` |

Arming-sword paths:

```text
weapon/sword/arming/universal/bg/walk/<material>.png
weapon/sword/arming/universal/fg/walk/<material>.png
```

Materials: `ceramic` (bone/wood training), `bronze`, `iron`, `steel`, `silver`,
`gold`. The shape is the same in every tier; only the built-in material variant
changes.

Heater-shield paths:

```text
shield/heater/revised/wood/bg/walk.png
shield/heater/revised/wood/fg/walk.png
shield/heater/revised/trim/bg/walk.png
shield/heater/revised/trim/fg/walk.png
shield/heater/revised/pattern/cross/bg/walk.png
shield/heater/revised/pattern/cross/fg/walk.png
```

Always draw the wood layers first. Add the cross pattern before the trim. The
shield is absent at Recruit, plain wood at Trooper, then gains an iron, steel,
silver, or gold rim; the cross appears at Captain and Warlord.

Cape and mantle paths (Warlord only):

```text
cape/solid/bg/walk.png
cape/solid/fg/walk.png
cape/trim/walk.png
neck/capeclip/male/walk/white.png
shoulders/mantal/male/walk.png
```

The cape background is behind the body. The shoulder mantle sits above the
pauldrons. The cape foreground and trim sit above the mantle but below the head
and hair. This keeps the long hairstyle readable and the cape visible around the
legs.

Common identity layers for every tier:

```text
body/bodies/male/walk.png
head/heads/human/male/walk.png
hair/long/adult/walk.png
```

Choose one hair sheet and never change it between tiers.

## Layer order

Composite in LPC zPos order. Lower zPos draws first and ends up behind:

1. Shield background (zPos 2; usually empty in the front walk frame)
2. Cape background (5)
3. Sword background (9; usually empty in the front walk frame)
4. Body (10)
5. Feet (15)
6. Legs (20)
7. Torso clothing (35)
8. Armor and pauldrons (60)
9. Shoulder mantle (75)
10. Cape foreground (85)
11. Cape trim and cape clip (90)
12. Head (100)
13. Shield foreground: wood (110), pattern (112), trim (115)
14. Hair (120)
15. Headwear (130)
16. Sword foreground (140)

The helper script sorts every layer by these zPos values, so the list order in
`TIERS` does not matter. The cape background goes behind the body; the cape
foreground, trim, and clip go after the armor and before the head/hair. A tall
crown is not required for the top tier; the Warlord cape and mantle are the rank
marker.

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

Each ramp is ordered highlight -> shadow (lightest to darkest). Pick one ramp
per material and use it consistently across chest, arms, legs, and trim. The
metal ladder maps naturally to Iron -> Steel -> Silver -> Gold for the top tiers.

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

The helper script uses the arming sword's built-in material variants for the
sword ladder, and recolor maps only for the recruit tunic and the shield
trim/cross.

Beige tunic map (source -> Beige ramp):

```text
(255,255,255) -> (253,245,204)
(229,230,199) -> (244,215,160)
(196,181,159) -> (224,156,76)
(77,74,93)    -> (42,23,34)
```

Shield trim source colors, highlight -> shadow:

```text
(255,255,255)
(196,181,159)
(134,126,127)
(114,107,126)
(77,74,93)
(46,37,51)
```

Map them in order to the full Iron, Steel, Silver, or Gold ramp:

```text
Iron   #948081 #6f6563 #52414a #392b34 #252025 #000000
Steel  #e3e7d3 #a8b3b8 #867e7f #726b7e #484152 #1b192b
Silver #ebedeb #e1f3f4 #a8b3b8 #6b7588 #4a4c60 #182039
Gold   #fcf6cb #efcd8c #d19529 #a26118 #794118 #291821
```

Shield cross source colors, highlight -> shadow:

```text
(255,255,255)
(229,230,199)
(196,181,159)
(149,128,128)
```

Map them to the top four colors of the Silver or Gold ramp. The script's
`SILVER_CROSS` and `GOLD_CROSS` constants hold the exact pairs.

Cape and mantle source colors, highlight -> shadow:

```text
(255,255,255)  cape back-view highlight
(229,230,199)  cape back-view light / mantle highlight
(196,181,159)
(149,128,128)
(77,74,93)     cape only
(40,24,32)
```

Warlord cape map (Red ramp):

```text
(255,255,255) -> (181,73,54)
(229,230,199) -> (181,73,54)
(196,181,159) -> (149,56,28)
(149,128,128) -> (123,32,8)
(77,74,93)    -> (89,21,21)
(40,24,32)    -> (26,18,19)
```

The back-facing cape foreground uses the extra white and cream highlights, so
map them too or the cape will read as a white sheet from behind.

Warlord mantle map (Red with gold highlight):

```text
(229,230,199) -> (252,246,203)
(196,181,159) -> (181,73,54)
(149,128,128) -> (89,21,21)
(40,24,32)    -> (26,18,19)
```

Cape trim map to the Gold ramp:

```text
(153,110,74) -> (252,246,203)
(116,75,48)  -> (239,205,140)
(98,53,28)   -> (209,149,41)
(75,43,19)   -> (162,97,24)
(29,19,30)   -> (121,65,24)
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
3. Choose a named ramp for each recolored material. Use the ElizaWy
   `Ramps.json` values rather than picking colors by eye. The arming sword
   already ships in ceramic, bronze, iron, steel, silver, and gold; use those
   variants instead of recoloring a different weapon.
4. For each tier, assemble the layer list in back-to-front order. Keep the
   arming-sword shape and move up its built-in material variant. Keep the heater
   shield silhouette and add trim/cross layers. If you add custom clothing,
   armor, or hair, overlay the matching Body Guidelines template and check
   shoulders, waist, hips, knees, and ankles.
5. Crop each sheet to the same 64x64 frame, alpha-composite onto a transparent
   canvas, then resize to 256x256 with nearest-neighbor.
6. Write the images as `<tier>.png` in the output folder.
7. Wire the page to the images with alt text that names the pair, rank, armor,
   weapon, and shield.
8. Verify that only gear changed. Compare head, hair, body silhouette, and
   stance across the six images.

## Helper script

`scripts/compose_lpc_tiers.py` encodes this exact six-tier build.

```bash
python3 .agents/skills/sprite-tier-generation/scripts/compose_lpc_tiers.py \
  --assets /path/to/lpc-repo/spritesheets \
  --out /tmp/lpc-tiers
```

Options:

- `--row` frame row, default `2`
- `--col` frame column, default `0`
- `--scale` output multiplier, default `4` (64x64 -> 256x256)
- `--only` comma-separated tier names to rebuild a subset

The script fails loudly if a required sheet is missing. It sorts every layer by
LPC zPos, including the cape background/foreground, trim, clip, and shoulder
mantle, so the front view composites correctly. It is hardcoded to the `walk`
animation for every layer; if you switch to `idle`, `combat_idle`, or an attack,
update every path and verify the file exists for every layer.

### Idle turntable

`scripts/compose_lpc_idle.py` builds one looping 180-degree idle GIF for a tier:

```bash
python3 .agents/skills/sprite-tier-generation/scripts/compose_lpc_idle.py   --assets /path/to/lpc-repo/spritesheets   --out /tmp/lpc-tiers/warlord-idle.gif   --tier warlord
```

It swaps every `walk` path to `idle` and uses the LPC idle sheet rows:
`0 = up/back`, `1 = left`, `2 = down/front`, `3 = right`. The default sequence
turns front -> right -> back -> right -> front and holds the back view long
enough to show the cape. Options: `--scale` default `5` (320x320), `--duration`
default `180` ms, `--background` default `0a1024`.

## Page integration

- Reference images from your own output folder, not from `_deprecated/`.
- Keep one example path visible; do not generate all twelve pair ladders unless
  the user explicitly asks.
- Add at most one animated idle turntable of the top tier. It is a showcase, not
  a second ladder.
- Keep the pair matrix as an archetype reference and label it as such. It is not
  the lineage.
- Keep one weapon family and one shield silhouette across all tiers.
- Use the Warlord cape and gold-edged mantle as the top-tier marker; do not add
  a tall crown that floats above the hair.
- Alt text pattern:
  `Vanguard Marshal at Sergeant tier: Chain hauberk, Steel arming sword, Steel-rimmed heater shield`.
- State the progression rule in the page copy: cloth and a bone/ceramic training
  arming sword at the lowest tier; gilded plate and a gold arming sword at the
  top. The heater shield appears at Trooper and gains an iron, steel, silver, or
  gold rim and a crest. The pair changes accent and crest only, not the weapon or
  shield shape.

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
- Confirm the lowest tier is visibly cloth with a training sword and the top
  tier is gilded plate with a gold sword. The arming-sword shape and heater-
  shield design must persist across tiers.
- Confirm shields and weapons are visible, not buried behind the body.
- If you recolored, compare each material to its named ramp and check the
  highlight-to-shadow order.
- If you added custom parts, overlay the ElizaWy Body Guidelines template and
  confirm the shoulders, waist, hips, knees, and ankles did not move.
- If animating, check the ElizaWy 24/30 FPS guide for frame order and loop
  timing. Confirm the idle turntable loops without a jump and that the back
  view shows the cape.
- If you add a cape, confirm its background is behind the body and its foreground
  and trim are below the head/hair. Check the back-facing idle frame too; the
  cape foreground uses extra white/cream highlights there.
- Keep attribution and the project's `CREDITS.csv` link.
- For app shipping, confirm the in-app credits surface is reachable, lists the
  used authors, and links or attaches `CREDITS.csv`.

## Failure modes

- Different body ratio or pose: you used different archetype crops or mixed
  `idle`/`walk`/attack sheets. Use one body sheet and one frame index.
- Hairstyle changes: a helmet or hood replaced the hair. Use a subtle circlet or
  no headwear, or make the cape/mantle the rank marker.
- Crown looks like a floating hat: the LPC crown and tiara sit high on some
  hairstyles. Remove them instead of scaling them; a cape or mantle reads as a
  better top-tier marker.
- Tier looks low-resolution: a custom 32x40 sprite was used instead of LPC
  sheets. Composite LPC art and upscale with nearest-neighbor.
- Weapon disappears: the walk pose holds some weapons low. Prefer the arming
  sword or another weapon that reads in the walk pose, and keep one weapon
  family across tiers. Verify the weapon is visible before shipping.
- Shield hides the armor: move the shield later in the layer order only after
  checking that it still reads as held, or choose a smaller shield.
- Weapon appears to clip through a heater shield: trim and pattern layers are
  transparent in the middle. Add `wood/bg` + `wood/fg` before the trim or
  pattern layers.
- Tier 1 and tier 2 look identical: upgrade the same weapon material and add a
  shield rim, or recolor the padded layer, rather than changing the body or the
  weapon type.
- Colors look flat or off-model: arbitrary RGB values were used instead of a
  named ramp. Map the full highlight-to-shadow ramp from `Ramps.json`.
- Clothing or armor sits wrong on the body: check the ElizaWy Body Guidelines
  templates for waist, shoulder, hip, knee, and ankle alignment.
- Animation looks wrong: frame indices or FPS were mixed. Use one animation and
  one frame index from the ElizaWy Animation Guides.

## Do not

- Do not change hair, face, skin, or body proportions between tiers.
- Do not change weapon type between tiers; upgrade the material instead.
- Do not change shield type after it is introduced; add trim and heraldry.
- Do not use a different LPC archetype per tier.
- Do not use low-resolution generated sprites when LPC art is requested.
- Do not mix animation sheets without verifying alignment.
- Do not drop the LPC attribution or CREDITS link.
- Do not ship LPC art in the app without accessible credits that follow the LPC README.
- Do not generate all twelve pair paths when one example path demonstrates the
  ladder.
