# Animation and Presentation

| Field         | Value                                                                                                                                     |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Product       | Community Quest                                                                                                                           |
| Document type | Animation contract and prompt reference                                                                                                   |
| Version       | 1.11                                                                                                                                      |
| Status        | Design draft; aligned to Sprite Codex 2.32; motion, animation template and motion QA only                                                 |
| Date          | 2026-12-09                                                                                                                                |
| Related       | [Avatar System](../AVATAR_SYSTEM.md), [Sprite Codex](SPRITE_CODEX.md), [Usage guide](USAGE_GUIDE.md), [Documentation index](../README.md) |

---

## 1. Purpose

This document defines the shared animation contract for avatar paths. It keeps idle, movement, combat, ability, reaction, emote, and reveal animations consistent across generated assets.

The [Sprite Codex](SPRITE_CODEX.md) supplies path identity, gear, palette, and VFX cues for each costume. This document supplies the motion, timing, frame, direction, and accessibility rules.

---

## 2. Shared animation states

| State    | Loop | Suggested frames | Intent                               | Expression                                  | Prompt cue                                                |
| -------- | ---- | ---------------- | ------------------------------------ | ------------------------------------------- | --------------------------------------------------------- |
| `idle`   | Yes  | 4–8              | Reads the silhouette and weapon.     | Costume default; signature may tint T2/T3   | Breathing, subtle weight shift, weapon ready.             |
| `walk`   | Yes  | 6–8              | Grounded movement.                   | `neutral`                                   | Even stride, stable head height, weapon controlled.       |
| `run`    | Yes  | 6–8              | Faster movement.                     | `focused`                                   | Forward lean, longer stride, cape and gear trailing.      |
| `attack` | No   | 4–8              | Basic weapon action.                 | `focused`; contact frame may be `strained`  | Clear wind-up, contact frame, recovery.                   |
| `cast`   | No   | 6–10             | Spell, ability, or signature action. | `focused`; release frame may use signature  | Focus, release, VFX burst, recovery.                      |
| `hurt`   | No   | 2–4              | Damage reaction.                     | `strained`                                  | Short recoil, readable flinch, return to idle.            |
| `defeat` | No   | 4–8              | Knockout or retirement.              | `weary`; closed eyes allowed                | Loss of balance, drop, settle; no gore.                   |
| `emote`  | No   | 6–12             | Personality moment.                  | `joyful`, `confident`, or path signature    | Wave, salute, bow, instrument flourish, or class gesture. |
| `reveal` | No   | 12–24            | Costume reveal.                      | `confident` resolving to signature/`joyful` | Gear settles, VFX peaks, final heroic pose.               |

Use one frame rate across a set. Keep the contact/release frame on the same beat across paths so animations compare cleanly. Hold one expression for the run of a state and change it only at a state transition or a named keyframe; reactive states (`hurt`, `defeat`) override the costume default.

Physique is a costume property. Within a state, body mass, head size and total height stay constant; do not breathe-scale, bob-scale or squash the silhouette. The approved costume hero is the mass parent for every frame.

---

## 3. Per-path animation signatures

Hero pose is owned by `SPRITE_CODEX.md` section 2 (the per-path hero pose bands). Do not restate it here: one owner, one wording, no drift. The approved costume hero pose, with its recorded `pose_variant`, `pose_archetype`, `build_profile` and `physique`, is the canonical parent for every state; the calm `idle` loop is derived from it. This table covers the states the codex does not describe.

| Path                     | Attack                     | Cast / ability                 | Signature VFX                        |
| ------------------------ | -------------------------- | ------------------------------ | ------------------------------------ |
| STR / DEX - Fighter      | Overhead cut, shield bash. | Banner plant or command shout. | Dust, banner flutter, steel glint.   |
| STR / INT - Paladin      | Smite slam.                | Aura pulse or oath gesture.    | Gold-white halo, radiant ring.       |
| STR / CHA - Magus        | Spellstrike slash.         | Rune circle then blade thrust. | Arcane sigils, rune trail.           |
| DEX / STR - Rogue        | Dagger flurry.             | Smoke step or vanish.          | Smoke, shadow streak.                |
| DEX / INT - Alchemist    | Bomb throw.                | Mutagen surge or flask toss.   | Fumes, sparks, amber splash.         |
| DEX / CHA - Bard         | Rapier feint.              | Chord blast or note burst.     | Music-note glow, stage sparkle.      |
| INT / STR - Warpriest    | Hammer slam.               | Blessing ring or war chant.    | Blue-gold divine ring, censer smoke. |
| INT / DEX - Investigator | Precision thrust.          | Clue flash or crossbow shot.   | Lens glint, clue pulse.              |
| INT / CHA - Mesmerist    | Wand feint.                | Gaze beam or mirror ripple.    | Hypnotic rings, mirror shards.       |
| CHA / STR - Skald        | Axe swing.                 | War chant pulse.               | Sound waves, rune glow.              |
| CHA / DEX - Swashbuckler | Riposte lunge.             | Panache pose or cape swirl.    | Motion arcs, gold sparkle.           |
| CHA / INT - Oracle       | Staff sweep.               | Fate threads or starfall.      | Fate threads, floating runes.        |

Signature VFX is the path's motif, not its costume intensity. The costume cue - spark size, ring size, particle bounds - comes from the `SPRITE_CODEX.md` VFX cue table; combine both when writing an animation prompt.

### 3.1 Per-path emote and expression

The `emote` state is one held personality beat. The gesture and the expression must match the path signature defined in `SPRITE_CODEX.md`; the emote never introduces a new expression. The expression vocabulary, pixel cues, costume ladder, and state-to-expression mapping are owned by `SPRITE_CODEX.md`; this table only pairs each path's emote with its signature.

| Path                     | Emote                                                    | Expression |
| ------------------------ | -------------------------------------------------------- | ---------- |
| STR / DEX - Fighter      | Salute: fist to chest, head level.                       | Resolute   |
| STR / INT - Paladin      | Blessing bow: one hand over the heart, head lowered.     | Serene     |
| STR / CHA - Magus        | Rune flourish: trace a sigil in the air, focus forward.  | Intense    |
| DEX / STR - Rogue        | Taunt: two fingers beckon, weight on the back foot.      | Sly        |
| DEX / INT - Alchemist    | Inspect vial: hold it up, head tilted.                   | Curious    |
| DEX / CHA - Bard         | Stage bow: sweep low, instrument out.                    | Bright     |
| INT / STR - Warpriest    | War-chant: chest out, head back, fists raised.           | Grim       |
| INT / DEX - Investigator | Note-tap: tap a notebook, eyes narrowed.                 | Analytical |
| INT / CHA - Mesmerist    | Beckon: one finger curl, head tilted, half-lidded.       | Unsettling |
| CHA / STR - Skald        | Toast: horn raised, chest out.                           | Boisterous |
| CHA / DEX - Swashbuckler | Flourish-bow: cape sweep into a low bow.                 | Arch       |
| CHA / INT - Oracle       | Prophecy gesture: hands part, gaze lifted and unfocused. | Distant    |

---

## 4. VFX handoff

The single VFX cue table lives in [Sprite Codex](SPRITE_CODEX.md#vfx-cue-per-costume). Use that wording in the prompt; this document only adds the animation rule: accents count as groups, stay behind the silhouette, and never hide the face or weapon.

---

## 5. Technical contract

- **Canvas:** native 1024x1024 (1:1), delivered 1024×1024 for every frame. The prompt asks for pixel art on an 8x block grid (one logical pixel = one 8×8 block of the 1024 render). The 3-head style in `SPRITE_CODEX.md` is judged at native size, with no upscaling.
- **Format:** lossless PNG; sprite sheets exported horizontally by state. Masters are generated on the path's flat `{field}` key (magenta `#FF00FF` by default, or the green `#00FF00` fallback when the palette is too close to magenta) and keyed to alpha in post, not requested as alpha from the generator. See `SPRITE_CODEX.md` section 2.
- **Field:** keep `{field}` constant for a path across costumes and states. If an approved hero was rendered on a different flat field, derive a flat-field reference by compositing its keyed native master onto the path field, record the derivation in the state manifest, and keep the approved source unchanged.
- **References:** derive every frame from the approved costume hero (or its recorded derived field reference); attach the frozen master sheet for identity and, where the model supports compositional guidance, a per-frame blockout for structure. See the reference-assets subsection in `SPRITE_CODEX.md`.
- **Directions:** choose four (`s`, `w`, `n`, `e`) or eight; do not mix within a set. The canonical hero pose is `s`, rendered in three-quarter perspective.
- **Anchors:** the ground line is the compositing anchor; feet may rest on it or hover above it as the pose states, and a hover state holds one hover height across its frames; weapon pivot documented separately.
- **Physique:** fixed per costume, one ladder step per costume; head size, total height and the ground-line anchor are identical across costumes, and every frame of a state shares the approved hero's physique.
- **Frames:** fixed count per state so sheets align; no variable frame counts inside one state.
- **Timing:** 8–12 FPS for pixel-art motion; document the chosen rate.
- **Metadata:** one state manifest per state and direction with frame count, FPS, loop flag, anchor, per-frame entries, and the `expression` fields defined in `SPRITE_CODEX.md`; the hero manifest stays per path and costume.
- **Naming:** follow `SPRITE_CODEX.md` section 16.

---

## 6. Accessibility and reduced motion

- Provide a reduced-motion variant that removes flashing, rapid particle bursts, and camera shake.
- Keep idle and walk animations usable with reduced motion.
- Do not rely on color alone to distinguish paths; keep silhouette and weapon family distinct.
- Avoid rapid full-screen flashes, high-frequency strobing, and unbounded particle loops.
- Keep contrast between the avatar silhouette and background readable at the smallest supported size.

---

## 7. Animation prompt template

```text
Generate one still animation frame, frame {i} of {frame_count}, of the character in the
attached approved hero pose performing {state} in the {direction} direction.
Expression: {expression} - {expression_pixels}.
Physique: {physique}; keep the reference's gender presentation, body mass, head
shape, face structure, hair, palette, proportions and 8x block grid
(crisp square blocks on the native 1024x1024 canvas, no anti-aliasing or sub-pixel detail) unchanged.
{idle_or_attack_or_cast_cue}.
Render this single frame only, not a sprite sheet or grid. {loop_or_once}; PNG output,
flat {field} field keyed to alpha in post. Preserve the silhouette, weapon family,
palette, costume VFX and physique.
{reduced_motion_or_full_motion}.
```

---

## 8. QA checklist

- [ ] State, frame count, FPS, loop flag, and direction match the manifest.
- [ ] Each state carries its mapped expression; expression is held across the state and changes only at a named keyframe.
- [ ] Emote gesture and expression match the path signature table.
- [ ] Motion, silhouette and weapon family match the path and costume; identity, physique and palette checks live in the Sprite Codex QA checklist.
- [ ] Attack and cast keyframes are readable at the smallest size.
- [ ] Costume VFX follows the Sprite Codex cue table and never hides the face, weapon or silhouette.
- [ ] Feet keep the state's ground contact or hover height; weapon pivot stays stable.
- [ ] Held props keep their grip or mount, business end or readable face, and camera-facing read across every frame of a state; a shield face, blade flat or hafted head does not flip or mirror mid-clip, and a back-worn shield stays rim-and-straps.
- [ ] Generated on a flat `{field}` field and keyed to alpha; no baked background, text, extra limbs or extra weapons.
- [ ] Reduced-motion variant exists and remains readable.
- [ ] The animation set re-exports without changing the asset contract.
