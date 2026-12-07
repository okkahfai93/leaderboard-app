# Path Codex

| Field         | Value                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Product       | Community Quest                                                                                                                             |
| Document type | Sprite and animation prompt reference                                                                                                       |
| Version       | 2.7                                                                                                                                         |
| Status        | Design draft; four costumes carrying four rank titles; role-bounded physique growth folded into the silhouette axis; guarded/extended pose bands built from seven silhouette archetypes; seven-expression face system; static hero template carries anatomy, held-item and fixed-view guards |
| Date          | 2026-12-08                                                                                                                                  |
| Related       | [Avatar and Visual Progression](../AVATAR_ART.md), [Animation](ANIMATION.md), [Documentation index](../README.md) |

---

## 1. Purpose

This document is the prompt context for generating path sprites and animations. It defines the stat meanings, each path's class inspiration, visual categories, costume-by-costume gear and magic progression, silhouette, palette, and VFX cues.

Use it to keep generated assets consistent: a prompt should combine one path section, one costume row, and one animation state. This document does not add game mechanics, spells, or scoring rules.

Target generator: a lightweight `text+image` model with reference-image input and native lossless PNG output. Tune every prompt to the generator's known weaknesses:

- Attention is front-loaded. Put the hard constraints first and keep the prompt short. Do not rely on the seventh bullet of a nine-item list.
- The model imitates pixel art rather than producing it. Palette quantisation to an exact set and nearest-neighbour upscaling are mandatory, not optional.
- A supplied reference image is followed far better than prose. Always send the previous costume's approved PNG as the reference when one exists.
- Fine negative constraints are unreliable and there is no negative-prompt stage: state each constraint as a short positive instruction, and enforce counts and geometry in post-process and the corpus QA pass.
- VFX glow is unreliable. Inspect glow frames by hand; no automated check catches a soft halo.

---

## 2. Prompt recipe

Generate one character, one pose, one frame per image. Do not ask a single generation for a multi-frame sprite sheet or grid: image models collapse the layout, misalign cells, or return a single hero pose. Build animation frames from separate generations and composite the sheet yourself.

1. Pick a path key such as `str-dex` and a costume from `T0` to `T3`.
2. Copy the path identity, category line, prompt cues, hero pose, and costume row. Drop any path-level cue whose gear or VFX is not in the chosen costume row; at T0, use only what the T0 kit and T0 effects allow.
3. State the view and the pose explicitly. For the canonical hero pose, the view is three-quarter perspective: camera slightly above, body turned about 45° toward camera-right, logical direction `s` (see below).
4. Generate on a flat neutral mid-grey field `#808080`, then key the grey to transparency in post (see below).
5. Add the animation state and timing from [Animation](ANIMATION.md).
6. Keep the silhouette, palette, weapon family and VFX intensity consistent with the costume.
7. Reject any result that adds a second path's signature, uses gear from a different costume, adds extra characters or limbs, or drifts the palette or pixel scale.

### Costume vs rank

A path has **four costumes** and **four rank titles**. Each costume carries exactly one rank title, and the title steps with the costume. The costume is the visual and gear family; the rank is its label.

| Costume | Rank | What changes |
| --- | --- | --- |
| `T0` | 1 | Entry kit, cloth weight, guarded posture, patches and mud |
| `T1` | 2 | First real mass (physique step), a specialised tool, settled posture |
| `T2` | 3 | One physique step, signature item, pauldrons or mantle, commanding posture |
| `T3` | 4 | One physique step, relic-grade regalia, full silhouette, mid-action posture |

The prompt renders the costume. The rank title stays in the manifest and review notes, and only reaches the prompt when it is a visual role word folded into `{category_sentence}`. One rank per costume: never invent a fifth costume or a second rank to carry a step.

### Identity persistence is the first rule

If two costumes of a path read as different characters, the ladder has failed no
matter how good the gear is. Identity is the constant; rank is the variable.

**Frozen across every costume, state and frame of a path:**

- Head size, total figure height and head-to-body ratio
- Shoulder and hip joint anchor heights
- Hand and foot size
- Head shape, face silhouette, eye colour, eye shape family, eye spacing, brow
  baseline and mouth baseline, whether visible or occluded under a visor; when
  exposed they match the predecessors exactly
- Hair colour and its 3-tone ramp, whether fully visible, partly visible under
  headwear, or revealed when headwear is removed
- Skin tone
- Gender presentation
- The path's palette (all hex values)
- Stance height and ground contact; the pose arrangement may change within the
  path's pose band
- Pixel scale and outline weight

**Liquid - these are allowed, and encouraged, to change by costume:**

- Hair length and styling: a crop may grow out, a braid may be cut, a loose
  fall may be tied back. The hue never changes and the face must stay
  recognisable; this is the character ageing, not a new character.
- Physique: body width, chest depth, torso width, upper-arm and forearm
  thickness, and thigh and calf thickness, one ladder step per costume. Total
  height, head size and the ground line never change.
- Garments: cut, layers, fit, weight, trim
- Weapons: material, quality, and in some paths the family itself
- Accessories: sashes, badges, pennants, crowns
- Headwear: circlet, headband, hood, veil, coif, open-faced helmet, or visored
  helm worn open or closed; may appear at a later costume and may be absent, with
  the hair and face unchanged beneath
- Mood and bearing: guarded and uncertain early, open and confident late
- Facial expression: brow tilt, eyelid aperture, gaze direction, mouth curve, and
  optional blush, sweat or tear pixels within the seven-expression vocabulary and
  the path's signature preset (see "Facial expression and emotion"). Expression
  moves the 1-2 px surface features only; it never moves eye spacing, eye shape
  family, brow baseline, mouth baseline or face geometry.
- Readiness: passive early, poised or mid-action late
- Hero pose: the limb arrangement and grip selected from the path's pose band,
  which may differ by costume; weight, weapon height and commitment belong to
  the bearing
- Scenery and framing: a plain ground plane early, banners, dust, sparks or a
  lit backdrop late
- VFX intensity

Anything not in the frozen list may vary. Anything in the frozen list may not.

**Hair is the one crossing exception.** Hair *hue* is frozen - always the same
colour and the same 3-tone ramp. Hair *form* is liquid - length, parting, braid,
tie, loose or bound. A recruit with a short messy crop can be a marshal with
shoulders-length hair tied back at the top costume, and that reads as growth rather than
a swap, provided the colour and the face are unchanged.

**Face structure is frozen; expression is liquid.** Eye colour, eye shape family,
eye spacing, brow baseline, mouth baseline, nose treatment and face geometry are
identity and never change. The expression layer - brow tilt, eyelid aperture,
gaze, mouth curve, and optional 1-2 px blush, sweat or tear - may change by
costume and state inside the seven-expression vocabulary and the path's signature
preset. This is the same crossing exception as hair: the structure stays, the
surface mood moves. Run the face test at a neutral expression, so expression is
never an excuse for a new face.

**Headwear is liquid; the head under it is not.** A helmet, coif, hood or circlet
is a garment and may be added at a later costume, including a visored helm worn
closed. A closed visor may hide the face and hair in that frame, but it never
replaces them: the face, eyes, hair hue and 3-tone ramp recorded for the path stay
the same underneath, and they match their predecessors exactly whenever the visor
opens, hair shows at a fringe, sideburn, braid tail or nape, or the helmet is
removed. The form may have grown or been tied, the hue may not change. A helmet is
never a way to introduce a new head.

The test: put T0 and T3 side by side at a neutral expression, cover the body, and
ask whether you would recognise the same person from the head alone. Run it with
visors open or helmets off. If a top costume wears a closed visor, the face test moves to a paired
visor-up render of that same costume, and the closed frame must reuse that face;
silhouette, palette, stance and gear carry recognition while the visor is shut.

**Scenery is allowed but must not break the asset contract.** The sprite is
still one figure on a flat `#808080` field so it keys cleanly. Scenery therefore
means ground contact and framing cues the figure can carry - a scuff of dust at
the boots, a banner pole behind the shoulder, a spark, a soft bounce of VFX
light - not a painted background. A painted background cannot be keyed out of a
sprite sheet.

When in doubt: change the costume, never the person.

### Pose precedence

Chibi proportions, total height, head size and stance height are fixed for every path, costume, pose and state; a path or costume changes only limb arrangement, grip shape, accessory hang, gear, and body width. A crouching Rogue is a crouch on the same chibi body, not a shorter character. A floating Oracle rises by at most a few pixels, not a different build. Within a path's pose band, limb arrangement and grip may vary by costume; weight, weapon height and commitment belong to the bearing. Body width, chest depth and limb thickness grow by costume per the physique ladder, but total height, head size, stance height and ground contact may not vary. When the silhouette instruction and the proportion rule appear to conflict, the proportion rule wins; body mass is costume-owned and is supplied by `{physique}`, never by the pose.

### Art style

Modern pixel-art chibi, not retro sprite art.

- **Proportions:** 2.5 heads tall. Large expressive head, small compact body, short limbs. The head is the focal point: face and eyes read whenever exposed, hair carries the head silhouette when no helmet is worn, and under a closed visor the helm shape carries the head while the same face is preserved beneath it. At 128x128 a chibi head gets roughly 45-55 px of height, which gives the face room to read; an 8-head realistic figure would leave the face about 16 px. 2.5 heads is measured on height; physique growth widens the body and never enlarges the head, lengthens the legs or changes the head count.
- **Resolution:** native 128x128. This is the logical grid, drawn 1:1. No upscaling, no block scaling, no 64x64-then-2x.
- **Outline:** uniform 2 px dark outline on every form, silhouette and interior alike. No mixed line weights. One outline colour shared by every path (see palette budget). A single outline instruction is easier for the generator to follow than variable weighting, and on a large-headed chibi the interior-weight difference is not visible anyway.
- **Shading:** cel shading in 3-4 tone ramps per material. Hard step boundaries, no smooth gradients, no dithering.
- **Palette:** 32 colours maximum per sprite, including outline and skin.
- **Readability:** silhouette must read at 64 px display size. Downscale every idle to 64 px and check before approving.

Do not drift toward realistic or semi-realistic proportions, and do not drift toward 16-bit retro chunk. The target is modern indie-RPG chibi.

### Palette budget

32 colours is tight once materials are counted, so the split is fixed.

Shared across all paths (11 colours, never path-specific):

- Outline: 1 warm near-black, `#241C20`.
- Skin: 3-tone ramp.
- Eyes: eye white plus pupil, 2.
- Hair: 3-tone ramp. Hair colour and style are randomised per generated sprite for v1; see below.
- Highlight: 2 for specular on metal and rim on cloth.

Path-owned, up to 21 colours per path: clothing ramp, accent ramp, metal ramp, VFX ramp. The exact hex for every path is in the Hex palettes table below.

If a path needs more than 21, drop the VFX ramp to two tones before dropping clothing tones. Silhouette and the gear ladder carry identity; VFX glow is the cheapest thing to compress.

### Where each constraint is actually enforced

The prompt biases; the post-process enforces. Be clear about which is which, so nobody assumes a model is counting colours or measuring outlines.

| Constraint | Enforced by |
| --- | --- |
| 32-colour cap, exact palette | Post-process quantiser (see the post-process step) |
| Uniform 2px outline | Manual check; a prompt cannot reliably control line weight |
| Resolution 128x128 native | Model output setting plus a resize assertion |
| Lossless PNG output | Generator output setting plus a PNG header check in post |
| No anti-aliasing, hard edges | Post-process alpha threshold |
| Grey field present | Post-process corner-pixel check |
| Subject, pose, gear, VFX | The prompt, and only the prompt |
| Physique / body mass | The prompt (`{physique}`) for the one-step change; the reference image carries the body; verified by the four-costume width cap and head/height check |
| Limb count, hand count, neck angle | The corpus QA pass (visual); the prompt can only bias, and there is no negative-prompt stage |
| Facial expression | The prompt (`{expression}` and `{expression_pixels}`), bounded by the pixel vocabulary table and verified by the 64 px and neutral-face checks |
| Hero pose variant | The manifest `pose_variant`, its `pose_archetype`, and the set its costume tier allows (guarded for T0/T1, extended for T2/T3); the prompt renders the selected text |
| A hidden face under a closed visor | Reference-image reuse of an approved face-visible frame; the prompt cannot enforce a face it cannot see |

Keeping "32 colours maximum" in the prompt is deliberate: it biases the model toward flat fills, which quantise better. It is a prior, not a guarantee.

### Hex palettes

The tables below are the enforceable source of truth. A colour outside these tables is drift and is rejected by the post-process quantiser, with one exception: the rolled hair 3-tone ramp replaces the shared hair ramp in the allowed set before quantising (see below). Sections 4-15 keep their prose colour names as descriptive context; the hex here wins where they disagree.

#### Shared palette (11 colours)

Identical on every path. Never overridden per path.

| Role | Hex | Notes |
| --- | --- | --- |
| Outline | `#241C20` | Uniform 2px outline, every form |
| Skin (shadow / mid / light) | `#8C5A3C` `#C98F63` `#EFC9A4` | 3-tone ramp, warm mid. Randomised per sprite and not path-bound; keep three tones and shift the hue together. |
| Eye white | `#F3EDE4` | |
| Pupil | `#2A2228` | |
| Hair (shadow / mid / light) | `#3A2A24` `#6B4A36` `#9C7050` | Reference ramp shape. Randomise the hue inside the path's hue band and rebuild all three tones for that hue. The rebuilt ramp replaces this row in the allowed set; it is not drift. |
| Highlight (warm rim / cool spec) | `#FFF3D6` `#D9E4EA` | Metal specular and cloth rim |

#### Path-owned palettes (<=21 colours each)

Ramps run shadow -> light. Every path totals 21-22 colours with the shared 11, inside the 32 cap.

**STR / DEX - Fighter** (10 owned, 21 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#6B3A26` `#A0522D` `#CE7A3E` |
| Accent | `#B8862B` `#E8B84B` `#F6D98A` |
| Metal | `#5E646B` `#93999F` `#C8CED4` |
| VFX | `#F0E2B6` |

**STR / INT - Paladin** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#4A5470` `#7A87A8` `#C8D2E6` |
| Accent | `#C9A227` `#EEC85C` `#FBF0C0` |
| Metal | `#6C7280` `#A6ADB8` `#E3E8EE` |
| VFX | `#FFFBE8` `#F2D77A` |

**STR / CHA - Magus** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#223A63` `#3C6096` `#6E97CC` |
| Accent | `#B5622A` `#E08C47` `#F4BC84` |
| Metal | `#7B8798` `#B2BDCB` `#E1E7EE` |
| VFX | `#7FB3F0` `#C9E0FF` |

**DEX / STR - Rogue** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#1B2A2E` `#2C444A` `#3E6168` |
| Accent | `#2E7D74` `#58A89C` `#8ACABF` |
| Metal | `#575F66` `#8A939A` `#BAC2C8` |
| VFX | `#4E6B78` `#93B4C0` |

**DEX / INT - Alchemist** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#2A3B3A` `#445F5A` `#6C8D84` |
| Accent | `#A85C1B` `#DB8A33` `#F3B667` |
| Metal | `#63696E` `#969CA1` `#C4CACE` |
| VFX | `#F6D08A` `#C9E8D0` |

**DEX / CHA - Bard** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#254A55` `#3E7280` `#63A1AB` |
| Accent | `#B98A22` `#E8B947` `#F8E29B` |
| Metal | `#6A7177` `#9DA4AA` `#CDD3D8` |
| VFX | `#FCE79C` `#A8E0D8` |

**INT / STR - Warpriest** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#2A3350` `#454F73` `#6B77A0` |
| Accent | `#B8902C` `#E2BB55` `#F5E2A6` |
| Metal | `#4F555C` `#7E879C` `#B4BAC1` |
| VFX | `#9FB6F0` `#F7E7B8` |

**INT / DEX - Investigator** (10 owned, 21 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#27364A` `#3F556F` `#5C7895` |
| Accent | `#2F6E78` `#4F9CA6` `#86C6CC` |
| Metal | `#666C72` `#9AA1A7` `#C9CFD4` |
| VFX | `#CFEAF5` |

**INT / CHA - Mesmerist** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#31284A` `#4C3E70` `#6F5F97` |
| Accent | `#A8862F` `#DDB85C` `#F3DFA4` |
| Metal | `#6B6A78` `#9E9DA9` `#CCCBD4` |
| VFX | `#B49BE8` `#8FB4F2` |

**CHA / STR - Skald** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#5A3A22` `#8A5C34` `#B0824E` |
| Accent | `#C08A1E` `#EDB845` `#F7DC8E` |
| Metal | `#5A6067` `#8E959B` `#BEC5CB` |
| VFX | `#F8DFA0` `#D98C4A` |

**CHA / DEX - Swashbuckler** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#22394A` `#3A5C70` `#5D8494` |
| Accent | `#B89228` `#E8C458` `#F8E6A8` |
| Metal | `#6E7479` `#A2A8AD` `#D0D5D9` |
| VFX | `#FBE9A6` `#9FE0D8` |

**CHA / INT - Oracle** (11 owned, 22 total)

| Slot | Hex |
| --- | --- |
| Cloth | `#2A3560` `#45518A` `#6B78B4` |
| Accent | `#BE962E` `#EDC861` `#FAE9B6` |
| Metal | `#74797F` `#A7ACB2` `#D4D8DC` |
| VFX | `#F7E9BE` `#9FC4F5` |

### Randomised appearance (v1)

Hair form, hair hue, gender presentation and skin tone are rolled once **per path**,
not once per sprite and not once per costume. The face, hair hue and 3-tone ramp,
gender and skin are then carried unchanged up the ladder; the hair form may change
by costume inside the path's band. The roll is written into the prompt and the
manifest.

- Roll at T0 for each path: one hair form, one hue from that path's hue band,
  one gender presentation, one skin tone.
- Put the roll into the prompt's `{appearance}` line as plain English, using the
  current costume's hair form.
- Put the rolled face values, `hair.hex`, hue ramp, gender and skin into the
  manifest; record the costume's `hair.form` separately.
- Copy the face, hair hue, 3-tone ramp, gender presentation and skin unchanged
  into every costume and every state of that path. The hair-form clause may
  change by costume inside the path's hair-form band; a later costume that
  changes the hue or the face from its parent is a different character, and the
  ladder stops reading as one person growing.
- Re-roll only when explicitly asked for a variant, which creates a separate
  variant series rather than a new costume.
- Physique is not rolled. It is costume-owned and follows the physique ladder.

Rules that hold even when randomising:

- Headwear is allowed and may be added at a later costume: circlet, headband,
  veiled hat, coif, open-faced helmet, or visored helm worn open or closed. A
  helmet may cover some or all of the hair and face, but it never changes the
  hair's hue or 3-tone ramp, and the face beneath it is the same face recorded
  for the path. Anything revealed - under the rim, through an open visor, or with
  the helmet removed - matches the rolled values. Hair form stays inside the
  path's form band, so a paladin does not roll a mohawk.
- A closed visor is not a way to swap the character. Approve the costume with the
  face visible (visor up or helmet off) first, then derive the closed-visor frame
  from that approved face, so the hidden face is the same one that reappears.
- Hair hue stays inside the path's hue band. Any hue in the band is valid; a hue
  outside it is drift and is rejected.
- Hair occupies a 3-tone ramp. Randomise which hue, keep three tones.
- Gender presentation randomises the T0 baseline body frame and the words "a man"
  / "a woman" / "a person". The physique ladder is layered on top and never
  re-rolls the frame. It never changes gear, weapon family, hero pose, path
  identity or silhouette role. A fighter stays a fighter.
- Skin tone randomises freely across the shared 3-tone ramp and is not path-bound.

The reference-image chain overrides randomisation: when a previous costume's
approved PNG is supplied, match its face, hair hue and 3-tone ramp, gender and
skin exactly; the hair form may change inside the path's band.

### Path-matched appearance bands

Randomise within a band, not across the whole space. Each band follows the path's class, role, and traits, and keeps the twelve paths separable even with random hair and gender.

| Path | Hair form band | Hair hue band | Age bearing |
| --- | --- | --- | --- |
| STR / DEX Fighter | Cropped, tied back, or short braid; practical, no loose length | Brown, black, dark blonde | 25-40, weathered, square-jawed |
| STR / INT Paladin | Neat shoulder length, swept back, or tied; orderly | White, ash blonde, pale gold | 25-45, serene, clean |
| STR / CHA Magus | Long or layered, one loose strand | Black, dark auburn, blue-black | 22-35, sharp, intense |
| DEX / STR Rogue | Shaggy, uneven, or mostly hidden under the hood | Black, dark brown, teal-black | 20-30, wary, lean |
| DEX / INT Alchemist | Messy bun, short and singed, or pinned back | Ginger, copper, ash brown | 20-35, curious, soot-flecked |
| DEX / CHA Bard | Flowing, wavy, half-loose; deliberately styled | Gold, chestnut, rose red | 20-30, charming, bright-eyed |
| INT / STR Warpriest | Short and severe, or shaved sides | Iron grey, black, steel | 30-50, heavy, scarred |
| INT / DEX Investigator | Slicked back or neat short, one strand escaping | Dark brown, black, salt-and-pepper | 28-45, tired, observant |
| INT / CHA Mesmerist | Veiled; long hair visible at the edges only | Platinum, black, deep violet | 22-40, unsettling, heavy-lidded |
| CHA / STR Skald | Wild, braided, or half-shaved; weather-beaten | Red, dark blonde, black | 25-45, boisterous, ruddy |
| CHA / DEX Swashbuckler | Curled, feathered, or long and swept up | Black, chestnut, raven | 20-30, arch, confident |
| CHA / INT Oracle | Very long, loose, drifting; sometimes veiled | Silver, pale blue-white, black | 20-40, distant, unfocused |

Rules for the bands:

- Hair form is the primary head silhouette cue at 2.5 heads, so neighbouring entries in the list must differ visibly: Rogue is shaggy against the Investigator's slicked back, Bard's flowing against the Skald's wild.
- When a helmet hides the hair, the helmet shape becomes the head silhouette cue, so it must still read as the path: heavy open or visored helm for frontliners, low hood or veil for stealth and casters. The rolled hair form is still recorded and any visible hair stays inside the form band.
- Hue is a band, not a fixed colour. Any hue inside the band is valid; anything outside it is drift and gets rejected.
- Keep to the 3-tone ramp within one hue. Do not blend two hues into a single ramp.
- Age bearing guides face shape and bearing, not skin tone. Skin tone randomises freely across the shared 3-tone ramp and is not path-bound.

### Canvas, pixel scale, and background

- Use `128x128` for every frame in the set and state it in the prompt. Do not offer an upscale variant; the chibi style is native at this size.
- Generate on a flat neutral mid-grey field (`#808080`, uniform, no gradient, no vignette, no shadow, no texture) and key it to transparency after generation. Every path hex must sit outside the key's 24-unit exclusion zone; validate the palette rather than assuming mid-grey is safe.
- The character must not contain `#808080`, or anything within 24 units of it on all three channels. Recolour desaturated grey in the sprite to a warm or cool tint before generation.
- Keep the character full-body with the feet on a shared ground line and props (weapon, shield, staff) fully separated from the body and apparel, so the silhouette stays readable at small size.
- Scale weapons to the chibi body: a longsword blade should not exceed about one body height, and a shield about half body height. At 2.5-head proportions an accurate-scale greatsword is taller than the character and reads as a prop error.
- Request `PNG` output, lossless. Never accept JPEG, lossy WebP or AVIF: chroma subsampling smears the 2px outline and shifts the 32-colour palette before the key and quantise steps. PNG is also the format the reference-image chain feeds back in, so a lossy parent poisons every later costume.

### Hero pose direction

The canonical hero pose uses a three-quarter perspective, direction code `s`: the camera sits slightly above and the body is turned about 45° toward camera-right, so the front and one side both read. All twelve paths share this view so their silhouettes compare directly. A pose may vary the torso, hips and weapon angles inside that 3/4 frame, but the logical direction stays `s`. Other directions are derived later from the approved hero pose and are not part of this document.

### What carries the ladder

Costume numbers and most rank titles mean nothing to an image model, and "tier"
is a word with strong unrelated priors (tiered cakes, tiered seating). So the
prompt never says "T2 costume". Progression is carried by four things:

1. **Gear nouns.** `mithral shirt; dueling sword; master instrument` reads as a
   better kit than `leather jerkin; lute; dagger` without ever naming a costume.
2. **The reference image.** The approved previous-costume PNG plus "change the gear
   and grow the physique one step" is what keeps one character climbing. Without
   it, costumes differ only by kit words and the model renders them at similar
   visual weight.
3. **The VFX cue.** Costume intensity is the one progression axis a single image can
   state in words (see the VFX cue table).
4. **Physique.** One ladder step per costume, stated in `{physique}`. At 2.5 heads
   the body is the cue that reads as the character growing, not only the kit
   changing.

Rank title words are used only when the word is a visual role rather than an invented
rank. Usable across the pilot set: `Minstrel`, `Cutpurse`, `Grand Marshal`,
`Radiant Saint`, `Battle Captain`. Not usable: `Swordarm`,
`Smitebearer`, `Spellstrike Magus`, `Studied Striker`, `Mindweaver`,
`Dreambinder`, `Casebreaker`, `Fatespinner`, `Fate Incarnate` - these name a
position in a progression, not a look. Fold a usable title into
`{category_sentence}` as an appositive (`a street minstrel, not yet a performer`);
drop the rest.

### Category sentences are costume-neutral

A category sentence describes identity, build, posture and what the character
carries. It never states armour weight, because armour weight is a costume property:
a fighter is padded cloth at T0 and full plate at T2. A path sentence
that says "heavily armoured" contradicts its own lowest costumes, and the model
resolves that conflict by over-armouring the recruit.

Armour belongs to the kit line, where the costume row supplies it verbatim. Read as:
*who this is* from the category sentence, *what they have on* from the kit.

Build adjectives such as `broad-shouldered`, `wiry`, `heavy-set` or `slim`
describe the path's T0 baseline and role, not a tier cap. `{physique}` owns the
costume's mass and may exceed the sentence's adjective as the character grows.
The sentence still never states armour weight.

### Five axes of costume progression

Rank is expressed on five independent axes. **Every costume moves at least three
of them, and always includes posture.** Silhouette is required from T1
onward: the T0 to T1 step is the material leap, cloth and rags to the path's
first real armour - chain and plate for the heavy and medium paths, reinforced
leather, coat, or robe for the light paths - and demanding a new shape there
forces fake accessories. Posture is required in
every costume because it is the only axis that reads before you have parsed a
single detail. None of the five is "make the colour brighter" - richness is not
rank.

**1. Silhouette and mass.** The total footprint grows. The first source is the
body itself: physique adds width, chest depth and limb thickness, one ladder step
per costume from T1. On top of that, secondary shapes are added behind and above
the body: pauldrons, cape, mantle, banner, floating relic, shoulder guard. The
test is at thumbnail size - a T3 silhouette should be readable as bigger and more
complex than T0 with the face and colours removed entirely.

**Spell effects count as silhouette mass.** For magic paths - Magus, Mesmerist,
Oracle, Warpriest, Paladin, Bard - the largest shape in the frame may be the
spell rather than the garment. A caster does not need pauldrons; a caster grows
the spell. This makes the casters exempt from the armour-mass reading without
weakening the rule. Physique growth is still required from T1 for magic paths;
spell mass may be the larger shape, but it does not replace the body step.

Spell mass progresses on three sub-axes, all visible in a single still frame:

- **Scale.** A palm-sized glow at T0 becomes a fist-sized sphere at T1, a head-sized
  orb at T2, and a body-width aura or particle cloud at T3.
- **Count.** One spark becomes an arc of three or four, becomes an orbiting ring
  of six to eight. Count is what reads at thumbnail size, more than brightness.
- **Colour depth.** A flat single-colour glow gains a hot core, a mid tone and a
  cooler edge - three or four values from the path's VFX ramp. A T3 spell
  should use all of its VFX hex; a T0 spell uses one.

Concrete ladder for a cast-fire path: ember at the fingertip (T0) > flame cup in
the palm with a short trail (T1) > head-sized orb with an orbiting ring (T2) >
body-width inferno with 6-8 bounded particles and a lit rim on the armour (T3).

The VFX cue table caps the rendered size and count; these sub-axes describe the
shape inside that cap. An orbiting ring of six runes is one accent, and four
sparks are one spark group.

Bounds still hold: the effect must never cover the face, the weapon, or the
body silhouette, and must stay within one head-width of the body at T3 so
the sprite still keys and still fits the frame.

**2. Equipment and props.** From makeshift to refined. A wooden training blade
becomes steel, becomes a named relic. A binding strap becomes an enchanted
harness. A starter kit becomes specialised tools plus one signature object. The
object is the least reliable axis on its own - it reads as "different item", not
"better character" - so it never carries a costume alone.

**3. Posture and stance.** Guarded, tentative and hunched shifts to balanced,
grounded and commanding. This is the cheapest axis and the strongest read: it
costs no pixels of gear and humans read posture before they read costume.

**4. Materials and palette.** Worn, mud-stained, sun-bleached cloth becomes
layered plating with clean edges, richer texture and higher-contrast accents.
Note the trap: this axis is about *finish*, not hue. The palette hex values stay
fixed for the path; what changes is how cleanly the material reads and how much
trim contrast it carries.

**5. Effects and motifs.** A path's signature - embers, runes, sparks, notes,
fate threads - starts absent or as a single glint, and becomes a clear motif by
the top costumes. Effects must never cover the face, weapon or silhouette.

**How the axes map onto the existing rungs.** The six-rung list (garment weight,
trim, shoulders, cape, accessories, VFX) is the *implementation vocabulary* for
axes 1, 2 and 4. The band table below is the per-costume floor: what must have
moved by the time you reach each costume.

| Costume | Silhouette | Equipment | Posture | Materials | Effects |
| --- | --- | --- | --- | --- | --- |
| T0 | Baseline footprint, one worn element (sash, strap, hood) | Makeshift, worn | Guarded, hunched | Raw, dull, patched | None |
| T1 | Real mass: broader shoulders, gauntlets, first cloak | Specialised tool appears | Settled, squared | Clean, fitted | Weapon edge, local effect |
| T2 | Pauldrons, cape or mantle, at least one secondary mass | Signature item | Commanding, chin up | Immaculate, high trim contrast | Capstone glow, ground ring |
| T3 | Full footprint, mantle flaring past the hips, full accent | Relic-grade object | Authoritative, mid-action | Flawless regalia | Motif at peak, halo |

**Physique is the Axis 1 sub-step.** Both ladders have four steps, one per costume. `Heavy` and `Medium` paths use the martial ladder; `Light` paths use the agile ladder. Each costume advances exactly one step.

| Costume | Martial (`Heavy`/`Medium`) key and prompt clause | Agile (`Light`) key and prompt clause |
| --- | --- | --- |
| T0 | `soft` - soft, untrained build; baseline shoulder width with no added muscle; flat chest | `slight` - slight, light build; narrow through chest and limbs |
| T1 | `toned` - toned build; shoulders and upper arms carry one step of muscle | `wiry` - wiry build; limbs defined but still narrow |
| T2 | `broad` - broad build; chest deepened, shoulders and back thickened | `dense` - dense, compact build; chest lifted, silhouette still narrow |
| T3 | `powerful` - powerful build; full mass, thick upper arms and thighs, deep chest | `taut` - taut, lean build; fully developed, shoulder line still narrow |

Review caps, measured at the widest shoulder line on the neutral render: martial T3 is at most `1.25x` T0 width; agile T3 is at most `1.10x` T0 width. Every step is monotonic; never repeat, skip or reverse one.

**The floor, stated once and strictly:**

- Minimum three axes per costume.
- Posture is mandatory at every costume, T0 upward.
- Silhouette is mandatory from T1 upward as a real change of mass - physique
  step, pauldrons, cloak, mantle, or a growing spell. T0 is the only
  cloth-weight costume: robe, rags, gambeson or jerkin. Every costume after it
  must be visibly heavier or wider.
- Physique advances exactly one step at every costume from T1; it may not be
  skipped, repeated or reversed.
- Physique counts as the Silhouette axis but never replaces the costume's named
  new shape at T2/T3; it supplements the gear ladder.
- A costume that only adds accessories is not a costume, it is an outfit change.
- A costume that only changes colour is not a costume either.
- For magic paths, a growth in spell mass counts as the silhouette axis.
Abstractions do not render. "God-forged plate" and "authoritative bearing" are
not shapes, and a model with a reference image will simply reuse what it can see.
Every costume above T0 must name at least one **new shape** and one **changed
gesture** - mantle hem, tabard length, banner position, hammer angle, foot
placement - or the costume will come out looking like the one before it with a
smaller halo.

Every costume must move axes 1-3 at minimum.

### Wear, condition and bearing

Rank is not richness. A richer colour is not a higher costume; a clean, confident
T0 outranks a dirty, slouched T3 in any real reading. Progression has
three axes that are cheap to render and survive downscaling.

**Axis 1 - condition (wear and dirt).** The lowest costumes look *used*, not poor.
Mend patches on the elbow and knee, a frayed hem, a repaired strap, mud at the
boot line, soot on the cuffs, a sun-bleached shoulder. Dull, desaturated
fabric. By mid costumes the repairs disappear and the cloth is even. At the top
there is no dirt at all - the garment is immaculate, and immaculate is itself a
signal of rank.

**Axis 2 - bearing (how the body carries itself).** Early costumes are guarded:
shoulders slightly rounded, chin down or turned aside, weight on the back foot,
one hand close to the body. Late costumes are open and settled: chin level,
shoulders back, weight even, hands relaxed and low. Bearing is free - it costs no
pixels of gear and is the strongest read of all. Facial expression is a separate
layer owned by `{expression}`; bearing sets the body, expression sets the face.

**Axis 3 - commitment.** Every hero pose is caught mid-action. Early costumes
commit less: shorter arcs, weight back, weapon low, few limbs extended, gear
plain and VFX absent. Late costumes commit fully: full extension, weight forward,
cape or spell caught mid-motion, and the costume VFX at peak. The selected
hero-pose entry is the *base*; the commitment layer below is layered onto it by
costume.

| Costume | Condition | Bearing | Readiness |
| --- | --- | --- | --- |
| T0 | Patches and mud | Guarded, shoulders in, chin aside | Short guarded action; weight back |
| T1 | Dull but even, one replaced strap | Settled, squared, weight on both feet | Controlled action; weight even |
| T2 | Immaculate, trim bright | Commanding, chin up, one foot back | Committed action; weight forward |
| T3 | Flawless, regalia sharp | Authoritative, still, unhurried | Peak action; full extension; VFX at maximum |

Readiness sets commitment and weight only. Weapon height and limb extension come
from the selected pose variant and the costume Posture cell; do not add a second
weapon-height ladder here.

The prompt carries this as `{bearing}` - one clause covering condition, posture
and commitment. Example, T0: `guarded, chin turned slightly aside, shoulders
in, a patch at one elbow, dull faded cloth, weapon drawn back low`.
Example, T3: `commanding, chin up and shoulders back, immaculate regalia
catching light, blade raised mid-slash, arc VFX at peak`.

Facial expression is not part of `{bearing}`. It is a separate layer supplied by
`{expression}` from the vocabulary below, so the body and the face never fight
over the same word.

Colour does not carry rank on its own. Keep each path's palette fixed across
costumes - the same cloth hex at T3 as at T0, only cleaner and better cut.
Brightening the palette to signal rank is a bug, not a feature.

### Facial expression and emotion

The face is the focal point at 2.5 heads, so emotion is cheap variety: a 1-2 px
change in brow, eyelid or mouth reads at 64 px and costs no new pixels of gear.
Use it, but keep it on a short leash. The vocabulary is seven expressions plus one
signature preset per path; anything outside that set is drift.

**Seven expressions.** Emotion words alone do not render. Specify each as pixels.

| Expression | Brows | Eyes | Mouth | Optional |
| --- | --- | --- | --- | --- |
| `neutral` | Level, 1px | Open at baseline, about 3px | 3px level line | None |
| `wary` | Inner tips raised 1px, outer down | Narrowed to 2px, gaze to one side | 3px flat, slightly down | Chin dip via bearing |
| `focused` | Inner tips lowered 1px toward the nose | Upper lid down 1px, pupils centred | 4px flat/set | Jaw forward via bearing |
| `confident` | One outer brow raised 1px | Level, lids relaxed | 3px line, one corner up 1px | None |
| `joyful` | Both brows raised 1px | Lower lids raised, 2px tall | 4px curve up or small open | 2px blush from skin-light |
| `strained` | Inner brows pinched, 1px | Squeezed to 1px or shut | 3px open or gritted | 1px sweat from highlight |
| `weary` | Outer ends droop 1px | 1px slit or closed line | 2px slack or slightly open | None |

Expression lines use the shared outline `#241C20`; blush uses the shared skin ramp;
sweat or tear uses the shared highlight `#FFF3D6`. Never add a colour. The
32-colour cap still applies, and expression never changes eye shape family, eye
spacing, eye colour, brow baseline, mouth baseline or face geometry.

**Costume expression ladder.** The face grows with the bearing, not against it.

| Costume | Default expression | Tie to bearing |
| --- | --- | --- |
| T0 | `wary` | Guarded, chin aside |
| T1 | `neutral` | Settled, squared |
| T2 | `confident` | Commanding, chin up |
| T3 | Path signature, or `confident`/`joyful` for reveal | Authoritative, unhurried |

**State mapping.** Reactive states win over the costume default; action states use
the costume default with a state cue.

| State | Expression | Notes |
| --- | --- | --- |
| `hero` | Costume default | Signature allowed at T2/T3 |
| `idle` | Costume default | Signature may tint T2/T3; blink is future |
| `walk` | `neutral` | Keep subtle |
| `run` | `focused` | |
| `attack` | `focused` | Contact frame may switch to `strained` for exertion |
| `cast` | `focused` | Release frame may use the signature |
| `hurt` | `strained` | Overrides the costume default |
| `defeat` | `weary` | Closed eyes allowed |
| `emote` | `joyful`, `confident`, or signature | One expression held across the clip |
| `reveal` | `confident`, resolving to signature/`joyful` | Final frame at peak |

Hold one expression for the run of a state and change it only at a state
transition or a named keyframe (attack wind-up `focused` -> contact `strained` ->
recovery `focused`).

**Per-path signature presets.** A signature is a base expression plus a pixel
quirk, not an eighth expression. Use it for the T3 hero, the path's emote, and
where the path's identity calls for it.

| Path | Signature | Base | Pixel quirk | Used by |
| --- | --- | --- | --- | --- |
| STR / DEX Fighter | Resolute | `focused` | Inner brows down 1px, mouth set 4px, level stare | T3 hero, salute emote |
| STR / INT Paladin | Serene | `neutral` | Brows soft or raised 1px, level lids, gentle 4px mouth | T3 hero, blessing emote |
| STR / CHA Magus | Intense | `focused` | One inner brow down 1px, sharp narrow eyes | Cast, T3 hero, rune-flourish emote |
| DEX / STR Rogue | Sly | `confident` | One lid half-lowered, one mouth corner up 1px | T3 hero, taunt emote |
| DEX / INT Alchemist | Curious | `neutral` | One brow up 1px, eyes wide 1px, small open mouth | T3 hero, inspect emote |
| DEX / CHA Bard | Bright | `joyful` | Brows up, eyes smile-narrowed, open 4px smile | T3 hero, bow emote |
| INT / STR Warpriest | Grim | `focused` | Both brows low and pinched, eyes narrow, tight mouth | T3 hero, war-chant emote |
| INT / DEX Investigator | Analytical | `focused` | One brow up 1px, narrowed eyes, flat mouth | T3 hero, note-tap emote |
| INT / CHA Mesmerist | Unsettling | `confident` | Half-lowered lids, faint asymmetric smile, steady stare | T3 hero, beckon emote |
| CHA / STR Skald | Boisterous | `joyful` | Brows up, crinkled eyes, open grin | T3 hero, toast emote |
| CHA / DEX Swashbuckler | Arch | `confident` | One brow high, one lid low, one-corner smirk | T3 hero, flourish-bow emote |
| CHA / INT Oracle | Distant | `neutral` | Unfocused gaze, level lids, serene mouth | T3 hero, prophecy emote |

**Visor and helmet rules.** Expression is recorded for every frame, even when the
face is hidden.

- A closed visor renders no face and no expression on the helm; body language
  carries the beat.
- An eye slit, open visor, fringe, sideburn or exposed eye may carry eyelid and
  gaze expression. Do not invent brows or a mouth the helm hides.
- A closed-visor frame is still derived from the paired face-visible approved
  frame; the hidden expression matches that paired frame.
- A visor never becomes a way to swap a face or an emotion.

**Budget and readability.** Expression is 1-2 px of change, not a redrawn face.
Keep it legible at 64 px, avoid wide open mouths outside `joyful`, `strained` and
emote peaks, and never let a brow or mouth pixel cross into comedy.

### Static hero pose prompt template

```text
A chibi pixel-art {class_lower} caught in a hero pose, centred on a
flat grey field (#808080, no gradient or shadow). 128x128 native resolution,
PNG output, lossless; no JPEG or lossy compression.
2.5 heads tall, large expressive head, short compact limbs. Uniform 2px dark
outline on every form. Cel-shaded, 3-4 tone ramps, 32 colours maximum.
Frozen mid-action, no motion blur. Character must not use the field grey.
Head size and total height are constant across costumes; only body width, chest
depth and limb thickness may grow.
Exactly one character with two arms and two legs; no extra, merged or fused
limbs; both feet planted on one shared ground line at the path's fixed stance
height.

REFERENCE IMAGE (T1-T3 only, omit at T0): {reference_line}

CHARACTER: {category_sentence}
Appearance: {appearance}
Physique: {physique}
Bearing: {bearing}
Expression: {expression} - {expression_pixels}.
Kit: {gear}.
Silhouette: {silhouette}.
Effects: {effects}.

HERO POSE: {hero_pose}
- Exactly two hands: one holds the single held item, the other is free or
  supports that same item; never a second independently held prop.
- The pose names the lead arm, the off arm, and both legs with both feet planted.
- Hands may rest against the torso where the pose places them, but they never
  merge or overlap, and the held item reads clear in silhouette.
- The held item and face stay unobstructed; nothing crosses the chest unless the
  Silhouette line places the visible change where the arm cannot hide it.
- Headwear is only what CHARACTER and Silhouette name, worn in the state they
  name (down, open, absent); never add, raise or recolour it.
- Weapons scaled to the chibi body and fully separated from the body.

COLORS: {path_palette}.

VFX CAP: {vfx_cue}

VIEW: three-quarter perspective from slightly above, body turned about 45° toward camera-right, logical direction s. This view is fixed: the pose twists inside it but never re-rotates the torso or head past it, and the face stays toward camera.
```

**Why the template changed.** The old HERO POSE line said "Weapon and hands readable in silhouette" while many band entries place both hands at the chest or ribs, inside the torso outline. The model cannot satisfy both, so it invents a third hand or shoves an arm out. The new template fixes this class of failure in order:

- The anatomy line and the two hand/leg bullets stop extra, merged or invented limbs. A pose that names only one leg, or only "both hands at the ribs", is under-specified and the model fills the gap.
- The held-item and chest-crossing bullets stop occlusion and props clipping the torso.
- The headwear bullet stops category drift, such as "hooded thief" becoming a raised hood when the Silhouette line says "hood down".
- The fixed `VIEW` sentence stops a pose from stacking a second rotation on the three-quarter camera, which is what produces the broken-neck angle.
- "Hands may rest against the torso" deliberately overrides the old readable-in-silhouette demand, so guarded poses with hands at the chest stay legal.

### Hero pose bands per path

The canonical sprite is not a passive idle. It is a **hero pose**: a frozen action beat that shows the path at its most characteristic - mid-swing, mid-cast, mid-charge or mid-battle - and still reads as a clean silhouette at 64 px. Each path has a **pose band** of five hero poses split into two sets: a **guarded set** (`G1`, `G2`) and an **extended set** (`E1`, `E2`, `E3`). Every entry carries one **silhouette archetype** from the list below. For each costume, select one entry from the set its tier allows, apply the costume's `{bearing}`, and record the choice. Pose therefore varies across paths, across costumes of the same path, and across the entries within one tier; the person does not.

Hero poses may be dramatic, but they are always still frames: no motion blur, no smear, no speed lines baked into the sprite. The action is carried by torso line, limb arrangement, grip shape and head direction, not by painted motion. The pose fixes geometry; `{bearing}` supplies condition, posture, weight, weapon height and commitment. The pose never states weight or weapon height, and `{bearing}` never changes the limb arrangement.

Band rules:

- Every pose in a band must look cool as a freeze-frame and read at 64 px display size, staying inside the path's silhouette signature.
- **The archetype is the primary difference, not which hand is forward.** Seven archetypes cover the readable shapes at 2.5 heads:
  - `coil` - mass low and tight to the torso; elbows in, hands inside the body outline, shoulders rounded.
  - `column` - mass vertical and narrow; arms stacked on or near the body centreline, shoulders level.
  - `diagonal` - mass on a high-low diagonal; one arm high, one arm low or back, shoulders tilted.
  - `cross` - mass broken by an arm crossing the torso; hips and shoulders counter-rotated, head turned opposite.
  - `open` - mass spread wide; arms away from the torso at or above shoulder width, chest broad.
  - `reach` - mass on a long forward line; near arm extended away from the body, torso pitched, horizontal read.
  - `recoil` - mass withdrawn; torso leans away, elbows tucked or arms drawn behind the hips, chin tucked, narrow front read.
- A band uses five distinct archetypes, one per entry. If a path grows past five entries, an extra entry may repeat an archetype only when it differs in all of torso pitch, head direction and leg contact. T0 and T1 must use different archetypes, and T2 and T3 must use different archetypes. Never assign the same archetype to consecutive costumes.
- Within the guarded set, never pair two closed shapes. `coil`, `cross` and `column` all read as compact; pair one of them with `open`, `diagonal`, `reach` or `recoil`. The T0 to T1 change must alter the silhouette, not just which hand is forward.
- Each entry states five things: torso pitch and twist, lead-arm line, off-arm line, head direction, and leg contact. Leg contact means both legs and both feet, not just one knee; hand lines mean two distinct hands, not "hands close" as one mass. Stance height may not change from the path baseline; weight and weapon height remain with `{bearing}`.
- Every pose must be satisfiable by two hands; the kit decides what is held, the pose only decides the grip shape.
- The pose names no prop and no effect. Describe hand shape, torso line, arm line, head direction and contact only; the kit line supplies the object and the VFX line supplies the effect. A generic "vertical grip" or "vertical shaft" is a hand shape, not a prop name.
- A hand may cross the torso only where the costume's visible change is elsewhere (see the occlusion rule below).
- Stance height, head size and ground contact never change between poses; body mass is costume-owned and comes from `{physique}`. Only torso line, limb arrangement, grip shape, head direction and contact do.
- A hero pose can be mid-attack or mid-cast, but it never invents an effect, projectile or second character; the VFX line supplies the effect.
- T0 and T1 select from the guarded set; T2 and T3 select from the extended set. Never render an overhead or fully extended action at T0.
- Use a different entry where the band allows it: T0 and T1 should not share an entry, and T2 and T3 should not share an entry. This keeps adjacent costumes visibly distinct even when the kit change is modest.
- Record one entry per costume as `pose_variant` (e.g. `G2`) and its silhouette key as `pose_archetype` (e.g. `column`), not one per animation frame. Every animation state, including the calm `idle` loop, derives from the approved hero pose.
- Pose text never states physique, mass, height or weapon weight; `{physique}` and `{bearing}` own those. A pose may be reused at a later costume only with the physique step applied, never by redrawing the body.
- Two guarded and two extended entries are the minimum; the bands below carry five. Add more role-appropriate entries rather than repeating an archetype a path already uses.

Hand budget: one held item.

The character has two hands and one silhouette. Every pose must be satisfiable by
two hands, and the kit may list more items than that - so state which single item
is held and where everything else sits.

- Hold at most **one** prop, in one hand. The other hand is free, or supports that
  same prop.
- Anything else is worn, sheathed, slung, or strapped: blade at the hip,
  instrument on a shoulder strap, horn across the chest, wand at the belt, buckler
  on the off arm.
- Never state two independently held items. "Rapier in one hand and harp in the
  other" is fine only if the harp is a small hand instrument; a grand or legendary
  harp needs both hands and must be carried on the back or set down, with the
  rapier held.
- Where a prop is genuinely two-handed - a warhammer, a great staff, a legendary
  harp - both hands may share it, and the second weapon stays sheathed.
- The held item should read at 20 px of arm: a shield, a planted staff, a
  grounded hammer, or a small instrument. A gripped haft at full extension
  reads as a stick fused to a mitten.

Costume progression is carried by what the character *wears*, not by how many things
they can grip: garment weight (gambeson > chain > plate > gilded plate), trim and
edge colour (none > plain rim > gilt edge > filigree), shoulders (bare >
epaulets > pauldrons > layered pauldrons), cape or mantle (none > short cloak >
half cape > full mantle), accessories (sash, badge, pennant, crown), and the VFX
cue.

Combat and cast states may hold a weapon in action; the idle holds at most one.

Props are described by hand position, never by name. The pose says where the
hands are and what shape they hold, not what they hold - the kit line decides
that per costume. "Both hands stacked as though resting on the top of a vertical
shaft" works for a light mace at T0 and a relic warhammer at T3; "warhammer held
head-down" only works for one of them.

Occlusion rule: a weapon or hand may cross the torso only when that costume's visible change is carried somewhere it cannot hide - shoulders, trim, belt, or silhouette. At 2.5 heads the torso is the largest surface, so a raised palm over the chest erases the armour progression the costume exists to show. Where a pose risks this, keep the hands at waist height or below and let the accessory hang clear of the body.

| Path | Entry | Commitment | Silhouette | Beat | Geometry |
| --- | --- | --- | --- | --- | --- |
| STR / DEX Fighter | G1 | Guarded | `coil` | Low bash | Torso low and turned, shoulders rounded forward, lead hand cocked back at the hip, off hand forward at chest height, chin down, front foot planted with the front knee bent, rear heel planted. |
| STR / DEX Fighter | G2 | Guarded | `recoil` | Forward brace | Torso leans back, shoulders hunched, both forearms pulled close in front of the belt with one hand over the other, chin tucked, knees soft, both feet even and planted. |
| STR / DEX Fighter | E1 | Extended | `diagonal` | Overhead cut | Torso bladed and pitched forward, lead arm high above the far shoulder, off arm low and forward, shoulders tilted, head following the lead hand, rear leg extended with the rear foot planted, front foot planted. |
| STR / DEX Fighter | E2 | Extended | `open` | Command plant | Torso square and tall, lead hand high on a vertical line at shoulder height, off arm out and low, chest open, chin up, feet wide with both feet planted. |
| STR / DEX Fighter | E3 | Extended | `cross` | Recover sweep | Torso wrung to camera-left, lead arm swept across the waist, off arm trailing behind the shoulder, head turned over the off shoulder, lead knee bent with the lead foot planted, rear foot planted. |
| STR / INT Paladin | G1 | Guarded | `column` | Guard brace | Torso upright and square, off forearm stacked vertically in front of the chest, lead hand low at the hip, shoulders level, chin slightly down, both feet even and planted. |
| STR / INT Paladin | G2 | Guarded | `coil` | Low plant brace | Torso bowed, shoulders rounded, both hands stacked low in front of the belt one over the other, head down, knees soft, both feet even and planted. |
| STR / INT Paladin | E1 | Extended | `diagonal` | Overhead strike | Torso pitched forward, lead arm raised high above the head, off arm out at shoulder height, shoulders tilted, head up, rear leg extended with the rear foot planted, front foot planted. |
| STR / INT Paladin | E2 | Extended | `open` | Oath lift | Torso tall, chest open, both arms raised out and up at shoulder width with both palms open, chin up, feet wide and planted. |
| STR / INT Paladin | E3 | Extended | `reach` | Aura stance | Torso pitched forward, lead arm reaching straight forward at waist height, off arm trailing back at the hip, head level, rear leg extended with the rear foot planted, front foot planted. |
| STR / CHA Magus | G1 | Guarded | `coil` | Low guard | Torso turned and slightly hunched, lead hand forward at waist height, off hand tight to the chest, shoulders rounded, head level, knees soft, both feet planted. |
| STR / CHA Magus | G2 | Guarded | `open` | Wide guard | Torso squared and pitched slightly forward, lead arm out and low to camera-right, off hand open and forward at shoulder height, head turned toward the off hand, feet wide and planted, rear knee bent. |
| STR / CHA Magus | E1 | Extended | `reach` | Mid thrust | Torso bladed and pitched forward, lead arm straight forward at chest height, off hand open beside the ribs, head level, rear leg extended with the rear foot planted, front foot planted. |
| STR / CHA Magus | E2 | Extended | `diagonal` | Rune-lift cast | Torso arched back, off arm raised high beside the head with an open palm, lead hand drawn back low, chin up, front heel lifted with the ball of the front foot planted, rear foot planted. |
| STR / CHA Magus | E3 | Extended | `cross` | Spellstrike follow-through | Torso wrung, lead arm swept across the chest and down, off arm flung back behind the shoulder, head over the off shoulder, lead knee bent with the lead foot planted, rear foot planted. |
| DEX / STR Rogue | G1 | Guarded | `coil` | Crouch-step | Crouched at the path's fixed depth, torso rounded forward, near arm reversed across the belly with the near hand at the far hip, far hand low behind the hip, head forward and low, knees deeply bent, both feet planted. |
| DEX / STR Rogue | G2 | Guarded | `cross` | Low read | Crouched at the path's fixed depth, torso bladed, near forearm crossed low over the belly with the near hand open at the far hip, far hand drawn back at the belt, head level facing forward, both knees bent, both feet planted. |
| DEX / STR Rogue | E1 | Extended | `reach` | Mid lunge | Torso low and long, near arm straight forward at hip height, far hand back at the hip, head level, rear leg extended with the rear foot planted, lead foot planted. |
| DEX / STR Rogue | E2 | Extended | `diagonal` | Vault-step | Torso pitched forward, near arm high and forward, far arm swept low behind, head forward, lead knee bent with the lead foot forward and planted, rear toe planted. |
| DEX / STR Rogue | E3 | Extended | `open` | Shadow pivot | Torso rotated open, near arm flung wide and low, far arm wide and back, chest turned to camera, head over the far shoulder, ball of the lead foot planted, rear foot planted. |
| DEX / INT Alchemist | G1 | Guarded | `coil` | Low guard | Torso hunched, one shoulder forward, near hand at the belt, off hand low beside the near hand, head down over the hands, knees soft, both feet planted. |
| DEX / INT Alchemist | G2 | Guarded | `cross` | Crouched read | Crouched at the path's fixed depth, torso wrung, off hand at the belt, near hand cocked beside the ear, head tilted away from the near hand, rear knee bent, both feet planted. |
| DEX / INT Alchemist | E1 | Extended | `diagonal` | Overhand throw | Torso twisted back, throwing arm cocked high behind the head, off hand at the belt, chin up, rear heel planted, front foot planted. |
| DEX / INT Alchemist | E2 | Extended | `reach` | Reagent-cast | Torso pitched forward, both arms swept forward at shoulder height with the near palm open high and the off hand low, head level, rear leg extended with the rear foot planted, front foot planted. |
| DEX / INT Alchemist | E3 | Extended | `open` | Follow-through spin | Torso rotated open, throwing arm swept down and wide, off arm flung out and back, chest open, head over the lead shoulder, feet wide and planted. |
| DEX / CHA Bard | G1 | Guarded | `coil` | Low guard | Hips cocked, torso turned, shoulders in, near hand low at the side, off hand at the far shoulder, head tilted, knees soft, both feet planted. |
| DEX / CHA Bard | G2 | Guarded | `cross` | Close guard | Torso wrung, lead hand drawn across to the chest, off hand at the opposite shoulder, elbows in, head turned toward the near shoulder, rear knee bent, both feet planted. |
| DEX / CHA Bard | E1 | Extended | `reach` | Mid strum | Torso pitched forward, near arm held forward at waist height with fingers open, off arm swept back, head level, rear leg extended with the rear foot planted, front foot planted. |
| DEX / CHA Bard | E2 | Extended | `open` | Chord-fling | Chest lifted, both arms flung out and up at shoulder width with both palms open, head back, feet wide and planted. |
| DEX / CHA Bard | E3 | Extended | `diagonal` | Stage sweep | Torso turned, near arm swept high across at shoulder height, off arm trailing low behind, head following the near hand, lead knee bent with the lead foot planted, rear foot planted. |
| INT / STR Warpriest | G1 | Guarded | `column` | Stacked low grip | Torso upright, both fists stacked on a vertical line in front of one hip with one fist over the other, near shoulder dropped, head level, both feet even and planted. |
| INT / STR Warpriest | G2 | Guarded | `recoil` | Heavy brace | Torso leans back, shoulders hunched, both hands low and drawn behind the hip line, elbows bent, chin tucked, knees soft, both feet planted. |
| INT / STR Warpriest | E1 | Extended | `diagonal` | Overhead slam | Torso coiled back, both arms raised overhead and to one side with the fists stacked one over the other, shoulders tilted, chin up, rear heel planted, front foot planted. |
| INT / STR Warpriest | E2 | Extended | `open` | Ground-shout | Chest lifted, both arms driven down and out wide with both palms open, head back, feet planted wide. |
| INT / STR Warpriest | E3 | Extended | `cross` | Blessing sweep | Torso wrung, near arm swept across the chest at shoulder height, off arm pressed to the opposite shoulder, head turned over the off shoulder, lead knee bent with the lead foot planted, rear foot planted. |
| INT / DEX Investigator | G1 | Guarded | `coil` | Low guard | Torso bladed, near shoulder forward, near hand close at the hip, off hand at the belt, head level, knees soft, both feet planted. |
| INT / DEX Investigator | G2 | Guarded | `column` | Read-stance | Torso upright, both hands drawn together at the chest with one hand over the other, elbows in, head tilted, both feet even and planted. |
| INT / DEX Investigator | E1 | Extended | `reach` | Mid thrust | Torso low and linear, near arm straight forward at shoulder height, off hand back at the hip, head level, rear leg extended with the rear foot planted, front foot planted. |
| INT / DEX Investigator | E2 | Extended | `cross` | Lunge-recover | Torso low and wrung, near arm swept down across the body, off arm flung back, head over the off shoulder, rear leg straight with the rear foot planted, lead foot planted. |
| INT / DEX Investigator | E3 | Extended | `open` | Signal-point | Chest lifted, near arm raised high and forward, off arm open and low behind, chin up, feet wide and planted. |
| INT / CHA Mesmerist | G1 | Guarded | `coil` | Low guard | Torso still, shoulders in, near palm open at the chest, off hand closed low beneath it, elbows in, head lowered, knees soft, both feet planted. |
| INT / CHA Mesmerist | G2 | Guarded | `cross` | Veil-close | Torso wrung, near hand drawn up beside the far shoulder, off palm open beside the near shoulder, head turned away from the near hand, rear knee bent, both feet planted. |
| INT / CHA Mesmerist | E1 | Extended | `reach` | Mid ward | Torso pitched forward, near hand thrust forward at chest height, off hand open beside the head, head level, rear leg extended with the rear foot planted, front foot planted. |
| INT / CHA Mesmerist | E2 | Extended | `open` | Gaze-fan | Chest lifted, both arms raised out and up beside the head with fingers spread, chin up, feet wide and planted. |
| INT / CHA Mesmerist | E3 | Extended | `diagonal` | Mirror-turn | Torso arched and wrung, near arm swept high across and out, off hand open low, head over the lead shoulder, lead knee bent with the lead foot planted, rear foot planted. |
| CHA / STR Skald | G1 | Guarded | `coil` | Low chant guard | Shoulders in, near hand at the chest, off hand at the belt, elbows in, one hip cocked, chin down, knees soft, both feet planted. |
| CHA / STR Skald | G2 | Guarded | `column` | Low two-hand brace | Torso square, both hands stacked at one hip with one hand over the other, near shoulder dropped, head level, both feet even and planted. |
| CHA / STR Skald | E1 | Extended | `diagonal` | Mid swing | Torso twisted, near arm swept high across at shoulder height, off hand at the chest, head following the near hand, lead knee bent with the lead foot planted, rear foot planted. |
| CHA / STR Skald | E2 | Extended | `open` | War-chant | Chest thrown forward, both arms flung out and up with both palms open, head back, feet planted wide. |
| CHA / STR Skald | E3 | Extended | `reach` | Follow-through | Torso pitched forward and rotated, near arm swept down and forward, off arm trailing back, head level, rear leg extended with the rear foot planted, front foot planted. |
| CHA / DEX Swashbuckler | G1 | Guarded | `coil` | Low guard | Hips turned, near arm low across the belly, off arm close at the waist, near shoulder forward, head level, lead foot planted, rear toe planted. |
| CHA / DEX Swashbuckler | G2 | Guarded | `column` | Poised guard | Torso upright and square, both hands drawn to one hip with one hand over the other, chin up, both feet even and planted. |
| CHA / DEX Swashbuckler | E1 | Extended | `reach` | Mid lunge | Torso pitched forward, near arm straight forward at shoulder height, off arm thrown up and back, head level, rear leg straight with the rear foot planted, lead foot planted. |
| CHA / DEX Swashbuckler | E2 | Extended | `diagonal` | Flourish | Torso arched, near arm swept high and across, off arm out and low, head back, lead foot forward and planted, rear foot planted. |
| CHA / DEX Swashbuckler | E3 | Extended | `open` | Riposte spin | Torso wrung open, near arm flung wide and down, off arm swept wide behind, head over the lead shoulder, ball of the lead foot planted, rear foot planted. |
| CHA / INT Oracle | G1 | Guarded | `column` | Stacked vertical grip | Torso upright, both hands stacked on a vertical line in front of the chest with one hand over the other, chin down, both feet even and planted. |
| CHA / INT Oracle | G2 | Guarded | `coil` | Veil-close | Torso bowed, both hands drawn low in front with palms up, head down, knees soft, both feet planted. |
| CHA / INT Oracle | E1 | Extended | `reach` | Mid sweep | Torso arched, near arm swept forward at chest height, off hand open and low, head level, rear leg extended with the rear foot planted, front foot planted. |
| CHA / INT Oracle | E2 | Extended | `open` | Prophecy lift | Chest lifted, both arms raised and open above the shoulders with both palms open, head back, feet wide and planted. |
| CHA / INT Oracle | E3 | Extended | `diagonal` | Star-cast | Torso arched and wrung, near arm swept high across, off hand open low, head over the lead shoulder, lead knee bent with the lead foot planted, rear foot planted. |

**Pose contrast test.** Flat-fill the five entries of a path in black at 64 px, remove face and colour, and lay them in a row. Compare the entries at one costume tier, so physique growth does not mask a repeated archetype. Any two that cannot be told apart at a glance fail, even when the prose differs. Then do the same for the four costumes actually selected: each adjacent pair must change archetype, or at minimum change torso line and head direction together. If T0 and T1 resolve to one shape, the guarded set is too narrow; add an entry instead of rewording the old one.

### Animation prompt template

```text
A single 2D fantasy game character sprite frame showing a {class_lower},
performing the {state} animation, frame {i} of {frame_count}:
{frame_pose}. One character only, centered on a flat neutral grey field
(#808080, uniform, no gradient). 128x128 canvas, native resolution, no
upscaling, PNG output, lossless. Modern pixel-art chibi, 2.5 heads tall, uniform
2px dark outline, cel-shaded 3-4 tone ramps, no gradients, no dithering.
Character must not use the field grey.

Expression: {expression} - {expression_pixels}.

VFX CAP: {vfx_cue}. Use the attached image as the base character and keep its
body mass, head shape, face structure, eye colour and spacing, hair, palette and
proportions exactly; animate only the pose and expression. {motion_cue}.

Draw the character full-body, feet on the ground line at a constant torso
height, exactly two arms and two legs with two distinct hands, no extra or
merged limbs, weapon fully separated from the body, chibi proportions, uniform 2px
dark outline, no anti-aliasing, no blur. Character must not use the field grey.

Single character only - no grid, no multiple frames, no duplicates.
```

To build an animation, generate one frame per prompt with a fixed seed and the approved costume idle as the image reference, then composite the frames into the sheet. Keep leg alternation explicit (left leg leads the first half, right leg leads the second). For a walk, keep at least one foot planted in every frame, use a wide stride, and hold the torso at a constant height with no flight phase; a run may include an airborne pair of frames. Never describe a walk as a run. Hold the state's expression across every frame and change it only at a named keyframe.

### VFX cue per costume

Every prompt carries a concrete `{vfx_cue}`. The generator does not infer intensity from
the costume number, so the cue must cap the render, not restate the concept. The
costume's Effects cell names the shape; this table only limits its size and count.

| Costume | Intensity | `{vfx_cue}` |
| --- | --- | --- |
| T0 | None | No glow beyond palette speculars |
| T1 | Local | One small coloured accent on the gear (weapon, shield rim, lens, or harness) plus at most one readable class effect; keep it behind the silhouette |
| T2 | Strong | One dominant effect no larger than the head, plus at most one thin accent (censer, trail, or spark group). Must not cover face or weapon |
| T3 | Full | One dominant effect up to one body-width overall, extending no more than one head-width beyond the silhouette, plus at most three secondary accents (ground ring, spark group, plume, or trail). Never cover face or weapon |

Count accents as groups, not individual particles: an orbiting ring of six runes is
one accent, and four sparks are one spark group. The `{effects}` cell names the
shape; this table only caps size and count.

VFX never hides the face, weapon, or path silhouette, and never exceeds the 21-colour path budget: each path has 1-2 VFX colours in its hex table.

### Placeholders

Path keys and stat names are internal codes. `dex-cha`, `str-dex` and the words
"Strength", "Dexterity", "Intelligence" and "Charisma" mean nothing to an image
model, and a stat pair is not a visual concept. Translate every path into a class
word and a visual sentence before it reaches the prompt; keep the raw key only in
the manifest and file paths.

Identity, taken from the path's section heading and costume row:

- `{class_lower}`: the class inspiration in lowercase, without its article, e.g. `fighter`, `oracle`. The image model has no concept of a "path" or a stat pair; the class word is what carries meaning.
- `{costume}`: `T0`-`T3`, the costume. The rank is metadata. Manifest, filenames and review only; never render it into the prompt.
- `{rank_title}`: the rank title carried by the costume, e.g. `Squire`. Manifest only. A title becomes prompt text only where it is a visual role word, folded into `{category_sentence}`.
- `{category_sentence}`: the path's identity, build and posture as a sentence the model can visualise. It must not name a weapon the T0 kit does not contain; at T0 the character holds what the first row lists, not the path's signature weapon, e.g. `A broad-shouldered fighter built for the front line, grounded and defensive, with a sword and a shield.` Take the per-path wording from that path's section. Never state armour weight here; it belongs to the kit line and changes by costume.
- `{appearance}`: the face, hair hue and 3-tone ramp, gender presentation, skin and the current costume's hair form, written as plain descriptive English: `a woman with gold wavy hair parted to one side, warm tan skin`. Set the face, hue, gender and skin once at T0 and copy those values unchanged into every costume; the hair-form clause may change by costume inside the path's hair-form band. A prompt without this line leaves the model to invent a face on every call. The appearance line always records the full face and hair values, even when a closed visor hides them, because the closed frame is derived from a face-visible approved frame.
- `{physique}`: the costume's ladder clause from the physique table, used verbatim. It owns body width, chest depth and limb thickness only; it never changes total height, head size, stance height or ground contact. It is not random: T0 is the baseline, and T1-T3 step once each.
- `{bearing}`: condition, posture and readiness for the costume, from the
  costume Posture and Condition cells (mend patches and guarded stance at T0,
  immaculate and commanding at T3). It owns weight, weapon height and
  commitment; it does not own facial expression. One clause, not three lines.
- `{expression}`: the expression key for the costume and state, one of the seven
  expressions or a path signature name from the "Facial expression and emotion"
  section. Manifest and review use the key; the prompt renders the pixel clause.
- `{expression_pixels}`: the matching brow/eye/mouth clause from the expression
  vocabulary table, plus the signature quirk when one is used.
- `{silhouette}`: the costume table's Silhouette cell, verbatim. This is the gear
  and armour shape that grows: shoulder line, pauldrons, cloak, mantle, banner, or
  for magic paths the spell.
- `{effects}`: the costume table's Effects cell, verbatim. This names the shape of
  the VFX. Size and count are capped by `{vfx_cue}`; colour depth comes from the
  path's VFX ramp.
- `{gear}`: the costume row's gear/weapon progression text, verbatim. This is the only place the weapon is stated.
- `{path_key}`: the lowercase hyphenated stat pair, e.g. `str-dex`. Manifest and repo paths only; never render it into the prompt (see below).
- `{motion_cue}`: the path's motion cue, animation states only, e.g. `overhead cut`.

Render and layout:

- `{reference_line}`: describe the **image actually attached**, never the workflow
  behind it. The model cannot see costume numbers, approval status or file paths.

  T0, no image attached: omit the `REFERENCE IMAGE` block entirely. Do not
  write a line saying there is no reference; an image model treats it as noise.
  The T0 prompt starts at `CHARACTER:`.

  Costumes T1-T3, previous costume attached:
  `Use the attached image as the base character. Keep its head shape, face
  structure, eye colour and spacing, skin, palette, pixel scale, total height and
  stance exactly; keep the hair hue and 3-tone ramp exactly but allow the style to
  change inside the path's hair-form band. Grow the physique one step and change
  only the costume, pose and expression; keep the same weapon family and
  character identity.`

  Wrong: `Match the approved costume T2 sprite` - "approved" and "costume T2" mean
  nothing to an image model and it cannot open a file.
  Right: `Use the attached image as the base character` - a statement about the
  picture in front of it.

  The attachment is the only thing that carries the ladder. The words describe
  what to change; the picture carries who the person is. Attach the approved PNG
  unmodified: resizing or lossy re-encoding it before it becomes a reference
  breaks the identity chain.
- `{frame_size}`: always `128x128` PNG, lossless, for this style. No upscale variant; the chibi art is native at this size.
- `{view}`: always three-quarter perspective for the canonical hero pose (camera slightly above, body turned about 45° toward camera-right, logical direction `s`). Other directions (`side view facing right`, etc.) are derived later and are not part of this document.
- `{hero_pose}`: the selected entry from the path's hero pose band, used verbatim. It must come from the guarded set for T0/T1 and the extended set for T2/T3; record `pose_variant`, its `pose_archetype` and the rendered text in the manifest.
- `{frame_pose}`: one explicit pose for an animation frame, e.g. `contact pose, left leg extended forward, right leg behind on the toe, arms swinging opposite the legs`.
- `{vfx_cue}`: the costume row from the VFX cue table above, used verbatim. This
  is an intensity cap, not a second effect description: it limits size and count
  while `{effects}` names the shape.
- `{path_palette}`: the path's rows from the hex palettes table, e.g. cloth / accent / metal / vfx ramps. Copy the hex verbatim; do not paraphrase the colour names from sections 4-15.
- `{state}`: one of `hero`, `idle`, `walk`, `run`, `attack`, `cast`, `hurt`, `defeat`, `emote`, `reveal`.
- `{i}` and `{frame_count}`: frame index and total for state animations.

---

## 3. Stat meanings and path categories

### Stat meanings

| Stat             | Code | Meaning                                                                                                |
| ---------------- | ---- | ------------------------------------------------------------------------------------------------------ |
| **Strength**     | STR  | Physical power, melee force, carrying capacity, health, stamina, and endurance.                        |
| **Dexterity**    | DEX  | Agility, reflexes, coordination, and precision.                                                        |
| **Intelligence** | INT  | Reasoning, memory, learned and religious knowledge, magic potency, willpower, perception, and insight. |
| **Charisma**     | CHA  | Force of personality, persuasiveness, leadership, presence, personal style, and innate magic potential. |

The meanings follow the Pathfinder archetypes with two merges: Constitution's health, stamina, and endurance fold into Strength, and Wisdom's willpower, perception, insight, and religious devotion fold into Intelligence. Strength covers physical force; Dexterity covers agility and precision; Intelligence covers reasoning, learned and religious knowledge, magic potency, and insight; Charisma covers presence, persuasion, personal style, and innate magic potential. These meanings guide path identity and avatar appearance; they do not add magic, combat, or scoring mechanics to the app. Visual accents and crests are defined in [Avatar and Visual Progression](../AVATAR_ART.md).

### Path categories

| Path      | Class inspiration | Role               | Range         | Power source         | Armor  | Signature weapon       | Party role           | Mobility         |
| --------- | ----------------- | ------------------ | ------------- | -------------------- | ------ | ---------------------- | -------------------- | ---------------- |
| STR / DEX | Fighter           | Frontline          | Melee         | Martial              | Heavy  | Longsword + shield     | Tank / striker       | Grounded         |
| STR / INT | Paladin           | Divine tank        | Melee         | Divine               | Heavy  | Sacred blade + aura    | Tank / support       | Grounded         |
| STR / CHA | Magus             | Hybrid striker     | Melee / close | Arcane               | Medium | Spellblade + spellbook | Striker / controller | Grounded         |
| DEX / STR | Rogue             | Stealth striker    | Melee         | Martial              | Light  | Daggers + tools        | Striker / skill      | Agile            |
| DEX / INT | Alchemist         | Ranged controller  | Ranged        | Alchemical           | Light  | Bombs + crossbow       | Controller / striker | Agile            |
| DEX / CHA | Bard              | Arcane support     | Mixed         | Arcane               | Light  | Instrument + rapier    | Support / controller | Agile            |
| INT / STR | Warpriest         | Divine bruiser     | Melee         | Divine               | Heavy  | Hammer + blessings     | Striker / support    | Grounded         |
| INT / DEX | Investigator      | Precision striker  | Mixed         | Mundane / alchemical | Light  | Rapier + crossbow      | Striker / skill      | Agile            |
| INT / CHA | Mesmerist         | Psychic controller | Ranged        | Psychic              | Light  | Wand + gaze            | Controller / support | Agile            |
| CHA / STR | Skald             | Melee support      | Melee         | Primal / arcane      | Medium | Axe + horn             | Support / striker    | Grounded         |
| CHA / DEX | Swashbuckler      | Mobile duelist     | Melee         | Martial              | Light  | Rapier + buckler       | Striker / skirmisher | Agile            |
| CHA / INT | Oracle            | Divine caster      | Ranged        | Divine               | Light  | Staff + orb            | Caster / support     | Grounded / float |

---

## 4. STR / DEX — Fighter

**Path identity:** Fighter-inspired weapon master; heavy melee, armor, and shield discipline. Primary Strength, secondary Dexterity.

**Category:** Frontline melee · martial · heavy armor · longsword + shield · tank/striker · grounded.

**Prompt cues:** Broad armored silhouette; shield forward; orange and gold unit colours; banner flutter from T2; no magic.

**Motion cue:** Shield-forward guard; overhead cut; banner-plant command.

**Category sentence ({category_sentence}):** A broad-shouldered, square-jawed fighter built for the front line, grounded and defensive with a sword and a shield.

**T0 appositive:** a raw recruit still learning the sword - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Squire | Padded gambeson; wooden training sword; buckler. | Loose tabard over gambeson, no shoulder mass | Hunched, hands close | Patches at both elbows, mud at the boots | None |
| T1 | Swordarm | Half-plate over chain; masterwork longsword; heater shield. | Half-plate broadens the shoulder line; heater shield adds a tall mass at one side | Squared, feet apart | Chain dull under the plate, one strap replaced | A 2-3 px steel edge along the blade |
| T2 | Battle Captain | Full plate with gilt trim and layered pauldrons; enchanted longsword; heraldic shield. | Layered pauldrons plus a short cloak and a banner pole behind the shoulder | Commanding, chin up, blade lowered and ready | Immaculate plate, gilt trim bright, mantle clean | Warm dust at the boots, aura edge on the pauldron |
| T3 | Grand Marshal | Plate with gold filigree; relic longsword; bulwark shield with gold rim and crest. | Layered pauldrons, full cape flaring past the hips, banner pole planted at the side | Authoritative, mid-action, blade raised across the body | Flawless plate, filigree bright, no dust anywhere | Dust plume, steel sparks, crest glow, banner flutter |

---

## 5. STR / INT — Paladin

**Path identity:** Paladin-inspired divine champion; heavy melee, oath magic, and party support. Primary Strength, secondary Intelligence.

**Category:** Divine tank · melee · divine · heavy armor · sacred blade + aura · tank/support · grounded.

**Prompt cues:** Upright shield stance; halo and aura; gold and white divine glow; cape at elite costumes; calm, resolute posture.

**Motion cue:** Shield planted; smite slam; aura-pulse oath.

**Category sentence ({category_sentence}):** An upright, unwavering holy warrior, calm and resolute, carrying a long blade and a tall shield bearing a sun emblem.

**T0 appositive:** an oath-sworn novice guarding a shrine - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Oathsworn | Tabard; longsword; wooden shield. | Loose tabard, tall shield planted | Head bowed, hands low | Tabard worn at the hem, shield rim chipped | None |
| T1 | Smitebearer | Half-plate; smite blade; sacred shield with silver rim. | Half-plate widens the shoulders; silver-rimmed shield catches light | Upright and square | Plate clean, silver rim unblemished | Gold-white edge on the shield rim |
| T2 | Paladin Commander | Gilded plate with mantle; relic blade; heraldic shield. | Gilded pauldrons plus a dark mantle falling square | Commanding, feet set, blade point-down | Immaculate, gilt catching light | Partial halo arc, radiant ring at the feet |
| T3 | Radiant Saint | Radiant plate with white-and-gold regalia; saint's blade; sun shield. | Full mantle flaring past the hips, halo wider than the head | Authoritative, mid-oath, blade lifted | Flawless white-gold regalia | Full halo, radiant ring, gold-white glow on the armour |

---

## 6. STR / CHA — Magus

**Path identity:** Magus-inspired spellblade; melee weapon plus arcane spellstrike. Primary Strength, secondary Charisma.

**Category:** Hybrid striker · melee/close · arcane · medium armor · spellblade + spellbook · striker/controller · grounded.

**Prompt cues:** Sword-forward with an arcane focus; rune glow; blue and orange mix; arcane sigils orbit the blade.

**Motion cue:** Blade raised; spellstrike slash; rune-circle cast.

**Category sentence ({category_sentence}):** A spellblade poised between steel and sorcery, an arcane focus close by.

**T0 appositive:** an apprentice spellblade with a training blade and a worn spellbook - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Spellblade Initiate | Scholar robes; training blade; spellbook. | Robe, no shoulder shape, spellbook at the hip | Guarded, blade low | Robe patched at one cuff, ink on the sleeve | None |
| T1 | Spellstrike Magus | Mithral shirt over coat; spellstrike blade; bonded focus. | Mithral shirt and small pauldrons, focus orbiting at the shoulder | Poised, both feet even, off-hand close to the chest | Mithral clean, seams bright and evenly set | A short rune trail on the blade |
| T2 | Archmagus | Mithral half-plate with rune-etched pauldrons; bonded sword; greater focus. | Rune-etched pauldrons, arcane mantle, wider focus orb | Commanding, blade forward | Immaculate, runes glowing steadily | Rune ring around the blade, arc to the ground |
| T3 | Sword Sage | Archmage regalia over half-plate; relic spellblade; orbiting runes. | Full regalia, halo of sigils, cluster of orbiting runes | Authoritative, mid-cast | Flawless regalia | Full sigil halo, 6-8 runes, arcane trail |

---

## 7. DEX / STR — Rogue

**Path identity:** Rogue-inspired infiltrator; finesse melee, stealth, and dirty tricks. Primary Dexterity, secondary Strength.

**Category:** Stealth striker · melee · martial · light armor · daggers + tools · striker/skill · agile.

**Prompt cues:** Crouched light silhouette; twin daggers or dagger and short sword; teal and dark palette; smoke at the feet at higher costumes.

**Motion cue:** Crouched guard; dagger flurry; smoke-step vanish.

**Category sentence ({category_sentence}):** A small, wiry hooded thief, crouched and compact, a blade held close and reversed.

**T0 appositive:** a street cutpurse working crowded markets - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Cutpurse | Rags; dagger; hidden pouch. | Rags, hood down, narrow outline | Cowering, hands close | Rags torn at the knee and elbow | None |
| T1 | Guild Knife | Studded leather; masterwork dagger; parrying blade. | Studded leather with guild trim, short cloak breaking the outline | Crouched but coiled, head level | Leather supple and cared for, studs even | Teal edge on one dagger, smoke wisp at the feet |
| T2 | Guildmaster | Layered shadowed leather with mithral accents; assassin blade; poison kit. | Layered cloak over mithral accents, hood crest | Poised to move, low stance | Immaculate shadow leather, mithral glinting | Smoke ring at the boots |
| T3 | Nightveil | Mithral-weave shadow leather with cloak; relic daggers; shadow bombs. | Full shadow cloak flaring wide, veil, crown silhouette | Blurred into motion, mid-step | Flawless | Shadow streak, smoke plume, teal glint |

---

## 8. DEX / INT — Alchemist

**Path identity:** Alchemist-inspired ranged chemist; bombs, mutagens, and precision crossbows. Primary Dexterity, secondary Intelligence.

**Category:** Ranged controller · ranged · alchemical · light armor · bombs + crossbow · controller/striker · agile.

**Prompt cues:** Harness silhouette; throwing arm cocked; teal and amber palette; bomb arc and fumes; goggles reflect light.

**Motion cue:** Vial-ready stance; bomb throw; mutagen surge.

**Category sentence ({category_sentence}):** A bomb-thrower with a reagent pouch at the belt and a crossbow slung low.

**T0 appositive:** a tinkering alchemist with a belt pouch of unstable flasks - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Tinkerer | Alchemist's kit with bombs; sling; light crossbow. | Plain coat, no straps, reagent pouch at the belt | Hunched over the kit | Coat singed at one cuff, apron stained | None |
| T1 | Mutagenist | Reinforced coat with harness straps; mutagen rig; repeating crossbow. | Harness straps and apron widen the outline, goggles pushed up on the forehead, crossbow held across the body | Upright, one hand cocked | Harness clean, vials full | Amber edge on the harness |
| T2 | Alchemist Prime | Master rig with brass fittings and elixir harness; elemental bombs; arcane crossbow. | Full rig with brass fittings, elixir harness across the chest | Commanding, vial raised | Immaculate, brass polished | Amber plume, spark at the vial |
| T3 | Philosopher's Hand | Gilded alchemist rig; philosopher's stone; panacea kit. | Gilded long coat flaring past the hips, gauntlet, crown, flask cluster at the hip | Authoritative, mid-throw | Flawless gilt | Amber burst, sparks, vial arc trail |

---

## 9. DEX / CHA — Bard

**Path identity:** Bard-inspired arcane support; songs, illusions, and mobile ranged combat. Primary Dexterity, secondary Charisma.

**Category:** Arcane support · mixed · arcane · light armor · instrument + rapier · support/controller · agile.

**Prompt cues:** Instrument in one hand, rapier ready; teal and gold performance colors; note-shaped glow; stage-light sparkle.

**Motion cue:** Instrument-ready; rapier feint; chord-blast cast.

**Category sentence ({category_sentence}):** A nimble arcane support caster carrying a hand instrument.

**T0 appositive:** a street minstrel, not yet a performer - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Minstrel | Leather jerkin; lute; dagger. | Loose jerkin, empty outline, lute on a shoulder strap | Shy, weight back, instrument low | Jerkin patched at both elbows | None |
| T1 | Blade Bard | Studded leather; lute; rapier. | Studded leather and a stage cloak, note sigil at the shoulder | Settled, open stance | Clean, stage cloth even | Two notes drifting from the instrument |
| T2 | Maestro | Mithral shirt with gold trim; grand lute; enchanted rapier. | Gold-trimmed mithral, star cloak, baton at the belt | Commanding, mid-phrase | Immaculate, gold trim catching light | Star sparkle, note trail |
| T3 | Star Orator | Regalia with star mantle; legendary lute; relic rapier. | Full star mantle flaring past the hips, crown, radiant arc | Authoritative, mid-performance | Flawless | Note cluster, starburst, glow on the shoulder |

---

## 10. INT / STR — Warpriest

**Path identity:** Warpriest-inspired divine bruiser; heavy melee reinforced by blessings and buffs. Primary Intelligence, secondary Strength.

**Category:** Divine bruiser · melee · divine · heavy armor · hammer + blessings · striker/support · grounded.

**Prompt cues:** Heavy hammer stance; prayer beads; blue and gold divine light; blessing ring; armor reads heavier than a Paladin.

**Motion cue:** Hammer-rest guard; hammer slam; blessing-ring chant.

**Category sentence ({category_sentence}):** A heavy-set divine bruiser, both hands on a warhammer, prayer beads wound around one wrist.

**T0 appositive:** a scarred acolyte with a light warhammer and a prayer book - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Acolyte | Robe; light warhammer; prayer book; prayer beads. | Loose robe, no shoulder mass, one wide war sash across the chest | Hunched, heavy, hands close | Mend at the sleeve, mud at the boots, dull cloth | None |
| T1 | Blessed Hammer | Chainmail; warhammer; blessed gauntlets; prayer beads. | Chain and blessed gauntlets, censer hanging at the belt | Squared, feet apart, weight settled | Chain dull but even, gauntlets cared for | Blue-gold edge on the hammer head |
| T2 | High Warpriest | Gilded plate with tabard; relic warhammer; prayer beads. | Gilded plate, knee-length tabard, short banner staff planted at the side, cloth to shoulder height | Commanding, chin up, hammer grounded | Immaculate, gilt bright | One ground ring at the feet, censer wisp, no halo |
| T3 | Divine Crusader | God-forged plate with crusader regalia; divine warhammer; prayer beads. | Heavy mantle flaring wider than the hips, floor-length tabard, halo wider than the head | Authoritative, hammer raised overhead, chin up | Flawless regalia | One ground ring, one halo, 4 sparks, censer plume |

---

## 11. INT / DEX — Investigator

**Path identity:** Investigator-inspired precision striker; studied combat, forensic skills, and precision tools. Primary Intelligence, secondary Dexterity.

**Category:** Precision striker · mixed · mundane/alchemical · light armor · rapier + crossbow · striker/skill · agile.

**Prompt cues:** Long coat and notebook silhouette; rapier and crossbow; blue and teal palette; lens glint and clue flash.

**Motion cue:** Notebook-closed guard; precision thrust; clue-flash cast.

**Category sentence ({category_sentence}):** A slim investigator in a long coat, a notebook held at the hip and a lens on a cord, controlled rather than reckless.

**T0 appositive:** a clerk with a notebook and a chipped dagger - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Apprentice Clerk | Notebook; dagger; light armour. | Plain coat, notebook only, lens on a cord | Guarded, one shoulder forward | Coat threadbare at the cuff | None |
| T1 | Studied Striker | Reinforced coat; precision rapier; repeating crossbow. | Reinforced coat with a satchel at the hip | Settled, notebook closed | Clean, coat well cut | Clue pulse at the lens |
| T2 | Chief Inspector | Mithral shirt with gold-trimmed coat; dueling rapier; arcane crossbow. | Gold-trimmed coat, badge, command ledger | Commanding, poised, rapier low | Immaculate | Clue pulse and badge spark |
| T3 | Casebreaker | Long coat over mithral; relic rapier; truth lens. | Long coat flaring past the knee, seal, truth lens | Authoritative, mid-thrust | Flawless | Truth-lens flare, clue spark, gold glint |

---

## 12. INT / CHA — Mesmerist

**Path identity:** Mesmerist-inspired psychic controller; illusions, charms, and mind magic. Primary Intelligence, secondary Charisma.

**Category:** Psychic controller · ranged · psychic · light armor · wand + gaze · controller/support · agile.

**Prompt cues:** Masked, veiled silhouette; wand or open palm; blue and gold hypnotic rings; mirror ripple around the head.

**Motion cue:** Open-palm guard; wand feint; gaze-beam ripple.

**Category sentence ({category_sentence}):** A veiled psychic controller in colourful cloth, one empty palm turned outward, gaze fixed and unsettling.

**T0 appositive:** a charming street seer with a wand and a wide hat - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Charmspeaker | Colourful clothes; wooden wand; dagger. | Colourful clothes, veiled hat, narrow outline | Tentative, hand held close | Clothes faded, hat worn | None |
| T1 | Mindweaver | Reinforced robe; iron wand; light blade. | Reinforced robe, mirror mask, veils layered at the shoulders | Still, one palm open | Robe clean, mask unmarked | One hypnotic ring |
| T2 | Dreambinder | Veiled regalia over mithral; crystal wand; dream staff; enchanted gaze. | Veiled regalia, psychic crown, dream staff at the belt | Commanding, palm out | Immaculate | Mirror shards, ring cluster |
| T3 | Mesmer Archon | Archon's regalia; relic wand; illusion focus. | Archon regalia flaring past the hips, crown of whispers | Authoritative, mid-gaze | Flawless | Full mirror ripple, 6 rings, psychic glow |

---

## 13. CHA / STR — Skald

**Path identity:** Skald-inspired war chanter; raging song, melee support, and battlefield leadership. Primary Charisma, secondary Strength.

**Category:** Melee support · melee · primal/arcane · medium armor · axe + horn · support/striker · grounded.

**Prompt cues:** Fur and horn silhouette; axe ready; gold and orange rune glow; sound-wave pulse from the horn; wolf pelt at higher costumes.

**Motion cue:** Horn-low guard; axe swing; war-chant pulse.

**Category sentence ({category_sentence}):** A fur-clad war-chanter with an axe at the ready and a horn slung across the chest.

**T0 appositive:** a rowdy war poet with a fur sash and a war horn - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | War Poet | Leather jerkin; axe; war horn. | Fur sash only, plain jerkin, horn across the chest | Guarded, chest half hidden | Jerkin patched, fur matted | None |
| T1 | Skald | Chain shirt; skald's blade; round shield; war horn. | Chain, skald's cloak, round shield on the back, horn across the chest | Grounded, chest open | Chain even, cloak clean | Rune warm-up on the haft |
| T2 | Rune Chanter | Mithral shirt with rune-etched plates; rune axe; war horn. | Rune-etched plates, rune mantle across the shoulders | Commanding, axe at shoulder | Immaculate, runes glowing | Sonic ripple from the horn |
| T3 | Heroic Skald | Runed plate with saga cloak; relic axe; saga shield; war horn. | Saga cloak flaring wide, crown, shield crest | Authoritative, mid-chant | Flawless | Sound wave, rune glow, fur embers |

---

## 14. CHA / DEX — Swashbuckler

**Path identity:** Swashbuckler-inspired duelist; finesse, panache, and acrobatic melee. Primary Charisma, secondary Dexterity.

**Category:** Mobile duelist · melee · martial · light armor · rapier + buckler · striker/skirmisher · agile.

**Prompt cues:** Plumed hat and cape; rapier flourish; gold and teal palette; motion arcs and swirling cape; theatrical stance.

**Motion cue:** Rapier flourish; riposte lunge; cape-swirl pose.

**Category sentence ({category_sentence}):** A plumed duelist with hips cocked, rapier in a ready flourish and a small buckler on the off side.

**T0 appositive:** a brash bravo in borrowed finery - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Bravo | Flashy clothes; rapier; buckler. | Flashy coat, plume hat, buckler on the off arm | Brash but guarded, shoulders in | Coat frayed at the hem | None |
| T1 | Panache Duelist | Studded leather; rapier; parrying dagger. | Studded leather, plume, mirrored buckler | Poised, hip cocked | Clean, leather supple | Motion arc behind the rapier |
| T2 | Riposte Legend | Mithral coat with gold trim; relic rapier; dueling cape. | Gold-trimmed coat, dueling cape at the shoulder | Commanding, flourish held | Immaculate | Cape swirl arc, sparkle |
| T3 | Legendary Corsair | Long coat over mithral; relic rapier; sea-glass buckler. | Long storm coat flaring wide, tricorn, sea-glass buckler | Authoritative, mid-lunge | Flawless | Storm arc, gold sparkle, wind lines |

---

## 15. CHA / INT — Oracle

**Path identity:** Oracle-inspired divine caster; prophecy, fate magic, and spontaneous divine spells. Primary Charisma, secondary Intelligence.

**Category:** Divine caster · ranged · divine · light armor · staff + orb · caster/support · grounded/float.

**Prompt cues:** Veiled staff caster; orb in off-hand; gold and blue fate threads; floating runes and stars; calm prophetic posture.

**Motion cue:** Staff-planted guard; staff sweep; fate-thread cast.

**Category sentence ({category_sentence}):** A veiled divine caster in robes, a tall staff close at hand and one hand open at the waist.

**T0 appositive:** a wandering seer with a wooden staff and a worn robe - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Seer | Robes; wooden staff; dagger. | Plain robes, veil, staff close at hand | Head bowed, hands low | Robes worn at the hem | None |
| T1 | Oracle | Enchanted robes with silver thread; fate staff; light shield. | Silver-thread robes, light shield, orb forming at the palm | Calm, orb hovering | Clean, silver thread catching light | One fate thread |
| T2 | Fatespinner | Regalia with fate-thread trim; great staff; orb. | Fate-thread trim, fate cloak across the shoulders, spinning runes | Commanding, staff raised | Immaculate | Spinning rune ring, star glint |
| T3 | Fate Incarnate | Legendary regalia with star mantle; legendary staff; relic orb. | Star mantle flaring past the hips, crown of stars, relic orb | Authoritative, mid-prophecy | Flawless | Starfall, fate threads, full rune halo |

---

## 16. Asset keys and naming

- Path key: lowercase hyphenated stat pair, such as `str-dex`.
- Costume: `T0` through `T3`.
- State: `hero`, `idle`, `walk`, `run`, `attack`, `cast`, `hurt`, `defeat`, `emote`, `reveal`.
- Direction: `s`, `sw`, `w`, `nw`, `n`, `ne`, `e`, `se` when eight directions are used.

Working prompt assets:

```text
docs/avatar/assets/generated/paths/<path_key>/costume-t<n>/<rank-slug>.png
docs/avatar/assets/generated/paths/<path_key>/costume-t<n>/<state>-<direction>.png
docs/avatar/assets/generated/prompts/<path_key>-costume-t<n>.json
```

The final app asset contract can map these working files into `public/` without changing the prompt metadata. Generate each state and direction frame independently with a fixed seed and the costume hero pose as the reference, then composite the frames.

### Prompt manifest

One JSON file per path and costume, at `docs/avatar/assets/generated/prompts/<path_key>-costume-t<n>.json`. It records everything needed to reproduce the sprite and to detect drift.

```json
{
  "path": "str-dex",
  "costume": "T0",
  "rank_title": "Squire",
  "state": "hero",
  "direction": "s",
  "frame": 0,
  "model": "<generator model id>",
  "seed": 1847301932,
  "pose_variant": "G1",
  "pose_archetype": "coil",
  "pose": "Torso low and turned, shoulders rounded forward, lead hand cocked back at the hip, off hand forward at chest height, chin down, front foot planted with the front knee bent, rear heel planted.",
  "expression": "wary",
  "expression_pixels": "inner brow tips raised 1px, eyes narrowed to 2px, mouth a 3px flat line",
  "expression_source": "costume",
  "signature": null,
  "vfx": "<the vfx_cue row text used, verbatim>",
  "palette": "str-dex",
  "build_profile": "martial",
  "physique": "soft",
  "hair": { "form": "cropped", "hex": "#4A3328" },
  "headwear": "none",
  "visor": "n/a",
  "face_visible": true,
  "gender": "masculine",
  "skin": "mid",
  "qa": {
    "limbs": "pass",
    "hands": "pass",
    "neck": "pass",
    "physique": "pass",
    "reviewed_at": "2026-12-06T13:05:00+08:00"
  },
  "prompt_hash": "sha256:<hex>",
  "source_image": "docs/avatar/assets/generated/paths/str-dex/costume-t0/squire.png",
  "generated_at": "2026-12-06T12:40:00+08:00"
}
```

Field rules:

- `palette` is a **key** into the hex palette tables, never a copy of the colours. Edit the table and every manifest follows; copy the hex and they silently diverge.
- `prompt_hash` is the SHA-256 of the fully rendered prompt, after every placeholder is substituted. Any change to a slot, the style block, or the palette changes the hash, which is how drift is detected.
- `seed` plus `model` plus `prompt_hash` is the reproduction triple. Without all three a rerun is a re-roll.
- `pose_variant` names the selected band entry (`G1`, `G2`, `E1`, `E2`, `E3`) and `pose_archetype` is its silhouette key from that entry. `pose` is the entry's text after `{bearing}` is layered. Record one entry per path and costume: T0/T1 select from the guarded set, T2/T3 from the extended set. Use a different entry **and archetype** for T0 vs T1 and for T2 vs T3 so adjacent costumes never repeat a silhouette. Reuse the approved costume idle as the parent for every animation frame.
- `expression` is one of the seven expressions (`neutral`, `wary`, `focused`, `confident`, `joyful`, `strained`, `weary`) or a path signature name from the signature table. `expression_pixels` is the rendered clause sent to the model. `expression_source` is `costume`, `state`, or `emote`.
- `signature` names the path preset when one is used, otherwise `null`. It is review metadata, not a second prompt field.
- `face_visible` is `false` for a closed visor or a helm that hides the whole face; `expression` is still recorded, and the hidden expression matches the paired face-visible frame.
- `hair`, `gender`, `skin` record what the randomiser rolled. The face, `hair.hex`, hue ramp, gender and skin are written once at T0 and copied unchanged up the ladder. `hair.form` is costume-specific and may change inside the path's hair-form band.
- `build_profile` is fixed per path from the category table's Armor column: `Heavy` or `Medium` is `martial`; `Light` is `agile`.
- `physique` is the exact costume key for that profile: `soft`/`toned`/`broad`/`powerful` for martial, or `slight`/`wiry`/`dense`/`taut` for agile. It advances one step per costume and never skips, repeats or reverses a step.
- `headwear` is `none`, `circlet`, `hood`, `veil`, `coif`, or `helm`; `visor` is `open`, `closed`, or `n/a`. `hair.hex` and the face values are still the rolled values even when the visor is closed; they are what reappears on any exposure.
- `source_image` is relative and lets a later migration map the file into `public/` without rewriting metadata.
- `qa` records the corpus QA pass for the frame: `limbs`, `hands`, `neck` and `physique` are `pass` or `fail`, and `reviewed_at` is when the pass ran. Every hero and animation frame carries its own `qa`; a `fail` blocks approval and the parent reference.
- States and directions that are not the canonical hero add their own manifest per frame; the costume hero manifest stays the parent reference.

Validate them with a script, not by eye: assert every manifest names a path key that exists in the palette table, a costume in `T0`-`T3`, a rank title that belongs to that path and costume, a `pose_variant` that exists in the set its costume tier allows, a `pose_archetype` that matches the selected entry, adjacent costumes that do not share an archetype, a `build_profile` that matches the path's Armor mapping, a `physique` that matches the costume step for that profile, no skipped or reversed step across the four costumes, an `expression` in the path's allowed set, a state/expression combination that matches the mapping table, a `qa` object whose `limbs`, `hands`, `neck` and `physique` are all `pass`, and a `prompt_hash` that matches the file it claims to describe.

---

## 17. Prompt QA checklist

- [ ] Path key, class inspiration, role, range, power source, and armor weight match the category table.
- [ ] Category sentence, T0 appositive, kit, and silhouette name only gear present in that costume row.
- [ ] Weapon family matches the path and costume.
- [ ] Gear and apparel match the costume row; no costume-inappropriate armor.
- [ ] Silhouette matches the path; no second path's signature.
- [ ] Physique matches the path's build profile and the costume step; one step per costume from T1; no skip, repeat or reverse.
- [ ] Head size, face, hair hue and 3-tone ramp, skin and total height are identical across all four costumes; only width, chest depth and limb thickness change.
- [ ] Martial T3 shoulder width is at most `1.25x` T0; agile T3 is at most `1.10x` T0; no height or head scaling.
- [ ] Stance height and ground line are unchanged; both feet stay planted.
- [ ] Hair form may differ by costume, but hue and ramp are identical and the face is unchanged.
- [ ] Body mass is constant across frames of one state; only the costume hero changes physique.
- [ ] Reference line freezes head, face, hair hue, palette, pixel scale and height, and asks for one physique step rather than a new body.
- [ ] No new palette colours are introduced for muscle; the existing 3-tone skin and clothing ramps carry the shading.
- [ ] Palette stays inside the stat accents and path colors.
- [ ] Every palette hex is at least 25 units from `#808080` on at least one channel; the rolled hair ramp replaces the shared hair ramp in the allowed set.
- [ ] Effect prose avoids grey or desaturated-grey tints; use warm or cool tints so VFX cannot key out.
- [ ] VFX intensity matches the costume.
- [ ] The Effects cell names the shape and the VFX cap only limits size/count; there is no second effect description.
- [ ] Generated on a flat `#808080` key field with no gradient or shadow, then keyed to transparency; crisp edges, no text.
- [ ] Output is a lossless PNG; no JPEG or lossy re-encode between generation and the grey key.
- [ ] Hero pose view is three-quarter perspective (camera slightly above, body turned about 45° toward camera-right, logical direction `s`), and the pose is the selected entry from the path's hero pose band, recorded as `pose_variant` and `pose_archetype`.
- [ ] Pose text names no prop, no weight, no weapon height, and no effect; T0/T1 use a guarded entry (`G1`/`G2`), T2/T3 an extended entry (`E1`-`E3`).
- [ ] Pose states torso pitch/twist, lead-arm line, off-arm line, head direction, and leg contact; it does not change total height, head size, stance height or face, and body mass comes from `{physique}`.
- [ ] Pose names two distinct hands and both legs with both feet planted; no hand, leg or foot is left for the model to invent.
- [ ] The rendered prompt keeps the anatomy, held-item, occlusion, headwear and fixed-`VIEW` guards; the pose does not re-rotate the body past the three-quarter view.
- [ ] The frame passes the corpus QA pass below: two arms and two hands, two legs and two feet, and a neck angle inside the head-turn limit.
- [ ] The path's five entries cover five distinct archetypes, and the four selected costumes never share an archetype with the costume before them.
- [ ] The five entries read as five different black shapes at 64 px with face and colour removed; adjacent costumes differ in archetype, or in torso line and head direction together.
- [ ] The guarded pair is not two closed shapes (`coil` + `cross`, `coil` + `column`, `cross` + `column`); T0 and T1 change silhouette mass, not just the forward hand.
- [ ] Neutral face at T0 and T3 matches in eye shape, eye spacing, eye colour, brow baseline, mouth baseline and face geometry.
- [ ] Expression matches the state mapping and the costume ladder.
- [ ] Reactive states (`hurt`, `defeat`) override the costume default.
- [ ] Expression uses only the shared outline, skin and highlight colours.
- [ ] Brows, eyelids and mouth are legible at 64 px.
- [ ] Expression is held across a state and changes only at a named transition.
- [ ] Path signature matches the signature table and is used on the correct states.
- [ ] Manifest `expression`, `expression_pixels`, `expression_source`, `signature` and `face_visible` match the frame.
- [ ] Manifest `build_profile`, `physique` and `qa.physique` match the render.
- [ ] Silhouette differs from every other path: shield-forward, flourish, and planted-staff reads are the easiest to confuse.
- [ ] Single character and single pose per source image; animation frames composited separately with no grid artifacts.
- [ ] Pixel scale and block size identical across frames of the same state.
- [ ] No extra limbs, weapons, or modern/science-fiction items.
- [ ] A closed-visor frame was derived from an approved face-visible frame of the same costume, and reuses that face.
- [ ] A closed-visor frame records an expression but paints no face on the helm; exposed eyes use the frozen eye colours.
- [ ] Opening the visor, or removing the helmet, reveals the same face and hair hue as the path's predecessors.
- [ ] Any eye-slit, fringe, sideburn, braid or nape showing under a helmet uses the frozen eye and hair colours.

### Corpus QA pass: limbs, hands and neck

Run this pass over the whole approved corpus, not one sprite at a time: every hero frame plus every animation frame, for every path and costume. It catches the failures a prompt can only bias - extra or merged hands, a third leg, a foot off the ground, and a neck twisted past the shoulders - and it is the gate that fills the manifest's `qa` object.

**When it runs.** At T0 approval, then after each costume batch, and again after animation frames are composited. Re-run the whole corpus before a release; a pass on the hero does not cover a derived walk frame.

**What it checks.**

- **Limbs.** Exactly two arms and two legs, each traced from shoulder or hip to a hand or foot. Reject a third limb, a limb that merges into the torso, a leg that ends in a point, or a hand with no arm.
- **Hands.** Two distinct hands. Reject hands that fuse into one mass, a hand growing from the chest or weapon, a third hand, or a hand with more than five readable digits at 128 px. At 64 px the held item still reads; at 128 px each hand has a readable wrist.
- **Feet and ground.** Both feet present and on the shared ground line. Reject a missing foot, a foot that floats, a foot that grows from a cloak, and a stance height that differs from the path baseline.
- **Neck and head.** The head turns no more than 45° from the torso front, the chin does not pass the shoulder line, and the neck stays a single readable column. Reject a head rotated past the shoulders, a neck that twists into a spiral, and a head that faces away from the fixed `VIEW`.
- **Headwear.** The named state only: a hood the line says is down stays on the shoulders; a closed visor paints no face; a removed helmet reveals the recorded hair and face.
- **Physique and identity.** Lay the four costumes side by side at a neutral expression, aligned by the ground line. Head bounding box, chin height and total height must match; only width changes. Width must be monotonic and inside the profile cap; reject a step jump, a reversal, a taller figure, a larger head, longer legs, bigger hands or feet, realistic muscle striation, or new colours. Hair hue and ramp, and the face, must match even when the style changes.

**How to run it.** View each frame at 64 px for silhouette, then at 2x and 4x nearest-neighbour for anatomy. Lay the four costumes of a path side by side for the neck and identity check, and lay the frames of one state in a strip for the limb-count check. A frame that fails is regenerated from its approved parent; do not patch a third limb in post.

**Record it.** Set `qa.limbs`, `qa.hands`, `qa.neck` and `qa.physique` to `pass` or `fail` and `qa.reviewed_at` to the review time, in the frame's manifest. A `fail` blocks approval and blocks the frame from becoming the parent reference; the corpus is not releasable while any manifest carries a `fail`. Because the check is visual, it stays a human pass: there is no semantic model in the pipeline, and a palette or outline check cannot see a third hand.
