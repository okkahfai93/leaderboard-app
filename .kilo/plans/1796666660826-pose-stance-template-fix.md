# Plan: Separate pose from stance in the sprite prompt contract

## Goal

Make `docs/avatar/SPRITE_CODEX.md` reliably produce a different hero pose for each costume tier while keeping identity and technical anchors frozen. Replace the absolute "no two closed shapes" guarded-pair ban with the existing 64 px black-shape contrast test so every path table is valid without authoring new pose entries.

## Context

- The template already selects `{hero_pose}` per costume, and the bands require adjacent costumes to use different entries and archetypes. The intent to vary pose per tier exists.
- The reference line says "Keep ... total height and stance exactly," then two lines later says "change only the costume, pose and expression." An image model reads "keep stance exactly" as "copy the parent pose," so the new `HERO POSE` line fights the reference.
- "Stance" is used for two different things: the technical anchor (ground line and standing height) and the limb arrangement (posture/pose).
- The QA checklist already freezes the right thing: `SPRITE_CODEX.md:1203` freezes "stance height and ground line," and `:1206` freezes "height," not "stance." The reference line is the outlier.
- The template and QA also say "both feet planted," while band entries use toe/ball contact (Magus E2 "front heel lifted with the ball of the front foot planted"; Rogue E3 "ball of the lead foot planted"; Swashbuckler E3 "ball of the lead foot planted").
- Rogue `G1 coil` and `G2 cross` are both compact, and `:611` / `:1223` forbid a `coil + cross` guarded pair. Nine of twelve paths have a closed-closed guarded pair, so the blanket ban contradicts most of the band tables.

## Decisions

- **Freeze:** head shape and size, face, eye colour, hair hue and 3-tone ramp, skin, palette, pixel scale, total height, ground line, stance height, outline weight.
- **Vary:** torso pitch and twist, lead/off arm lines, head direction, leg arrangement, foot contact type (flat, ball, toe), foot spacing, weight and commitment.
- **Define "stance height"** as the ground line's vertical position and the standing figure's total height, never the limb arrangement.
- **Replace the closed-pair ban** with: compact archetypes (`coil`, `cross`, `column`) may pair only when they differ in at least two of torso line, head direction and foot contact, and the pair passes the 64 px black-shape contrast test. The test is the gate; the archetype labels are not.
- **No new band entries**, no app code, no asset changes, and no `CHANGELOG.md` entry (docs-only change per `AGENTS.md`).

## File changes

### 1. `docs/avatar/SPRITE_CODEX.md`

Bump the header `Version` from `2.9` to `2.10`; keep `Date` at `2026-12-08`.

**A. Static hero pose template, anatomy line (`:551-553`)**

Replace:

```text
Exactly one character with two arms and two legs; no extra, merged or fused
limbs; both feet planted on one shared ground line at the path's fixed stance
height.
```

With:

```text
Exactly one character with two arms and two legs; no extra, merged or fused
limbs; both feet in contact with one shared ground line at the path's fixed
stance height (flat, ball or toe contact as the pose states).
```

**B. Static hero pose template, HERO POSE bullet (`:569`)**

Replace:

```text
- The pose names the lead arm, the off arm, and both legs with both feet planted.
```

With:

```text
- The pose names the lead arm, the off arm, and both legs with both feet in
  contact with the ground line (flat, ball or toe as the pose states).
```

**C. Reference line guidance (`:790-799`)**

Replace the prompt text inside the backticks with:

```text
Use the attached image as the base character. Keep its head shape, face
structure, eye colour and spacing, skin, palette, pixel scale, total height,
ground line and standing height exactly; keep the hair hue and 3-tone ramp
exactly but allow the style to change inside the path's hair-form band. Do not
copy the attached pose: the limb arrangement, torso line and head direction
change to the new HERO POSE below. Grow the physique one step and change only
the costume, pose and expression; keep the same weapon family and character
identity.
```

**D. Band rule (`:611`), replace the blanket ban**

Replace:

```text
- Within the guarded set, never pair two closed shapes. `coil`, `cross` and `column` all read as compact; pair one of them with `open`, `diagonal`, `reach` or `recoil`. The T0 to T1 change must alter the silhouette, not just which hand is forward.
```

With:

```text
- `coil`, `cross` and `column` all read as compact. Two compact entries may pair only if they differ in at least two of torso line, head direction and foot contact, and the pair passes the 64 px black-shape test below. The T0 to T1 change must alter the silhouette, not just which hand is forward.
```

**E. Band rule (`:612`), define stance height and contact**

Replace:

```text
- Each entry states five things: torso pitch and twist, lead-arm line, off-arm line, head direction, and leg contact. Leg contact means both legs and both feet, not just one knee; hand lines mean two distinct hands, not "hands close" as one mass. Stance height may not change from the path baseline; weight and weapon height remain with `{bearing}`.
```

With:

```text
- Each entry states five things: torso pitch and twist, lead-arm line, off-arm line, head direction, and leg contact. Leg contact means both legs and both feet, not just one knee; contact may be flat, ball or toe as the entry states. Hand lines mean two distinct hands, not "hands close" as one mass. Stance height — the ground line's vertical position and the standing figure's total height — may not change from the path baseline; foot spacing and contact type may change with the pose. Weight and weapon height remain with `{bearing}`.
```

**F. Band rule (`:616`), list what actually varies**

Replace:

```text
- Stance height, head size and ground contact never change between poses; body mass is costume-owned and comes from `{physique}`. Only torso line, limb arrangement, grip shape, head direction and contact do.
```

With:

```text
- Ground line, stance height, head size and total height never change between poses; body mass is costume-owned and comes from `{physique}`. Only torso line, limb arrangement, foot contact type, foot spacing, grip shape and head direction do.
```

**G. QA checklist (`:1203`)**

Replace:

```text
- [ ] Stance height and ground line are unchanged; both feet stay planted.
```

With:

```text
- [ ] Stance height and ground line are unchanged; both feet stay in contact with the ground line (flat, ball or toe).
```

**H. QA checklist (`:1206`)**

Replace:

```text
- [ ] Reference line freezes head, face, eye colour, hair hue, palette, pixel scale and height, and asks for one physique step rather than a new body.
```

With:

```text
- [ ] Reference line freezes head, face, eye colour, hair hue, palette, pixel scale, total height, ground line and stance height, asks for one physique step rather than a new body, and explicitly says the pose changes instead of copying the attached limb arrangement.
```

**I. QA checklist (`:1218`)**

Replace:

```text
- [ ] Pose names two distinct hands and both legs with both feet planted; no hand, leg or foot is left for the model to invent.
```

With:

```text
- [ ] Pose names two distinct hands and both legs with both feet in contact with the ground line (flat, ball or toe as the entry states); no hand, leg or foot is left for the model to invent.
```

**J. QA checklist (`:1223`)**

Replace:

```text
- [ ] The guarded pair is not two closed shapes (`coil` + `cross`, `coil` + `column`, `cross` + `column`); T0 and T1 change silhouette mass, not just the forward hand.
```

With:

```text
- [ ] The guarded pair passes the 64 px black-shape test: if both entries are compact (`coil`, `cross`, `column`), they differ in at least two of torso line, head direction and foot contact; T0 and T1 change silhouette, not just the forward hand.
```

**K. QA checklist (`:1222`), align the adjacent-pair wording**

Replace:

```text
- [ ] The five entries read as five different black shapes at 64 px with face and colour removed; adjacent costumes differ in archetype, or in torso line and head direction together.
```

With:

```text
- [ ] The five entries read as five different black shapes at 64 px with face and colour removed; adjacent costumes differ in archetype, and any pair of compact entries (`coil`, `cross`, `column`) differs in at least two of torso line, head direction and foot contact.
```

**L. Corpus QA (`:1252`), align contact wording**

Replace:

```text
- **Feet and ground.** Both feet present and on the shared ground line. Reject a missing foot, a foot that floats, a foot that grows from a cloak, and a stance height that differs from the path baseline.
```

With:

```text
- **Feet and ground.** Both feet present and in contact with the shared ground line (flat, ball or toe). Reject a missing foot, a foot that floats, a foot that grows from a cloak, and a stance height that differs from the path baseline.
```

**Leave unchanged:** `:606`, `:610`, `:614-615`, `:618`, `:1172`, `:1221`. They already require different entries and archetypes and a different `pose_variant` per adjacent costume.

### 2. `docs/avatar/ANIMATION.md` (one-line alignment)

Replace `:137`:

```text
- [ ] Feet stay on the ground line; weapon pivot stays stable.
```

With:

```text
- [ ] Feet stay in contact with the ground line; weapon pivot stays stable.
```

No other animation changes. The animation template already animates the approved hero pose and does not freeze the pose.

### 3. No `CHANGELOG.md` edit

Per `AGENTS.md`, changelog entries are only for app changes; this is a docs-only prompt-contract clarification.

## Validation

1. Grep `docs/avatar/SPRITE_CODEX.md` for stale phrases and confirm zero matches: `stance exactly`, `both feet planted`, `never pair two closed shapes`, `not two closed shapes`, `pair one of them`.
2. Read the template, reference line, band rules and QA checklist together and confirm they agree on: freeze = identity + ground line + stance height; vary = torso, arms, head direction, legs, contact type, foot spacing.
3. Run the rogue pose contrast test on paper or in a scratch render: flat-fill `G1 coil` and `G2 cross` at 64 px, remove face and colour, and check whether they differ in at least two of torso line, head direction and foot contact. Record the result. If they still resolve to one shape, that is a band-content follow-up, not a reason to restore the ban.
4. Optional render check: generate rogue T0-T3 from the revised prompts and confirm the T1-T3 reference line does not copy the parent pose. The prompt is the bias; the QA pass is the enforcement.
5. Run `npx prettier --check docs/avatar/SPRITE_CODEX.md docs/avatar/ANIMATION.md` if Prettier is available.
6. Confirm the diff only touches the stance/pose wording, version header, and the one animation QA line. The staged eye-colour changes must remain untouched.

## Risks and follow-ups

- Removing the closed-pair ban can permit samey silhouettes. Mitigation: keep the "at least two of three" rule and the 64 px black-shape test as the gate.
- "Stance height" may still be misread. Mitigation: define it once in the band rules and repeat the ground-line/standing-height framing in the reference line.
- Image models may still copy the reference pose. The explicit "do not copy the attached pose" instruction is the strongest available bias, but post-generation QA remains the enforcement.
- If rogue `G1`/`G2` fail the contrast test, adding a non-closed guarded entry is a separate follow-up. The same audit applies to the other eight paths with closed-closed guarded pairs.

## Out of scope

- Adding or rewriting any hero-pose band entries.
- Editing manifests, generated assets, or app code.
- Adding a `CHANGELOG.md` entry.
- Reworking the animation frame pipeline.
