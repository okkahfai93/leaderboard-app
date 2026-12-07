# Plan: Make gender presentation enforceable in SPRITE_CODEX.md

## Goal

Make the rolled gender presentation actually survive generation. Today it is carried by one weak noun (`"a man"` / `"a woman"` / `"a person"`) buried mid-prompt, while the surrounding prose and the 2.5-head chibi proportions actively push the model back to the path's default. Add a pixel-level gender cue vocabulary, front-load a dedicated `{gender}` clause, freeze gender in the reference chain, extend QA/manifest, and remove the sexed/build wording that fights the roll.

## Why (evidence)

- `SPRITE_CODEX.md:262` — gender is only "the words 'a man' / 'a woman' / 'a person'". `assets/generated/prompts/dex-str-costume-t0.json:39` records `"appearance_prompt": "a man with teal eyes..."`, i.e. gender is one noun in a longer clause.
- `SPRITE_CODEX.md:691` — `{appearance}` bundles face, eye, hair, gender, skin; no separate gender field, no cue clause, nothing the model can render.
- Concrete prose overrides the weak noun: Fighter `:755` "broad-shouldered, square-jawed", Warpriest `:845` "heavy-set", Investigator `:860` "slim", Rogue `:800` "small, wiry". The T0 martial physique clause `:382` says "**flat chest**".
- Age-bearing `:85` "square-jawed" and `:91` "heavy" feed the same contradiction.
- `ANIMATION.md:119-123` freezes "body mass, head shape, face structure, hair, palette and proportions" but never gender, so states/directions can drift.
- No gender QA exists: identity test `:67` only compares T0 vs T3 of one path, not masculine vs feminine.
- Section 1 `:22` warns attention is front-loaded; gender currently sits after the art block and after `CHARACTER`.

## Decisions

- **Full coherence pass** (user-confirmed): cue table + front-load + reference freeze + QA/manifest *and* neutralise the offending prose.
- **Channels**: primary always-visible face/hair cues, plus a *subordinate* proportion cue applied once as the T0 baseline; it must stay inside the existing physique width caps and never re-roll the physique step (user-confirmed).
- **Two presentations only**: `masculine` / `feminine`. Drop `androgynous` and the `"a person"` fallback. Manifest enum is `masculine | feminine` (user-confirmed).
- **Cue-first, noun-second.** Every gender line states concrete pixels, not just a noun.
- **Palette-safe.** All cues use only shared outline / skin ramp / hair ramp / eye / highlight colours; no new colours. Chest form is carried by garment silhouette, never bare anatomy.
- **Physique still owns mass.** Gender sets the T0 baseline frame; physique widens from it. Width caps are relative to the same path's own T0, so the cap ratio is unchanged.
- No `CHANGELOG.md` entry (docs-only, per `AGENTS.md`). `_deprecated/` out of scope.

## Ordered tasks

### 1. Add `### Gender presentation` subsection
Insert after `### Path-matched appearance bands` (`:98-105`) and before `### Art style` (`:106`). Content:

- Opening rule: gender is a persistent identity axis; at 2.5 heads the **face and hair framing carry it first**, body proportion is a **subordinate T0 baseline** only. When a cue is hidden by armour, hood or visor, the next visible cue carries gender — never let a hidden cue fall back to a default.
- **Two presentations only** (`masculine`, `feminine`). There is no neutral/androgynous roll and no `"a person"`; an unspecified gender is drift.
- Cue table (8 rows, pixel-level, palette-safe):

| Cue | Masculine | Feminine |
| --- | --- | --- |
| Jaw / chin | Squared jaw, flat chin; jaw corner 1px wider | Tapered jaw, rounded chin; jaw corner 1px narrower |
| Brows | Thick 2px, level or low baseline | Thin 1-2px, 1px higher baseline, slight arch |
| Eyes / lids | Level upper lid, no lash line | Upper lash line 1px in outline, lid 1px higher |
| Mouth | 3px flat line, no lip tone | 3-4px, lower lip 1px in skin-shadow tone |
| Hair framing | Straight hairline, hair held clear of the face | Rounded hairline, side locks framing the cheek |
| Neck / shoulder | Thicker neck; shoulder line 1px wider than hip | Narrower neck; shoulder line equal to or 1px inside hip |
| Waist / hip | Straight waist, little taper | Waist taper 1px; hip line equal to or 1px wider than waist |
| Chest baseline (T0) | Flat chest plane | Gentle chest curve 1-2px carried by the garment, never bare anatomy or an outline |

- **Rank-order rule**: apply the first *visible* cue; face and hair always win over proportion. Headwear/pauldron silhouette may legally override the proportion cue; the face/hair/neck cues still carry gender.
- **Physique interaction**: the T0 chest form and waist/hip baseline are set here; the physique step adds width, depth and limb thickness on top and must not flatten the gendered baseline. Caps stay relative to each path's own T0.
- **Palette rule**: no new colours; lips use the skin-shadow tone, lash uses the shared outline, blush/highlight use the shared ramps. The 32-colour cap still applies.
- **Gender read test**: render the same path's masculine and feminine T0 at neutral expression, cover the body; they must read as two different people from the head alone. Also re-run at 64 px.

### 2. Front-load `{gender}` in the prompt template
In `### Static hero pose prompt template` (`:482-526`):
- Add a `Gender: {gender}` line immediately after `CHARACTER:` and before `Appearance:`.
- Extend the identity guard block (`:488-490`) with: `Gender presentation and its face cues are constant across costumes; the figure must read as the stated gender at 64px.`
- Leave `{appearance}` in place for face/eye/hair/skin.

Example lines the plan should produce:
```text
Gender: a woman - tapered jaw, rounded chin, thin arched brows, upper lash line,
lower lip in skin-shadow, side locks framing the cheeks, narrow neck, waist
taper, hip line equal to shoulder line.
Appearance: teal eyes, teal-black shaggy hair with a 3-tone ramp, warm tan skin.
```
```text
Gender: a man - squared jaw, flat chin, thick level brows, no lash line, flat
mouth, straight hairline, thicker neck, straight waist, shoulder line 1px wider
than hip.
```

### 3. Freeze gender in the reference chain
- `{reference_line}` block (`:711-715`): add `gender presentation and its face cues (jaw, brow, lash, lip, hairline)` to the frozen list, before "palette".
- `### Randomised appearance (v1)` (`:256-267`): change "gender presentation" rolls to `masculine or feminine`; state `{gender}` is set at T0 and copied unchanged; keep the "copy face/eye/hair/gender/skin" rule and drop `"a person"`.
- `### Identity persistence is the first rule` table (`:59`): keep "gender presentation" in the frozen column; add to **Crossing exceptions** that headwear/armour may hide proportion cues but the face/hair gender cues persist.

### 4. Update the Placeholders table
In `### Placeholders` (`:686-709`):
- Add row `{gender}` → source "Gender presentation" → "One of two presentations plus its pixel cue clause, verbatim from the gender cue table; set at T0 and copied unchanged."
- Rewrite `{appearance}` row (`:692`): remove "gender"; it is now face, eye colour, hair hue and 3-tone ramp, skin and the costume's hair form only; "gender lives in `{gender}`".

### 5. Extend manifest schema and rules
In `### Prompt manifest` (`:954-1007`):
- Sample JSON (`:980-981`): keep `"gender": "masculine"`; add `"gender_cues": "squared jaw, flat chin, thick level brows, no lash line, flat mouth, straight hairline"` next to it. Add `"gender": "pass"` inside `qa`.
- Field rules (`:1001-1005`): add — `gender` is `masculine` or `feminine`; `gender_cues` is the cue clause from the gender table and is frozen with the roll; both are copied unchanged across costumes and states; `qa.gender` is `pass` or `fail`.
- Validation-script paragraph (`:1007`): assert `gender` in `{masculine, feminine}`, `gender_cues` non-empty and consistent with the presentation, and `qa.gender` is `pass`.

### 6. Neutralise the prose that fights gender
Apply these exact edits:
- `:755` Fighter → **"A front-line fighter, grounded and defensive, holding a sword and a shield at the ready."**
- `:800` Rogue → **"A hooded thief, crouched and compact, a blade held close and reversed."**
- `:845` Warpriest → **"A divine bruiser, both hands on a warhammer, prayer beads wound around one wrist."**
- `:860` Investigator → **"A controlled investigator in a long coat, a notebook held at the hip and a lens on a cord, careful rather than reckless."**
- `:382` martial T0 physique → **"`soft` - soft, untrained build; baseline shoulder width with no added muscle"** (delete "flat chest").
- Age-bearing column: `:85` Fighter → **"25-40, weathered, steady-eyed"**; `:91` Warpriest → **"30-50, stern, scarred"**; `:88` Rogue → **"20-30, wary, close-lipped"** (drop "lean").
- Under the age-bearing rules (`:104`): add that age bearing guides bearing and weathering only; jaw shape and build belong to `{gender}` and `{physique}`.
- `### Category sentences are costume-neutral` (`:295-297`): extend to costume- **and gender-neutral** — no sexed face words (`square-jawed`) and no body-mass words (`broad-shouldered`, `heavy-set`, `slim`, `wiry`); those belong to `{gender}`/`{physique}`. Keep role, stance and gear relationship.
- Under the physique table (`:387`): add one line that the T0 chest form and waist/hip baseline are gender-owned and the physique step widens from them without flattening.

### 7. Extend QA
In `## 17. Prompt QA checklist` and `### Corpus QA pass`:
- Identity section (`:1013-1018`): add — gender matches the T0 roll and `{gender}`/`gender_cues`; the path's masculine and feminine T0 neutral renders differ from the head alone at 64 px; no costume, state or visor re-rolls it.
- Corpus **Physique and identity** (`:1066`): add "gender presentation and face cues" to the aligned-frozen list; reject a jaw/brow/lash/lip or proportion drift.
- **Headwear** (`:1065`) and visor items (`:1052-1053`): state a closed visor carries gender through helm shape, hair edge, neck and body proportion, and the paired face-visible frame matches.
- Manifest section (`:1051`): add `gender`, `gender_cues`, `qa.gender`.

### 8. Align ANIMATION.md
- `ANIMATION.md:119-120`: add `gender presentation` to the freeze sentence.
- `ANIMATION.md:8`: bump "aligned to Sprite Codex 2.13"; bump the doc `Version` row `:6` to `1.6`.

### 9. Update the recorded manifest
In `docs/avatar/assets/generated/prompts/dex-str-costume-t0.json`:
- Add `"gender_cues": "squared jaw, flat chin, thick level brows, no lash line, flat mouth, straight hairline"`.
- Change `appearance_prompt` to the non-gender face/hair/skin phrase (mirror `{appearance}`), e.g. `"teal eyes, teal-black shaggy hair, warm tan skin"`.
- Add `"gender": null` inside `qa`. Keep `appearance_roll.notes` mentioning the gender was read from the reference.

### 10. Version stamp
`SPRITE_CODEX.md:7`: bump `Version 2.12` → `2.13`. Keep `Date 2026-12-08`.

## Validation

- `grep -n "androgynous\|a person" docs/avatar/SPRITE_CODEX.md` → no hits.
- `grep -n "square-jawed\|broad-shouldered\|heavy-set\|slim investigator\|flat chest\|small, wiry" docs/avatar/SPRITE_CODEX.md` → no hits.
- `grep -n "Gender:" docs/avatar/SPRITE_CODEX.md` → exactly one in the template.
- `grep -n "{gender}\|gender_cues\|qa.gender" docs/avatar/SPRITE_CODEX.md` → template, placeholder row, manifest sample, field rules, QA, validation all present.
- `jq . docs/avatar/assets/generated/prompts/dex-str-costume-t0.json` → valid JSON with `gender_cues`.
- Read the assembled template top-to-bottom: the first character-facing line after `CHARACTER:` is `Gender:`.
- Confirm `ANIMATION.md:8` reads 2.13 and the freeze sentence includes gender.

## Risks

- **Cue ambiguity at 128→64 px**: jaw/lash/lip changes are 1 px; the read test and QA gate are the enforcement, not the prose.
- **Armour hides proportion**: expected; the rank-order rule falls back to face/hair/neck, so a T3 feminine knight still reads feminine.
- **Over-correction to stereotypes**: cues are structural and minimal, palette-bound, no new colours or makeup; keep chest carried by garment silhouette.
- **Existing recorded manifest** is a historical roll; changing its `appearance_prompt` rewrites a record. Flag to the user before editing; alternatively only add `gender_cues` and leave `appearance_prompt`.

## Out of scope

- Generated PNGs and pixel-level retouching.
- `_deprecated/` and app source code (docs only).
- Re-rolling any path's gender or adding new paths.
