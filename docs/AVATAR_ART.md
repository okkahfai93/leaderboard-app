# Avatar and Visual Progression

| Field         | Value                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Product       | Community Quest                                                                                                                            |
| Document type | Art direction and asset specification                                                                                                      |
| Version       | 1.1                                                                                                                                        |
| Status        | Design reference; LPC pair matrix and gear ranks illustrative pending designer approval                                                    |
| Date          | 2026-12-05                                                                                                                                 |
| Related       | [PRD](PRD.md), [Adventure Progression Design](ADVENTURE_PROGRESSION.md), [LPC reference](avatar/v3.html), [Documentation index](README.md) |

---

## 1. Purpose

This document defines the visual progression system: how a character's avatar changes as the member grows, how stat choices shape appearance, and how the art pipeline and procedural generation fit together.

It separates the **system** from the **art** so engineering can build and preview progression before final assets exist. The [PRD](PRD.md) owns requirements and the [Adventure Progression Design](ADVENTURE_PROGRESSION.md) owns the numbers.

---

## 2. Evolution system

The avatar starts simple and develops through checkpoints. A checkpoint changes the look and unlocks a short reveal moment. Evolution is driven by **level plus stats**, so the shape of a character reflects how the member contributes, not only how much.

| Stage          | Trigger (illustrative)        | Parallel gear rank | Visual direction                        |
| -------------- | ----------------------------- | ------------------ | --------------------------------------- |
| **Novice**     | Start                         | Recruit            | Simple, neutral silhouette              |
| **Apprentice** | Level 3                       | Trooper            | Small accessories, clearer silhouette   |
| **Adept**      | Level 5 and a stat at 20+     | Specialist         | Category-specific details begin to show |
| **Veteran**    | Level 8 and a stat at 40+     | Sergeant           | Stronger, more defined build and gear   |
| **Champion**   | Level 10 and a stat at 60+    | Captain            | Distinctive, confident form             |
| **Awakened**   | Level 12 and two stats at 40+ | Warlord            | Aura, special effects, legacy frame     |

The gear rank is a display label for the visual kit. It follows the stage and grants no mechanical benefit; it never changes points, stats, eligibility, or standings.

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

## 4. Stat-pair matrix and gear ranks

The top two stats form an ordered pair. Primary stat selects the class silhouette, primary accent, and crest shape. Secondary stat adds a second trim colour, a secondary kit, a badge shape, and a posture modifier. The matrix has four primary stats by four secondary stats, for sixteen paths. The twelve off-diagonal paths use a real LPC archetype reference; the four diagonal paths are generated analogues for tied or identical top stats.

Every path uses the same six-tier gear ladder. Only the pair accent and crest change; the arming-sword shape, heater-shield silhouette, and tier order stay fixed. Gear rank is cosmetic and follows the evolution stage. It never affects points, stats, eligibility, or standings.

### 4.1 How to read the matrix

- The matrix is 4 primary stats by 4 secondary stats = 16 paths.
- The 12 off-diagonal paths use a real LPC archetype reference.
- The 4 diagonal paths are generated analogues for tied or identical top stats, not canonical LPC archetypes.
- Primary stat sets the class silhouette, primary accent, and crest shape.
- Secondary stat adds a second trim colour, secondary kit, badge shape, and posture modifier.
- Every path uses the same six-tier gear ladder; only the pair accent and crest change.
- Gear rank is cosmetic and follows the stage; it never affects points, stats, eligibility, or standings.
- Tier numbers are zero-based (`0` to `5`) to match the LPC reference.
- Reference tier sprites live at `avatar/assets/lpc/tiers/<tier>.png` (for example, `avatar/assets/lpc/tiers/recruit.png`).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

The “weapon trait added” column describes art and material changes only. The arming-sword shape and heater-shield silhouette never change. “Gear rank” is a cosmetic title, not a gameplay trait.

Stat accents and crest shapes:

- Strength: orange `#ff8a5c`, square crest with chevron.
- Dexterity: teal `#5ff0d0`, diamond crest with centre line.
- Intelligence: blue `#6cb8ff`, circle crest with centre.
- Charisma: gold `#ffd479`, star crest.

Same-stat rows are fallbacks. Do not imply that the v2 pair system creates a canonical same-stat designation.

### 4.2 Vanguard Outrider — STR / DEX

**Pair meaning:** Mobile frontline; a heavy Vanguard base with agile kit.

**Pair overlay:** Primary Strength: orange square crest with chevron. Secondary Dexterity: teal diamond badge and line; wrist strap, thigh rig, angled stance. LPC reference: `avatar/assets/lpc/pairs/str-dex.png` — Footman (warhammer, round shield).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.3 Vanguard Warden — STR / INT

**Pair meaning:** Defensive anchor with tactical awareness.

**Pair overlay:** Primary Strength: orange square crest with chevron. Secondary Intelligence: blue circle badge; shoulder lens, forearm slate. LPC reference: `avatar/assets/lpc/pairs/str-int.png` — Shield Knight (great helm, tower shield).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.4 Vanguard Marshal — STR / CHA

**Pair meaning:** Frontline commander who holds morale.

**Pair overlay:** Primary Strength: orange square crest with chevron. Secondary Charisma: gold star badge; brassard, ribbon bar. LPC reference: `avatar/assets/lpc/pairs/str-cha.png` — Crusader (cross shield, mace).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.5 Scout Duelist — DEX / STR

**Pair meaning:** Agile close-quarters fighter with extra striking power.

**Pair overlay:** Primary Dexterity: teal diamond crest with centre line. Secondary Strength: orange square badge with chevron; gauntlet, extra shoulder plate. LPC reference: `avatar/assets/lpc/pairs/dex-str.png` — Skirmisher (bow, dagger).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.6 Scout Pathfinder — DEX / INT

**Pair meaning:** Recon and terrain specialist.

**Pair overlay:** Primary Dexterity: teal diamond crest with centre line. Secondary Intelligence: blue circle badge; shoulder lens, forearm slate. LPC reference: `avatar/assets/lpc/pairs/dex-int.png` — Pathfinder (hooded cloak, bow).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.7 Scout Envoy — DEX / CHA

**Pair meaning:** Mobile field diplomat and liaison.

**Pair overlay:** Primary Dexterity: teal diamond crest with centre line. Secondary Charisma: gold star badge; brassard, ribbon bar. LPC reference: `avatar/assets/lpc/pairs/dex-cha.png` — Golden Archer (bow, bright garb).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.8 Signals Breacher — INT / STR

**Pair meaning:** Technical assault and entry specialist.

**Pair overlay:** Primary Intelligence: blue circle crest with centre. Secondary Strength: orange square badge with chevron; gauntlet, extra shoulder plate. LPC reference: `avatar/assets/lpc/pairs/int-str.png` — Battlemage (gold plate, staff).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.9 Signals Infiltrator — INT / DEX

**Pair meaning:** Stealthy signals and electronic-warfare operator.

**Pair overlay:** Primary Intelligence: blue circle crest with centre. Secondary Dexterity: teal diamond badge and line; wrist strap, thigh rig, angled stance. LPC reference: `avatar/assets/lpc/pairs/int-dex.png` — Shadowcaster (dark cloak, focus).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.10 Signals Consul — INT / CHA

**Pair meaning:** Analyst-diplomat and negotiator.

**Pair overlay:** Primary Intelligence: blue circle crest with centre. Secondary Charisma: gold star badge; brassard, ribbon bar. LPC reference: `avatar/assets/lpc/pairs/int-cha.png` — Scholar (book, shield).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.11 Commander Bulwark — CHA / STR

**Pair meaning:** Inspiring defensive leader.

**Pair overlay:** Primary Charisma: gold star crest. Secondary Strength: orange square badge with chevron; gauntlet, extra shoulder plate. LPC reference: `avatar/assets/lpc/pairs/cha-str.png` — Warlord (horned helm, axe).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.12 Commander Fixer — CHA / DEX

**Pair meaning:** Resourceful operator and logistician.

**Pair overlay:** Primary Charisma: gold star crest. Secondary Dexterity: teal diamond badge and line; wrist strap, thigh rig, angled stance. LPC reference: `avatar/assets/lpc/pairs/cha-dex.png` — Fixer (black hat, blade).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.13 Commander Strategist — CHA / INT

**Pair meaning:** Planning and coordination leader.

**Pair overlay:** Primary Charisma: gold star crest. Secondary Intelligence: blue circle badge; shoulder lens, forearm slate. LPC reference: `avatar/assets/lpc/pairs/cha-int.png` — Strategist (top hat, cane).

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.14 Juggernaut — STR / STR

**Pair meaning:** Pure strength; overwhelming force.

**Pair overlay:** Pure Strength accent and square crest with chevron; generated analogue using the `str-int` base image, not a separate LPC archetype. LPC reference: `avatar/assets/lpc/pairs/str-int.png` — Shield Knight base plus generated Strength crest.

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.15 Ghost — DEX / DEX

**Pair meaning:** Pure dexterity; speed and evasion.

**Pair overlay:** Pure Dexterity accent and diamond crest with centre line; generated analogue using the `dex-int` base image, not a separate LPC archetype. LPC reference: `avatar/assets/lpc/pairs/dex-int.png` — Pathfinder base plus generated Dexterity crest.

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.16 Oracle — INT / INT

**Pair meaning:** Pure intelligence; insight and analysis.

**Pair overlay:** Pure Intelligence accent and circle crest with centre; generated analogue using the `int-cha` base image, not a separate LPC archetype. LPC reference: `avatar/assets/lpc/pairs/int-cha.png` — Scholar base plus generated Intelligence crest.

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

### 4.17 Sovereign — CHA / CHA

**Pair meaning:** Pure charisma; influence and presence.

**Pair overlay:** Pure Charisma accent and star crest; generated analogue using the `cha-int` base image, not a separate LPC archetype. LPC reference: `avatar/assets/lpc/pairs/cha-int.png` — Strategist base plus generated Charisma crest.

| Tier | Title      | Meaning                                                | Armor / gear added                                        | Weapon trait added                    | Shield / cape added                                                             |
| ---- | ---------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 0    | Recruit    | Entry rank; baseline cloth and training weapon.        | Cloth tunic; no shoulders; sandals.                       | Bone/ceramic training arming sword.   | No shield; no cape.                                                             |
| 1    | Trooper    | First issued kit; has shown up and learned the basics. | Leather jerkin; epaulets; basic boots.                    | Bronze arming sword; same silhouette. | Plain wood heater shield appears; no cape.                                      |
| 2    | Specialist | Role specialization; reinforced working kit.           | Reinforced leather; bauldron; basic boots.                | Iron arming sword.                    | Iron-rimmed heater shield; no cape.                                             |
| 3    | Sergeant   | Proven contributor; leads small groups.                | Chain hauberk; pauldrons; revised boots.                  | Steel arming sword.                   | Steel-rimmed heater shield; no cape.                                            |
| 4    | Captain    | Command rank; full plate and heraldry.                 | Steel plate; plate legs and feet.                         | Silver arming sword.                  | Silver-rimmed heater shield with cross; no cape.                                |
| 5    | Warlord    | Season apex; ceremonial command.                       | Gilded legion plate; pauldrons and red mantle; cape clip. | Gilded arming sword.                  | Gold-rimmed heater shield with cross; red cape with gold-edged shoulder mantle. |

---

## 5. Art direction and asset plan

A dedicated artist/designer supplies the image assets. Final progression designs — stage names, silhouettes, stat variants, and evolution moments — are still pending. This design separates system and art so the two can progress without blocking each other.

### 5.1 Ownership split

- **Artist/designer owns:** visual direction, evolution stages, stat-specific looks, badges, titles, frames, and reveal effects.
- **Engineering owns:** a layered avatar system that loads assets by a stable naming convention, so final designs can drop in without code changes.
- **Placeholders during development:** simple silhouettes or temporary layers stand in until final assets arrive. The pilot is not held up by art production.

### 5.2 What the art pipeline needs from the designer

- A clear definition of each evolution stage and its stat variants.
- Assets in a consistent format (for example transparent PNG or SVG) with agreed sizes and anchors.
- A predictable naming scheme that maps each image to a stage and stat, so the app can select the right look automatically.
- A simple spec for layered pieces (base, outfit, accessory, aura, frame) if the layered approach is used.

### 5.3 Keeping it practical for the pilot

- A small set of base silhouettes plus swappable layers.
- Stage-based upgrades that change scale, posture, and effects.
- A short reveal animation for each evolution.
- Placeholder-compatible components, so every stage can be previewed before final art exists.

This delivers the emotional payoff without needing bespoke art for every member, and it keeps pending design work on the artist's timeline instead of blocking engineering.

---

## 6. Procedural sprites and icons

Because final progression designs are pending, the app can generate character sprites, stat icons, badges, and frames procedurally. The system composes visuals from rules and a small set of designer-controlled parts.

### 6.1 How it works

- A **deterministic seed** is derived from the member's profile, stats, and evolution stage. The same member always gets the same look.
- The generator composes **layers and parameters** — silhouette, build, palette, gear, accessory, aura, frame — rather than drawing free-form.
- Each stat biases the parameters: Strength changes build and stance, Dexterity changes posture and motion accents, Intelligence changes gear and expression, Charisma changes presence and social accents.
- Evolution stages increase the parameter ranges, so growth is visible even when final designs are not ready.
- Icons and badges can be generated from the same rules, giving each stat and achievement a consistent visual family.

### 6.2 What the designer controls

Procedural generation does not replace the designer. The designer defines:

- The style guide, palette, proportions, and silhouette language.
- The parts library and the parameters the generator may vary.
- The rules for which combinations are valid at each stage and stat.
- The final look of milestone stages, where hand-crafted art matters most.

The generator then produces **infinite variations within that direction**, and can be constrained or exported to match final art.

### 6.3 Why it helps this project

- **No blocking on final assets.** The pilot can launch with a coherent visual system immediately.
- **Infinite personal variety.** Members get a look that is theirs, not one of a few fixed avatars.
- **Consistent cost.** Sprites and icons are code, not a growing art backlog.
- **Easy evolution.** New stages and stats are parameter changes, not new illustration commissions.
- **Graceful handover.** Hand-crafted milestone art can replace or sit alongside generated forms as designs are finalized.

### 6.4 Guardrails

- Generation stays inside the designer's style guide and part library.
- Seeds are stored so a member's look is stable and reproducible.
- Output is cached and served as lightweight SVG or sprite sheets.
- Generated art is reviewed for accessibility, contrast, and reduced-motion support.
- If a generated result looks off-model, the designer can pin an override for that stage.
- Generated output must remain asset-contract-compatible so final art can replace it without a schema or route change.

---

## 7. Current pilot and handover

The current pilot implements a deterministic procedural avatar with Novice and Apprentice stages. The data model stores an `avatar_seed` on the character so the look is reproducible. The full stage ladder, stat branches, and designer assets are part of the broader product.

This document now records the full 16-path stat-pair reference and the parallel Recruit–Warlord gear ladder; the pilot still renders only the Novice and Apprentice avatar stages.

### Handover checklist

- [ ] Final stage names and triggers approved.
- [ ] Style guide and palette approved.
- [ ] Part library and layer anchors documented.
- [ ] Asset naming convention agreed with engineering.
- [ ] Placeholder assets mapped to final asset slots.
- [ ] Contrast, reduced-motion, and accessibility review complete.
- [ ] Designer override process documented for off-model generated results.
- [ ] Retired-character snapshot includes the avatar seed and stage.
