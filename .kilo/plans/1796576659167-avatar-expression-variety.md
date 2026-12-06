# Facial Expression & Emotion Variety

## Goal

Add a bounded facial-expression system to the avatar art contract so the same path can show emotion across costumes and animation states without breaking identity, palette, or the 128×128 chibi constraints.

## Scope

In scope:

- `docs/avatar/PATH_CODEX.md`: identity/expression split, expression vocabulary, costume ladder, state mapping, per-path signature expressions, visor rules, prompt template, placeholders, manifest, negative prompt, QA.
- `docs/avatar/ANIMATION.md`: state expression cues, per-path emote + expression table, animation prompt line, QA.

Out of scope:

- No app code. The temporary procedural SVG in `src/features/profile/Avatar.tsx` is untouched.
- No new animation states, palette colours, or VFX rules.
- No lip-sync, voice, or blink loop (blink noted as future).
- No changes to pose bands, hair bands, or the fighter pose pilot.

## Decisions

1. **Scope:** Codex + animation contract only.
2. **Vocabulary:** 7 shared expressions plus one named signature preset per path.
3. **Ownership:** Expression gets its own `{expression}` slot. `{bearing}` keeps condition/posture/commitment and loses the "expression uncertain/direct" wording so there is one owner.
4. **Identity rule:** Face *structure* is frozen; expression is liquid. This mirrors the existing hair-hue-frozen / hair-form-liquid exception.
5. **Reactive states win:** `hurt` and `defeat` override the costume default. Hero, idle, walk, run, attack, cast, emote, and reveal use the costume ladder plus state cue.

## Design

### 1. Identity vs expression

Add a "Face structure is frozen; expression is liquid" rule next to the existing hair and headwear exceptions.

Frozen across every costume and frame:

- Head shape, face silhouette, face proportions.
- Eye colour, eye shape family, eye spacing, baseline eye size.
- Brow baseline thickness and resting position.
- Nose treatment (or absence).
- Mouth baseline width and position.
- Skin tone.

Liquid (expression only):

- Brow tilt and 1px raise/lower.
- Eyelid aperture and lower-lid cheek raise.
- Pupil/gaze direction.
- Mouth curve, open/closed, one-corner lift.
- Optional 1–2px blush, sweat, or tear pixels drawn from the existing palette.
- Costume default mood and path signature.

The neutral face test stays: put T0 and T3 side by side at **neutral** expression and confirm the same person. Expressions do not count as identity drift, but they may not move eye spacing, eye shape family, brow baseline, mouth baseline, or any face geometry.

### 2. Expression set (7 + signature)

| Key | Role |
| --- | --- |
| `neutral` | Resting face; T1 default. |
| `wary` | Guarded, uncertain; T0 default. |
| `focused` | Combat/casting concentration. |
| `confident` | Settled, commanding; T2 default. |
| `joyful` | Open positive beat; emote/reveal. |
| `strained` | Damage/exertion; `hurt`. |
| `weary` | Exhaustion/defeat; `defeat`. |

Each path also has **one signature preset**: a base expression plus a path-specific pixel quirk. The signature is a preset, not an eighth expression, so the renderable vocabulary stays at seven.

### 3. Pixel vocabulary (the enforceable part)

Emotion words do not render at 128 px. Each expression is specified as pixels. All values are 1–2 px changes; no new colours.

| Expression | Brows | Eyes | Mouth | Optional |
| --- | --- | --- | --- | --- |
| `neutral` | Level, 1px | Open at baseline (about 3px) | 3px level line | None |
| `wary` | Inner tips raised 1px, outer down | Narrowed to 2px, gaze to one side | 3px flat, slightly down | Chin dip (bearing) |
| `focused` | Inner tips lowered 1px toward the nose | Upper lid down 1px, pupils centred | 4px flat/set | Jaw forward (bearing) |
| `confident` | One outer brow raised 1px | Level, lids relaxed | 3px line, one corner up 1px | None |
| `joyful` | Both brows raised 1px | Lower lids raised (cheek), 2px tall | 4px curve up or small open | 2px blush from skin-light |
| `strained` | Inner brows pinched, 1px | Squeezed to 1px or shut | 3px open/gritted | 1px sweat from highlight |
| `weary` | Outer ends droop 1px | 1px slit or closed line | 2px slack or slightly open | None |

Palette rule: lines use the shared outline `#241C20`; blush uses the shared skin ramp; sweat/tear uses the shared highlight `#FFF3D6`. Never add a new colour; the 32-colour cap still applies.

### 4. Costume expression ladder

| Costume | Default expression | Tie to bearing |
| --- | --- | --- |
| T0 | `wary` | Guarded, chin aside |
| T1 | `neutral` | Settled, squared |
| T2 | `confident` | Commanding, chin up |
| T3 | Path signature (or `confident`/`joyful` for reveal) | Authoritative, unhurried |

This is the emotional growth arc. It must not be carried by brighter colour or a bigger smile alone; it pairs with posture and commitment.

### 5. State → expression mapping

| State | Expression | Notes |
| --- | --- | --- |
| `hero` | Costume default | Signature allowed at T2/T3. |
| `idle` | Costume default | Signature may tint T2/T3; blink is future. |
| `walk` | `neutral` | Keep subtle. |
| `run` | `focused` | |
| `attack` | `focused` | Contact frame may switch to `strained` for exertion. |
| `cast` | `focused` | Release frame may use the signature. |
| `hurt` | `strained` | State overrides costume. |
| `defeat` | `weary` | Closed eyes allowed. |
| `emote` | `joyful`, `confident`, or signature | One expression held across the clip. |
| `reveal` | `confident`, resolving to signature/`joyful` | Final frame at peak. |

Continuity: hold one expression for the run of a state; change only at a state transition or a named keyframe (for example, attack wind-up `focused` → contact `strained` → recovery `focused`).

### 6. Per-path signature presets

| Path | Signature | Base | Pixel quirk | Used by |
| --- | --- | --- | --- | --- |
| STR / DEX Fighter | Resolute | `focused` | Inner brows down 1px, mouth set 4px, level stare | T3 hero, salute emote |
| STR / INT Paladin | Serene | `neutral` | Brows soft/raised 1px, level lids, gentle 4px mouth | T3 hero, blessing emote |
| STR / CHA Magus | Intense | `focused` | One inner brow down 1px, sharp narrow eyes | Cast, T3 hero |
| DEX / STR Rogue | Sly | `confident` | One lid half-lowered, one mouth corner up 1px | T3 hero, taunt emote |
| DEX / INT Alchemist | Curious | `neutral` | One brow up 1px, eyes wide 1px, small open mouth | T3 hero, inspect emote |
| DEX / CHA Bard | Bright | `joyful` | Brows up, eyes smile-narrowed, open 4px smile | T3 hero, bow emote |
| INT / STR Warpriest | Grim | `focused` | Both brows low and pinched, eyes narrow, tight mouth | T3 hero, war-chant emote |
| INT / DEX Investigator | Analytical | `focused` | One brow up 1px, narrowed eyes, flat mouth | T3 hero, note-tap emote |
| INT / CHA Mesmerist | Unsettling | `confident` | Half-lowered lids, faint asymmetric smile, steady stare | T3 hero, beckon emote |
| CHA / STR Skald | Boisterous | `joyful` | Brows up, crinkled eyes, open grin | T3 hero, toast emote |
| CHA / DEX Swashbuckler | Arch | `confident` | One brow high, one lid low, one-corner smirk | T3 hero, flourish-bow emote |
| CHA / INT Oracle | Distant | `neutral` | Unfocused gaze, level lids, serene mouth | T3 hero, prophecy emote |

### 7. Visor and helmet rules

- Record `expression` for every frame even when the face is hidden.
- Closed visor: render no face and do not paint expression on the helm; body language carries the beat.
- Eye slit, open visor, fringe, or exposed eyes: the visible eyes may carry eyelid/gaze expression. Do not invent visible brows or a mouth that the helm hides.
- A closed-visor frame is still derived from the paired face-visible approved frame; the hidden expression must match that paired frame.
- A visor never becomes a way to swap a face or an emotion.

### 8. Prompt integration

Add one line to the static hero template and the animation template:

```text
Expression: {expression} - {expression_pixels}.
```

Add placeholders:

- `{expression}`: one of the seven keys or the path signature name.
- `{expression_pixels}`: the matching row from the pixel vocabulary table, plus the signature quirk when used.

Amend the reference-image instruction from "keep its body, head, face, hair, skin, palette and pixel scale exactly; animate only the pose" to:

```text
Keep its body, head shape, face structure, eye colour and spacing, hair,
skin, palette and pixel scale exactly. Change only the costume, pose and
expression.
```

Negative prompt additions:

```text
doll face, blank stare, no mouth, mismatched eyes, realistic lips, painted-on
smile, expression drift across frames, identity drift, face reshaping, extra
facial features
```

### 9. Manifest

Add to the example and field rules:

```json
"expression": "focused",
"expression_pixels": "inner brow tips lowered 1px toward the nose, upper lids down 1px, mouth a 4px flat line",
"expression_source": "state",
"signature": null,
"face_visible": true
```

Field rules:

- `expression` must be one of the seven keys or a path signature name.
- `expression_pixels` is the rendered clause that was sent to the model.
- `expression_source` is `costume`, `state`, or `emote`.
- `signature` names the path preset when used, otherwise `null`.
- `face_visible` is `false` for a closed visor; `expression` is still recorded.
- Validate with a script that asserts the expression belongs to the path's allowed set and the state/costume mapping is legal.

### 10. Verification and QA

Add to the Codex QA checklist:

- [ ] Neutral face at T0 and T3 matches in eye shape, eye spacing, eye colour, brow baseline, mouth baseline, and face geometry.
- [ ] Expression matches the state mapping and the costume ladder.
- [ ] Reactive states (`hurt`, `defeat`) override the costume default.
- [ ] Expression uses only the shared outline, skin, and highlight colours.
- [ ] Brows, eyelids, and mouth are legible at 64 px.
- [ ] Expression is held across a state and changes only at named transitions.
- [ ] Path signature matches the signature table and is used on the correct states.
- [ ] Closed-visor frames record an expression and do not paint a face on the helm.
- [ ] Manifest `expression`, `expression_pixels`, `expression_source`, `signature`, and `face_visible` match the frame.

Add to the animation QA checklist:

- [ ] Each state carries its mapped expression; no blank doll face.
- [ ] Expression does not drift within a state.
- [ ] Emote expression matches the path's signature table.

## Ordered tasks

1. `PATH_CODEX.md`: split face structure vs expression in "Identity persistence is the first rule"; add the neutral face test wording. Remove expression language from the frozen list and add it to the liquid list.
2. `PATH_CODEX.md`: add a "Facial expression and emotion" section after "Wear, condition and bearing" containing the 7-expression pixel table, costume ladder, state mapping, and per-path signature table.
3. `PATH_CODEX.md`: move expression wording out of `{bearing}` and add `{expression}` / `{expression_pixels}` placeholders and the prompt line.
4. `PATH_CODEX.md`: update the reference-image instruction to allow pose + expression changes while freezing face structure.
5. `PATH_CODEX.md`: extend the negative prompt and manifest example/field rules, and add QA items.
6. `ANIMATION.md`: add the state expression column, per-path emote + expression table, animation prompt expression line, continuity rule, and QA items.
7. Bump `PATH_CODEX.md` to 2.2 and `ANIMATION.md` to 1.3; update the "aligned to Path Codex" status line.
8. Re-run the doc consistency check for stale expression references and confirm the seven keys and twelve signatures are used consistently.

## Risks and mitigations

- **Model mangles faces at 128 px.** Use pixel-level clauses, fixed seed, and manual 64 px review; never ask for "angry" or "sad" alone.
- **Identity drift from redrawn eyes/brows.** Freeze eye shape, spacing, colour, brow baseline, and mouth baseline; run the neutral face test every costume.
- **Expression drift across frames.** Hold one expression per state and derive frames from the approved face-visible parent.
- **Palette overflow from blush/sweat.** Reuse shared skin/highlight hexes; add no new colours.
- **Comedic over-expression.** Limit to 1–2 px changes; reserve open mouths for `joyful`, `strained`, and emote peaks.
- **Visor frames inventing a face.** Enforce the paired face-visible render and the `face_visible` manifest flag.

## Future (explicitly deferred)

- Idle blink micro-frame.
- Lip-sync or voice-driven expression.
- Per-merit or event-driven temporary expressions.
- App-side expression rendering in the procedural SVG placeholder.
