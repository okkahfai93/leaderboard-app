# Animation and Presentation

| Field         | Value                                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Product       | Community Quest                                                                                                                               |
| Document type | Animation contract and prompt reference                                                                                                       |
| Version       | 1.0                                                                                                                                           |
| Status        | Design draft; motion context for generated assets                                                                                             |
| Date          | 2026-12-05                                                                                                                                    |
| Related       | [Avatar and Visual Progression](../AVATAR_ART.md), [Path Codex](PATH_CODEX.md), [Documentation index](../README.md) |

---

## 1. Purpose

This document defines the shared animation contract for avatar paths. It keeps idle, movement, combat, ability, reaction, emote, and reveal animations consistent across generated assets.

The [Path Codex](PATH_CODEX.md) supplies path identity, gear, palette, and VFX cues for each tier. This document supplies the motion, timing, frame, direction, and accessibility rules.

---

## 2. Shared animation states

| State    | Loop | Suggested frames | Intent                               | Prompt cue                                                |
| -------- | ---- | ---------------- | ------------------------------------ | --------------------------------------------------------- |
| `idle`   | Yes  | 4–8              | Reads the silhouette and weapon.     | Breathing, subtle weight shift, weapon ready.             |
| `walk`   | Yes  | 6–8              | Grounded movement.                   | Even stride, stable head height, weapon controlled.       |
| `run`    | Yes  | 6–8              | Faster movement.                     | Forward lean, longer stride, cape and gear trailing.      |
| `attack` | No   | 4–8              | Basic weapon action.                 | Clear wind-up, contact frame, recovery.                   |
| `cast`   | No   | 6–10             | Spell, ability, or signature action. | Focus, release, VFX burst, recovery.                      |
| `hurt`   | No   | 2–4              | Damage reaction.                     | Short recoil, readable flinch, return to idle.            |
| `defeat` | No   | 4–8              | Knockout or retirement.              | Loss of balance, drop, settle; no gore.                   |
| `emote`  | No   | 6–12             | Personality moment.                  | Wave, salute, bow, instrument flourish, or class gesture. |
| `reveal` | No   | 12–24            | Stage or tier reveal.                | Gear settles, VFX peaks, final heroic pose.               |

Use one frame rate across a set. Keep the contact/release frame on the same beat across paths so animations compare cleanly.

---

## 3. Per-path animation signatures

| Path                     | Idle                           | Attack                     | Cast / ability                 | Signature VFX                        |
| ------------------------ | ------------------------------ | -------------------------- | ------------------------------ | ------------------------------------ |
| STR / DEX — Fighter      | Shield forward, sword low.     | Overhead cut, shield bash. | Banner plant or command shout. | Dust, banner flutter, steel glint.   |
| STR / INT — Paladin      | Shield planted, upright.       | Smite slam.                | Aura pulse or oath gesture.    | Gold-white halo, radiant ring.       |
| STR / CHA — Magus        | Blade raised, off-hand focus.  | Spellstrike slash.         | Rune circle then blade thrust. | Arcane sigils, rune trail.           |
| DEX / STR — Rogue        | Crouched, dagger reversed.     | Dagger flurry.             | Smoke step or vanish.          | Smoke, shadow streak.                |
| DEX / INT — Alchemist    | Bandolier check, vial ready.   | Bomb throw.                | Mutagen surge or flask toss.   | Fumes, sparks, amber splash.         |
| DEX / CHA — Bard         | Instrument ready, rapier low.  | Rapier feint.              | Chord blast or note burst.     | Music-note glow, stage sparkle.      |
| INT / STR — Warpriest    | Hammer rested, prayer beads.   | Hammer slam.               | Blessing ring or war chant.    | Blue-gold divine ring, censer smoke. |
| INT / DEX — Investigator | Notebook closed, rapier ready. | Precision thrust.          | Clue flash or crossbow shot.   | Lens glint, clue pulse.              |
| INT / CHA — Mesmerist    | Veiled, open palm.             | Wand feint.                | Gaze beam or mirror ripple.    | Hypnotic rings, mirror shards.       |
| CHA / STR — Skald        | Horn lowered, axe ready.       | Axe swing.                 | War chant pulse.               | Sound waves, rune glow.              |
| CHA / DEX — Swashbuckler | Rapier flourish, cape settled. | Riposte lunge.             | Panache pose or cape swirl.    | Motion arcs, gold sparkle.           |
| CHA / INT — Oracle       | Staff planted, orb floating.   | Staff sweep.               | Fate threads or starfall.      | Fate threads, floating runes.        |

---

## 4. Tier VFX progression

| Tier | Intensity | Prompt cue                                             |
| ---- | --------- | ------------------------------------------------------ |
| 0    | None      | Clean silhouette; no glow beyond tiny prop highlights. |
| 1    | Faint     | A single small accent: glint, sigil, ember, or note.   |
| 2    | Local     | A readable class effect around the weapon or hands.    |
| 3    | Clear     | A full-body accent: cloak motion, aura edge, or trail. |
| 4    | Strong    | A capstone effect with a clear silhouette accent.      |
| 5    | Full      | Relic/regalia glow, aura, and reveal-level particles.  |

Tier VFX must never hide the weapon, face, or path silhouette. Keep particle counts bounded and reusable across frames. The concrete render per tier - spark size, ring size, particle bounds - is defined in the `PATH_CODEX.md` VFX cue table; use that wording in the prompt rather than the intensity word alone.

---

## 5. Technical contract

- **Canvas:** 128×128 for every frame, native resolution. The chibi style in `PATH_CODEX.md` is drawn at this size with no upscaling.
- **Format:** PNG; sprite sheets exported horizontally by state. Masters are generated on a flat neutral grey field (`#808080`) and keyed to alpha in post, not requested as alpha from the generator. See `PATH_CODEX.md` section 2.
- **Directions:** choose four (`s`, `w`, `n`, `e`) or eight; do not mix within a set.
- **Anchors:** feet centered on the ground line; weapon pivot documented separately.
- **Frames:** fixed count per state so sheets align; no variable frame counts inside one state.
- **Timing:** 8–12 FPS for pixel-art motion; document the chosen rate.
- **Metadata:** one JSON manifest per path and tier with state, direction, frame count, FPS, loop flag, and anchor.
- **Naming:** follow `PATH_CODEX.md` section 16.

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
Animate the {path_key} path at tier {tier} ({title}) performing {state}.
{idle_or_attack_or_cast_cue}. Use {frame_count} frames at {fps} FPS,
{loop_or_once}, flat neutral grey field (#808080) keyed to alpha in post,
{directions} directions. Preserve the
silhouette, weapon family, palette, and tier VFX. {reduced_motion_or_full_motion}.
```

Include the negative prompt from `PATH_CODEX.md` section 2.

---

## 8. QA checklist

- [ ] State, frame count, FPS, loop flag, and direction match the manifest.
- [ ] Silhouette and weapon family match the path and tier.
- [ ] Attack and cast keyframes are readable at the smallest size.
- [ ] Tier VFX matches the intensity table.
- [ ] Feet stay on the ground line; weapon pivot stays stable.
- [ ] Generated on a flat `#808080` field and keyed to alpha; no baked background, no text, extra limbs, or extra weapons.
- [ ] Reduced-motion variant exists and remains readable.
- [ ] Animation set can be re-exported without changing the asset contract.
