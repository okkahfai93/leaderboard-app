# Sprite Codex

| Field         | Value                                                                                                                               |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Product       | Community Quest                                                                                                                     |
| Document type | Sprite and animation prompt reference                                                                                               |
| Version       | 2.32                                                                                                                                |
| Status        | Design reference; single source for identity, physique, prop orientation, VFX, hero poses, reference assets and sprite QA           |
| Date          | 2026-12-09                                                                                                                          |
| Related       | [Avatar System](../AVATAR_SYSTEM.md), [Animation](ANIMATION.md), [Usage guide](USAGE_GUIDE.md), [Documentation index](../README.md) |

---

## 1. Purpose

This document is the prompt context for generating path sprites and animations. It defines the stat meanings, each path's class inspiration, visual categories, costume-by-costume gear and magic progression, silhouette, palette, and VFX cues.

Use it to keep generated assets consistent: a prompt should combine one path section, one costume row, and one animation state. This document does not add game mechanics, spells, or scoring rules. The production order - roll, master sheet, blockout, assemble, generate, QA, approve, ladder, animate, validate the corpus - is in the [Usage guide](USAGE_GUIDE.md).

Target generator: a lightweight `text+image` model with reference-image input, optional structural (composition) conditioning, and native lossless PNG output at a square 1024x1024 native size. Tune every prompt to the generator's known weaknesses:

- Attention is front-loaded. Put the hard constraints first and keep the prompt short. Do not rely on the seventh bullet of a nine-item list.
- The model imitates pixel art rather than producing it and cannot render a true low-resolution raster; the pipeline generates a square 1024x1024 native frame, and the prompt asks for pixel art with large crisp blocks, then keys the field and quantises to the exact palette. Nearest-neighbour upscaling is for inspection only.
- A supplied image is followed far better than prose. Send the frozen master sheet as the identity reference on every costume, and the costume blockout as compositional (structural) guidance where the model supports it; at T1-T3 the previous costume's approved PNG may ride along for gear continuity. Keep the roles separate or the blockout's flat fills leak into the final.
- Fine negative constraints are unreliable and there is no negative-prompt stage: state each constraint as a short positive instruction, and enforce counts and geometry in post-process and the corpus QA pass.
- Prop orientation is unreliable. A pose states hands, not which way a shield, blade or hafted head points, so give each prop a grip or mount, a business end or readable face, and a camera-facing read in short positive words, and inspect orientation by hand.
- VFX glow is unreliable. Inspect glow frames by hand; no automated check catches a soft halo.

---

## 2. Sprite and prompt contract

### Prompt recipe

Generate one character, one pose, one frame per image. Do not ask a single generation for a multi-frame sprite sheet or grid: image models collapse the layout, misalign cells, or return a single hero pose. Build animation frames from separate generations and composite the sheet yourself.

1. Pick a path key such as `str-dex` and a costume from `T0` to `T3`.
2. Copy the path identity, category line, prompt cues, hero pose and costume row; write the prop-orientation clause for the row's held and worn items from the Prop orientation table. Drop any path-level cue whose gear or VFX is not in the chosen costume row; at T0, use only what the T0 kit and T0 effects allow.
3. State the view and the pose explicitly. For the canonical hero pose, the view is three-quarter perspective: camera slightly above, body turned about 45° toward camera-right, logical direction `s` (see below).
4. Generate on a square 1024x1024 native frame on a flat `{field}` field (default `#FF00FF`), asking for pixel art with large crisp blocks (the native size and block factor are pipeline settings, not prompt text) and a head about 36-42 logical px tall (figure ~90% of the canvas height); attach the master sheet and, where supported, the costume blockout. Then key the field to transparency and quantise to the palette in post (see below).
5. Add the animation state and timing from [Animation](ANIMATION.md).
6. Keep the silhouette, palette, weapon family, prop orientation and VFX intensity consistent with the costume.
7. Reject any result that adds a second path's signature, uses gear from a different costume, adds extra characters or limbs, mirrors or reorients a prop against its stated grip or mount and camera-facing read, or drifts the palette or pixel scale.

### Costume vs rank

A path has **four costumes** (`T0`-`T3`) and **four rank titles**; each costume carries exactly one title. The costume is the visual and gear family; the rank is its label. Rank titles live in the path tables, never render into the prompt, and are folded into `{category_sentence}` only when the word describes a visual role. One rank per costume: never invent a fifth costume or a second rank.

### Identity persistence is the first rule

If two costumes of a path read as different characters, the ladder has failed no
matter how good the gear is. Identity is the constant; rank is the variable.

**Frozen across every costume, state and frame of a path:**

| Always fixed                                                                                                  | May change by costume                                                                    |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Head size and shape; total height and head-to-body ratio; shoulder and hip anchor heights; hand and foot size | Hair form inside the path's band                                                         |
| Face structure, eye colour, eye shape family, eye spacing, brow and mouth baselines                           | Physique: width, chest depth and limb thickness, one ladder step                         |
| Hair hue and 3-tone ramp; skin tone; gender presentation; path palette                                        | Garments, weapons, accessories, headwear and visor state                                 |
| Stance height, ground line, pixel scale and outline weight                                                    | Ground contact or hover height, mood, bearing, readiness, expression and hero pose entry |
|                                                                                                               | Scenery cues and VFX intensity                                                           |

Anything in the left column is identity and may not move. Anything in the right column may move inside the rules below.

**Crossing exceptions.** Hair hue is frozen but hair form is liquid inside the path's band; face structure is frozen but expression is liquid; headwear may cover the hair and face but never replaces the recorded hue, face or gender cues. A closed visor is derived from a paired face-visible approved frame, and the hidden face matches that frame. Headwear, armour and cloaks may hide proportion cues; the face and hair cues still carry the recorded gender.

**Identity test.** Put T0 and T3 side by side at a neutral expression, cover the body, and ask whether you would recognise the same person from the head alone. Run it with visors open or helmets off; if a top costume wears a closed visor, use its paired visor-up render and reuse that face.

**Scenery is allowed but must not break the asset contract.** The sprite is
still one figure on a flat `{field}` field so it keys cleanly. Scenery therefore
means grounding cues and framing cues the figure can carry - a scuff of dust at
the boots, a soft glow under a hovering figure, a banner pole behind the
shoulder, a spark, a soft bounce of VFX light - not a painted background. A
painted background cannot be keyed out of a
sprite sheet.

When in doubt: change the costume, never the person.

### Path-matched appearance bands

Randomise within a band, not across the whole space. Each band follows the path's class, role, and traits, and keeps the twelve paths separable even with random hair and gender.

| Path                   | Hair form band                                                 | Hair hue band                      | Age bearing                     |
| ---------------------- | -------------------------------------------------------------- | ---------------------------------- | ------------------------------- |
| STR / DEX Fighter      | Cropped, tied back, or short braid; practical, no loose length | Brown, black, dark blonde          | 25-40, weathered, steady-eyed   |
| STR / INT Paladin      | Neat shoulder length, swept back, or tied; orderly             | White, ash blonde, pale gold       | 25-45, serene, clean            |
| STR / CHA Magus        | Long or layered, one loose strand                              | Black, dark auburn, blue-black     | 22-35, sharp, intense           |
| DEX / STR Rogue        | Shaggy, uneven, or mostly hidden under the hood                | Black, dark brown, teal-black      | 20-30, wary, close-lipped       |
| DEX / INT Alchemist    | Messy bun, short and singed, or pinned back                    | Ginger, copper, ash brown          | 20-35, curious, soot-flecked    |
| DEX / CHA Bard         | Flowing, wavy, half-loose; deliberately styled                 | Gold, chestnut, rose red           | 20-30, charming, bright-eyed    |
| INT / STR Warpriest    | Short and severe, or shaved sides                              | Iron grey, black, steel            | 30-50, stern, scarred           |
| INT / DEX Investigator | Slicked back or neat short, one strand escaping                | Dark brown, black, salt-and-pepper | 28-45, tired, observant         |
| INT / CHA Mesmerist    | Veiled; long hair visible at the edges only                    | Platinum, black, deep violet       | 22-40, unsettling, heavy-lidded |
| CHA / STR Skald        | Wild, braided, or half-shaved; weather-beaten                  | Red, dark blonde, black            | 25-45, boisterous, ruddy        |
| CHA / DEX Swashbuckler | Curled, feathered, or long and swept up                        | Black, chestnut, raven             | 20-30, arch, confident          |
| CHA / INT Oracle       | Very long, loose, drifting; sometimes veiled                   | Silver, pale blue-white, black     | 20-40, distant, unfocused       |

Rules for the bands:

- Hair form is the primary head silhouette cue at 3 heads, so neighbouring entries in the list must differ visibly: Rogue is shaggy against the Investigator's slicked back, Bard's flowing against the Skald's wild.
- When a helmet hides the hair, the helmet shape becomes the head silhouette cue, so it must still read as the path: heavy open or visored helm for frontliners, low hood or veil for stealth and casters. The rolled hair form is still recorded and any visible hair stays inside the form band.
- Hue is a band, not a fixed colour. Any hue inside the band is valid; anything outside it is drift and gets rejected.
- Keep to the 3-tone ramp within one hue. Do not blend two hues into a single ramp.
- Age bearing guides bearing and weathering only, not jaw shape or build, and not skin tone. Jaw shape and build belong to `{gender}` and `{physique}`. Skin tone randomises freely across the shared 3-tone ramp and is not path-bound.

### Gender presentation

Gender is a persistent identity axis, not a costume or a mood. At 3 heads the **face and hair framing carry it first**; body proportion is a **subordinate T0 baseline** only. Apply the first _visible_ cue: if armour, a hood or a visor hides one cue, the next visible cue carries gender and must not fall back to a default. An unspecified gender is drift.

Two presentations exist: `masculine` and `feminine`. There is no neutral or androgynous roll and no "a person"; a result that reads as neither is rejected.

| Cue                 | Masculine                                      | Feminine                                                                          |
| ------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------- |
| Jaw / chin          | Squared jaw, flat chin; jaw corner 1px wider   | Tapered jaw, rounded chin; jaw corner 1px narrower                                |
| Brows               | Thick 2px, level or low baseline               | Thin 1-2px, 1px higher baseline, slight arch                                      |
| Eyes / lids         | Level upper lid, no lash line                  | Upper lash line 1px in outline, lid 1px higher                                    |
| Mouth               | 3px flat line, no lip tone                     | 3-4px, lower lip 1px in the skin-shadow tone                                      |
| Hair framing        | Straight hairline, hair held clear of the face | Rounded hairline, side locks framing the cheek                                    |
| Neck / shoulder     | Thicker neck; shoulder line 1px wider than hip | Narrower neck; shoulder line equal to or 1px inside hip                           |
| Waist / hip         | Straight waist, little taper                   | Waist taper 1px; hip line equal to or 1px wider than waist                        |
| Chest baseline (T0) | Flat chest plane                               | Gentle chest curve 1-2px carried by the garment, never bare anatomy or an outline |

Rules:

- Face and hair cues outrank proportion. Headwear, pauldron or cloak silhouette may legally override the proportion cue; the face, hair and neck cues still carry gender.
- The T0 chest form and waist/hip baseline are set here. The physique step adds width, chest depth and limb thickness on top and must not flatten the gendered baseline; width caps stay relative to each path's own T0.
- Stay palette-safe: lips use the skin-shadow tone, the lash uses the shared outline, blush and glow use the shared ramps. No new colours, and the 32-colour cap still applies.
- Chest form is garment-carried and modest: 1-2 px of cloth curve, never bare anatomy or a hard outline.
- The gender cue clause is set at T0 and frozen. Every costume, state and direction copies it; only hidden cues hand off to the next visible cue.

Example `{gender}` clauses:

> `a woman` - tapered jaw, rounded chin, thin arched brows, upper lash line, lower lip in skin-shadow, side locks framing the cheeks, narrow neck, waist taper, hip line equal to shoulder line.

> `a man` - squared jaw, flat chin, thick level brows, no lash line, flat mouth, straight hairline, thicker neck, straight waist, shoulder line 1px wider than hip.

**Gender read test.** Render the same path's masculine and feminine T0 at neutral expression, cover the body, and ask whether the two are different people from the head alone. Run it at 64 px. Then open any visor or remove any helm: the revealed face must match its presentation.

### Art style

Modern 3-head pixel-art chibi, not retro sprite art.

- **Proportions:** 3 heads tall. Large expressive head, compact body, short limbs. The head is still the focal point: face and eyes read whenever exposed, hair carries the head silhouette when no helmet is worn, and under a closed visor the helm shape carries the head while the same face is preserved beneath it. A 3-head head gets roughly 36-42 logical px of height, enough for the face to read while leaving about two-thirds of the figure for costume and effect progression; an 8-head realistic figure would leave the face about 16 px. 3 heads is measured on height; physique growth widens the body and never enlarges the head, lengthens the legs or changes the head count.
- **Resolution:** native master at 1024x1024; app delivery at 512x512. The prompt asks for pixel art with large crisp blocks rather than a specific N. Judge the blocks: head 36-42 logical px, 2-logical-px outline, no sub-pixel detail. The 512x512 derivative is a high-quality downscale of the native master; no upscaling and no 64x64-then-2x.
- **Outline:** uniform 2 px dark outline on every form, silhouette and interior alike. No mixed line weights. One outline colour shared by every path (see palette budget). A single outline instruction is easier for the generator to follow than variable weighting, and on a large-headed chibi the interior-weight difference is not visible anyway.
- **Shading:** cel shading in 3-4 tone ramps per material. Hard step boundaries, no smooth gradients, no dithering.
- **Palette:** 32 colours maximum per sprite, including outline and skin.
- **Readability:** silhouette must read at 64 px display size. Downscale every idle to 64 px and check before approving.

Do not drift toward realistic or semi-realistic proportions, and do not drift toward 16-bit retro chunk. The target is modern 3-head indie-RPG chibi.

### Palette budget

32 colours maximum, fixed split: 11 shared (outline, 3-tone skin, eye white and pupil, 3-tone hair, two highlights) and up to 21 path-owned (cloth, accent, metal and VFX ramps). The hex tables below are the source of truth. If a path needs more, drop the VFX ramp to two tones before dropping cloth; silhouette and gear carry identity, and VFX is the cheapest to compress. The prompt's COLORS line lists only the slots the costume uses: T0 carries no accent trim and no VFX, so it omits the Accent and VFX ramps even though the path table defines them; they enter from T1 where the costume uses them.

### What the prompt can and cannot enforce

The prompt biases; the post-process and the QA pass enforce. Keep "32 colours maximum" in the prompt as a prior toward flat fills, but do not assume the model counts colours or measures outlines. Geometries that the prompt cannot guarantee - limb count, outline weight, exact palette - are checked in post and in the corpus pass. Prop facing is the same kind of prior: state the grip or mount, the business end or readable face and the camera-facing read, then check shield faces, blade edges and hafted heads in the corpus pass.

### Hex palettes

The tables below are the enforceable source of truth. A colour outside these tables is drift and is rejected by the post-process quantiser, with one exception: the rolled hair 3-tone ramp replaces the shared hair ramp in the allowed set before quantising (see below). Sections 4-15 keep their prose colour names as descriptive context; the hex here wins where they disagree.

#### Shared palette (11 colours)

Identical on every path. Never overridden per path.

| Role                             | Hex                           | Notes                                                                                                                                                                                |
| -------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Outline                          | `#241C20`                     | Uniform 2px outline, every form                                                                                                                                                      |
| Skin (shadow / mid / light)      | `#8C5A3C` `#C98F63` `#EFC9A4` | 3-tone ramp, warm mid. Randomised per sprite and not path-bound; keep three tones and shift the hue together.                                                                        |
| Eye white                        | `#F3EDE4`                     |                                                                                                                                                                                      |
| Pupil                            | `#2A2228`                     |                                                                                                                                                                                      |
| Hair (shadow / mid / light)      | `#3A2A24` `#6B4A36` `#9C7050` | Reference ramp shape. Randomise the hue inside the path's hue band and rebuild all three tones for that hue. The rebuilt ramp replaces this row in the allowed set; it is not drift. |
| Highlight (warm rim / cool spec) | `#FFF3D6` `#D9E4EA`           | Metal specular and cloth rim                                                                                                                                                         |

#### Path-owned palettes (<=21 colours each)

Ramps run shadow -> light. Every path totals 21-22 colours with the shared 11, inside the 32 cap.

**STR / DEX - Fighter** (10 owned, 21 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#6B3A26` `#A0522D` `#CE7A3E` |
| Accent | `#B8862B` `#E8B84B` `#F6D98A` |
| Metal  | `#5E646B` `#93999F` `#C8CED4` |
| VFX    | `#F0E2B6`                     |

**STR / INT - Paladin** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#4A5470` `#7A87A8` `#C8D2E6` |
| Accent | `#C9A227` `#EEC85C` `#FBF0C0` |
| Metal  | `#6C7280` `#A6ADB8` `#E3E8EE` |
| VFX    | `#FFFBE8` `#F2D77A`           |

**STR / CHA - Magus** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#223A63` `#3C6096` `#6E97CC` |
| Accent | `#B5622A` `#E08C47` `#F4BC84` |
| Metal  | `#7B8798` `#B2BDCB` `#E1E7EE` |
| VFX    | `#7FB3F0` `#C9E0FF`           |

**DEX / STR - Rogue** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#1B2A2E` `#2C444A` `#3E6168` |
| Accent | `#2E7D74` `#58A89C` `#8ACABF` |
| Metal  | `#575F66` `#8A939A` `#BAC2C8` |
| VFX    | `#4E6B78` `#93B4C0`           |

**DEX / INT - Alchemist** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#2A3B3A` `#445F5A` `#6C8D84` |
| Accent | `#A85C1B` `#DB8A33` `#F3B667` |
| Metal  | `#63696E` `#969CA1` `#C4CACE` |
| VFX    | `#F6D08A` `#C9E8D0`           |

**DEX / CHA - Bard** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#254A55` `#3E7280` `#63A1AB` |
| Accent | `#B98A22` `#E8B947` `#F8E29B` |
| Metal  | `#6A7177` `#9DA4AA` `#CDD3D8` |
| VFX    | `#FCE79C` `#A8E0D8`           |

**INT / STR - Warpriest** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#2A3350` `#454F73` `#6B77A0` |
| Accent | `#B8902C` `#E2BB55` `#F5E2A6` |
| Metal  | `#4F555C` `#7E879C` `#B4BAC1` |
| VFX    | `#9FB6F0` `#F7E7B8`           |

**INT / DEX - Investigator** (10 owned, 21 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#27364A` `#3F556F` `#5C7895` |
| Accent | `#2F6E78` `#4F9CA6` `#86C6CC` |
| Metal  | `#666C72` `#9AA1A7` `#C9CFD4` |
| VFX    | `#CFEAF5`                     |

**INT / CHA - Mesmerist** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#31284A` `#4C3E70` `#6F5F97` |
| Accent | `#A8862F` `#DDB85C` `#F3DFA4` |
| Metal  | `#6B6A78` `#9E9DA9` `#CCCBD4` |
| VFX    | `#B49BE8` `#8FB4F2`           |

**CHA / STR - Skald** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#5A3A22` `#8A5C34` `#B0824E` |
| Accent | `#C08A1E` `#EDB845` `#F7DC8E` |
| Metal  | `#5A6067` `#8E959B` `#BEC5CB` |
| VFX    | `#F8DFA0` `#D98C4A`           |

**CHA / DEX - Swashbuckler** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#22394A` `#3A5C70` `#5D8494` |
| Accent | `#B89228` `#E8C458` `#F8E6A8` |
| Metal  | `#6E7479` `#A2A8AD` `#D0D5D9` |
| VFX    | `#FBE9A6` `#9FE0D8`           |

**CHA / INT - Oracle** (11 owned, 22 total)

| Slot   | Hex                           |
| ------ | ----------------------------- |
| Cloth  | `#2A3560` `#45518A` `#6B78B4` |
| Accent | `#BE962E` `#EDC861` `#FAE9B6` |
| Metal  | `#74797F` `#A7ACB2` `#D4D8DC` |
| VFX    | `#F7E9BE` `#9FC4F5`           |

### Randomised appearance (v1)

Hair form, hair hue, eye colour, gender presentation and skin tone are rolled once **per path** at T0, not per sprite or per costume, and carried unchanged up the ladder; only the hair form may change by costume inside the path's band. The roll is written into the prompt's `{gender}` and `{appearance}` lines and the manifest (`eye.hex`, `hair.hex` and 3-tone ramp, gender, gender_cues, skin, and the costume's `hair.form`).

- Roll at T0: one hair form, one hue from the path's hue band, one eye colour from the path's accent or VFX ramp (or the shared pupil for a dark iris), one gender presentation (masculine or feminine), one skin tone.
- Copy the face, eye colour, hair hue and 3-tone ramp, gender, gender_cues and skin unchanged into every costume and state; a later costume that shifts any of them is a different character.
- Gender presentation is `masculine` or `feminine` and sets the concrete face, hair-framing and T0 baseline proportion cues from the gender table; there is no neutral or androgynous roll and no "a person". The physique ladder layers on top and never re-rolls the frame, and never changes gear, weapon family, hero pose or silhouette role.
- Headwear is allowed and may be added later (circlet, headband, veiled hat, coif, open-faced helmet, visored helm open or closed); it may cover hair and face but never changes the rolled hue, ramp or face.
- Re-roll only when explicitly asked for a variant; a variant is a separate series, not a new costume.
- Physique is not rolled; it is costume-owned and follows the physique ladder.

Randomise within the bands defined in **Identity persistence is the first rule** above, never across the whole space. The reference-image chain overrides randomisation: the frozen master sheet supplies the face, eye colour, hair hue and 3-tone ramp, gender and skin, and at T1-T3 an approved previous costume may ride along for gear continuity. Match those values exactly and change only the hair form inside the path's band.

### Canvas, pixel scale, and background

**Native 1024x1024 master, 512x512 app delivery.** The pipeline generates on a square 1024x1024 canvas; the prompt asks for pixel art with large crisp blocks, hard edges, a 2-logical-pixel outline, and no anti-aliasing or sub-pixel detail. The keyed native master stays in `art/avatar/processed/native/`, and the app imports a 512x512 derivative from `src/assets/sprites/avatars/`. The native size and block factor are pipeline settings, not prompt text.

- Use one square 1024x1024 native for every generation; the pipeline sets it, and the prompt asks for crisp blocks rather than a specific N. Target a head about 36-42 logical pixels tall with the figure filling about 90% of the frame height. Never upscale a smaller render.
- Process in this order: key the field to alpha, keep the keyed native master, then produce the 512x512 app derivative. Quantise on the final pixels and do not dither.
- Generate on the path's flat `{field}` field (uniform, no gradient, no vignette, no shadow, no texture) and key it to transparency after generation. `{field}` defaults to magenta `#FF00FF`; fall back to green `#00FF00` when a palette hex would otherwise sit inside the magenta key's 24-unit exclusion zone (see Key field colour). Every path hex must sit outside the chosen key's 24-unit exclusion zone; validate the palette rather than assuming magenta is safe.
- The character must not contain the key colour, or anything within 24 units of it on all three channels. Recolour desaturated grey in the sprite to a warm or cool tint before generation.
- The current app post-process scans each render's 10% corner blocks for its actual key, flood-fills the flat background field (or chroma-keys a saturated green screen), removes detached specks, and leaves interior transparent pixels as-is; see [Background Removal Strategy](BACKGROUND_REMOVAL.md).
- Keep the character full-body and anchored to a shared ground line; the feet may rest on it or hover clear of it by the pose's stated height, and props (weapon, shield, staff) fully separated from the body and apparel, so the silhouette stays readable at small size.
- Scale weapons to the chibi body: a longsword blade should not exceed about one body height, and a shield about half body height. At 3-head proportions an accurate-scale greatsword is taller than the character and reads as a prop error. Orientation follows the prop-orientation rule below.
- Request `PNG` output, lossless. Never accept JPEG, lossy WebP or AVIF: chroma subsampling smears the 2px outline and shifts the 32-colour palette before the key and quantise steps. PNG is also the format the reference-image chain feeds back in, so a lossy parent poisons every later costume.

### Key field colour (per path)

The field is chosen per path to maximise the distance between the key and the path palette; it is not `#FF00FF` for every path.

- **Default `#FF00FF`** for paths whose palette keeps every hex outside the magenta key's 24-unit exclusion zone.
- **Fallback `#00FF00`** when any path, rolled-hair or shared hex falls inside the magenta key's exclusion zone - for example magenta, pink or purple cloth, accent, metal or VFX ramps. Green is far from those ramps and uses the post-process green chroma key and despill. If a palette sits inside both the magenta and green exclusion zones, pick another saturated non-palette key and rely on the exact-key flood.
- The character must not contain the chosen key, and no palette hex (path ramp, rolled hair ramp or shared ramp) may sit inside its 24-unit exclusion zone. Validate against `{field}`, not against the default hex.
- The field is uniform - no gradient, vignette, shadow or texture - whether it is magenta or green.
- Keep `{field}` constant for a path across all four costumes and every animation frame, so the whole ladder keys the same way.
- If an approved hero was already rendered on a different field, standardise the path for later states by compositing its keyed native master onto the path field, recording the derivation in the state manifest, and keeping the approved source unchanged. Do not re-render the approved hero just to change the field.
- Record the chosen key as `field` in the manifest. The post-process still scans the render's corners for the actual key, so a field that drifts off `{field}` is keyed by its measured colour.

### Reference assets: master sheet and blockout

Generation runs from images, not prose. Build two fixed references per path and keep their roles separate; a single image cannot carry both identity and structure without one leaking into the other.

**Master sheet (identity and style).** One frozen PNG per path, built at T0 from the rolled identity, before any costume. It shows the character full-body in three-quarter neutral view, a head-and-shoulders closeup, and a row of palette swatches, all on the flat `{field}` field at 1:1. It is the constant anchor for face structure, eye colour, hair hue and 3-tone ramp, skin, gender presentation and palette. Attach it on every costume, T0 included; it replaces the previous costume as the _identity_ reference and stops drift accumulating down the ladder.

Generate it from this template, then approve it before any costume:

```text
Generate an image: a 3-head semi-chibi pixel-art character master sheet for {class_lower},
centred on a flat uniform {field} field. Lossless PNG output.
Native 1024x1024 (1:1), clean pixel art with crisp square blocks and hard square edges:
uniform dark outline (#241C20) on every form, flat cel-shaded 3-4 tone ramps, 32 colours maximum.
Resolution stays high enough for the face closeup to read; this is a clean identity reference at
full detail.
Semi-chibi proportions: exactly 3 heads tall. The head is one third of total standing height;
the body is two head-heights with short compact limbs.
Three panels on the flat field: (1) full-body three-quarter view, body turned about 45 degrees
toward camera-right, far shoulder behind the near shoulder, face turned to camera; (2) head-and-
shoulders closeup, front-on; (3) a row of flat palette swatches. One character; the head size,
face, eye colour and hair are identical in the body and the closeup. The skin, hair and eye
colours come from the palette, the clothing is a plain grey-tan placeholder, and the field
stays clear behind the character.

CHARACTER: a {class_lower}, neutral identity stance; a plain, unarmoured grey-tan tunic and
trousers with a clean unornamented surface.
Gender: {gender}
Appearance: {appearance}
Physique: {physique}

COLORS: {path_palette}

IDENTITY GUARDS:
- Gender cues exactly as the {gender} clause, held steadily across all three panels.
- Hair hue and 3-tone ramp as recorded; only the style reads as the path's hair-form band.
- Skin ramp as recorded, three tones shifted together.
- Plain, unarmoured, unornamented base clothing in a grey-tan tone; the outfit is a reference
  placeholder. The palette swatches show the exact cloth, accent, metal, VFX and shared ramps as
  distinct slot groups.
```

The template uses `{class_lower}`, `{gender}`, `{appearance}`, the T0 `{physique}` step and `{path_palette}`. It has no costume row, so it names no gear and no effect.

**Blockout (compositional or structural guidance).** One flat colour-block PNG per costume and selected hero pose, built to the exact `s` camera, torso and limb arrangement and ground line of the chosen band entry. Fill each material slot with one flat mid-tone from the path palette - cloth, accent, metal, skin, hair and VFX, one flat colour per region. Add no face, eyes, shading, outline, texture or interior detail: the blockout carries silhouette, mass blocks and pose only. The generator reads it as compositional (structural) guidance, not as style.

**Roles and capability.** Send structure from the blockout and identity from the master sheet; style and pixel scale come from the prompt.

- If the model accepts structural conditioning or multiple reference images (for example a ControlNet-style control image or a multi-image reference API), supply both: blockout as structure, master sheet as identity. The T1-T3 previous approved costume PNG may ride along for gear continuity.
- If the model accepts only one reference image, attach the master sheet for identity and use the blockout as a QA silhouette guide only. Do not feed the blockout to a style-reference model: it will pull the output toward flat blobs.
- Record which image played which role in the manifest `reference_mode`.
- Animation frames attach the approved costume hero as the pose parent in addition to the master sheet; record that as `master+parent`, or `master+parent+structure` when a frame blockout is also attached.

**Blockout rules.**

- Flat fills only: one colour per material slot, no gradients, no dithering, no anti-aliasing.
- No face, eyes, mouth, hair strands, seams or trim; the head is a single hair- or skin-coloured block matching the costume's headwear state.
- Same camera, ground line, total height and pose geometry as the approved band entry; it is a control image, not a thumbnail.
- Each hafted or bladed prop keeps its grip-to-business-end axis in the picture plane and its readable face toward the camera; a disc-shaped prop is a slightly elliptical disc, a haft or blade a single straight mass, and no prop is aimed along the camera axis. The family row in Prop orientation and facing defines the axis for a non-linear prop.
- Use the palette's mid tone, not black or the field key, so the key and the quantiser still accept it if it is ever composited.

Generate it from this blockout template, then use it as the structure reference:

```text
Generate an image: a flat colour-block character blockout for {class_lower}, on a flat uniform
{field} field. Lossless PNG output.
Native 1024x1024 (1:1) with coarse flat blocks and hard edges, framed to
match the final sprite: figure filling about 90% of the canvas height with a thin border,
standing on a shared ground line.
Semi-chibi proportions: exactly 3 heads tall. The head is one third of the standing height and
the body is two head-heights, so the head stays large and the limbs short.
Front three-quarter view: the character faces the camera, so the front of the torso and both eyes
read; body turned about 45 degrees toward camera-right, far shoulder behind the near shoulder,
head level enough that the face plane looks at the viewer, logical direction s. Exactly one figure
with two separate arms and two separate legs, each traced to a visible hand or foot.
This is a flat blockout: every region is one solid flat colour with hard edges and a single tone
per material slot, on hard square steps. Every garment reads as one plain mass with a flat
surface: the tunic and trousers are single cloth masses with the belt merged into the cloth, and
each held or worn prop is one flat mass placed in the picture plane: a
disc-shaped prop is a slightly elliptical disc, a haft or blade one straight mass, and no prop is
aimed along the camera axis. The head reads as one solid mass in the hair tone with a plain
skin-tone face plane; the torso, limbs and gear are simple solid blocks.

POSE: {hero_pose}
Bearing: {bearing}
Physique: {physique}
Silhouette masses: {silhouette}

BLOCKOUT COLOURS (one flat mid-tone per slot; the path accent appears only where the costume carries accent trim): {path_midtones}

It is a structural guide: camera, pose, silhouette, mass blocks and prop axes only.
```

The template uses `{class_lower}`, `{hero_pose}`, `{bearing}`, the T0-or-costume `{physique}` step, `{silhouette}` and `{path_midtones}`. It has no face, expression or VFX detail: those come from the master sheet and the final prompt.

### Hero pose direction

The canonical hero pose uses a three-quarter perspective, direction code `s`: the camera sits slightly above and the body is turned about 45° toward camera-right, so the front and one side both read. All twelve paths share this view so their silhouettes compare directly. A pose may vary the torso, hips and weapon angles inside that 3/4 frame, but the logical direction stays `s`. Other directions are derived later from the approved hero pose and are not part of this document.

### What carries the ladder

Costume codes and rank titles never render into the prompt. Progression is carried by gear nouns, the master sheet, the VFX cue and `{physique}`; the master sheet carries identity, and the previous-costume image is optional gear continuity.

Rank title words are used only when the word is a visual role rather than an invented
rank. Usable across the pilot set: `Minstrel`, `Cutpurse`, `Grand Marshal`,
`Radiant Saint`, `Battle Captain`. Not usable: `Swordarm`,
`Smitebearer`, `Spellstrike Magus`, `Studied Striker`, `Mindweaver`,
`Dreambinder`, `Casebreaker`, `Fatespinner`, `Fate Incarnate` - these name a
position in a progression, not a look. Fold a usable title into
`{category_sentence}` as an appositive (`a street minstrel, not yet a performer`);
drop the rest.

### Category sentences are costume- and gender-neutral

A category sentence describes identity, role, stance and gear relationship; it never states armour weight, which belongs to the kit line. It carries no sexed face words (`square-jawed`) and no body-mass words (`broad-shouldered`, `heavy-set`, `slim`, `wiry`): `{gender}` owns the face and proportion cues and `{physique}` owns the costume's mass. Build and jaw are not a baseline to state here.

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
Note the trap: this axis is about _finish_, not hue. The palette hex values stay
fixed for the path; what changes is how cleanly the material reads and how much
trim contrast it carries.

**5. Effects and motifs.** A path's signature - embers, runes, sparks, notes,
fate threads - starts absent or as a single glint, and becomes a clear motif by
the top costumes. Effects must never cover the face, weapon or silhouette.

**How the axes map onto the existing rungs.** The six-rung list (garment weight,
trim, shoulders, cape, accessories, VFX) is the _implementation vocabulary_ for
axes 1, 2 and 4. The per-costume floor table below is what must have moved by the time you reach each costume. Rank is not richness: a clean, confident T0 outranks a dirty, slouched T3, and posture reads before gear.

| Costume | Physique            | Silhouette                                                | Equipment                | Posture / readiness                                    | Condition / bearing                                               | Materials                      | Effects                    |
| ------- | ------------------- | --------------------------------------------------------- | ------------------------ | ------------------------------------------------------ | ----------------------------------------------------------------- | ------------------------------ | -------------------------- |
| T0      | `soft` / `slight`   | Baseline footprint, one worn element (sash, strap, hood)  | Makeshift, worn          | Guarded, hunched; short action, weight back            | Patches and mud; shoulders in, chin slightly down, face to camera | Raw, dull, patched             | None                       |
| T1      | `toned` / `wiry`    | Real mass: broader shoulders, gauntlets, first cloak      | Specialised tool appears | Settled, squared; controlled, weight even              | Dull but even, one strap; squared, feet apart                     | Clean, fitted                  | Weapon edge, local effect  |
| T2      | `broad` / `dense`   | Pauldrons, cape or mantle, at least one secondary mass    | Signature item           | Commanding, chin up; committed, weight forward         | Immaculate trim; chin up, one foot back                           | Immaculate, high trim contrast | Capstone glow, ground ring |
| T3      | `powerful` / `taut` | Full footprint, mantle flaring past the hips, full accent | Relic-grade object       | Authoritative, mid-action; peak action, full extension | Flawless; still, unhurried                                        | Flawless regalia               | Motif at peak, halo        |

**Physique is the Axis 1 sub-step.** Both ladders have four steps, one per costume. `Heavy` and `Medium` paths use the martial ladder; `Light` paths use the agile ladder. Each costume advances exactly one step.

| Costume | Martial (`Heavy`/`Medium`) key and prompt clause                                | Agile (`Light`) key and prompt clause                                  |
| ------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| T0      | `soft` - soft, untrained build; baseline shoulder width with no added muscle    | `slight` - slight, light build; narrow through chest and limbs         |
| T1      | `toned` - toned build; shoulders and upper arms carry one step of muscle        | `wiry` - wiry build; limbs defined but still narrow                    |
| T2      | `broad` - broad build; chest deepened, shoulders and back thickened             | `dense` - dense, compact build; chest lifted, silhouette still narrow  |
| T3      | `powerful` - powerful build; full mass, thick upper arms and thighs, deep chest | `taut` - taut, lean build; fully developed, shoulder line still narrow |

Review caps, measured at the widest shoulder line on the neutral render: martial T3 is at most `1.25x` T0 width; agile T3 is at most `1.10x` T0 width. Every step is monotonic; never repeat, skip or reverse one. The T0 chest form and waist/hip baseline are set by `{gender}`; the physique step adds width, chest depth and limb thickness on top and must not flatten the gendered baseline. Caps stay relative to each path's own T0.

**The floor.** Every costume moves at least three of axes 1-3, and posture is mandatory from T0. Silhouette is mandatory from T1 as a real change of mass (physique step, pauldrons, cloak, mantle, or a growing spell); T0 is the only cloth-weight costume, and every later costume is visibly heavier or wider. Physique advances exactly one step per costume from T1 and never replaces the costume's named new shape at T2/T3. For magic paths a growth in spell mass counts as the silhouette axis but not as the physique step. A costume that only adds accessories or only changes colour is an outfit change, not a costume: every costume above T0 names one new shape and one changed gesture. Name shapes, not abstractions - "god-forged plate" and "authoritative bearing" are not shapes, and a model with a reference image reuses what it can see.

`{bearing}` carries condition, posture and commitment in one clause; `{expression}` owns the face. Keep the path palette fixed across costumes: the same cloth hex at T3 as at T0, only cleaner and better cut.

### Facial expression and emotion

The face is the focal point at 3 heads, so emotion is cheap variety: a 1-2 px
change in brow, eyelid or mouth reads at 64 px and costs no new pixels of gear.
Use it, but keep it on a short leash. The vocabulary is seven expressions plus one
signature preset per path; anything outside that set is drift.

**Seven expressions.** Emotion words alone do not render. Specify each as pixels.

| Expression  | Brows                                  | Eyes                               | Mouth                       | Optional                  |
| ----------- | -------------------------------------- | ---------------------------------- | --------------------------- | ------------------------- |
| `neutral`   | Level, 1px                             | Open at baseline, about 3px        | 3px level line              | None                      |
| `wary`      | Inner tips raised 1px, outer down      | Narrowed to 2px, gaze to one side  | 3px flat, slightly down     | Chin dip via bearing      |
| `focused`   | Inner tips lowered 1px toward the nose | Upper lid down 1px, pupils centred | 4px flat/set                | Jaw forward via bearing   |
| `confident` | One outer brow raised 1px              | Level, lids relaxed                | 3px line, one corner up 1px | None                      |
| `joyful`    | Both brows raised 1px                  | Lower lids raised, 2px tall        | 4px curve up or small open  | 2px blush from skin-light |
| `strained`  | Inner brows pinched, 1px               | Squeezed to 1px or shut            | 3px open or gritted         | 1px sweat from highlight  |
| `weary`     | Outer ends droop 1px                   | 1px slit or closed line            | 2px slack or slightly open  | None                      |

Expression lines use the shared outline `#241C20`; blush uses the shared skin ramp;
sweat or tear uses the shared highlight `#FFF3D6`. Never add a colour. The
32-colour cap still applies, and expression never changes eye shape family, eye
spacing, eye colour, brow baseline, mouth baseline or face geometry.

**Costume expression ladder.** The face grows with the bearing, not against it.

| Costume | Default expression                                 | Tie to bearing              |
| ------- | -------------------------------------------------- | --------------------------- |
| T0      | `wary`                                             | Guarded, chin slightly down |
| T1      | `neutral`                                          | Settled, squared            |
| T2      | `confident`                                        | Commanding, chin up         |
| T3      | Path signature, or `confident`/`joyful` for reveal | Authoritative, unhurried    |

**State mapping.** Reactive states win over the costume default; action states use
the costume default with a state cue.

| State    | Expression                                   | Notes                                               |
| -------- | -------------------------------------------- | --------------------------------------------------- |
| `hero`   | Costume default                              | Signature allowed at T2/T3                          |
| `idle`   | Costume default                              | Signature may tint T2/T3; blink is future           |
| `walk`   | `neutral`                                    | Keep subtle                                         |
| `run`    | `focused`                                    |                                                     |
| `attack` | `focused`                                    | Contact frame may switch to `strained` for exertion |
| `cast`   | `focused`                                    | Release frame may use the signature                 |
| `hurt`   | `strained`                                   | Overrides the costume default                       |
| `defeat` | `weary`                                      | Closed eyes allowed                                 |
| `emote`  | `joyful`, `confident`, or signature          | One expression held across the clip                 |
| `reveal` | `confident`, resolving to signature/`joyful` | Final frame at peak                                 |

Hold one expression for the run of a state and change it only at a state
transition or a named keyframe (attack wind-up `focused` -> contact `strained` ->
recovery `focused`).

**Per-path signature presets.** A signature is a base expression plus a pixel
quirk, not an eighth expression. Use it for the T3 hero, the path's emote, and
where the path's identity calls for it.

| Path                   | Signature  | Base        | Pixel quirk                                             | Used by                            |
| ---------------------- | ---------- | ----------- | ------------------------------------------------------- | ---------------------------------- |
| STR / DEX Fighter      | Resolute   | `focused`   | Inner brows down 1px, mouth set 4px, level stare        | T3 hero, salute emote              |
| STR / INT Paladin      | Serene     | `neutral`   | Brows soft or raised 1px, level lids, gentle 4px mouth  | T3 hero, blessing emote            |
| STR / CHA Magus        | Intense    | `focused`   | One inner brow down 1px, sharp narrow eyes              | Cast, T3 hero, rune-flourish emote |
| DEX / STR Rogue        | Sly        | `confident` | One lid half-lowered, one mouth corner up 1px           | T3 hero, taunt emote               |
| DEX / INT Alchemist    | Curious    | `neutral`   | One brow up 1px, eyes wide 1px, small open mouth        | T3 hero, inspect emote             |
| DEX / CHA Bard         | Bright     | `joyful`    | Brows up, eyes smile-narrowed, open 4px smile           | T3 hero, bow emote                 |
| INT / STR Warpriest    | Grim       | `focused`   | Both brows low and pinched, eyes narrow, tight mouth    | T3 hero, war-chant emote           |
| INT / DEX Investigator | Analytical | `focused`   | One brow up 1px, narrowed eyes, flat mouth              | T3 hero, note-tap emote            |
| INT / CHA Mesmerist    | Unsettling | `confident` | Half-lowered lids, faint asymmetric smile, steady stare | T3 hero, beckon emote              |
| CHA / STR Skald        | Boisterous | `joyful`    | Brows up, crinkled eyes, open grin                      | T3 hero, toast emote               |
| CHA / DEX Swashbuckler | Arch       | `confident` | One brow high, one lid low, one-corner smirk            | T3 hero, flourish-bow emote        |
| CHA / INT Oracle       | Distant    | `neutral`   | Unfocused gaze, level lids, serene mouth                | T3 hero, prophecy emote            |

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
Generate an image: a semi-chibi pixel-art {class_lower} in the hero pose described below, centred on
a flat uniform {field} field. Lossless PNG output.
Render as pixel art on a consistent square block grid: large crisp pixel blocks, so the
sprite reads as clean low-resolution pixel art at any display size. Keep every edge, outline and
shading step on that block grid: hard square edges, flat cel-shaded steps, uniform dark outline
2 logical pixels thick, detail stopping at one block.
Semi-chibi proportions: exactly 3 heads tall. The head is one third of the standing height and
about 36-42 logical pixels tall; the figure fills about 90% of the canvas height with a thin border.
The body is two head-heights with short compact limbs. Cel-shaded, 3-4 tone ramps, 32 colours
maximum.
A still frame with a crisp frozen pose. The character uses only the palette hexes below; the
flat background is the only field colour in the image, and every character form is edged in the
dark outline so it separates cleanly from the field.
Match the master sheet's head size, total height, gender presentation and face cues; take every
garment from the Kit line, not from the master sheet; the figure reads as the stated gender at
small size.

CHARACTER: {category_sentence}
Gender: {gender}
Appearance: {appearance}
Physique: {physique}
Bearing: {bearing}
Expression: {expression} - {expression_pixels}.
Kit: {gear}.
Silhouette: {silhouette}.
Effects: {effects}.
Prop orientation: {prop_orientation}.

HERO POSE: {hero_pose}
- Exactly one figure with two separate arms and two separate legs, each traced to a visible
  hand or foot. The shared ground line is the compositing anchor: both feet rest on it, or both
  feet clear it by the pose's stated hover height, with both feet visible and separated.
- Two separated hands with readable wrists: one hand may hold the single held item while the other
  rests free or supports it; both hands may be free (at most one held item).
- Keep the held item and face clear and unobstructed, with the silhouette's visible change
  left where the arm cannot hide it.
- Keep the head as CHARACTER and Silhouette name it, with any named headwear worn in its named
  state (down, open, absent).
- Keep every worn prop close to the body at its named place; a back-worn shield shows its rim and
  straps, not its decorated face.
- Hold the weapon scaled to the chibi body and clear of the body: grip in the fist, business end
  away from the body, readable face toward the camera, and long axis in the image plane, not along
  the camera axis; a thrust may foreshorten only while the tip reads.

COLORS: {path_palette}. List only the slots this costume uses: T0 has no accent trim and no effect, so it omits the Accent and VFX ramps. These hexes override any colours sampled from the reference.

VFX CAP: {vfx_cue}

VIEW: three-quarter perspective from slightly above, body turned about 45° toward camera-right, logical direction s. Keep the head turned toward camera and the torso within this three-quarter view.
```

The block above is the prompt shell. Omit the `Prop orientation:` line when the costume has no held or worn prop. Add reference lines directly above `CHARACTER:`:

- `MASTER SHEET: {master_sheet_line}` on every costume, T0 included, and attach the frozen master sheet as the identity anchor.
- `STRUCTURE: {blockout_line}` on a separate line only where the model accepts compositional (structural) guidance, and attach the costume blockout.
- `PREVIOUS COSTUME: {reference_line}` at T1-T3 for gear continuity only when the model accepts an extra reference; leave it out at T0.

Keep the roles separate: structure comes from the blockout, identity from the master sheet, and style and pixel scale from the prompt. If the model cannot take both, attach the master sheet and use the blockout as a QA silhouette guide only.

### Hero pose bands per path

The canonical sprite is not a passive idle. It is a **hero pose**: a frozen action beat that shows the path at its most characteristic - mid-swing, mid-cast, mid-charge or mid-battle - and still reads as a clean silhouette at 64 px. Each path has a **pose band** of five or more hero poses split into two sets: a **guarded set** (`G1`, `G2`, plus any added guarded entries) and an **extended set** (`E1`-`E3`). Every entry carries one **silhouette archetype** from the list below. For each costume, select one entry from the set its tier allows, apply the costume's `{bearing}`, and record the choice. Pose therefore varies across paths, across costumes of the same path, and across the entries within one tier; the person does not.

Hero poses may be dramatic, but they are always still frames: no motion blur, no smear, no speed lines baked into the sprite. The action is carried by torso line, limb arrangement, grip shape and head direction, not by painted motion. The pose fixes geometry; `{bearing}` supplies condition, posture, weight, weapon height and commitment. The pose never states weight or weapon height, and `{bearing}` never changes the limb arrangement.

Band rules:

- Every pose in a band must look cool as a freeze-frame and read at 64 px display size, staying inside the path's silhouette signature.
- **The archetype is the primary difference, not which hand is forward.** Seven archetypes cover the readable shapes at 3 heads:
  - `coil` - mass low and tight to the torso; elbows in, hands inside the body outline, shoulders rounded.
  - `column` - mass vertical and narrow; arms stacked on or near the body centreline, shoulders level.
  - `diagonal` - mass on a high-low diagonal; one arm high, one arm low or back, shoulders tilted.
  - `cross` - mass broken by an arm crossing the torso; hips and shoulders counter-rotated, head turned opposite.
  - `open` - mass spread wide; arms away from the torso at or above shoulder width, chest broad.
  - `reach` - mass on a long forward line; near arm extended away from the body, torso pitched, horizontal read.
  - `recoil` - mass withdrawn; torso leans away, elbows tucked or arms drawn behind the hips, chin tucked, narrow front read.
- A band uses at least five distinct archetypes, one per entry. If a path grows past five entries, an extra entry may repeat an archetype only when it differs in all of torso pitch, head direction and leg contact. T0 and T1 must use different archetypes, and T2 and T3 must use different archetypes. Never assign the same archetype to consecutive costumes.
- `coil`, `cross` and `column` all read as compact. Two compact entries may pair only if they differ in at least two of torso line, head direction and foot contact, and the pair passes the 64 px black-shape test below. The T0 to T1 change must alter the silhouette, not just which hand is forward.
- Each entry states five things: torso pitch and twist, lead-arm line, off-arm line, head direction, and leg contact. Leg contact means both legs and both feet, not just one knee; an entry may specify flat, ball or toe contact, or a hover with both feet clear of the ground line. Hand lines mean two distinct hands, not "hands close" as one mass. The ground line and stance height — the standing figure's total height — are the compositing anchor and may not change from the path baseline; foot spacing, contact type and hover height may change with the pose. Weight and weapon height remain with `{bearing}`.
- Every pose must be satisfiable by two hands; the kit decides what is held, the pose only decides the grip shape.
- The pose names no prop and no effect. Describe hand shape, torso line, arm line, head direction and contact only; the kit line supplies the object and the VFX line supplies the effect, and a pose never invents an effect, projectile or second character. A generic "vertical grip" or "vertical shaft" is a hand shape, not a prop name.
- A hand may cross the torso only where the costume's visible change is elsewhere (see the occlusion rule below).
- T0 and T1 select from the guarded set; T2 and T3 select from the extended set. Never render an overhead or fully extended action at T0.
- A pose may be a hover variant where the path concept supports levitation: keep the torso and arm lines, lift both feet clear of the ground line by a stated height, keep both feet visible and separated, and add no ground shadow. Keep the whole figure inside the native frame; a hover does not scale or crop the character. Record the hover height in the pose text and keep it constant across frames of a state.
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

Combat and cast states may hold a weapon in action; the idle holds at most one.

Props are described by hand position, never by name. The pose says where the
hands are and what shape they hold, not what they hold - the kit line decides
that per costume. "Both hands stacked as though resting on the top of a vertical
shaft" works for a light mace at T0 and a relic warhammer at T3; "warhammer held
head-down" only works for one of them.

Occlusion rule: a weapon or hand may cross the torso only when that costume's visible change is carried somewhere it cannot hide - shoulders, trim, belt, or silhouette. At 3 heads the torso is still the largest surface, so a raised palm over the chest erases the armour progression the costume exists to show. Where a pose risks this, keep the hands at waist height or below and let the accessory hang clear of the body.

### Prop orientation and facing

The pose states hand shape and the kit states the object, but neither states which way the object points, so the generator guesses and props come back edge-on, reversed, mirrored or aimed at the camera. Every held or worn prop states three things in short positive words: its **grip or mount**, its **business end or readable face** (tip, head, face, bell, soundboard or emblem), and the **face that turns toward the camera** in the fixed three-quarter view. Record the clause in `{prop_orientation}`; keep it out of `{hero_pose}`, which names hand shape only.

Universal rules:

- **One axis, two ends.** A hafted, bladed or rod-shaped prop runs grip to business end on one straight axis, with the business end away from the body. Name both ends so the generator cannot choose which end is the head. For a non-linear prop, the family row below defines the axis.
- **Keep the long axis in the image plane.** A haft, blade, staff, bow limb or instrument neck lies in the picture plane, not along the camera axis. A prop aimed at the camera foreshortens to a stub; keep it in the picture plane so its full length reads. A thrust or lunge may foreshorten along the aim line only when the tip still reads at native size.
- **Turn the readable face toward the camera.** The readable side of each prop faces the camera: shield front and boss, blade flat, axe cheek, hammer head in profile, lute soundboard, horn bell and banner emblem. Put the striking edge or face where its silhouette reads. Never show the identity face edge-on or turned to the character.
- **Grip follows anatomy.** The fist closes around the grip with the haft axis through the palm, thumb and fingers wrapping opposite sides, and the wrist straight on the forearm. The hand never sits on the blade, over the boss, or pinched between shield and arm.
- **Respect the 3/4 turn.** With the body turned about 45° toward camera-right, a near-arm prop sits slightly forward and turns its readable face toward the camera, roughly 10-20° off the image plane for a flat prop; a far-arm prop shows the same face with a narrower ellipse. Do not flatten a prop dead-on against a turned body, and do not swing it fully side-on.
- **Worn stays worn.** A sheathed blade shows its hilt and a short scabbard line; a back-worn shield shows its rim and straps, not its decorated face; a horn on a chest strap shows its bell. Worn props hug the body and never become a second held item.
- **One of each.** One head per haft, one blade per hilt, one face per shield, one neck per instrument. Reject a doubled blade, a second head, or a spare floating weapon.

| Prop family                                 | Grip or mount                                                                                                                      | Business end or readable face                                                                        | 3/4 check                                                                                                           |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Shield, carried (strapped)                  | off forearm through the enarmes on the shield's back; fist on an enarme behind the shield face                                     | front face and boss toward the camera and the threat, crest upright                                  | a front-facing disc, slightly elliptical, rim unbroken; never edge-on or back-out                                   |
| Heater shield, carried (hand strap + guige) | fist on the hand strap behind the face; guige around the neck carries the weight; forearm behind the shield, not through an enarme | flat painted front face and crest toward the camera and the threat; rim upright, tall heater outline | a front-facing flat shield, slightly elliptical, held close to the body; never edge-on or back-out; no central boss |
| Buckler, carried (centre-grip)              | fist behind the boss on the centre grip; forearm outside the shield                                                                | front face and boss toward the camera and the threat, rim upright                                    | a front-facing disc, slightly elliptical; never edge-on or back-out                                                 |
| Sword / dagger / rapier, standard grip      | fist on the hilt, pommel outside the little finger, crossguard just past the fist                                                  | blade along the hand line, tip away from the body; blade flat 30-45° to camera so the width reads    | one straight blade, one tip, crossguard square to the blade; no bent or doubled blade                               |
| Sword / dagger, reverse grip                | fist on the hilt, pommel outside the thumb side, blade running down past the little-finger side                                    | tip down, back or across the body within the image plane; blade flat toward the camera               | one straight blade, one tip; the reverse grip is deliberate, not a reversed or floating blade                       |
| Axe                                         | haft in one or both fists                                                                                                          | head at the far end; flat cheek of the head toward the camera, bit and poll on the silhouette        | head in profile; never edge-on, never end-on, never hidden behind the fist                                          |
| Hammer / mace                               | haft in one or both fists                                                                                                          | head at the far end; head in profile so the mass, flanges or faces read                              | head in profile with its mass, flanges or faces spread in the image plane; never end-on or hidden behind the fist   |
| Staff / polearm                             | one or both fists spaced on the shaft                                                                                              | head or ferrule at the top, planted butt at the bottom, or head along a thrust line                  | one straight shaft along the arm or stance; no bow, no telescoping, head not aimed at the camera                    |
| Wand / focus rod                            | fist, butt just below the little finger                                                                                            | tip away from the hand along the forearm line, tip exposed                                           | a short clear line with a visible tip; never aimed at the camera                                                    |
| Crossbow                                    | stock in the fist or slung at the belt                                                                                             | limbs and bolt channel across the body, bolt along the aim line                                      | limbs spread in the image plane, not edge-on; no folded or reversed limb                                            |
| Bow                                         | bow hand on the grip at the riser, string toward the archer                                                                        | limbs vertical in the image plane, string and nock toward the body                                   | limbs and string both read; never edge-on or turned sideways                                                        |
| Lute / guitar-like instrument               | hand on the neck                                                                                                                   | soundboard toward the camera; neck up and out                                                        | soundboard full and strings readable, not edge-on                                                                   |
| Harp                                        | hand on the frame or neck                                                                                                          | strings and frame toward the camera; soundbox to the side                                            | strings, neck and column read; not edge-on                                                                          |
| Horn                                        | hand on the mouthpiece end, or horn on its chest strap                                                                             | bell toward the camera and away from the chest                                                       | bell and curve read; not edge-on or hidden under the arm                                                            |
| Banner / planted pole                       | pole in the fist or planted at the side                                                                                            | cloth and emblem toward the camera, hanging on the far side of the pole                              | cloth reads as a rectangle, not a line; pole behind the shoulder, not through the torso                             |
| Orb / floating focus                        | not held; floats at a stated point                                                                                                 | full sphere or disc toward the camera                                                                | disc face-on with no crescent edge; any orbit ring lies in the image plane                                          |
| Book / tome / notebook                      | hand under the spine or cover, or worn at the hip or belt                                                                          | cover or open spread toward the camera; spine and page block read as one mass                        | cover and spine read; not edge-on or fanned open                                                                    |
| Flask / bomb / vial                         | fist around the body                                                                                                               | body toward the camera, stopper or fuse clear of the fist                                            | one container; body and stopper or fuse read; not upside down or hidden in the palm                                 |
| Censer / bead strand                        | chain or cord in the fist, or hanging at the belt                                                                                  | censer bowl below the hand, beads in a short loop                                                    | chain and bowl read as one line; beads do not become a whip or lasso                                                |
| Lens / badge / seal / hanging token         | cord, pin or chain in the fist or at the chest                                                                                     | lens, badge or seal face toward the camera, hanging clear of the chest                               | disc or plate face-on, not edge-on; cord or pin reads as one line                                                   |
| Sling                                       | sling cord in the fist, pouch at the far end                                                                                       | pouch visible at the far end, cords in the image plane                                               | one cord line with a readable pouch; no rigid staff read                                                            |

A prop on the arm is strapped or centre-gripped, not both: the forearm passes behind a strapped shield through its enarmes, while a buckler's fist sits behind the boss on the centre grip. A shield carried on the arm is a failure when turned toward the character's own shoulder, shown edge-on, or shown back-out; a shield worn on the back is the exception and reads by its rim and straps. If the chosen pose cannot satisfy these rules, change the pose entry or move the prop to worn or sheathed; never let the prop clip the body or leave the frame. An unlisted prop still states its grip or mount, its business end or readable face, and its camera-facing read.

Geometry notation: each row states all five required fields — `Torso=` pitch/twist and shoulder line; `Lead=` lead-arm line; `Off=` off-arm line; `Head=` head direction; `Feet=` both legs and both feet with contact (flat, ball, toe, or a stated hover height).

| Path                   | Entry | Commitment | Silhouette | Beat                       | Geometry                                                                                                                                                                                                                                                                                |
| ---------------------- | ----- | ---------- | ---------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| STR / DEX Fighter      | G1    | Guarded    | `coil`     | Low bash                   | Torso=low,turned,fwd shoulders \| Lead=cocked back at hip \| Off=forward at chest \| Head=chin down \| Feet=front flat,knee bent; rear heel flat                                                                                                                                        |
| STR / DEX Fighter      | G2    | Guarded    | `recoil`   | Forward brace              | Torso=leans back,hunched \| Lead=forearm at belt \| Off=forearm over lead at belt \| Head=chin tucked \| Feet=even,both flat                                                                                                                                                            |
| STR / DEX Fighter      | G3    | Guarded    | `column`   | Middle guard               | Torso=upright,square,leaning slightly fwd \| Lead(near)=fist forward at chest height,elbow bent \| Off(far)=forearm vertical in front of the off shoulder,fist at chest height \| Head=level,chin slightly up \| Feet=off-side foot lead,flat; rear foot flat,feet shoulder-width apart |
| STR / DEX Fighter      | G4    | Guarded    | `reach`    | Longpoint probe            | Torso=pitched fwd,square \| Lead(near)=extended forward at chest height,elbow slightly bent \| Off(far)=forearm forward at the off side,fist at shoulder height \| Head=level,forward \| Feet=lead flat,knee bent; rear flat,feet apart                                                 |
| STR / DEX Fighter      | E1    | Extended   | `diagonal` | Overhead cut               | Torso=bladed,pitched fwd,tilted shoulders \| Lead=high above far shoulder \| Off=low,forward \| Head=follows lead hand \| Feet=rear extended,rear flat; front flat                                                                                                                      |
| STR / DEX Fighter      | E2    | Extended   | `open`     | Command plant              | Torso=square,tall \| Lead=high,vertical at shoulder \| Off=out and low \| Head=chin up \| Feet=wide,both flat                                                                                                                                                                           |
| STR / DEX Fighter      | E3    | Extended   | `cross`    | Recover sweep              | Torso=wrung to camera-left \| Lead=swept across waist \| Off=trailing behind shoulder \| Head=over off shoulder \| Feet=lead flat,knee bent; rear flat                                                                                                                                  |
| STR / INT Paladin      | G1    | Guarded    | `column`   | Guard brace                | Torso=upright,square \| Lead=low at hip \| Off=forearm stacked vertical at chest \| Head=chin slightly down \| Feet=even,both flat                                                                                                                                                      |
| STR / INT Paladin      | G2    | Guarded    | `coil`     | Low plant brace            | Torso=bowed,rounded shoulders \| Lead=stacked low at belt \| Off=stacked over lead at belt \| Head=down \| Feet=even,soft knees,both flat                                                                                                                                               |
| STR / INT Paladin      | E1    | Extended   | `diagonal` | Overhead strike            | Torso=pitched fwd,tilted shoulders \| Lead=high above head \| Off=out at shoulder \| Head=up \| Feet=rear extended,rear flat; front flat                                                                                                                                                |
| STR / INT Paladin      | E2    | Extended   | `open`     | Oath lift                  | Torso=tall,chest open \| Lead=raised out/up at shoulder,open \| Off=raised out/up at shoulder,open \| Head=chin up \| Feet=wide,both flat                                                                                                                                               |
| STR / INT Paladin      | E3    | Extended   | `reach`    | Aura stance                | Torso=pitched fwd \| Lead=straight forward at waist \| Off=trailing back at hip \| Head=level \| Feet=rear extended,rear flat; front flat                                                                                                                                               |
| STR / CHA Magus        | G1    | Guarded    | `coil`     | Low guard                  | Torso=turned,slightly hunched,rounded \| Lead=forward at waist \| Off=tight to chest \| Head=level \| Feet=soft knees,both contact                                                                                                                                                      |
| STR / CHA Magus        | G2    | Guarded    | `open`     | Wide guard                 | Torso=square,pitched slightly fwd \| Lead=out and low,camera-right \| Off=open forward at shoulder \| Head=toward off hand \| Feet=wide,rear knee bent,both flat                                                                                                                        |
| STR / CHA Magus        | E1    | Extended   | `reach`    | Mid thrust                 | Torso=bladed,pitched fwd \| Lead=straight forward at chest \| Off=open beside ribs \| Head=level \| Feet=rear extended,rear flat; front flat                                                                                                                                            |
| STR / CHA Magus        | E2    | Extended   | `diagonal` | Rune-lift cast             | Torso=arched back,tilted \| Lead=drawn back low \| Off=high beside head,open palm \| Head=chin up \| Feet=front ball,heel lifted; rear flat                                                                                                                                             |
| STR / CHA Magus        | E3    | Extended   | `cross`    | Spellstrike follow-through | Torso=wrung \| Lead=swept across chest and down \| Off=flung back behind shoulder \| Head=over off shoulder \| Feet=lead flat,knee bent; rear flat                                                                                                                                      |
| DEX / STR Rogue        | G1    | Guarded    | `coil`     | Crouch-step                | Torso=crouched fixed depth,rounded fwd \| Lead(near)=reversed across belly to far hip \| Off(far)=low behind hip \| Head=forward and low \| Feet=deep knees,both contact                                                                                                                |
| DEX / STR Rogue        | G2    | Guarded    | `cross`    | Low read                   | Torso=crouched fixed depth,bladed \| Lead(near)=forearm crossed low,open at far hip \| Off(far)=drawn back at belt \| Head=level forward \| Feet=knees bent,both contact                                                                                                                |
| DEX / STR Rogue        | E1    | Extended   | `reach`    | Mid lunge                  | Torso=low,long \| Lead(near)=straight forward at hip \| Off(far)=back at hip \| Head=level \| Feet=rear extended,rear flat; lead flat                                                                                                                                                   |
| DEX / STR Rogue        | E2    | Extended   | `diagonal` | Vault-step                 | Torso=pitched fwd,tilted \| Lead(near)=high and forward \| Off(far)=swept low behind \| Head=forward \| Feet=lead flat,knee bent; rear toe                                                                                                                                              |
| DEX / STR Rogue        | E3    | Extended   | `open`     | Shadow pivot               | Torso=rotated open,chest to camera \| Lead(near)=wide and low \| Off(far)=wide and back \| Head=over far shoulder \| Feet=lead ball; rear flat                                                                                                                                          |
| DEX / INT Alchemist    | G1    | Guarded    | `coil`     | Low guard                  | Torso=hunched,one shoulder fwd \| Lead(near)=at belt \| Off=low beside near hand \| Head=down over hands \| Feet=soft knees,both contact                                                                                                                                                |
| DEX / INT Alchemist    | G2    | Guarded    | `cross`    | Crouched read              | Torso=crouched fixed depth,wrung \| Lead(near)=cocked beside ear \| Off=at belt \| Head=tilted away from near hand \| Feet=rear knee bent,both contact                                                                                                                                  |
| DEX / INT Alchemist    | E1    | Extended   | `diagonal` | Overhand throw             | Torso=twisted back,tilted \| Lead(throwing)=cocked high behind head \| Off=at belt \| Head=chin up \| Feet=rear heel flat; front flat                                                                                                                                                   |
| DEX / INT Alchemist    | E2    | Extended   | `reach`    | Reagent-cast               | Torso=pitched fwd \| Lead(near)=forward at shoulder,open high \| Off=forward,low \| Head=level \| Feet=rear extended,rear flat; front flat                                                                                                                                              |
| DEX / INT Alchemist    | E3    | Extended   | `open`     | Follow-through spin        | Torso=rotated open,chest open \| Lead(throwing)=swept down and wide \| Off=flung out and back \| Head=over lead shoulder \| Feet=wide,both flat                                                                                                                                         |
| DEX / CHA Bard         | G1    | Guarded    | `coil`     | Low guard                  | Torso=hips cocked,turned,shoulders in \| Lead(near)=low at side \| Off=at far shoulder \| Head=tilted \| Feet=soft knees,both contact                                                                                                                                                   |
| DEX / CHA Bard         | G2    | Guarded    | `cross`    | Close guard                | Torso=wrung,elbows in \| Lead=drawn across to chest \| Off=at opposite shoulder \| Head=toward near shoulder \| Feet=rear knee bent,both contact                                                                                                                                        |
| DEX / CHA Bard         | E1    | Extended   | `reach`    | Mid strum                  | Torso=pitched fwd \| Lead(near)=forward at waist,fingers open \| Off=swept back \| Head=level \| Feet=rear extended,rear flat; front flat                                                                                                                                               |
| DEX / CHA Bard         | E2    | Extended   | `open`     | Chord-fling                | Torso=chest lifted \| Lead=flung out/up at shoulder,open \| Off=flung out/up at shoulder,open \| Head=back \| Feet=wide,both flat                                                                                                                                                       |
| DEX / CHA Bard         | E3    | Extended   | `diagonal` | Stage sweep                | Torso=turned,tilted \| Lead(near)=swept high across at shoulder \| Off=trailing low behind \| Head=follows near hand \| Feet=lead flat,knee bent; rear flat                                                                                                                             |
| INT / STR Warpriest    | G1    | Guarded    | `column`   | Stacked low grip           | Torso=upright,near shoulder dropped \| Lead=fist stacked at hip \| Off=fist over lead,vertical at hip \| Head=level \| Feet=even,both flat                                                                                                                                              |
| INT / STR Warpriest    | G2    | Guarded    | `recoil`   | Heavy brace                | Torso=leans back,hunched \| Lead=low,behind hip line \| Off=low,behind hip line \| Head=chin tucked \| Feet=soft knees,both contact                                                                                                                                                     |
| INT / STR Warpriest    | E1    | Extended   | `diagonal` | Overhead slam              | Torso=coiled back,tilted \| Lead=overhead to one side \| Off=stacked over lead overhead \| Head=chin up \| Feet=rear heel flat; front flat                                                                                                                                              |
| INT / STR Warpriest    | E2    | Extended   | `open`     | Ground-shout               | Torso=chest lifted \| Lead=driven down/out wide,open \| Off=driven down/out wide,open \| Head=back \| Feet=wide,both flat                                                                                                                                                               |
| INT / STR Warpriest    | E3    | Extended   | `cross`    | Blessing sweep             | Torso=wrung \| Lead(near)=across chest at shoulder \| Off=pressed to opposite shoulder \| Head=over off shoulder \| Feet=lead flat,knee bent; rear flat                                                                                                                                 |
| INT / DEX Investigator | G1    | Guarded    | `coil`     | Low guard                  | Torso=bladed,near shoulder fwd \| Lead(near)=close at hip \| Off=at belt \| Head=level \| Feet=soft knees,both contact                                                                                                                                                                  |
| INT / DEX Investigator | G2    | Guarded    | `column`   | Read-stance                | Torso=upright,elbows in \| Lead=at chest \| Off=over lead at chest \| Head=tilted \| Feet=even,both flat                                                                                                                                                                                |
| INT / DEX Investigator | E1    | Extended   | `reach`    | Mid thrust                 | Torso=low,linear \| Lead(near)=straight forward at shoulder \| Off=back at hip \| Head=level \| Feet=rear extended,rear flat; front flat                                                                                                                                                |
| INT / DEX Investigator | E2    | Extended   | `cross`    | Lunge-recover              | Torso=low,wrung \| Lead(near)=swept down across body \| Off=flung back \| Head=over off shoulder \| Feet=rear straight,rear flat; lead flat                                                                                                                                             |
| INT / DEX Investigator | E3    | Extended   | `open`     | Signal-point               | Torso=chest lifted \| Lead(near)=raised high and forward \| Off=open low behind \| Head=chin up \| Feet=wide,both flat                                                                                                                                                                  |
| INT / CHA Mesmerist    | G1    | Guarded    | `coil`     | Low guard                  | Torso=still,shoulders in,elbows in \| Lead(near)=open palm at chest \| Off=closed,low beneath \| Head=lowered \| Feet=soft knees,both contact                                                                                                                                           |
| INT / CHA Mesmerist    | G2    | Guarded    | `cross`    | Veil-close                 | Torso=wrung \| Lead(near)=up beside far shoulder \| Off=open beside near shoulder \| Head=turned away from near hand \| Feet=rear knee bent,both contact                                                                                                                                |
| INT / CHA Mesmerist    | E1    | Extended   | `reach`    | Mid ward                   | Torso=pitched fwd \| Lead(near)=thrust forward at chest \| Off=open beside head \| Head=level \| Feet=rear extended,rear flat; front flat                                                                                                                                               |
| INT / CHA Mesmerist    | E2    | Extended   | `open`     | Gaze-fan                   | Torso=chest lifted \| Lead=raised out/up beside head,fingers spread \| Off=raised out/up beside head,fingers spread \| Head=chin up \| Feet=wide,both flat                                                                                                                              |
| INT / CHA Mesmerist    | E3    | Extended   | `diagonal` | Mirror-turn                | Torso=arched,wrung \| Lead(near)=swept high across and out \| Off=open low \| Head=over lead shoulder \| Feet=lead flat,knee bent; rear flat                                                                                                                                            |
| CHA / STR Skald        | G1    | Guarded    | `coil`     | Low chant guard            | Torso=shoulders in,elbows in,one hip cocked \| Lead(near)=at chest \| Off=at belt \| Head=chin down \| Feet=soft knees,both contact                                                                                                                                                     |
| CHA / STR Skald        | G2    | Guarded    | `column`   | Low two-hand brace         | Torso=square,near shoulder dropped \| Lead=stacked at hip \| Off=over lead at hip \| Head=level \| Feet=even,both flat                                                                                                                                                                  |
| CHA / STR Skald        | E1    | Extended   | `diagonal` | Mid swing                  | Torso=twisted,tilted \| Lead(near)=swept high across at shoulder \| Off=at chest \| Head=follows near hand \| Feet=lead flat,knee bent; rear flat                                                                                                                                       |
| CHA / STR Skald        | E2    | Extended   | `open`     | War-chant                  | Torso=chest thrown forward \| Lead=flung out/up,open \| Off=flung out/up,open \| Head=back \| Feet=wide,both flat                                                                                                                                                                       |
| CHA / STR Skald        | E3    | Extended   | `reach`    | Follow-through             | Torso=pitched fwd,rotated \| Lead(near)=swept down and forward \| Off=trailing back \| Head=level \| Feet=rear extended,rear flat; front flat                                                                                                                                           |
| CHA / DEX Swashbuckler | G1    | Guarded    | `coil`     | Low guard                  | Torso=hips turned,near shoulder fwd \| Lead(near)=low across belly \| Off=close at waist \| Head=level \| Feet=lead flat; rear toe                                                                                                                                                      |
| CHA / DEX Swashbuckler | G2    | Guarded    | `column`   | Poised guard               | Torso=upright,square \| Lead=at hip \| Off=over lead at hip \| Head=chin up \| Feet=even,both flat                                                                                                                                                                                      |
| CHA / DEX Swashbuckler | E1    | Extended   | `reach`    | Mid lunge                  | Torso=pitched fwd \| Lead(near)=straight forward at shoulder \| Off=thrown up and back \| Head=level \| Feet=rear straight,rear flat; lead flat                                                                                                                                         |
| CHA / DEX Swashbuckler | E2    | Extended   | `diagonal` | Flourish                   | Torso=arched,tilted \| Lead(near)=swept high across \| Off=out and low \| Head=back \| Feet=lead forward,flat; rear flat                                                                                                                                                                |
| CHA / DEX Swashbuckler | E3    | Extended   | `open`     | Riposte spin               | Torso=wrung open \| Lead(near)=flung wide and down \| Off=swept wide behind \| Head=over lead shoulder \| Feet=lead ball; rear flat                                                                                                                                                     |
| CHA / INT Oracle       | G1    | Guarded    | `column`   | Stacked vertical grip      | Torso=upright \| Lead=in front of chest \| Off=over lead,vertical at chest \| Head=chin down \| Feet=even,both flat                                                                                                                                                                     |
| CHA / INT Oracle       | G2    | Guarded    | `coil`     | Veil-close                 | Torso=bowed \| Lead=low in front,palm up \| Off=low in front,palm up \| Head=down \| Feet=soft knees,both contact                                                                                                                                                                       |
| CHA / INT Oracle       | E1    | Extended   | `reach`    | Mid sweep                  | Torso=arched \| Lead(near)=swept forward at chest \| Off=open and low \| Head=level \| Feet=rear extended,rear flat; front flat                                                                                                                                                         |
| CHA / INT Oracle       | E2    | Extended   | `open`     | Prophecy lift              | Torso=chest lifted \| Lead=raised open above shoulder \| Off=raised open above shoulder \| Head=back \| Feet=wide,both flat                                                                                                                                                             |
| CHA / INT Oracle       | E3    | Extended   | `diagonal` | Star-cast                  | Torso=arched,wrung \| Lead(near)=swept high across \| Off=open and low \| Head=over lead shoulder \| Feet=lead flat,knee bent; rear flat                                                                                                                                                |

**Pose contrast test.** Flat-fill the entries of a path in black at 64 px, remove face and colour, and lay them in a row. Compare the entries at one costume tier, so physique growth does not mask a repeated archetype. Any two that cannot be told apart at a glance fail, even when the prose differs. Then do the same for the four costumes actually selected: each adjacent pair must change archetype, or at minimum change torso line and head direction together. If T0 and T1 resolve to one shape, the guarded set is too narrow; add an entry instead of rewording the old one.

### Animation prompt assembly

Animation prompt assembly and frame building live in [Animation](ANIMATION.md); this codex supplies the hero pose, gear, VFX cap and physique line it consumes.

### VFX cue per costume

Every prompt carries a concrete `{vfx_cue}`. The generator does not infer intensity from
the costume number, so the cue must cap the render, not restate the concept. The
costume's Effects cell names the shape; this table only limits its size and count.

| Costume | Intensity | `{vfx_cue}`                                                                                                                                                                                                                 |
| ------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T0      | None      | Flat lighting with palette speculars on the metal only                                                                                                                                                                      |
| T1      | Local     | One small coloured accent on the gear (weapon, shield rim, lens, or harness) plus at most one readable class effect; keep it behind the silhouette                                                                          |
| T2      | Strong    | One dominant effect no larger than the head, plus at most one thin accent (censer, trail, or spark group). Must not cover face or weapon                                                                                    |
| T3      | Full      | One dominant effect up to one body-width overall, extending no more than one head-width beyond the silhouette, plus at most three secondary accents (ground ring, spark group, plume, or trail). Never cover face or weapon |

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

| Placeholder            | Source of truth                         | Rule                                                                                                                                                                                             |
| ---------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `{class_lower}`        | Path section heading                    | Class inspiration in lowercase, no article (e.g. `fighter`, `oracle`).                                                                                                                           |
| `{costume}`            | Costume row                             | `T0`-`T3`; manifest, filenames and review only, never prompt text.                                                                                                                               |
| `{rank_title}`         | Costume row                             | Display label; manifest only, folded into `{category_sentence}` only when the word is a visual role.                                                                                             |
| `{category_sentence}`  | Path section                            | Path identity, build and posture as one visual sentence, taken verbatim; never name a T0 weapon the kit lacks, never state armour weight.                                                        |
| `{appearance}`         | Identity persistence                    | Face, eye colour, hair hue and 3-tone ramp, skin and the costume's hair form in plain English. Set at T0 and copy unchanged; gender lives in `{gender}`; the hair form may vary inside the band. |
| `{gender}`             | Gender presentation                     | One of two presentations plus its pixel cue clause, verbatim from the gender cue table. Set at T0 and copied unchanged.                                                                          |
| `{physique}`           | Physique ladder                         | The costume's clause verbatim; owns width, chest depth and limb thickness only, never height, head, stance or contact.                                                                           |
| `{bearing}`            | Costume Posture / Condition cells       | Condition, posture and readiness in one clause; owns weight, weapon height and commitment, not expression.                                                                                       |
| `{expression}`         | Expression vocabulary / signature table | One of seven expressions or a path signature; the manifest/review key.                                                                                                                           |
| `{expression_pixels}`  | Expression vocabulary table             | The matching brow/eye/mouth clause plus any signature quirk.                                                                                                                                     |
| `{silhouette}`         | Costume Silhouette cell                 | Verbatim; the gear and armour shape or, for magic paths, the spell.                                                                                                                              |
| `{effects}`            | Costume Effects cell                    | Verbatim; names the VFX shape, capped by `{vfx_cue}` and coloured from the path VFX ramp.                                                                                                        |
| `{gear}`               | Costume Kit cell                        | Verbatim; the only place the weapon is stated.                                                                                                                                                   |
| `{prop_orientation}`   | Prop orientation table                  | Derived per held or worn prop as a short positive clause naming the grip or mount, the business end or readable face, and the camera-facing read; omit when nothing is held or worn.             |
| `{path_key}`           | —                                       | Lowercase hyphenated stat pair (e.g. `str-dex`); manifest and repo paths only.                                                                                                                   |
| `{motion_cue}`         | [Animation](ANIMATION.md) section 3     | Path motion cue, animation states only.                                                                                                                                                          |
| `{master_sheet_line}`  | Master sheet asset                      | Identity reference line; attached on every costume including T0. Style and pixel scale come from the prompt, not the reference.                                                                  |
| `{blockout_line}`      | Costume blockout asset                  | Compositional (structural) guidance line; attached only where the model supports it.                                                                                                             |
| `{reference_line}`     | Previous costume PNG                    | Optional T1-T3 gear-continuity line; absent at T0.                                                                                                                                               |
| `{path_midtones}`      | Hex palettes (mid tones)                | The mid tone of each slot - cloth, accent, metal, skin, hair, VFX - used as flat blockout colours.                                                                                               |
| `{view}`               | Hero pose direction                     | Always three-quarter, direction `s`; other directions are derived later.                                                                                                                         |
| `{hero_pose}`          | Path pose band                          | Selected entry verbatim (a hover replaces the contact clause); guarded set T0/T1, extended set T2/T3; record `pose_variant` and `pose_archetype`.                                                |
| `{frame_pose}`         | Animation build                         | One explicit animation-frame pose, e.g. `contact pose, left leg extended forward, right leg behind on the toe, arms swinging opposite the legs`.                                                 |
| `{vfx_cue}`            | VFX cue table                           | Costume row verbatim; an intensity cap on size and count, not a second effect.                                                                                                                   |
| `{path_palette}`       | Hex palettes                            | Only the slots the costume uses, hex verbatim; T0 omits Accent and VFX.                                                                                                                          |
| `{field}`              | Key field colour (Canvas section)       | The path's flat field hex: `#FF00FF` by default, or the `#00FF00` fallback when the path palette sits inside the magenta key's 24-unit exclusion zone; used verbatim as the flat background.     |
| `{state}`              | —                                       | `hero`, `idle`, `walk`, `run`, `attack`, `cast`, `hurt`, `defeat`, `emote`, `reveal`.                                                                                                            |
| `{i}`, `{frame_count}` | —                                       | Frame index and total for state animations.                                                                                                                                                      |

`{master_sheet_line}`, `{blockout_line}` and `{reference_line}` describe the images actually attached, never the workflow. Use a short positive instruction for each:

- Master sheet, attached on every costume: `Use the attached master sheet as the identity anchor only: keep the face structure, gender presentation and cues, eye colour and spacing, skin, hair hue and 3-tone ramp, and head-to-body proportions. Take style and pixel scale from this prompt's block grid, and keep the COLORS hexes authoritative over any colours sampled from the reference. The master sheet is a frontal reference, so take the camera and body pose from the blockout.`
- Blockout, attached where the model accepts structural guidance: `Use the attached blockout for camera, pose, silhouette and mass blocks. Keep the flat field clear of its drawn ground line, floor, shield rings and interior marks; render the character alone.`
- Previous costume, optional at T1-T3 for gear continuity: `Use the attached previous costume as the base for gear and character identity: keep its head shape, face, eye colour, hair hue and 3-tone ramp, skin, and head-to-body proportions; allow the hair style to change inside the path's hair-form band. Take style and pixel scale from this prompt's block grid, and take the pose from the HERO POSE below; grow the physique one step and change only the costume, pose and expression, keeping the same weapon family.`

Wrong: `Match the approved costume T2 sprite` ("approved" and "costume T2" mean nothing to an image model, and it cannot open a file). Right: `Use the attached master sheet as the identity anchor`. The master sheet is the constant identity; the blockout is only structure. Attach both unmodified, because resizing or lossy re-encoding breaks the identity chain.

---

## 3. Stat meanings and path categories

### Stat meanings

| Stat             | Code | Meaning                                                                                                 |
| ---------------- | ---- | ------------------------------------------------------------------------------------------------------- |
| **Strength**     | STR  | Physical power, melee force, carrying capacity, health, stamina, and endurance.                         |
| **Dexterity**    | DEX  | Agility, reflexes, coordination, and precision.                                                         |
| **Intelligence** | INT  | Reasoning, memory, learned and religious knowledge, magic potency, willpower, perception, and insight.  |
| **Charisma**     | CHA  | Force of personality, persuasiveness, leadership, presence, personal style, and innate magic potential. |

The meanings follow the Pathfinder archetypes with two merges: Constitution's health, stamina, and endurance fold into Strength, and Wisdom's willpower, perception, insight, and religious devotion fold into Intelligence. Strength covers physical force; Dexterity covers agility and precision; Intelligence covers reasoning, learned and religious knowledge, magic potency, and insight; Charisma covers presence, persuasion, personal style, and innate magic potential. These meanings guide path identity and avatar appearance; they do not add magic, combat, or scoring mechanics to the app. Visual accents and crests are defined in [Avatar System](../AVATAR_SYSTEM.md).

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

In each path key the first stat is primary and the second secondary. The T0 appositive below each category sentence is appended at T0 only; later costumes use their gear instead.

---

## 4. STR / DEX — Fighter

**Category sentence ({category_sentence}):** A front-line fighter, grounded and defensive, holding a sword and a shield at the ready.

**T0 appositive:** a raw recruit still learning the sword

| Costume | Rank title     | Kit                                                                                    | Silhouette                                                                          | Posture                                                 | Condition                                         | Effects                                              |
| ------- | -------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------- |
| T0      | Squire         | Padded gambeson; wooden training sword; steel-rimmed wooden buckler.                   | Loose tabard over gambeson, no shoulder mass                                        | Hunched, hands close                                    | Patches at both elbows, mud at the boots          | None                                                 |
| T1      | Swordarm       | Half-plate over chain; masterwork longsword; heater shield.                            | Half-plate broadens the shoulder line; heater shield adds a tall mass at one side   | Squared, feet apart                                     | Chain dull under the plate, one strap replaced    | A 2-3 px steel edge along the blade                  |
| T2      | Battle Captain | Full plate with gilt trim and layered pauldrons; enchanted longsword; heraldic shield. | Layered pauldrons plus a short cloak and a banner pole behind the shoulder          | Commanding, chin up, blade lowered and ready            | Immaculate plate, gilt trim bright, mantle clean  | Warm dust at the boots, aura edge on the pauldron    |
| T3      | Grand Marshal  | Plate with gold filigree; relic longsword; bulwark shield with gold rim and crest.     | Layered pauldrons, full cape flaring past the hips, banner pole planted at the side | Authoritative, mid-action, blade raised across the body | Flawless plate, filigree bright, no dust anywhere | Dust plume, steel sparks, crest glow, banner flutter |

---

## 5. STR / INT — Paladin

**Category sentence ({category_sentence}):** An upright, unwavering holy warrior, calm and resolute, carrying a long blade and a tall shield bearing a sun emblem.

**T0 appositive:** an oath-sworn novice guarding a shrine

| Costume | Rank title        | Kit                                                                   | Silhouette                                                          | Posture                                | Condition                                  | Effects                                                |
| ------- | ----------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------ | ------------------------------------------------------ |
| T0      | Oathsworn         | Tabard; longsword; wooden shield.                                     | Loose tabard, tall shield slung across the back                     | Head bowed, hands low                  | Tabard worn at the hem, shield rim chipped | None                                                   |
| T1      | Smitebearer       | Half-plate; smite blade; sacred shield with silver rim.               | Half-plate widens the shoulders; silver-rimmed shield catches light | Upright and square                     | Plate clean, silver rim unblemished        | Gold-white edge on the shield rim                      |
| T2      | Paladin Commander | Gilded plate with mantle; relic blade; heraldic shield.               | Gilded pauldrons plus a dark mantle falling square                  | Commanding, feet set, blade point-down | Immaculate, gilt catching light            | Partial halo arc, radiant ring at the feet             |
| T3      | Radiant Saint     | Radiant plate with white-and-gold regalia; saint's blade; sun shield. | Full mantle flaring past the hips, halo wider than the head         | Authoritative, mid-oath, blade lifted  | Flawless white-gold regalia                | Full halo, radiant ring, gold-white glow on the armour |

---

## 6. STR / CHA — Magus

**Category sentence ({category_sentence}):** A spellblade poised between steel and sorcery, an arcane focus close by.

**T0 appositive:** an apprentice spellblade with a training blade and a worn spellbook

| Costume | Rank title          | Kit                                                                         | Silhouette                                                        | Posture                                             | Condition                                   | Effects                                       |
| ------- | ------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------- | --------------------------------------------- |
| T0      | Spellblade Initiate | Scholar robes; training blade; spellbook.                                   | Robe, no shoulder shape, spellbook at the hip                     | Guarded, blade low                                  | Robe patched at one cuff, ink on the sleeve | None                                          |
| T1      | Spellstrike Magus   | Mithral shirt over coat; spellstrike blade; bonded focus.                   | Mithral shirt and small pauldrons, focus orbiting at the shoulder | Poised, both feet even, off-hand close to the chest | Mithral clean, seams bright and evenly set  | A short rune trail on the blade               |
| T2      | Archmagus           | Mithral half-plate with rune-etched pauldrons; bonded sword; greater focus. | Rune-etched pauldrons, arcane mantle, wider focus orb             | Commanding, blade forward                           | Immaculate, runes glowing steadily          | Rune ring around the blade, arc to the ground |
| T3      | Sword Sage          | Archmage regalia over half-plate; relic spellblade; orbiting runes.         | Full regalia, halo of sigils, cluster of orbiting runes           | Authoritative, mid-cast                             | Flawless regalia                            | Full sigil halo, 6-8 runes, arcane trail      |

---

## 7. DEX / STR — Rogue

**Category sentence ({category_sentence}):** A hooded thief, crouched and compact, a blade held close and reversed.

**T0 appositive:** a street cutpurse working crowded markets

| Costume | Rank title  | Kit                                                                        | Silhouette                                                        | Posture                         | Condition                                   | Effects                                         |
| ------- | ----------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------- | ------------------------------------------- | ----------------------------------------------- |
| T0      | Cutpurse    | Rags; dagger; hidden pouch.                                                | Rags, hood down, narrow outline                                   | Cowering, hands close           | Rags torn at the knee and elbow             | None                                            |
| T1      | Guild Knife | Studded leather; masterwork dagger; parrying blade.                        | Studded leather with guild trim, short cloak breaking the outline | Crouched but coiled, head level | Leather supple and cared for, studs even    | Teal edge on one dagger, smoke wisp at the feet |
| T2      | Guildmaster | Layered shadowed leather with mithral accents; assassin blade; poison kit. | Layered cloak over mithral accents, hood crest                    | Poised to move, low stance      | Immaculate shadow leather, mithral glinting | Smoke ring at the boots                         |
| T3      | Nightveil   | Mithral-weave shadow leather with cloak; relic daggers; shadow bombs.      | Full shadow cloak flaring wide, veil, crown silhouette            | Blurred into motion, mid-step   | Flawless                                    | Shadow streak, smoke plume, teal glint          |

---

## 8. DEX / INT — Alchemist

**Category sentence ({category_sentence}):** A bomb-thrower with a reagent pouch at the belt and a crossbow slung low.

**T0 appositive:** a tinkering alchemist with a belt pouch of unstable flasks

| Costume | Rank title         | Kit                                                                                  | Silhouette                                                                                                   | Posture                  | Condition                              | Effects                             |
| ------- | ------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------ | -------------------------------------- | ----------------------------------- |
| T0      | Tinkerer           | Alchemist's kit with bombs; sling; light crossbow.                                   | Plain coat, no straps, reagent pouch at the belt                                                             | Hunched over the kit     | Coat singed at one cuff, apron stained | None                                |
| T1      | Mutagenist         | Reinforced coat with harness straps; mutagen rig; repeating crossbow.                | Harness straps and apron widen the outline, goggles pushed up on the forehead, crossbow held across the body | Upright, one hand cocked | Harness clean, vials full              | Amber edge on the harness           |
| T2      | Alchemist Prime    | Master rig with brass fittings and elixir harness; elemental bombs; arcane crossbow. | Full rig with brass fittings, elixir harness across the chest                                                | Commanding, vial raised  | Immaculate, brass polished             | Amber plume, spark at the vial      |
| T3      | Philosopher's Hand | Gilded alchemist rig; philosopher's stone; panacea kit.                              | Gilded long coat flaring past the hips, gauntlet, crown, flask cluster at the hip                            | Authoritative, mid-throw | Flawless gilt                          | Amber burst, sparks, vial arc trail |

---

## 9. DEX / CHA — Bard

**Category sentence ({category_sentence}):** A nimble arcane support caster carrying a hand instrument.

**T0 appositive:** a street minstrel, not yet a performer

| Costume | Rank title  | Kit                                                         | Silhouette                                                    | Posture                          | Condition                            | Effects                                       |
| ------- | ----------- | ----------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------- | ------------------------------------ | --------------------------------------------- |
| T0      | Minstrel    | Leather jerkin; lute; dagger.                               | Loose jerkin, empty outline, lute on a shoulder strap         | Shy, weight back, instrument low | Jerkin patched at both elbows        | None                                          |
| T1      | Blade Bard  | Studded leather; lute; rapier.                              | Studded leather and a stage cloak, note sigil at the shoulder | Settled, open stance             | Clean, stage cloth even              | Two notes drifting from the instrument        |
| T2      | Maestro     | Mithral shirt with gold trim; grand lute; enchanted rapier. | Gold-trimmed mithral, star cloak, baton at the belt           | Commanding, mid-phrase           | Immaculate, gold trim catching light | Star sparkle, note trail                      |
| T3      | Star Orator | Regalia with star mantle; legendary lute; relic rapier.     | Full star mantle flaring past the hips, crown, radiant arc    | Authoritative, mid-performance   | Flawless                             | Note cluster, starburst, glow on the shoulder |

---

## 10. INT / STR — Warpriest

**Category sentence ({category_sentence}):** A divine bruiser, both hands on a warhammer, prayer beads wound around one wrist.

**T0 appositive:** a scarred acolyte with a light warhammer and a prayer book

| Costume | Rank title      | Kit                                                                     | Silhouette                                                                                         | Posture                                        | Condition                                        | Effects                                           |
| ------- | --------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ | ------------------------------------------------- |
| T0      | Acolyte         | Robe; light warhammer; prayer book; prayer beads.                       | Loose robe, no shoulder mass, one wide war sash across the chest                                   | Hunched, heavy, hands close                    | Mend at the sleeve, mud at the boots, dull cloth | None                                              |
| T1      | Blessed Hammer  | Chainmail; warhammer; blessed gauntlets; prayer beads.                  | Chain and blessed gauntlets, censer hanging at the belt                                            | Squared, feet apart, weight settled            | Chain dull but even, gauntlets cared for         | Blue-gold edge on the hammer head                 |
| T2      | High Warpriest  | Gilded plate with tabard; relic warhammer; prayer beads.                | Gilded plate, knee-length tabard, short banner staff planted at the side, cloth to shoulder height | Commanding, chin up, hammer grounded           | Immaculate, gilt bright                          | One ground ring at the feet, censer wisp, no halo |
| T3      | Divine Crusader | God-forged plate with crusader regalia; divine warhammer; prayer beads. | Heavy mantle flaring wider than the hips, floor-length tabard, halo wider than the head            | Authoritative, hammer raised overhead, chin up | Flawless regalia                                 | One ground ring, one halo, 4 sparks, censer plume |

---

## 11. INT / DEX — Investigator

**Category sentence ({category_sentence}):** A controlled investigator in a long coat, a notebook held at the hip and a lens on a cord, careful rather than reckless.

**T0 appositive:** a clerk with a notebook and a chipped dagger

| Costume | Rank title       | Kit                                                                    | Silhouette                                        | Posture                        | Condition                   | Effects                                  |
| ------- | ---------------- | ---------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------ | --------------------------- | ---------------------------------------- |
| T0      | Apprentice Clerk | Notebook; dagger; light armour.                                        | Plain coat, notebook only, lens on a cord         | Guarded, one shoulder forward  | Coat threadbare at the cuff | None                                     |
| T1      | Studied Striker  | Reinforced coat; precision rapier; repeating crossbow.                 | Reinforced coat with a satchel at the hip         | Settled, notebook closed       | Clean, coat well cut        | Clue pulse at the lens                   |
| T2      | Chief Inspector  | Mithral shirt with gold-trimmed coat; dueling rapier; arcane crossbow. | Gold-trimmed coat, badge, command ledger          | Commanding, poised, rapier low | Immaculate                  | Clue pulse and badge spark               |
| T3      | Casebreaker      | Long coat over mithral; relic rapier; truth lens.                      | Long coat flaring past the knee, seal, truth lens | Authoritative, mid-thrust      | Flawless                    | Truth-lens flare, clue spark, gold glint |

---

## 12. INT / CHA — Mesmerist

**Category sentence ({category_sentence}):** A veiled psychic controller in colourful cloth, one empty palm turned outward, gaze fixed and unsettling.

**T0 appositive:** a charming street seer with a wand and a wide hat

| Costume | Rank title    | Kit                                                                     | Silhouette                                                   | Posture                    | Condition                 | Effects                                   |
| ------- | ------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------- | ------------------------- | ----------------------------------------- |
| T0      | Charmspeaker  | Colourful clothes; wooden wand; dagger.                                 | Colourful clothes, veiled hat, narrow outline                | Tentative, hand held close | Clothes faded, hat worn   | None                                      |
| T1      | Mindweaver    | Reinforced robe; iron wand; light blade.                                | Reinforced robe, mirror mask, veils layered at the shoulders | Still, one palm open       | Robe clean, mask unmarked | One hypnotic ring                         |
| T2      | Dreambinder   | Veiled regalia over mithral; crystal wand; dream staff; enchanted gaze. | Veiled regalia, psychic crown, dream staff at the belt       | Commanding, palm out       | Immaculate                | Mirror shards, ring cluster               |
| T3      | Mesmer Archon | Archon's regalia; relic wand; illusion focus.                           | Archon regalia flaring past the hips, crown of whispers      | Authoritative, mid-gaze    | Flawless                  | Full mirror ripple, 6 rings, psychic glow |

---

## 13. CHA / STR — Skald

**Category sentence ({category_sentence}):** A fur-clad war-chanter with an axe at the ready and a horn slung across the chest.

**T0 appositive:** a rowdy war poet with a fur sash and a war horn

| Costume | Rank title   | Kit                                                            | Silhouette                                                            | Posture                     | Condition                  | Effects                           |
| ------- | ------------ | -------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------- | -------------------------- | --------------------------------- |
| T0      | War Poet     | Leather jerkin; axe; war horn.                                 | Fur sash only, plain jerkin, horn across the chest                    | Guarded, chest half hidden  | Jerkin patched, fur matted | None                              |
| T1      | Skald        | Chain shirt; skald's blade; round shield; war horn.            | Chain, skald's cloak, round shield on the back, horn across the chest | Grounded, chest open        | Chain even, cloak clean    | Rune warm-up on the haft          |
| T2      | Rune Chanter | Mithral shirt with rune-etched plates; rune axe; war horn.     | Rune-etched plates, rune mantle across the shoulders                  | Commanding, axe at shoulder | Immaculate, runes glowing  | Sonic ripple from the horn        |
| T3      | Heroic Skald | Runed plate with saga cloak; relic axe; saga shield; war horn. | Saga cloak and wolf-pelt mantle flaring wide, crown, shield crest     | Authoritative, mid-chant    | Flawless                   | Sound wave, rune glow, fur embers |

---

## 14. CHA / DEX — Swashbuckler

**Category sentence ({category_sentence}):** A plumed duelist with hips cocked, rapier in a ready flourish and a small buckler on the off side.

**T0 appositive:** a brash bravo in borrowed finery

| Costume | Rank title        | Kit                                                      | Silhouette                                               | Posture                         | Condition              | Effects                             |
| ------- | ----------------- | -------------------------------------------------------- | -------------------------------------------------------- | ------------------------------- | ---------------------- | ----------------------------------- |
| T0      | Bravo             | Flashy clothes; rapier; buckler.                         | Flashy coat, plume hat, buckler on the off arm           | Brash but guarded, shoulders in | Coat frayed at the hem | None                                |
| T1      | Panache Duelist   | Studded leather; rapier; parrying dagger.                | Studded leather, plume, mirrored buckler                 | Poised, hip cocked              | Clean, leather supple  | Motion arc behind the rapier        |
| T2      | Riposte Legend    | Mithral coat with gold trim; relic rapier; dueling cape. | Gold-trimmed coat, dueling cape at the shoulder          | Commanding, flourish held       | Immaculate             | Cape swirl arc, sparkle             |
| T3      | Legendary Corsair | Long coat over mithral; relic rapier; sea-glass buckler. | Long storm coat flaring wide, tricorn, sea-glass buckler | Authoritative, mid-lunge        | Flawless               | Storm arc, gold sparkle, wind lines |

---

## 15. CHA / INT — Oracle

**Category sentence ({category_sentence}):** A veiled divine caster in robes, a tall staff close at hand and one hand open at the waist.

**T0 appositive:** a wandering seer with a wooden staff and a worn robe

| Costume | Rank title     | Kit                                                             | Silhouette                                                        | Posture                     | Condition                           | Effects                                |
| ------- | -------------- | --------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------- | ----------------------------------- | -------------------------------------- |
| T0      | Seer           | Robes; wooden staff; dagger.                                    | Plain robes, veil, staff close at hand                            | Head bowed, hands low       | Robes worn at the hem               | None                                   |
| T1      | Oracle         | Enchanted robes with silver thread; fate staff; light shield.   | Silver-thread robes, light shield, orb forming at the palm        | Calm, orb hovering          | Clean, silver thread catching light | One fate thread                        |
| T2      | Fatespinner    | Regalia with fate-thread trim; great staff; orb.                | Fate-thread trim, fate cloak across the shoulders, spinning runes | Commanding, staff raised    | Immaculate                          | Spinning rune ring, star glint         |
| T3      | Fate Incarnate | Legendary regalia with star mantle; legendary staff; relic orb. | Star mantle flaring past the hips, crown of stars, relic orb      | Authoritative, mid-prophecy | Flawless                            | Starfall, fate threads, full rune halo |

---

## 16. Asset keys and naming

- Path key: lowercase hyphenated stat pair, such as `str-dex`.
- Costume: `T0` through `T3`.
- State: `hero`, `idle`, `walk`, `run`, `attack`, `cast`, `hurt`, `defeat`, `emote`, `reveal`.
- Direction: `s`, `sw`, `w`, `nw`, `n`, `ne`, `e`, `se` when eight directions are used.

Working prompt assets:

```text
art/avatar/paths/<path_key>/master-sheet.png
art/avatar/paths/<path_key>/costume-t<n>/blockout.png
art/avatar/paths/<path_key>/costume-t<n>/<rank-slug>.png
art/avatar/paths/<path_key>/costume-t<n>/<state>-<direction>-<frame>.png
art/avatar/prompts/<path_key>/costume-t<n>.json
art/avatar/prompts/<path_key>/costume-t<n>-<state>-<direction>.json
```

The final app asset contract maps approved derivatives into `src/assets/` without changing the prompt metadata. Generate each state and direction frame independently with a fixed seed and the costume hero pose as the reference, then composite the frames.

Animation states use one manifest per state and direction. Its `frames` array records each frame's file, prompt hash, parent, status and QA.

### Prompt manifest

One JSON file per path and costume, at `art/avatar/prompts/<path_key>/costume-t<n>.json`. It records everything needed to reproduce the sprite and to detect drift.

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
  "pose": "Torso=low,turned,fwd shoulders | Lead=cocked back at hip | Off=forward at chest | Head=chin down | Feet=front flat,knee bent; rear heel flat",
  "expression": "wary",
  "expression_pixels": "inner brow tips raised 1px, eyes narrowed to 2px, mouth a 3px flat line",
  "expression_source": "costume",
  "signature": null,
  "vfx": "<the vfx_cue row text used, verbatim>",
  "prop": "wooden training sword",
  "prop_orientation": "held sword: hilt in the fist, blade tip away from the body along the hand line, flat 30-45 degrees to camera; buckler on the off forearm, face and boss toward camera",
  "palette": "str-dex",
  "field": "#FF00FF",
  "build_profile": "martial",
  "physique": "soft",
  "hair": { "form": "cropped", "hex": "#4A3328" },
  "eye": { "hex": "#E8B84B" },
  "headwear": "none",
  "visor": "n/a",
  "face_visible": true,
  "gender": "masculine",
  "gender_cues": "squared jaw, flat chin, thick level brows, no lash line, flat mouth, straight hairline",
  "skin": "mid",
  "qa": {
    "limbs": "pass",
    "hands": "pass",
    "neck": "pass",
    "props": "pass",
    "physique": "pass",
    "gender": "pass",
    "reviewed_at": "2026-12-06T13:05:00+08:00"
  },
  "master_sheet": "art/avatar/paths/str-dex/master-sheet.png",
  "blockout": "art/avatar/paths/str-dex/costume-t0/blockout.png",
  "reference_mode": "master+structure",
  "prompt_hash": "sha256:<hex>",
  "source_image": "art/avatar/paths/str-dex/costume-t0/squire.png",
  "generated_at": "2026-12-06T12:40:00+08:00"
}
```

Field rules:

- `palette` is a key into the hex tables, never a copy; `prompt_hash` is the SHA-256 of the fully rendered prompt; and `seed` + `model` + `prompt_hash` is the reproduction triple (without all three a rerun is a re-roll).
- `master_sheet` and `blockout` are relative paths to the references actually attached; `reference_mode` is `master`, `master+parent`, `master+parent+structure`, `master+structure` or `master+structure+previous`, and states which roles the model honoured.
- `field` is the flat background key rendered into the prompt (`#FF00FF` by default, or the `#00FF00` fallback when the path palette is too close to magenta); it is copied unchanged across a path's costumes and states.
- `pose_variant` names the selected band entry (`G1`, `G2` and any added guarded entry, `E1`-`E3`), `pose_archetype` its silhouette key, and `pose` the entry text after `{bearing}` is layered. T0/T1 use guarded, T2/T3 extended, adjacent costumes never share an archetype, and every animation frame reuses the approved costume hero as parent.
- `expression` is one of the seven expressions or a path signature, `expression_pixels` is the rendered clause, `expression_source` is `costume`, `state` or `emote`, and `signature` names the preset or is `null` (review metadata, not a prompt field).
- `face_visible` is `false` for a closed visor or full helm, but `expression` is still recorded and matches the paired face-visible frame.
- `hair`, `eye`, `gender`, `gender_cues`, `skin` record the T0 roll and are copied unchanged; `hair.form` is costume-specific inside the band; `eye.hex` must come from the path palette; `gender` is `masculine` or `feminine` and `gender_cues` is the frozen cue clause from the gender table.
- `build_profile` is `martial` for `Heavy`/`Medium` and `agile` for `Light`; `physique` is the costume key for that profile (`soft`/`toned`/`broad`/`powerful` or `slight`/`wiry`/`dense`/`taut`), one step per costume, never skipped, repeated or reversed.
- `headwear` is `none`, `circlet`, `hood`, `veil`, `coif` or `helm`; `visor` is `open`, `closed` or `n/a`. `hair.hex` and the face values stay the rolled values even when the visor is closed.
- `source_image` is relative so a later publish step into `src/assets/` needs no metadata rewrite; non-hero states and directions carry their own manifest per frame, with the costume hero manifest as the parent reference.
- `prop` names the single held item taken from the costume kit, or `null` when both hands are free; `prop_orientation` is the rendered grip-or-mount, business-end and camera-face clause and is omitted when there is no held or worn prop. A held item that is not in the kit, or an orientation that does not name the grip or mount and the camera-facing read, is invalid.
- `qa` records the corpus pass for the frame: `limbs`, `hands`, `neck`, `props`, `physique` and `gender` are `pass` or `fail`, `reviewed_at` is the review time, and a `fail` blocks approval and parent use.

Validate them with a script, not by eye: assert every manifest names a path key that exists in the palette table, a costume in `T0`-`T3`, a rank title that belongs to that path and costume, a `pose_variant` that exists in the set its costume tier allows, a `pose_archetype` that matches the selected entry, adjacent costumes that do not share an archetype, a `build_profile` that matches the path's Armor mapping, a `physique` that matches the costume step for that profile, no skipped or reversed step across the four costumes, an `expression` in the path's allowed set, a state/expression combination that matches the mapping table, a `prop` that is present in the costume kit or `null`, a `prop_orientation` that names the grip or mount, the business end or readable face, and the camera-facing read when a prop is held or worn and is absent otherwise, a `gender` in `{masculine, feminine}`, a `gender_cues` clause consistent with that presentation, valid `master_sheet`/`blockout` paths and a `reference_mode` in its allowed set, a `qa` object whose `limbs`, `hands`, `neck`, `props`, `physique` and `gender` are all `pass`, and a `prompt_hash` that matches the file it claims to describe.

The validator exempts manifests approved before 2.29, which predate `prop`, `prop_orientation` and `qa.props`, until their next re-review; adopt the 2.29 template on the next re-render.

---

## 17. Prompt QA checklist

**Identity and scale**

- [ ] Head size, face, eye colour, hair hue and 3-tone ramp, skin and total height are identical across all four costumes; only width, chest depth, limb thickness and the pose's hover offset change.
- [ ] Hair form may differ by costume, but hue and ramp are identical and the face and eye colour are unchanged; neutral T0 and T3 faces match in eye shape, spacing, colour, brow/mouth baseline and geometry.
- [ ] Gender presentation matches the T0 roll and the `{gender}` / `gender_cues` clause; the path's masculine and feminine T0 neutral renders read as different people from the head alone at 64 px; no costume, state or visor re-rolls it.
- [ ] Martial T3 shoulder width is at most `1.25x` T0; agile T3 at most `1.10x` T0; width is monotonic with no height or head scaling, and body mass is constant across frames of one state.
- [ ] Reference line freezes head, face, gender presentation and face cues, eye colour, hair hue, palette, pixel scale, total height and standing height, asks for one physique step, and says the pose changes instead of copying the attached limbs.
- [ ] Native render is set in the pipeline to square 1024x1024; the prompt asks for pixel art with large crisp blocks and a 2-logical-pixel outline, no anti-aliasing or sub-pixel detail; the delivered file is the native render, and reads at 64 px.
- [ ] Head is 36-42 logical px (3-head proportion); face structure, eye shape and spacing, and hair form still read at 64 px.
- [ ] A master sheet exists, follows the master-sheet template (3-head, three-quarter, recorded gender and palette) and is attached as identity on every costume; where supported, the blockout matches the approved pose and carries flat slot colours with no face, shading or interior detail.

**Physique and costume**

- [ ] Path key, class inspiration, role, range, power source and armor weight match the category table.
- [ ] Physique matches the path's build profile and the costume step; one step per costume from T1, no skip, repeat or reverse.
- [ ] Category sentence, T0 appositive, kit and silhouette name only gear present in that costume row; weapon family and apparel match the path and costume, with no costume-inappropriate armor.
- [ ] Silhouette matches the path and differs from every other path (shield-forward, flourish and planted-staff reads are the easiest to confuse); no second path's signature.

**Palette and keying**

- [ ] Palette stays inside the path hexes; no new colours for muscle or VFX, and the 3-tone skin and cloth ramps carry shading.
- [ ] Every palette hex is at least 25 units from the chosen `{field}` key; the rolled hair ramp replaces the shared hair ramp in the allowed set; effect prose uses warm or cool tints, never grey.
- [ ] Generated on a flat `{field}` field with no gradient or shadow, then keyed to transparency; crisp edges, no text.
- [ ] Output is a lossless PNG; no JPEG or lossy re-encode between generation and the field key.

**Hero pose, anatomy and props**

- [ ] View is three-quarter, direction `s`; the pose is the selected band entry, recorded as `pose_variant` and `pose_archetype`; T0/T1 guarded, T2/T3 extended.
- [ ] Pose states torso pitch/twist, lead-arm line, off-arm line, head direction and leg contact or hover; it names no prop, weight, weapon height or effect.
- [ ] Pose names two distinct hands and both legs with both feet (flat, ball, toe or stated hover); no hand, leg or foot is left for the model to invent.
- [ ] The rendered prompt keeps the anatomy, held-item, prop-orientation, occlusion, headwear and fixed-`VIEW` guards; the pose does not re-rotate past three-quarter.
- [ ] The path's entries cover at least five distinct archetypes; T0/T1 and T2/T3 differ, no adjacent costume repeats an archetype, and the entries read as distinct black shapes at 64 px (compact pairs differ in at least two of torso line, head direction and foot contact).
- [ ] Single character and single pose per source image; animation frames composited separately with no grid artifacts; pixel scale and block size identical across frames of one state; no extra limbs, weapons or modern items.
- [ ] Each held or worn prop has one grip or mount and one business end or readable face, the business end away from the body, the readable face toward the camera at the three-quarter angle, and the long axis in the image plane; no edge-on carried shield, foreshortened staff, axe or hammer head turned end-on, bent or doubled blade, or long prop aimed along the camera axis. A back-worn shield reads by its rim and straps; a reverse grip is valid where the kit calls for it.
- [ ] The hand wraps the grip with thumb and fingers on opposite sides and the wrist aligned to the forearm; a strapped shield sits on the forearm behind the enarmes, and a buckler sits on a centre grip behind the boss, not pinched between shield and arm.
- [ ] Props keep the approved pose's sides and orientation: the lead (near) and off (far) hands do not swap, and a mirrored blockout does not excuse a mirror. Compare to the approved parent, not only the blockout.

**Expression**

- [ ] Expression matches the state mapping and costume ladder; reactive states (`hurt`, `defeat`) override the costume default; it is held across a state and changes only at a named transition.
- [ ] Expression uses only the shared outline, skin and highlight colours; brows, eyelids and mouth are legible at 64 px.
- [ ] Path signature matches the signature table and is used on the correct states.

**Manifest and visor**

- [ ] Manifest `expression`, `expression_pixels`, `expression_source`, `signature` and `face_visible` match the frame; `build_profile`, `physique`, `qa.physique`, `prop`, `prop_orientation`, `qa.props`, `gender`, `gender_cues` and `qa.gender` match the render.
- [ ] A closed-visor frame was derived from an approved face-visible frame, reuses that face, and records an expression but paints no face on the helm.
- [ ] Opening the visor or removing the helmet reveals the same face and hair hue; any eye-slit, fringe, sideburn, braid or nape uses the frozen eye and hair colours. A closed visor carries gender through helm shape, hair edge, neck and body proportion, and its paired face-visible frame matches.

- [ ] The frame passes the corpus QA pass below: two arms and two hands, two legs and two feet, a neck inside the head-turn limit, and no VFX hiding face, weapon or silhouette.

### Corpus QA pass: limbs, hands, props and neck

Run this over the whole approved corpus (every hero and animation frame, every path and costume), at T0 approval, after each costume batch, and after animation compositing; re-run before a release. It catches what a prompt can only bias and fills the manifest's `qa` object.

- **Limbs.** Exactly two arms and two legs, each traced from shoulder or hip to a hand or foot. Reject a third limb, a limb that merges into the torso, a leg that ends in a point, or a hand with no arm.
- **Hands.** Two distinct hands. Reject fused hands, a hand growing from the chest or weapon, a third hand, or more than five readable digits at native size. At 64 px the held item still reads; at native size each hand has a readable wrist.
- **Props.** One grip or mount and one business end or readable face per prop, the business end away from the body, the readable face toward the camera, the long axis in the image plane, and the hand wrapping the grip rather than fused to it. Reject an edge-on carried shield, a foreshortened staff, an axe or hammer head turned end-on, a bent or doubled blade, a prop fused to the body or cloak, and a prop mirrored against the approved side. A back-worn shield reads by its rim and straps; a reverse grip is valid where the kit calls for it.
- **Feet and ground.** Both feet present and either on the shared ground line (flat, ball or toe) or clear by the pose's stated hover height. Reject a missing foot, an unintended float, an inconsistent hover, a foot growing from a cloak, or a stance height off the path baseline.
- **Neck and head.** The head turns no more than 45° from the torso front, the chin stays behind the shoulder line, and the neck is one readable column. Reject a head past the shoulders, a spiral neck, or a head facing away from the fixed `VIEW`.
- **Headwear.** The named state only: a down hood stays on the shoulders, a closed visor paints no face, and a removed helmet reveals the recorded hair and face. A closed visor or heavy helm carries gender through shape, hair edge, neck and proportion; the paired face-visible frame matches.
- **Physique and identity.** Align the four costumes by the ground-line anchor (correcting hover offset) at a neutral expression. Head bounding box, chin-to-crown and total standing height must match; only width, chest depth, limb thickness and vertical placement change. Width is monotonic and inside the profile cap; reject a step jump, reversal, taller figure, larger head, longer legs, bigger hands or feet, muscle striation, or new colours. Hair hue, ramp, face and gender presentation match even when the style changes; reject a jaw, brow, lash, lip or proportion drift.

View each frame at 64 px for silhouette, then 2x/4x nearest-neighbour for anatomy; lay the four costumes side by side for neck and identity, and one state in a strip for limb count. Regenerate a failing frame from its approved parent - never patch a third limb or reorient a prop in post. Record `qa.limbs`, `qa.hands`, `qa.neck`, `qa.props`, `qa.physique` and `qa.reviewed_at`; a `fail` blocks approval and parent use, and the corpus is not releasable while any manifest carries a `fail`. This is a human pass: no semantic model or palette check can see a third hand or an edge-on carried shield.
