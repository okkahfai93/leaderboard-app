# Avatar and Visual Progression

| Field | Value |
| --- | --- |
| Product | Community Quest |
| Document type | Art direction and asset specification |
| Version | 1.0 |
| Status | Draft; final designs pending |
| Date | 2026-12-02 |
| Related | [PRD](PRD.md), [Adventure Progression Design](ADVENTURE_PROGRESSION.md), [Documentation index](README.md) |

---

## 1. Purpose

This document defines the visual progression system: how a character's avatar changes as the member grows, how stat choices shape appearance, and how the art pipeline and procedural generation fit together.

It separates the **system** from the **art** so engineering can build and preview progression before final assets exist. The [PRD](PRD.md) owns requirements and the [Adventure Progression Design](ADVENTURE_PROGRESSION.md) owns the numbers.

---

## 2. Evolution system

The avatar starts simple and develops through checkpoints. A checkpoint changes the look and unlocks a short reveal moment. Evolution is driven by **level plus stats**, so the shape of a character reflects how the member contributes, not only how much.

| Stage | Trigger (illustrative) | Visual direction |
| --- | --- | --- |
| **Novice** | Start | Simple, neutral silhouette |
| **Apprentice** | Level 3 | Small accessories, clearer silhouette |
| **Adept** | Level 5 and a stat at 20+ | Category-specific details begin to show |
| **Veteran** | Level 8 and a stat at 40+ | Stronger, more defined build and gear |
| **Champion** | Level 10 and a stat at 60+ | Distinctive, confident form |
| **Awakened** | Level 12 and two stats at 40+ | Aura, special effects, legacy frame |

Final stage names, visual variants, and artwork are pending designer review. The recommended thresholds live in [Adventure Progression Design](ADVENTURE_PROGRESSION.md); the current pilot implements Novice and Apprentice only.

A stage is frozen when the character retires. The next season's character starts at Novice. A legacy frame or visual accent may be equipped from a prior season, but it grants no mechanical benefit.

---

## 3. Stat-driven appearance

Growth is not generic. The character reflects the member's strongest pillars. These directions are illustrative; the exact treatment is defined by the designer.

- **Strength growth** → bulkier, sturdier build, heavier gear, confident stance.
- **Dexterity growth** → leaner, agile build, lighter gear, movement accents.
- **Intelligence growth** → scholarly details: satchels, books, tools, focused expression.
- **Charisma growth** → open posture, expressive details, social and community motifs.

A member who grows mostly Charisma should look different from one who grows mostly Strength, even at the same level. **The avatar is a portrait of how someone contributes.**

---

## 4. Art direction and asset plan

A dedicated artist/designer supplies the image assets. Final progression designs — stage names, silhouettes, stat variants, and evolution moments — are still pending. This design separates system and art so the two can progress without blocking each other.

### 4.1 Ownership split

- **Artist/designer owns:** visual direction, evolution stages, stat-specific looks, badges, titles, frames, and reveal effects.
- **Engineering owns:** a layered avatar system that loads assets by a stable naming convention, so final designs can drop in without code changes.
- **Placeholders during development:** simple silhouettes or temporary layers stand in until final assets arrive. The pilot is not held up by art production.

### 4.2 What the art pipeline needs from the designer

- A clear definition of each evolution stage and its stat variants.
- Assets in a consistent format (for example transparent PNG or SVG) with agreed sizes and anchors.
- A predictable naming scheme that maps each image to a stage and stat, so the app can select the right look automatically.
- A simple spec for layered pieces (base, outfit, accessory, aura, frame) if the layered approach is used.

### 4.3 Keeping it practical for the pilot

- A small set of base silhouettes plus swappable layers.
- Stage-based upgrades that change scale, posture, and effects.
- A short reveal animation for each evolution.
- Placeholder-compatible components, so every stage can be previewed before final art exists.

This delivers the emotional payoff without needing bespoke art for every member, and it keeps pending design work on the artist's timeline instead of blocking engineering.

---

## 5. Procedural sprites and icons

Because final progression designs are pending, the app can generate character sprites, stat icons, badges, and frames procedurally. The system composes visuals from rules and a small set of designer-controlled parts.

### 5.1 How it works

- A **deterministic seed** is derived from the member's profile, stats, and evolution stage. The same member always gets the same look.
- The generator composes **layers and parameters** — silhouette, build, palette, gear, accessory, aura, frame — rather than drawing free-form.
- Each stat biases the parameters: Strength changes build and stance, Dexterity changes posture and motion accents, Intelligence changes gear and expression, Charisma changes presence and social accents.
- Evolution stages increase the parameter ranges, so growth is visible even when final designs are not ready.
- Icons and badges can be generated from the same rules, giving each stat and achievement a consistent visual family.

### 5.2 What the designer controls

Procedural generation does not replace the designer. The designer defines:

- The style guide, palette, proportions, and silhouette language.
- The parts library and the parameters the generator may vary.
- The rules for which combinations are valid at each stage and stat.
- The final look of milestone stages, where hand-crafted art matters most.

The generator then produces **infinite variations within that direction**, and can be constrained or exported to match final art.

### 5.3 Why it helps this project

- **No blocking on final assets.** The pilot can launch with a coherent visual system immediately.
- **Infinite personal variety.** Members get a look that is theirs, not one of a few fixed avatars.
- **Consistent cost.** Sprites and icons are code, not a growing art backlog.
- **Easy evolution.** New stages and stats are parameter changes, not new illustration commissions.
- **Graceful handover.** Hand-crafted milestone art can replace or sit alongside generated forms as designs are finalized.

### 5.4 Guardrails

- Generation stays inside the designer's style guide and part library.
- Seeds are stored so a member's look is stable and reproducible.
- Output is cached and served as lightweight SVG or sprite sheets.
- Generated art is reviewed for accessibility, contrast, and reduced-motion support.
- If a generated result looks off-model, the designer can pin an override for that stage.
- Generated output must remain asset-contract-compatible so final art can replace it without a schema or route change.

---

## 6. Current pilot and handover

The current pilot implements a deterministic procedural avatar with Novice and Apprentice stages. The data model stores an `avatar_seed` on the character so the look is reproducible. The full stage ladder, stat branches, and designer assets are part of the broader product.

### Handover checklist

- [ ] Final stage names and triggers approved.
- [ ] Style guide and palette approved.
- [ ] Part library and layer anchors documented.
- [ ] Asset naming convention agreed with engineering.
- [ ] Placeholder assets mapped to final asset slots.
- [ ] Contrast, reduced-motion, and accessibility review complete.
- [ ] Designer override process documented for off-model generated results.
- [ ] Retired-character snapshot includes the avatar seed and stage.