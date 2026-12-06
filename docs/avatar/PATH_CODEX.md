# Path Codex

| Field         | Value                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Product       | Community Quest                                                                                                                             |
| Document type | Sprite and animation prompt reference                                                                                                       |
| Version       | 2.0                                                                                                                                         |
| Status        | Design draft; four costumes carrying four rank titles; tuned for gemini-3.1-flash-lite-image                                                |
| Date          | 2026-12-06                                                                                                                                  |
| Related       | [Avatar and Visual Progression](../AVATAR_ART.md), [Animation](ANIMATION.md), [Documentation index](../README.md) |

---

## 1. Purpose

This document is the prompt context for generating path sprites and animations. It defines the stat meanings, each path's class inspiration, visual categories, costume-by-costume gear and magic progression, silhouette, palette, and VFX cues.

Use it to keep generated assets consistent: a prompt should combine one path section, one costume row, and one animation state. This document does not add game mechanics, spells, or scoring rules.

Target generator: `google/gemini-3.1-flash-lite-image` (Nano Banana 2 Lite). It is a fast, cost-optimised `text+image` model with a 65k context and no structured outputs. Tune every prompt to its weaknesses:

- Attention is front-loaded. Put the hard constraints first and keep the prompt short. Do not rely on the seventh bullet of a nine-item list.
- It imitates pixel art rather than producing it. Palette quantisation to an exact set and nearest-neighbour upscaling are mandatory, not optional.
- It follows a supplied reference image far better than prose. Always send the previous costume's approved PNG as the reference when one exists.
- It is weak on fine negative constraints. Use the negative-prompt field; do not bury "no X" clauses in the positive prompt.
- VFX glow is its weakest area. Inspect glow frames by hand; no automated check catches a soft halo.

---

## 2. Prompt recipe

Generate one character, one pose, one frame per image. Do not ask a single generation for a multi-frame sprite sheet or grid: image models collapse the layout, misalign cells, or return a single hero pose. Build animation frames from separate generations and composite the sheet yourself.

1. Pick a path key such as `str-dex` and a costume from `T0` to `T3`.
2. Copy the path identity, category line, prompt cues, idle pose, and costume row.
3. State the view and the pose explicitly. For the canonical idle, the view is always front-facing `s` (see below).
4. Generate on a flat neutral mid-grey field `#808080`, then key the grey to transparency in post (see below).
5. Add the animation state and timing from [Animation](ANIMATION.md).
6. Keep the silhouette, palette, weapon family and VFX intensity consistent with the costume.
7. Reject any result that adds a second path's signature, uses gear from a different costume, adds extra characters or limbs, or drifts the palette or pixel scale.

### Costume vs rank

A path has **four costumes** and **four rank titles**. Each costume carries exactly one rank title, and the title steps with the costume. The costume is the visual and gear family; the rank is its label.

| Costume | Rank | What changes |
| --- | --- | --- |
| `T0` | 1 | Entry kit, cloth weight, guarded posture, patches and mud |
| `T1` | 2 | First real mass, a specialised tool, settled posture |
| `T2` | 3 | Signature item, pauldrons or mantle, commanding posture |
| `T3` | 4 | Relic-grade regalia, full silhouette, mid-action posture |

The prompt renders the costume. The rank title stays in the manifest and review notes, and only reaches the prompt when it is a visual role word folded into `{category_sentence}`. One rank per costume: never invent a fifth costume or a second rank to carry a step.

### Identity persistence is the first rule

If two costumes of a path read as different characters, the ladder has failed no
matter how good the gear is. Identity is the constant; rank is the variable.

**Frozen across every costume, state and frame of a path:**

- Body build and height
- Head shape, face, eyes, whether visible or occluded under a visor; when exposed
  they match the predecessors exactly
- Hair colour and its 3-tone ramp, whether fully visible, partly visible under
  headwear, or revealed when headwear is removed
- Skin tone
- Gender presentation
- The path's palette (all hex values)
- Stance height, proportion and ground contact; the pose arrangement may change
  within the path's pose band
- Pixel scale and outline weight

**Liquid - these are allowed, and encouraged, to change by costume:**

- Hair length and styling: a crop may grow out, a braid may be cut, a loose
  fall may be tied back. The hue never changes and the face must stay
  recognisable; this is the character ageing, not a new character.
- Garments: cut, layers, fit, weight, trim
- Weapons: material, quality, and in some paths the family itself
- Accessories: sashes, badges, pennants, crowns
- Headwear: circlet, headband, hood, veil, coif, open-faced helmet, or visored
  helm worn open or closed; may appear at a later costume and may be absent, with
  the hair and face unchanged beneath
- Mood and bearing: guarded and uncertain early, open and confident late
- Readiness: passive early, poised or mid-action late
- Idle pose: the limb arrangement and weight selected from the path's pose band,
  which may differ by costume
- Scenery and framing: a plain ground plane early, banners, dust, sparks or a
  lit backdrop late
- VFX intensity

Anything not in the frozen list may vary. Anything in the frozen list may not.

**Hair is the one crossing exception.** Hair *hue* is frozen - always the same
colour and the same 3-tone ramp. Hair *form* is liquid - length, parting, braid,
tie, loose or bound. A recruit with a short messy crop can be a marshal with
shoulders-length hair tied back at the top costume, and that reads as growth rather than
a swap, provided the colour and the face are unchanged.

**Headwear is liquid; the head under it is not.** A helmet, coif, hood or circlet
is a garment and may be added at a later costume, including a visored helm worn
closed. A closed visor may hide the face and hair in that frame, but it never
replaces them: the face, eyes, hair hue and 3-tone ramp recorded for the path stay
the same underneath, and they match their predecessors exactly whenever the visor
opens, hair shows at a fringe, sideburn, braid tail or nape, or the helmet is
removed. The form may have grown or been tied, the hue may not change. A helmet is
never a way to introduce a new head.

The test: put T0 and T3 side by side, cover the body, and ask whether you would
recognise the same person from the head alone. Run it with visors open or helmets
off. If a top costume wears a closed visor, the face test moves to a paired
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

Chibi proportions govern body ratio and stance height for every path; a path changes only limb arrangement, weapon angle, accessory hang, and gear. A crouching Rogue is a crouch on the same chibi body, not a shorter character. A floating Oracle rises by at most a few pixels, not a different build. Within a path's pose band, limb arrangement and weight may vary by costume; proportion, stance height and ground contact may not. When the silhouette instruction and the proportion rule appear to conflict, the proportion rule wins.

### Art style

Modern pixel-art chibi, not retro sprite art.

- **Proportions:** 2.5 heads tall. Large expressive head, small compact body, short limbs. The head is the focal point: face and eyes read whenever exposed, hair carries the head silhouette when no helmet is worn, and under a closed visor the helm shape carries the head while the same face is preserved beneath it. At 128x128 a chibi head gets roughly 45-55 px of height, which gives the face room to read; an 8-head realistic figure would leave the face about 16 px.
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
| No anti-aliasing, hard edges | Post-process alpha threshold |
| Grey field present | Post-process corner-pixel check |
| Subject, pose, gear, VFX | The prompt, and only the prompt |
| Idle pose variant | The manifest `pose_variant` and seeded roll; the prompt renders the selected text |
| A hidden face under a closed visor | Reference-image reuse of an approved face-visible frame; the prompt cannot enforce a face it cannot see |

Keeping "32 colours maximum" in the prompt is deliberate: it biases the model toward flat fills, which quantise better. It is a prior, not a guarantee.

### Hex palettes

The tables below are the enforceable source of truth. A colour outside these tables is drift and is rejected by the post-process quantiser. Sections 4-15 keep their prose colour names as descriptive context; the hex here wins where they disagree.

#### Shared palette (11 colours)

Identical on every path. Never overridden per path.

| Role | Hex | Notes |
| --- | --- | --- |
| Outline | `#241C20` | Uniform 2px outline, every form |
| Skin (shadow / mid / light) | `#8C5A3C` `#C98F63` `#EFC9A4` | 3-tone ramp, warm mid. Randomised per sprite and not path-bound; keep three tones and shift the hue together. |
| Eye white | `#F3EDE4` | |
| Pupil | `#2A2228` | |
| Hair (shadow / mid / light) | `#3A2A24` `#6B4A36` `#9C7050` | Reference ramp shape. Randomise the hue inside the path's hue band and rebuild all three tones for that hue. |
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
| Metal | `#4F555C` `#828890` `#B4BAC1` |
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

Hair form, hair hue, gender presentation and skin tone are randomised. Randomised
means **rolled once per path**, not once per sprite and not once per costume. The
roll is written into the prompt and the manifest, then carried unchanged up the
ladder.

- Roll at T0 for each path: one hair form, one hue from that path's hue band,
  one gender presentation, one skin tone.
- Put the roll into the prompt's `{appearance}` line as plain English.
- Put the same roll into the manifest's `hair`, `gender` and `skin` fields.
- Copy the identical `{appearance}` sentence into every costume and every state of
  that path. A later costume that changes hair from its parent is a
  different character, and the ladder stops reading as one person growing.
- Re-roll only when explicitly asked for a variant, which creates a separate
  variant series rather than a new costume.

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
- Gender presentation randomises the body frame and the words "a man" / "a woman"
  / "a person". It never changes gear, weapon family, idle pose, path identity or
  silhouette role. A fighter stays a fighter.
- Skin tone randomises freely across the shared 3-tone ramp and is not path-bound.

The reference-image chain overrides randomisation: when a previous costume's
approved PNG is supplied, match its hair, gender and skin exactly.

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

- Hair form is the primary silhouette cue at 2.5 heads, so neighbouring entries in the list must differ visibly: Rogue is shaggy against the Investigator's slicked back, Bard's flowing against the Skald's wild.
- When a helmet hides the hair, the helmet shape becomes the head silhouette cue, so it must still read as the path: heavy open or visored helm for frontliners, low hood or veil for stealth and casters. The rolled hair form is still recorded and any visible hair stays inside the form band.
- Hue is a band, not a fixed colour. Any hue inside the band is valid; anything outside it is drift and gets rejected.
- Keep to the 3-tone ramp within one hue. Do not blend two hues into a single ramp.
- Age bearing guides face shape and bearing, not skin tone. Skin tone randomises freely across the shared 3-tone ramp and is not path-bound.

### Canvas, pixel scale, and background

- Use `128x128` for every frame in the set and state it in the prompt. Do not offer an upscale variant; the chibi style is native at this size.
- Generate on a flat neutral mid-grey field (`#808080`, uniform, no gradient, no vignette, no shadow, no texture) and key it to transparency after generation. Mid-grey sits outside every path palette in sections 4-15, so it cannot collide with a path's own colours.
- The character must not contain `#808080`, or anything within 24 units of it on all three channels. Recolour desaturated grey in the sprite to a warm or cool tint before generation.
- Keep the character full-body with the feet on a shared ground line and props (weapon, shield, staff) fully separated from the body and apparel, so the silhouette stays readable at small size.
- Scale weapons to the chibi body: a longsword blade should not exceed about one body height, and a shield about half body height. At 2.5-head proportions an accurate-scale greatsword is taller than the character and reads as a prop error.

### Idle direction

The canonical idle is always front-facing, direction code `s`. All twelve paths share this direction so their silhouettes compare directly. A pose may turn the torso, hips or weapon three-quarters, but the direction code stays `s`. Other directions are derived later from the approved front idle and are not part of this document.

### What carries the ladder

Costume numbers and most rank titles mean nothing to an image model, and "tier"
is a word with strong unrelated priors (tiered cakes, tiered seating). So the
prompt never says "T2 costume". Progression is carried by three things:

1. **Gear nouns.** `mithral shirt; dueling sword; master instrument` reads as a
   better kit than `leather jerkin; lute; dagger` without ever naming a costume.
2. **The reference image.** The approved previous-costume PNG plus "change only the
   gear" is what keeps one character climbing. Without it, costumes differ only by
   kit words and the model renders them at similar visual weight.
3. **The VFX cue.** Costume intensity is the one progression axis a single image can
   state in words (see the VFX cue table).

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

### Five axes of costume progression

Rank is expressed on five independent axes. **Every costume moves at least three
of them, and always includes posture.** Silhouette is required from T1
onward: the T0 to T1 step is the material leap, cloth and rags to chain and plate,
and demanding a new shape there forces fake accessories. Posture is required in
every costume because it is the only axis that reads before you have parsed a
single detail. None of the five is "make the colour brighter" - richness is not
rank.

**1. Silhouette and mass.** The total footprint grows. Secondary shapes are added
behind and above the body: pauldrons, cape, mantle, banner, floating relic,
shoulder guard. The test is at thumbnail size - a T3 silhouette should be
readable as bigger and more complex than T0 with the face and colours
removed entirely.

**Spell effects count as silhouette mass.** For magic paths - Magus, Mesmerist,
Oracle, Warpriest, Paladin, Bard - the largest shape in the frame may be the
spell rather than the garment. A caster does not need pauldrons; a caster grows
the spell. This makes the casters exempt from the armour-mass reading without
weakening the rule.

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
| T2 | Pauldrons, cape or mantle, one secondary mass | Signature item | Commanding, chin up | Immaculate, high trim contrast | Capstone glow, ground ring |
| T3 | Full footprint, mantle flaring past the hips, full accent | Relic-grade object | Authoritative, mid-action | Flawless regalia | Motif at peak, halo |

**The floor, stated once and strictly:**

- Minimum three axes per costume.
- Posture is mandatory at every costume, T0 upward.
- Silhouette is mandatory from T1 upward as a real change of mass - pauldrons,
  cloak, mantle, or a growing spell. T0 is the only cloth-weight costume: robe,
  rags, gambeson or jerkin. Every costume after it must be visibly heavier or
  wider.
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
one hand close to the body, expression uncertain. Late costumes are open and
settled: chin level, shoulders back, weight even, hands relaxed and low,
expression direct. Bearing is free - it costs no pixels of gear and is the
strongest read of all.

**Axis 3 - readiness.** Early costumes stand passively, gear stowed, nothing in
motion. Late costumes stand *ready*: weight shifted forward, one hand on a grip or
raised toward a spell, cape or mantle caught mid-settle, and the costume VFX
active. The pose table's costume-blind posture is the *base*; the readiness
override below is layered onto it by costume.

| Costume | Condition | Bearing | Readiness |
| --- | --- | --- | --- |
| T0 | Patches and mud | Hunched, hands close | Passive. Gear stowed, hands near the body |
| T1 | Dull but even, one replaced strap | Settled, squared, weight on both feet | One hand on a grip, weight forward |
| T2 | Immaculate, trim bright | Commanding, chin up, one foot back | Ready stance, weapon hand raised or grounded |
| T3 | Flawless, regalia sharp | Authoritative, still, unhurried | Mid-action: slash arc, cast flourish, VFX at peak |

The prompt carries this as `{bearing}` - one clause covering condition, posture
and readiness. Example, T0: `guarded, chin turned slightly aside, shoulders
in, a patch at one elbow, dull faded cloth, hands held close to the body`.
Example, T3: `commanding, chin up and shoulders back, immaculate regalia
catching light, blade raised mid-slash, arc VFX at peak`.

Colour does not carry rank on its own. Keep each path's palette fixed across
costumes - the same cloth hex at T3 as at T0, only cleaner and better cut.
Brightening the palette to signal rank is a bug, not a feature.

### Static idle sprite prompt template

```text
A chibi pixel-art {class_lower} standing in a relaxed idle pose, centred on a
flat grey field (#808080, no gradient or shadow). 128x128, native resolution.
2.5 heads tall, large expressive head, short compact limbs. Uniform 2px dark
outline on every form. Cel-shaded, 3-4 tone ramps, 32 colours maximum.
Standing still, weight settled. Character must not use the field grey.

REFERENCE IMAGE: {reference_line}

CHARACTER: {category_sentence}
Appearance: {appearance}
Bearing: {bearing}
Kit: {gear}. Worn: {magic_or_apparel}.
Silhouette: {silhouette}.
Effects: {effects}.

IDLE POSE: {idle_pose}. Weapon and hands readable in silhouette; face and
weapon unobstructed; feet on the ground line; weapons scaled to the chibi body.

COLORS: {path_palette}.

VFX: {vfx_cue}

VIEW: front-facing.
```

### Idle pose bands per path

One frozen pose per path makes every costume of that path stand identically, which flattens the ladder. Instead each path has a **pose band**: two neutral idle poses that both read as the path's class and silhouette. For each costume, roll one pose from the band, apply the costume's `{bearing}`, keep the seed, and record the choice. Pose therefore varies across paths and across costumes of the same path; the person does not.

Poses are positional only - weight, feet, hand height, head angle and weapon angle. Mood, condition and readiness come from `{bearing}`, so the same archetype reads guarded at T0 and commanding at T3.

Band rules:

- Every pose in a band must read at 64 px display size and stay inside the path's silhouette signature.
- Every pose must be satisfiable by two hands; the kit decides what is held, the pose only decides the grip shape.
- A hand may cross the torso only where the costume's visible change is elsewhere (see the occlusion rule below).
- Stance height, body build, head size and ground contact never change between poses; only limb arrangement and weight do.
- Roll once per path and costume, not once per animation frame. Animate every state from the approved costume idle.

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

| Path | Pose variant A | Pose variant B |
| --- | --- | --- |
| STR / DEX Fighter | Feet planted shoulder-width, body bladed three-quarters to camera, knees soft, shoulders squared. Near arm raised and bent so the hand sits at chest height in front of the shoulder as though supporting a shield; far hand hanging low at the hip. | Feet planted shoulder-width, body square to camera, knees soft. Near hand low at the hip with the wrist turned so a shield would hang from it; far hand resting on the belt. |
| STR / INT Paladin | Upright and square to camera, head level, shoulders back, feet set apart and even. Near arm straight down with the hand resting flat on a tall rigid shape beside the hip as though a shield butt is planted on the ground; far hand loose at the side. | Upright and square to camera, feet set apart. Near arm bent so the hand sits at chest height in front of the shoulder as though holding a shield rim high; far hand low at the belt. |
| STR / CHA Magus | Torso turned slightly, weight balanced between both feet. Near hand held at hip height with the wrist turned so a grip would point down; off-hand lifted to waist height, palm open and half-curled. | Torso square to camera, weight on the back foot. Near hand at the belt with the wrist turned so a grip points down; off-hand held low and open at the hip. |
| DEX / STR Rogue | Crouched low on the balls of the feet, torso twisted and compact, shoulders drawn in, hood forward. Near forearm held across the body with the hand turned inward as though gripping a blade point-down; far hand low and behind. | Low but not crouched, weight forward on the balls of the feet, shoulders level, hood forward. Near hand turned inward at hip height as though gripping a blade point-down; far hand low and open behind. |
| DEX / INT Alchemist | Weight on the back foot, torso angled slightly away, upright but coiled. Near arm bent across the body with the hand at hip height pointing down, as though carrying something at rest; off-hand resting near a belt pouch. | Upright, weight even, torso square. Near hand at the belt as though holding a small flask; off-hand raised to shoulder height, fingers open. |
| DEX / CHA Bard | Relaxed contrapposto, one hip slightly cocked, one foot turned out, shoulders open. Off-hand at waist height with the palm cradling as though supporting the base of a small object; near hand loose at the hip. | Weight even, feet apart, hips square, shoulders open. Both hands low, off-hand cradling at the waist as though supporting a small instrument, near hand loose at the belt. |
| INT / STR Warpriest | Wide heavy stance, shoulders forward and weighted, feet set apart. Both hands stacked at waist height in front of the body as though resting on the top of a vertical shaft, elbows out. | Wide heavy stance, feet set apart, shoulders forward. Near hand raised to shoulder height as though resting a haft there; far hand low at the belt. |
| INT / DEX Investigator | Slim upright stance, long coat settled, one shoulder slightly forward, chin level. Off-hand at hip height, fingers wrapped as though around a flat edge; near hand loose at the side. | Slim upright stance, weight even, one shoulder forward. Near hand raised to chest height in front of the shoulder, fingers pinched as though holding a small disc; far hand at the belt. |
| INT / CHA Mesmerist | Perfectly still and veiled, head tilted slightly. One hand raised open and level at the waist with the fingers spread; the other hand low at the hip, partly turned away. | Perfectly still and veiled, head tilted slightly. One hand raised open at chest height in front of the shoulder, fingers spread; the other hand low at the hip. |
| CHA / STR Skald | Wide grounded stance, chest open, both feet planted hard, head up. Near arm raised so the hand rests near the shoulder as though a haft lay across it; far arm bent with the hand at the waist. | Wide grounded stance, feet planted, chest open. Both hands low, near hand resting at the belt as though a haft hung there; far arm loose at the side. |
| CHA / DEX Swashbuckler | Weight on one leg, one hip cocked, chin up. Near hand held out at hip height with the wrist rolled so a blade point would angle down and out; off arm bent so the forearm shields the body. | Weight even, feet apart, chin up. Near hand held out to the side at hip height, wrist rolled; off hand resting on the hip. |
| CHA / INT Oracle | Still and upright under layered robes, head slightly bowed. Near hand at waist height gripping something vertical, braced straight; off-hand cupped at the waist, palm up and empty. Feet a few pixels off the ground line for a hint of levitation. | Still and upright, head level, weight even. Near hand at waist height gripping something vertical; off-hand resting low at the side. Feet a few pixels off the ground line. |

### Animation prompt template

```text
A single 2D fantasy game character sprite frame showing a {class_lower},
costume {costume}, performing the {state} animation, frame {i} of
{frame_count}:
{frame_pose}. One character only, centered on a flat neutral grey field
(#808080, uniform, no gradient). 128x128 canvas, native resolution, no
upscaling. Modern pixel-art chibi, 2.5 heads tall, uniform 2px dark outline,
cel-shaded 3-4 tone ramps, no gradients, no dithering.

VFX: {vfx_cue}. Use the attached image as the base character and keep its body,
face, hair, palette and proportions exactly; animate only the pose. {motion_cue}.

Draw the character full-body, feet on the ground line at a constant torso
height, weapon fully separated from the body, chibi proportions, uniform 2px
dark outline, no anti-aliasing, no blur. Character must not use the field grey.

Single character only - no grid, no multiple frames, no duplicates.
```

To build an animation, generate one frame per prompt with a fixed seed and the approved costume idle as the image reference, then composite the frames into the sheet. Keep leg alternation explicit (left leg leads the first half, right leg leads the second). For a walk, keep at least one foot planted in every frame, use a wide stride, and hold the torso at a constant height with no flight phase; a run may include an airborne pair of frames. Never describe a walk as a run.

### VFX cue per costume

Every prompt carries a concrete `{vfx_cue}`. The generator does not infer intensity from
the costume number, so the cue must describe the render, not the concept.

| Costume | Intensity | `{vfx_cue}` |
| --- | --- | --- |
| T0 | None | No glow beyond palette speculars |
| T1 | Local | A 2-3 px coloured edge on the weapon and one hand; a readable class effect, still behind the silhouette |
| T2 | Strong | One capstone ring or mantle glow, no larger than the head, plus a thin censer or trail accent. Must not cover face or weapon |
| T3 | Full | One halo wider than the head plus one ground ring, 4 sparks at most, plus one plume or trail. Never more than four glowing elements total |

VFX never hides the face, weapon, or path silhouette, and never exceeds the 21-colour path budget: each path has 1-2 VFX colours in its hex table.

### Negative prompt

Provide this list in the model's dedicated negative-prompt field (or `--no ...` in Midjourney). Do not paste "no ..." phrases into the positive prompt, because models tend to ignore or invert them.

```text
multiple characters, sprite sheet, grid, duplicate poses, extra limbs, extra
arms, extra weapons, merged or overlapping props, narrow stance, legs together,
skipping, hopping, jumping, floating, both feet off the ground, exaggerated
vertical bounce, blurry, anti-aliasing, gradient background, 3D render,
realistic, text, labels, frame numbers, watermark, shadows, checkerboard,
background scenery, inconsistent character, costume or palette drift,
mismatched pixel scale, grey tint on character, modern clothing,
science-fiction guns, costume-inappropriate gear, second path's signature VFX, glow
or halo around the character at T0 or T1
```

### Placeholders

Path keys and stat names are internal codes. `dex-cha`, `str-dex` and the words
"Strength", "Dexterity", "Intelligence" and "Charisma" mean nothing to an image
model, and a stat pair is not a visual concept. Translate every path into a class
word and a visual sentence before it reaches the prompt; keep the raw key only in
the manifest and file paths.

Identity, taken from the path's section heading and costume row:

- `{class_lower}`: the class inspiration in lowercase with its article, e.g. `a fighter`, `an oracle`. The image model has no concept of a "path" or a stat pair; the class word is what carries meaning.
- `{costume}`: `T0`-`T3`, the costume. The rank is metadata. Manifest, filenames and review only; never render it into the prompt.
- `{rank_title}`: the rank title carried by the costume, e.g. `Squire`. Manifest only. A title becomes prompt text only where it is a visual role word, folded into `{category_sentence}`.
- `{category_sentence}`: the path's identity, build and posture as a sentence the model can visualise. It must not name a weapon the T0 kit does not contain; at T0 the character holds what the first row lists, not the path's signature weapon, e.g. `A broad-shouldered fighter built for the front line, grounded and defensive, with a longsword and a large shield.` Take the per-path wording from that path's section. Never state armour weight here; it belongs to the kit line and changes by costume.
- `{appearance}`: the rolled hair, gender presentation and skin, written as plain descriptive English: `a woman with gold wavy hair parted to one side, warm tan skin`. Take the hair form and hue from the path's appearance band; roll once at T0 and copy the same sentence into every costume of that path. A prompt without this line leaves the model to invent a face on every call. The appearance line always records the full face and hair values, even when a closed visor hides them, because the closed frame is derived from a face-visible approved frame.
- `{bearing}`: condition, posture and readiness for the costume, from the costume
  table (mend patches and guarded stance at T0, immaculate and mid-action at
  T3). One clause, not three lines.
- `{silhouette}`: the costume table's Silhouette cell, verbatim. This is what grows:
  shoulder line, pauldrons, cloak, mantle, banner, or for magic paths the spell.
- `{effects}`: the costume table's Effects cell, verbatim. Scale, count and colour
  depth of the VFX, per the VFX cue table and the spell-mass rules.
- `{gear}`: the costume row's gear/weapon progression text, verbatim. This is the only place the weapon is stated.
- `{magic_or_apparel}`: the costume row's magic/apparel trait text, verbatim.
- `{path_key}`: the lowercase hyphenated stat pair, e.g. `str-dex`. Manifest and repo paths only; never render it into the prompt (see below).
- `{motion_cue}`: the path's motion cue, animation states only, e.g. `overhead cut`.

Render and layout:

- `{reference_line}`: describe the **image actually attached**, never the workflow
  behind it. The model cannot see costume numbers, approval status or file paths.

  T0, no image attached:
  `There is no reference image. Draw this as the canonical T0 for the path.`

  Costumes T1-T3, previous costume attached:
  `Use the attached image as the base character. Keep its body, head, face, hair,
  skin, palette and pixel scale exactly. Change only the armour, clothing and
  effects.`

  Wrong: `Match the approved costume T2 sprite` - "approved" and "costume T2" mean
  nothing to an image model and it cannot open a file.
  Right: `Use the attached image as the base character` - a statement about the
  picture in front of it.

  The attachment is the only thing that carries the ladder. The words describe
  what to change; the picture carries who the person is.
- `{frame_size}`: always `128x128` for this style. No upscale variant; the chibi art is native at this size.
- `{view}`: always `front-facing` for the canonical idle. Other directions (`side view facing right`, etc.) are derived later and are not part of this document.
- `{idle_pose}`: the selected pose from the path's pose band, used verbatim; record `pose_variant` and the rendered text in the manifest.
- `{frame_pose}`: one explicit pose for an animation frame, e.g. `contact pose, left leg extended forward, right leg behind on the toe, arms swinging opposite the legs`.
- `{vfx_cue}`: the costume row from the VFX cue table above, used verbatim.
- `{path_palette}`: the path's rows from the hex palettes table, e.g. cloth / accent / metal / vfx ramps. Copy the hex verbatim; do not paraphrase the colour names from sections 4-15.
- `{state}`: one of `idle`, `walk`, `run`, `attack`, `cast`, `hurt`, `defeat`, `emote`, `reveal`.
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

**Category sentence ({category_sentence}):** A broad-shouldered, square-jawed fighter built for the front line, standing grounded and defensive with a longsword and a large shield.

**T0 appositive:** a raw recruit still learning the sword - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Squire | Padded gambeson; wooden training sword; buckler. | Loose tabard over gambeson, no shoulder mass | Hunched, hands close | Patches at both elbows, mud at the boots | None |
| T1 | Swordarm | Half-plate over chain; masterwork longsword; heater shield. | Half-plate broadens the shoulder line; heater shield adds a tall mass at one side | Squared, feet apart | Chain dull under the plate, one strap replaced | A 2-3 px steel edge along the blade |
| T2 | Battle Captain | Full plate with gilt trim and layered pauldrons; enchanted longsword; heraldic shield. | Layered pauldrons plus a short cloak and a banner pole behind the shoulder | Commanding, chin up, blade lowered and ready | Immaculate plate, gilt trim bright, mantle clean | Grey dust at the boots, gilt edge catches light, aura edge on the pauldron |
| T3 | Grand Marshal | Plate with gold filigree; relic longsword; bulwark shield with gold rim and crest. | Layered pauldrons, half cape, banner pole planted beside him | Authoritative, mid-action, blade raised across the body | Flawless plate, filigree bright, no dust anywhere | Dust plume, steel sparks, crest glow, banner flutter |

---

## 5. STR / INT — Paladin

**Path identity:** Paladin-inspired divine champion; heavy melee, oath magic, and party support. Primary Strength, secondary Intelligence.

**Category:** Divine tank · melee · divine · heavy armor · sacred blade + aura · tank/support · grounded.

**Prompt cues:** Upright shield stance; halo and aura; gold and white divine glow; cape at elite costumes; calm, resolute posture.

**Motion cue:** Shield planted; smite slam; aura-pulse oath.

**Category sentence ({category_sentence}):** An upright, unwavering holy warrior, calm and immovable, carrying a long blade and a tall shield bearing a sun emblem.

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

**Prompt cues:** Sword-forward with off-hand spell focus; rune glow; blue and orange mix; arcane sigils orbit the blade.

**Motion cue:** Blade raised; spellstrike slash; rune-circle cast.

**Category sentence ({category_sentence}):** A spellblade poised between steel and sorcery, sword raised with an arcane focus in the off-hand.

**T0 appositive:** an apprentice spellblade with a training blade and a worn spellbook - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Spellblade Initiate | Scholar robes; training blade; spellbook. | Robe, no shoulder shape, spellbook at the hip | Guarded, blade low | Robe patched at one cuff, ink on the sleeve | None |
| T1 | Spellstrike Magus | Mithral shirt over coat; spellstrike blade; bonded focus. | Mithral shirt and small pauldrons, focus orbiting at the shoulder | Poised, both feet even, off-hand raised | Mithral clean, runes brightening on the forearm | A short rune trail on the blade |
| T2 | Archmagus | Mithral half-plate with rune-etched pauldrons; bonded sword; greater focus. | Rune-etched pauldrons, arcane mantle, wider focus orb | Commanding, blade forward | Immaculate, runes glowing steadily | Rune ring around the blade, arc to the ground |
| T3 | Sword Sage | Archmage regalia over half-plate; relic spellblade; orbiting runes. | Full regalia, halo of sigils, cluster of orbiting runes | Authoritative, mid-cast | Flawless regalia | Full sigil halo, 6-8 runes, arcane trail |

---

## 7. DEX / STR — Rogue

**Path identity:** Rogue-inspired infiltrator; finesse melee, stealth, and dirty tricks. Primary Dexterity, secondary Strength.

**Category:** Stealth striker · melee · martial · light armor · daggers + tools · striker/skill · agile.

**Prompt cues:** Crouched light silhouette; twin daggers or dagger and short sword; teal and dark palette; smoke at the feet at higher costumes.

**Motion cue:** Crouched guard; dagger flurry; smoke-step vanish.

**Category sentence ({category_sentence}):** A small, wiry hooded thief, crouched and compact, knives held close and reversed.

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

**Prompt cues:** Bandolier silhouette; throwing arm cocked; teal and amber palette; bomb arc and fumes; goggles reflect light.

**Motion cue:** Vial-ready stance; bomb throw; mutagen surge.

**Category sentence ({category_sentence}):** A goggled bomb-thrower with a bandolier across the chest and a crossbow slung low.

**T0 appositive:** a tinkering alchemist with a satchel of unstable flasks - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Tinkerer | Alchemist's kit; sling; light crossbow. | Plain coat, no straps, reagent pouch at the belt | Hunched over the kit | Coat singed at one cuff, apron stained | None |
| T1 | Mutagenist | Reinforced coat with harness straps; mutagen rig; repeating crossbow. | Harness straps and apron widen the outline, crossbow held across the body | Upright, one hand cocked | Harness clean, vials full | Amber edge on the harness |
| T2 | Alchemist Prime | Master rig with brass fittings and elixir harness; elemental bombs; arcane crossbow. | Full rig with brass fittings, elixir harness across the chest | Commanding, vial raised | Immaculate, brass polished | Amber plume, spark at the vial |
| T3 | Philosopher's Hand | Gilded alchemist rig; philosopher's stone; panacea kit. | Gilded rig, gauntlet, crown, flask cluster at the hip | Authoritative, mid-throw | Flawless gilt | Amber burst, sparks, vial arc trail |

---

## 9. DEX / CHA — Bard

**Path identity:** Bard-inspired arcane support; songs, illusions, and mobile ranged combat. Primary Dexterity, secondary Charisma.

**Category:** Arcane support · mixed · arcane · light armor · instrument + rapier · support/controller · agile.

**Prompt cues:** Instrument in one hand, rapier ready; teal and gold performance colors; note-shaped glow; stage-light sparkle.

**Motion cue:** Instrument-ready; rapier feint; chord-blast cast.

**Category sentence ({category_sentence}):** A nimble arcane support caster carrying a hand instrument close to the body.

**T0 appositive:** a street minstrel, not yet a performer - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Minstrel | Leather jerkin; lute; dagger. | Loose jerkin, empty outline, lute on a shoulder strap | Shy, weight back, instrument low | Jerkin patched at both elbows | None |
| T1 | Blade Bard | Chain shirt; lute; rapier. | Chain shirt and a stage cloak, note sigil at the shoulder | Settled, open stance | Clean, stage cloth even | Two notes drifting from the instrument |
| T2 | Maestro | Mithral shirt with gold trim; grand lute; enchanted rapier. | Gold-trimmed mithral, star cloak, baton at the belt | Commanding, mid-phrase | Immaculate, gold trim catching light | Star sparkle, note trail |
| T3 | Star Orator | Regalia with star mantle; legendary lute; relic rapier. | Full star mantle flaring past the hips, crown, radiant arc | Authoritative, mid-performance | Flawless | Note cluster, starburst, glow on the shoulder |

---

## 10. INT / STR — Warpriest

**Path identity:** Warpriest-inspired divine bruiser; heavy melee reinforced by blessings and buffs. Primary Intelligence, secondary Strength.

**Category:** Divine bruiser · melee · divine · heavy armor · hammer + blessings · striker/support · grounded.

**Prompt cues:** Heavy hammer stance; prayer beads; blue and gold divine light; blessing ring; armor reads heavier than a Paladin.

**Motion cue:** Hammer-rest guard; hammer slam; blessing-ring chant.

**Category sentence ({category_sentence}):** A heavy-set divine bruiser, both hands resting on a warhammer, prayer beads wound around one hand.

**T0 appositive:** a young acolyte with a light warhammer and a prayer book - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Acolyte | Robe; light warhammer; prayer book. | Loose robe, no shoulder mass, one wide war sash across the chest | Hunched, heavy, hands close | Mend at the sleeve, mud at the boots, dull cloth | None |
| T1 | Blessed Hammer | Chainmail; warhammer; blessed gauntlets. | Chain and blessed gauntlets, censer hanging at the belt | Squared, feet apart, weight settled | Chain dull but even, gauntlets cared for | Blue-gold edge on the hammer head |
| T2 | High Warpriest | Gilded plate with tabard; relic warhammer. | Gilded plate, knee-length tabard, short banner staff planted at his side, cloth to shoulder height | Commanding, chin up, hammer grounded | Immaculate, gilt bright | One ground ring at the feet, censer wisp, no halo |
| T3 | Divine Crusader | God-forged plate with crusader regalia; divine warhammer. | Heavy mantle flaring wider than the hips, floor-length tabard, halo wider than the head | Authoritative, hammer lifted with head resting on the shoulder, chin above it | Flawless regalia | One ground ring, one halo, 4 sparks, censer plume |

---

## 11. INT / DEX — Investigator

**Path identity:** Investigator-inspired precision striker; studied combat, forensic skills, and precision tools. Primary Intelligence, secondary Dexterity.

**Category:** Precision striker · mixed · mundane/alchemical · light armor · rapier + crossbow · striker/skill · agile.

**Prompt cues:** Long coat and notebook silhouette; rapier and crossbow; blue and teal palette; lens glint and clue flash.

**Motion cue:** Notebook-closed guard; precision thrust; clue-flash cast.

**Category sentence ({category_sentence}):** A slim investigator in a long coat, a notebook held at the hip and a lens on a cord, poised rather than aggressive.

**T0 appositive:** a clerk with a notebook and an ink kit - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Apprentice Clerk | Notebook; dagger; light armour. | Plain coat, notebook only, lens on a cord | Poised, one shoulder forward | Coat threadbare at the cuff | None |
| T1 | Studied Striker | Chain shirt; precision rapier; repeating crossbow. | Chain shirt under a fitted coat, satchel at the hip | Settled, notebook closed | Clean, coat well cut | Clue pulse at the lens |
| T2 | Chief Inspector | Mithral shirt with gold-trimmed coat; dueling rapier; arcane crossbow. | Gold-trimmed coat, badge, command ledger | Commanding, poised, rapier low | Immaculate | Clue pulse and badge spark |
| T3 | Casebreaker | Long coat over mithral; relic rapier; truth lens. | Long coat flaring past the knee, seal, truth lens | Authoritative, mid-thrust | Flawless | Truth-lens flare, clue spark, gold glint |

---

## 12. INT / CHA — Mesmerist

**Path identity:** Mesmerist-inspired psychic controller; illusions, charms, and mind magic. Primary Intelligence, secondary Charisma.

**Category:** Psychic controller · ranged · psychic · light armor · wand + gaze · controller/support · agile.

**Prompt cues:** Masked, veiled silhouette; wand or open palm; blue and gold hypnotic rings; mirror ripple around the head.

**Motion cue:** Open-palm guard; wand feint; gaze-beam ripple.

**Category sentence ({category_sentence}):** A veiled psychic controller in flowing cloth, one open palm raised, gaze fixed and unsettling.

**T0 appositive:** a charming street seer with a wand and a wide hat - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Charmspeaker | Colourful clothes; wooden wand; dagger. | Colourful clothes, veiled hat, one layer at the shoulder | Tentative, hand held close | Clothes faded, hat worn | None |
| T1 | Mindweaver | Reinforced robe; iron wand; light blade. | Reinforced robe, mirror mask, veils layered at the shoulders | Still, one palm open | Robe clean, mask unmarked | One hypnotic ring |
| T2 | Dreambinder | Veiled regalia over mithral; crystal wand; enchanted gaze. | Veiled regalia, psychic crown, dream staff at the belt | Commanding, palm out | Immaculate | Mirror shards, ring cluster |
| T3 | Mesmer Archon | Archon's regalia; relic wand; illusion focus. | Archon regalia flaring past the hips, crown of whispers | Authoritative, mid-gaze | Flawless | Full mirror ripple, 6 rings, psychic glow |

---

## 13. CHA / STR — Skald

**Path identity:** Skald-inspired war chanter; raging song, melee support, and battlefield leadership. Primary Charisma, secondary Strength.

**Category:** Melee support · melee · primal/arcane · medium armor · axe + horn · support/striker · grounded.

**Prompt cues:** Fur and horn silhouette; axe ready; gold and orange rune glow; sound-wave pulse from the horn; wolf pelt at higher costumes.

**Motion cue:** Horn-low guard; axe swing; war-chant pulse.

**Category sentence ({category_sentence}):** A fur-clad war-chanter with an axe at the shoulder and a horn slung across the chest.

**T0 appositive:** a rowdy war poet with a fur sash and a chant book - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | War Poet | Leather jerkin; axe; war horn. | Fur sash only, plain jerkin, horn across the chest | Loose, chest half hidden | Jerkin patched, fur matted | None |
| T1 | Skald | Chain shirt; skald's blade; round shield. | Chain, skald's cloak, round shield on the back | Grounded, chest open | Chain even, cloak clean | Rune warm-up on the haft |
| T2 | Rune Chanter | Mithral shirt with rune-etched plates; rune axe; war horn. | Rune-etched plates, rune mantle across the shoulders | Commanding, axe at shoulder | Immaculate, runes glowing | Sonic ripple from the horn |
| T3 | Heroic Skald | Runed plate with saga cloak; relic axe; saga shield. | Saga cloak flaring wide, crown, shield crest | Authoritative, mid-chant | Flawless | Sound wave, rune glow, fur embers |

---

## 14. CHA / DEX — Swashbuckler

**Path identity:** Swashbuckler-inspired duelist; finesse, panache, and acrobatic melee. Primary Charisma, secondary Dexterity.

**Category:** Mobile duelist · melee · martial · light armor · rapier + buckler · striker/skirmisher · agile.

**Prompt cues:** Plumed hat and cape; rapier flourish; gold and teal palette; motion arcs and swirling cape; theatrical stance.

**Motion cue:** Rapier flourish; riposte lunge; cape-swirl pose.

**Category sentence ({category_sentence}):** A plumed duelist with hips cocked, rapier in a held flourish and a small buckler on the off side.

**T0 appositive:** a brash bravo in borrowed finery - append to the category sentence at T0 only; later costumes use their gear instead.

| Costume | Rank title | Kit | Silhouette | Posture | Condition | Effects |
| ------- | ----------- | --- | ---------- | ------- | --------- | ------- |
| T0 | Bravo | Flashy clothes; rapier; buckler. | Flashy coat, plume hat, buckler on the off arm | Cocky but small | Coat frayed at the hem | None |
| T1 | Panache Duelist | Chain shirt; rapier; parrying dagger. | Chain, plume, mirrored buckler | Poised, hip cocked | Clean, chain bright | Motion arc behind the rapier |
| T2 | Riposte Legend | Mithral coat with gold trim; relic rapier; dueling cape. | Gold-trimmed coat, dueling cape at the shoulder | Commanding, flourish held | Immaculate | Cape swirl arc, sparkle |
| T3 | Legendary Corsair | Long coat over mithral; relic rapier; sea-glass buckler. | Long storm coat flaring wide, tricorn, sea-glass buckler | Authoritative, mid-lunge | Flawless | Storm arc, gold sparkle, wind lines |

---

## 15. CHA / INT — Oracle

**Path identity:** Oracle-inspired divine caster; prophecy, fate magic, and spontaneous divine spells. Primary Charisma, secondary Intelligence.

**Category:** Divine caster · ranged · divine · light armor · staff + orb · caster/support · grounded/float.

**Prompt cues:** Veiled staff caster; orb in off-hand; gold and blue fate threads; floating runes and stars; calm prophetic posture.

**Motion cue:** Staff-planted guard; staff sweep; fate-thread cast.

**Category sentence ({category_sentence}):** A veiled divine caster in layered robes, a tall staff close at hand and one open palm raised.

**T0 appositive:** a wandering seer with a wooden staff and a prophecy journal - append to the category sentence at T0 only; later costumes use their gear instead.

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
- State: `idle`, `walk`, `run`, `attack`, `cast`, `hurt`, `defeat`, `emote`, `reveal`.
- Direction: `s`, `sw`, `w`, `nw`, `n`, `ne`, `e`, `se` when eight directions are used.

Working prompt assets:

```text
docs/avatar/assets/generated/paths/<path_key>/costume-t<n>/<rank-slug>.png
docs/avatar/assets/generated/paths/<path_key>/costume-t<n>/<state>-<direction>.png
docs/avatar/assets/generated/prompts/<path_key>-costume-t<n>.json
```

The final app asset contract can map these working files into `public/` without changing the prompt metadata. Generate each state and direction frame independently with a fixed seed and the costume idle as the reference, then composite the frames.

### Prompt manifest

One JSON file per path and costume, at `docs/avatar/assets/generated/prompts/<path_key>-costume-t<n>.json`. It records everything needed to reproduce the sprite and to detect drift.

```json
{
  "path": "str-dex",
  "costume": "T0",
  "rank_title": "Squire",
  "state": "idle",
  "direction": "s",
  "frame": 0,
  "model": "google/gemini-3.1-flash-lite-image",
  "seed": 1847301932,
  "pose_variant": "A",
  "pose": "<the selected pose variant text used, verbatim>",
  "vfx": "<the vfx_cue row text used, verbatim>",
  "palette": "str-dex",
  "hair": { "form": "cropped", "hex": "#4A3328" },
  "headwear": "helm",
  "visor": "closed",
  "gender": "masculine",
  "skin": "mid",
  "prompt_hash": "sha256:<hex>",
  "source_image": "docs/avatar/assets/generated/paths/str-dex/costume-t0/squire.png",
  "generated_at": "2026-12-06T12:40:00+08:00"
}
```

Field rules:

- `palette` is a **key** into the hex palette tables, never a copy of the colours. Edit the table and every manifest follows; copy the hex and they silently diverge.
- `prompt_hash` is the SHA-256 of the fully rendered prompt, after every placeholder is substituted. Any change to a slot, the style block, or the palette changes the hash, which is how drift is detected.
- `seed` plus `model` plus `prompt_hash` is the reproduction triple. Without all three a rerun is a re-roll.
- `pose_variant` names the band entry (`A`, `B`, ...) and `pose` is that entry's text after `{bearing}` is layered. Roll both once per path and costume; reuse the approved costume idle as the parent for every animation frame.
- `hair`, `gender`, `skin` record what the randomiser rolled. They are written once at T0 and copied unchanged up the ladder.
- `headwear` is `none`, `circlet`, `hood`, `veil`, `coif`, or `helm`; `visor` is `open`, `closed`, or `n/a`. `hair.hex` and the face values are still the rolled values even when the visor is closed; they are what reappears on any exposure.
- `source_image` is relative and lets a later migration map the file into `public/` without rewriting metadata.
- States and directions that are not the canonical idle add their own manifest per frame; the costume idle manifest stays the parent reference.

Validate them with a script, not by eye: assert every manifest names a path key that exists in the palette table, a costume in `T0`-`T3`, a rank title that belongs to that path and costume, and a `prompt_hash` that matches the file it claims to describe.

---

## 17. Prompt QA checklist

- [ ] Path key, class inspiration, role, range, power source, and armor weight match the category table.
- [ ] Weapon family matches the path and costume.
- [ ] Gear and apparel match the costume row; no costume-inappropriate armor.
- [ ] Silhouette matches the path; no second path's signature.
- [ ] Palette stays inside the stat accents and path colors.
- [ ] VFX intensity matches the costume.
- [ ] Generated on a flat `#808080` key field with no gradient or shadow, then keyed to transparency; crisp edges, no text.
- [ ] Idle view is front-facing, and the pose matches the path row in the section 2 idle table.
- [ ] Silhouette differs from every other path: shield-forward, flourish, and planted-staff reads are the easiest to confuse.
- [ ] Single character and single pose per source image; animation frames composited separately with no grid artifacts.
- [ ] Pixel scale and block size identical across frames of the same state.
- [ ] No extra limbs, weapons, or modern/science-fiction items.
- [ ] A closed-visor frame was derived from an approved face-visible frame of the same costume, and reuses that face.
- [ ] Opening the visor, or removing the helmet, reveals the same face and hair hue as the path's predecessors.
- [ ] Any eye-slit, fringe, sideburn, braid or nape showing under a helmet uses the frozen eye and hair colours.
