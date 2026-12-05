# Plan: Document the stat-pair and gear-tier matrix in AVATAR_ART.md

## Goal

Add a complete, self-contained matrix to `docs/AVATAR_ART.md` covering:

- All 16 stat-pairing paths (12 ordered distinct-stat pairs plus 4 same-stat generated analogues).
- The six gear ranks (Recruit through Warlord), their titles, meanings, and the visual gear, weapon, shield, and cape traits added at each tier.
- The relationship between the existing evolution stages (Novice through Awakened) and the parallel gear ranks.

This is documentation work only. Do not change app code, progression gates, HTML reference pages, or image assets.

## Decisions already made

- **Coverage:** all 16 cells of the 4x4 stat matrix.
- **Model:** `Novice` through `Awakened` remain the canonical level/stat-gated evolution stages. `Recruit` through `Warlord` are parallel cosmetic gear-rank titles mapped one-to-one onto those stages. Do not replace stage names or change their triggers.
- **Titles:** document both the pair designation (for example, `Vanguard Marshal`) and the tier rank title (for example, `Sergeant`). These are not the Adventure Mode event-title catalog.
- **Shape:** one section per pair, and every pair section repeats the full six-row tier table.
- **Traits:** “weapon traits” means visual material, silhouette, shield, and cape traits, not gameplay or stat bonuses.
- **Same-stat pairs:** treat `Juggernaut`, `Ghost`, `Oracle`, and `Sovereign` as generated fallback analogues for identical top stats, not as canonical LPC archetypes.
- **Source of truth:** pair names, classes, accents, crests, secondary kits, LPC archetypes, and tier data come from `docs/avatar/v2.html` and `docs/avatar/v3.html`.

## File changes

### 1. `docs/AVATAR_ART.md`

#### Header

- Bump the document version from `1.0` to `1.1`.
- Update the date.
- Update Status to make clear the LPC pair matrix and gear ranks are design references pending designer approval.
- Add `[LPC reference](avatar/v3.html)` to the Related row.

#### Section 2 — Evolution system

Add a `Parallel gear rank` column to the existing stage table:

| Stage | Trigger (illustrative) | Parallel gear rank | Visual direction |
| --- | --- | --- | --- |
| Novice | Start | Recruit | Simple, neutral silhouette |
| Apprentice | Level 3 | Trooper | Small accessories, clearer silhouette |
| Adept | Level 5 and a stat at 20+ | Specialist | Category-specific details begin to show |
| Veteran | Level 8 and a stat at 40+ | Sergeant | Stronger, more defined build and gear |
| Champion | Level 10 and a stat at 60+ | Captain | Distinctive, confident form |
| Awakened | Level 12 and two stats at 40+ | Warlord | Aura, special effects, legacy frame |

Keep the existing trigger text and the note that the recommended thresholds live in `ADVENTURE_PROGRESSION.md`. Add one sentence: the gear rank is a display label and grants no mechanical benefit.

#### New Section 4 — Stat-pair matrix and gear ranks

Insert this as a new top-level section after `## 3. Stat-driven appearance`, then renumber the existing sections:

- `## 4. Art direction and asset plan` becomes `## 5.`
- `## 5. Procedural sprites and icons` becomes `## 6.`
- `## 6. Current pilot and handover` becomes `## 7.`

New section structure:

```text
## 4. Stat-pair matrix and gear ranks

### 4.1 How to read the matrix
### 4.2 Vanguard Outrider — STR / DEX
### 4.3 Vanguard Warden — STR / INT
### 4.4 Vanguard Marshal — STR / CHA
### 4.5 Scout Duelist — DEX / STR
### 4.6 Scout Pathfinder — DEX / INT
### 4.7 Scout Envoy — DEX / CHA
### 4.8 Signals Breacher — INT / STR
### 4.9 Signals Infiltrator — INT / DEX
### 4.10 Signals Consul — INT / CHA
### 4.11 Commander Bulwark — CHA / STR
### 4.12 Commander Fixer — CHA / DEX
### 4.13 Commander Strategist — CHA / INT
### 4.14 Juggernaut — STR / STR
### 4.15 Ghost — DEX / DEX
### 4.16 Oracle — INT / INT
### 4.17 Sovereign — CHA / CHA
```

##### 4.1 How to read the matrix

State these rules in short prose and one compact table:

- The matrix is 4 primary stats by 4 secondary stats = 16 paths.
- The 12 off-diagonal paths use a real LPC archetype reference.
- The 4 diagonal paths are generated analogues for tied/identical top stats.
- Primary stat sets the class silhouette, primary accent, and crest shape.
- Secondary stat adds a second trim colour, secondary kit, badge shape, and posture modifier.
- Every path uses the same six-tier gear ladder; only the pair accent and crest change.
- Gear rank is cosmetic and follows the stage; it never affects points, stats, eligibility, or standings.
- Tier numbers are zero-based (`0` to `5`) to match `v3.html`.
- Reference tier sprites live at `avatar/assets/lpc/tiers/<tier>.png` (for example, `avatar/assets/lpc/tiers/recruit.png`).

Include the baseline tier table once in 4.1:

| Tier | Title | Meaning | Armor / gear added | Weapon trait added | Shield / cape added |
| --- | --- | --- | --- | --- | --- |
| 0 | Recruit | Entry rank; baseline cloth and training weapon. | Cloth tunic; no shoulders; sandals. | Bone/ceramic training arming sword. | No shield; no cape. |
| 1 | Trooper | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots. | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape. |
| 2 | Specialist | Role specialization; reinforced working kit. | Reinforced leather; bauldron; basic boots. | Iron arming sword. | Iron-rimmed heater shield; no cape. |
| 3 | Sergeant | Proven contributor; leads small groups. | Chain hauberk; pauldrons; revised boots. | Steel arming sword. | Steel-rimmed heater shield; no cape. |
| 4 | Captain | Command rank; full plate and heraldry. | Steel plate; plate legs and feet. | Silver arming sword. | Silver-rimmed heater shield with cross; no cape. |
| 5 | Warlord | Season apex; ceremonial command. | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword. | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

Add a note that the “weapon trait added” column describes art/material changes only. The arming-sword shape and heater-shield silhouette never change.

##### 4.2–4.17 Pair sections

Use this exact template for every pair, replacing only the pair identity paragraph and the LPC reference:

```markdown
### 4.x Pair Title — PRIMARY / SECONDARY

**Pair meaning:** One sentence describing the build identity.

**Pair overlay:** Primary accent and crest; secondary accent, kit, badge shape, and posture. LPC reference: `avatar/assets/lpc/pairs/<key>.png` — Archetype name (weapon/gear note).

| Tier | Title | Meaning | Armor / gear added | Weapon trait added | Shield / cape added |
| --- | --- | --- | --- | --- | --- |
| 0 | Recruit | ... | ... | ... | ... |
| 1 | Trooper | ... | ... | ... | ... |
| 2 | Specialist | ... | ... | ... | ... |
| 3 | Sergeant | ... | ... | ... | ... |
| 4 | Captain | ... | ... | ... | ... |
| 5 | Warlord | ... | ... | ... | ... |
```

Use the six baseline rows from 4.1 verbatim in every table. Do not vary gear, weapon, shield, or cape by pair. The pair-specific content belongs in the `Pair meaning`, `Pair overlay`, and LPC-reference lines.

For same-stat sections, replace the overlay line with a generated-analogue statement, for example:

```markdown
**Pair overlay:** Pure Strength accent and square crest; generated analogue using the `str-int` base image, not a separate LPC archetype.
```

##### Pair identity data to use

| Key | Section title | Stats | Pair meaning | Pair overlay / secondary kit | LPC reference |
| --- | --- | --- | --- | --- | --- |
| `str-dex` | Vanguard Outrider | STR / DEX | Mobile frontline; a heavy Vanguard base with agile kit. | Orange square/chevron primary; teal diamond secondary; wrist strap, thigh rig, angled stance. | `str-dex.png` — Footman (warhammer, round shield). |
| `str-int` | Vanguard Warden | STR / INT | Defensive anchor with tactical awareness. | Orange square/chevron primary; blue circle secondary; shoulder lens, forearm slate. | `str-int.png` — Shield Knight (great helm, tower shield). |
| `str-cha` | Vanguard Marshal | STR / CHA | Frontline commander who holds morale. | Orange square/chevron primary; gold star secondary; brassard, ribbon bar. | `str-cha.png` — Crusader (cross shield, mace). |
| `dex-str` | Scout Duelist | DEX / STR | Agile close-quarters fighter with extra striking power. | Teal diamond primary; orange square/chevron secondary; gauntlet, extra shoulder plate. | `dex-str.png` — Skirmisher (bow, dagger). |
| `dex-int` | Scout Pathfinder | DEX / INT | Recon and terrain specialist. | Teal diamond primary; blue circle secondary; shoulder lens, forearm slate. | `dex-int.png` — Pathfinder (hooded cloak, bow). |
| `dex-cha` | Scout Envoy | DEX / CHA | Mobile field diplomat and liaison. | Teal diamond primary; gold star secondary; brassard, ribbon bar. | `dex-cha.png` — Golden Archer (bow, bright garb). |
| `int-str` | Signals Breacher | INT / STR | Technical assault and entry specialist. | Blue circle primary; orange square/chevron secondary; gauntlet, extra shoulder plate. | `int-str.png` — Battlemage (gold plate, staff). |
| `int-dex` | Signals Infiltrator | INT / DEX | Stealthy signals and electronic-warfare operator. | Blue circle primary; teal diamond secondary; wrist strap, thigh rig, angled stance. | `int-dex.png` — Shadowcaster (dark cloak, focus). |
| `int-cha` | Signals Consul | INT / CHA | Analyst-diplomat and negotiator. | Blue circle primary; gold star secondary; brassard, ribbon bar. | `int-cha.png` — Scholar (book, shield). |
| `cha-str` | Commander Bulwark | CHA / STR | Inspiring defensive leader. | Gold star primary; orange square/chevron secondary; gauntlet, extra shoulder plate. | `cha-str.png` — Warlord (horned helm, axe). |
| `cha-dex` | Commander Fixer | CHA / DEX | Resourceful operator and logistician. | Gold star primary; teal diamond secondary; wrist strap, thigh rig, angled stance. | `cha-dex.png` — Fixer (black hat, blade). |
| `cha-int` | Commander Strategist | CHA / INT | Planning and coordination leader. | Gold star primary; blue circle secondary; shoulder lens, forearm slate. | `cha-int.png` — Strategist (top hat, cane). |
| `str` | Juggernaut | STR / STR | Pure strength; overwhelming force. | Orange square/chevron; generated crest. | `str-int.png` — Shield Knight base plus generated STR crest. |
| `dex` | Ghost | DEX / DEX | Pure dexterity; speed and evasion. | Teal diamond; generated crest. | `dex-int.png` — Pathfinder base plus generated DEX crest. |
| `int` | Oracle | INT / INT | Pure intelligence; insight and analysis. | Blue circle; generated crest. | `int-cha.png` — Scholar base plus generated INT crest. |
| `cha` | Sovereign | CHA / CHA | Pure charisma; influence and presence. | Gold star; generated crest. | `cha-int.png` — Strategist base plus generated CHA crest. |

Add a short note after the table or in 4.1:

- Strength uses orange `#ff8a5c`, Dexterity teal `#5ff0d0`, Intelligence blue `#6cb8ff`, and Charisma gold `#ffd479`.
- Crest shapes are square + chevron (STR), diamond + centre line (DEX), circle + centre (INT), and star (CHA).
- Same-stat rows are fallbacks; do not imply that the v2 system creates a canonical same-stat designation.

#### Section 7 — Current pilot and handover

After renumbering, add one sentence to the opening paragraph:

> This document now records the full 16-path stat-pair reference and the parallel Recruit–Warlord gear ladder; the pilot still renders only the Novice and Apprentice avatar stages.

Do not claim the gear ladder is implemented in the app.

### 2. `CHANGELOG.md`

Add one bullet under `## [Unreleased]` in the `### Added` section:

- Documented all 16 stat-pair paths and the parallel Recruit–Warlord gear ladder in `docs/AVATAR_ART.md`, including tier titles, meanings, and visual gear, weapon, shield, and cape traits.

Do not bump the package version; this is an unreleased documentation change.

## Validation

1. Render-check `docs/AVATAR_ART.md` as Markdown and confirm every table is well-formed.
2. Confirm exactly 16 pair headings and six rows in each pair table.
3. Cross-check all pair names, stat orders, accents, crest shapes, secondary kits, and LPC archetypes against `docs/avatar/v2.html` and `docs/avatar/v3.html`.
4. Cross-check all six tier names and gear/weapon/shield/cape entries against the `TIERS` array in `docs/avatar/v3.html` and the recommended tier map in `.agents/skills/sprite-tier-generation/SKILL.md`.
5. Confirm the stage table still uses Novice–Awakened and that no progression gate changed.
6. Confirm no claim implies gear ranks grant mechanical power, affect points, or are shipped in the app.
7. Run `npx prettier --check docs/AVATAR_ART.md CHANGELOG.md` if the formatter is available.
8. Check that all referenced image paths exist under `docs/avatar/assets/lpc/pairs/` and `docs/avatar/assets/lpc/tiers/`.

## Non-goals

- Do not edit `docs/avatar/v2.html`, `docs/avatar/v3.html`, the LPC scripts, or the image assets.
- Do not change stage names, stage thresholds, scoring, stats, or app behavior.
- Do not create a second matrix document; `AVATAR_ART.md` is the single new matrix location.
- Do not treat the same-stat diagonal paths as canonical LPC archetypes.
- Do not add gameplay bonuses or “traits” that affect stats, points, or eligibility.

## Acceptance criteria

- `docs/AVATAR_ART.md` contains a readable 4.1 baseline tier table and 16 pair sections.
- Each pair section has the pair title, stats, meaning, overlay/LPC reference, and a complete six-tier table.
- The existing Novice–Awakened stage model is preserved and clearly mapped to Recruit–Warlord.
- The document states that every pair path shares the same ladder and that only accent and crest change.
- `CHANGELOG.md` records the documentation change under `Unreleased`.
