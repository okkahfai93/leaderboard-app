# Path Codex

| Field         | Value                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Product       | Community Quest                                                                                                                             |
| Document type | Sprite and animation prompt reference                                                                                                       |
| Version       | 1.0                                                                                                                                         |
| Status        | Design draft; prompt context for generated assets                                                                                           |
| Date          | 2026-12-05                                                                                                                                  |
| Related       | [Avatar and Visual Progression](../AVATAR_ART.md), [Animation](ANIMATION.md), [LPC reference](v3.html), [Documentation index](../README.md) |

---

## 1. Purpose

This document is the prompt context for generating path sprites and animations. It defines each path's class inspiration, visual categories, tier-by-tier gear and magic progression, silhouette, palette, and VFX cues.

Use it to keep generated assets consistent: a prompt should combine one path section, one tier row, and one animation state. This document does not add game mechanics, spells, or scoring rules.

---

## 2. Prompt recipe

1. Pick a path key such as `str-dex` and a tier from `0` to `5`.
2. Copy the path identity, category line, prompt cues, and tier row.
3. Add the animation state and timing from [Animation](ANIMATION.md).
4. Keep the silhouette, palette, armor weight, weapon family, and VFX intensity consistent with the tier.
5. Reject any result that changes the weapon family, adds a second path's signature, or uses tier-inappropriate gear.

### Static sprite prompt template

```text
Generate a transparent-background 2D fantasy sprite for the {path_key} path,
tier {tier} ({title}), inspired by {class}. {category}. Wear {gear}; wield
{weapon}; include {magic_or_apparel}. {prompt_cues}. LPC-style proportions,
front-facing idle, crisp silhouette, no text, no extra weapons.
```

### Animation prompt template

```text
Animate the same {path_key} character at tier {tier} ({title}) performing
{state}. {motion_cue}. Preserve silhouette, gear, palette, and tier VFX.
{loop_or_once}; {frame_count} frames; transparent background.
```

### Negative prompt

```text
no pure-stat path, no modern clothing, no science-fiction guns, no extra limbs,
no extra weapons, no text, no background, no palette drift, no tier-inappropriate
gear, no second path's signature VFX
```

---

## 3. Path categories

| Path      | Class inspiration | Role               | Range         | Power source         | Armor  | Signature weapon       | Party role           | Mobility         |
| --------- | ----------------- | ------------------ | ------------- | -------------------- | ------ | ---------------------- | -------------------- | ---------------- |
| STR / DEX | Fighter           | Frontline          | Melee         | Martial              | Heavy  | Longsword + shield     | Tank / striker       | Grounded         |
| STR / INT | Magus             | Hybrid striker     | Melee / close | Arcane               | Medium | Spellblade + spellbook | Striker / controller | Grounded         |
| STR / CHA | Paladin           | Divine tank        | Melee         | Divine               | Heavy  | Sacred blade + aura    | Tank / support       | Grounded         |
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

**Prompt cues:** Broad armored silhouette; shield forward; orange and gold unit colors; banner flutter from tier 4; no magic.

**Motion cue:** Shield-forward guard; overhead cut; banner-plant command.

**LPC base:** `avatar/assets/lpc/pairs/str-dex.png` — Footman (warhammer, round shield).

| Tier | Title          | Meaning                          | Gear / weapon progression                               | Magic / apparel trait               |
| ---- | -------------- | -------------------------------- | ------------------------------------------------------- | ----------------------------------- |
| 0    | Squire         | Entry band; basic kit.           | Padded gambeson; wooden training sword; buckler.        | Unit tabard; no magic.              |
| 1    | Man-at-Arms    | Initiate band; first class kit.  | Chain shirt; steel longsword; kite shield.              | House colors; sergeant's badge.     |
| 2    | Swordarm       | Adept band; specialization.      | Half-plate; masterwork longsword; heater shield.        | Weapon-oil kit; officer's sash.     |
| 3    | Blade Veteran  | Veteran band; advanced kit.      | Full plate; knightly blade; crest shield.               | Command pennant; medal ribbons.     |
| 4    | Battle Captain | Elite band; masterwork kit.      | Masterwork plate; enchanted longsword; heraldic shield. | Commander's cloak; heraldic mantle. |
| 5    | Grand Marshal  | Paragon band; relic and regalia. | Legendary plate; relic greatsword; bulwark shield.      | Marshal's crown; royal mantle.      |

---

## 5. STR / INT — Magus

**Path identity:** Magus-inspired spellblade; melee weapon plus arcane spellstrike. Primary Strength, secondary Intelligence.

**Category:** Hybrid striker · melee/close · arcane · medium armor · spellblade + spellbook · striker/controller · grounded.

**Prompt cues:** Sword-forward with off-hand spell focus; rune glow; blue and orange mix; arcane sigils orbit the blade.

**Motion cue:** Blade raised; spellstrike slash; rune-circle cast.

**LPC base:** `avatar/assets/lpc/pairs/str-int.png` — Shield Knight (great helm, tower shield).

| Tier | Title               | Meaning                          | Gear / weapon progression                             | Magic / apparel trait              |
| ---- | ------------------- | -------------------------------- | ----------------------------------------------------- | ---------------------------------- |
| 0    | Spellblade Initiate | Entry band; basic kit.           | Scholar robes; training blade; spellbook.             | Cantrip focus; ink-stained gloves. |
| 1    | Spellsword          | Initiate band; first class kit.  | Armored coat; rune-marked sword; spellbook.           | Spellbook satchel; arcane chalk.   |
| 2    | Spellstrike Magus   | Adept band; specialization.      | Mithral shirt; spellstrike blade; bonded focus.       | Rune tattoos; focus crystal.       |
| 3    | Magus Knight        | Veteran band; advanced kit.      | Arcane half-plate; bonded sword; spell shield.        | Sigil cloak; floating runes.       |
| 4    | Archmagus           | Elite band; masterwork kit.      | Spell-scarred mail; rune-etched sword; greater focus. | Archmage mantle; arcane crown.     |
| 5    | Sword Sage          | Paragon band; relic and regalia. | Archmage regalia; relic spellblade; orbiting runes.   | Spell-sage robes; halo of sigils.  |

---

## 6. STR / CHA — Paladin

**Path identity:** Paladin-inspired divine champion; heavy melee, oath magic, and party support. Primary Strength, secondary Charisma.

**Category:** Divine tank · melee · divine · heavy armor · sacred blade + aura · tank/support · grounded.

**Prompt cues:** Upright shield stance; halo and aura; gold and white divine glow; cape at elite tiers; calm, resolute posture.

**Motion cue:** Shield planted; smite slam; aura-pulse oath.

**LPC base:** `avatar/assets/lpc/pairs/str-cha.png` — Crusader (cross shield, mace).

| Tier | Title             | Meaning                          | Gear / weapon progression                     | Magic / apparel trait           |
| ---- | ----------------- | -------------------------------- | --------------------------------------------- | ------------------------------- |
| 0    | Oathsworn         | Entry band; basic kit.           | Tabard; longsword; wooden shield.             | Oath token; prayer book.        |
| 1    | Anointed Guard    | Initiate band; first class kit.  | Chainmail; blessed longsword; blessed shield. | Holy symbol; consecrated sash.  |
| 2    | Smitebearer       | Adept band; specialization.      | Half-plate; smite blade; sacred shield.       | Divine focus; silver gauntlets. |
| 3    | Aura Sentinel     | Veteran band; advanced kit.      | Full plate; holy avenger; aura shield.        | Aura mantle; reliquary.         |
| 4    | Paladin Commander | Elite band; masterwork kit.      | Gilded plate; relic blade; heraldic shield.   | Command halo; crusader cloak.   |
| 5    | Radiant Saint     | Paragon band; relic and regalia. | Radiant plate; saint's blade; sun shield.     | Halo; gold-white regalia.       |

---

## 7. DEX / STR — Rogue

**Path identity:** Rogue-inspired infiltrator; finesse melee, stealth, and dirty tricks. Primary Dexterity, secondary Strength.

**Category:** Stealth striker · melee · martial · light armor · daggers + tools · striker/skill · agile.

**Prompt cues:** Crouched light silhouette; twin daggers or dagger and short sword; teal and dark palette; smoke at the feet at higher tiers.

**Motion cue:** Crouched guard; dagger flurry; smoke-step vanish.

**LPC base:** `avatar/assets/lpc/pairs/dex-str.png` — Skirmisher (bow, dagger).

| Tier | Title        | Meaning                          | Gear / weapon progression                           | Magic / apparel trait        |
| ---- | ------------ | -------------------------------- | --------------------------------------------------- | ---------------------------- |
| 0    | Cutpurse     | Entry band; basic kit.           | Rags; dagger; hidden pouch.                         | Thieves' tools; hood.        |
| 1    | Shadowblade  | Initiate band; first class kit.  | Leather armor; short sword; dagger.                 | Smoke pellets; dark cloak.   |
| 2    | Guild Knife  | Adept band; specialization.      | Studded leather; masterwork dagger; parrying blade. | Guild signet; mask.          |
| 3    | Silent Knife | Veteran band; advanced kit.      | Mithral chain; enchanted daggers; wrist sheath.     | Silent boots; shadow wrap.   |
| 4    | Guildmaster  | Elite band; masterwork kit.      | Shadowed leather; assassin blade; poison kit.       | Master's cloak; guild crest. |
| 5    | Nightveil    | Paragon band; relic and regalia. | Legendary cloak; relic daggers; shadow bombs.       | Night veil; silent crown.    |

---

## 8. DEX / INT — Alchemist

**Path identity:** Alchemist-inspired ranged chemist; bombs, mutagens, and precision crossbows. Primary Dexterity, secondary Intelligence.

**Category:** Ranged controller · ranged · alchemical · light armor · bombs + crossbow · controller/striker · agile.

**Prompt cues:** Bandolier silhouette; throwing arm cocked; teal and amber palette; bomb arc and fumes; goggles reflect light.

**Motion cue:** Vial-ready stance; bomb throw; mutagen surge.

**LPC base:** `avatar/assets/lpc/pairs/dex-int.png` — Pathfinder (hooded cloak, bow).

| Tier | Title              | Meaning                          | Gear / weapon progression                                | Magic / apparel trait               |
| ---- | ------------------ | -------------------------------- | -------------------------------------------------------- | ----------------------------------- |
| 0    | Tinkerer           | Entry band; basic kit.           | Alchemist's kit; sling; light crossbow.                  | Reagent pouch; goggles.             |
| 1    | Bomber             | Initiate band; first class kit.  | Leather armor; bomb launcher; light crossbow.            | Blast goggles; bandolier.           |
| 2    | Mutagenist         | Adept band; specialization.      | Reinforced coat; mutagen rig; repeating crossbow.        | Mutagen vials; alchemical apron.    |
| 3    | Formula Savant     | Veteran band; advanced kit.      | Masterwork harness; enchanted bombs; precision crossbow. | Formula book; protective mask.      |
| 4    | Alchemist Prime    | Elite band; masterwork kit.      | Master alchemist rig; elemental bombs; arcane crossbow.  | Prime's coat; elixir harness.       |
| 5    | Philosopher's Hand | Paragon band; relic and regalia. | Relic launcher; philosopher's stone; panacea kit.        | Golden gauntlet; alchemist's crown. |

---

## 9. DEX / CHA — Bard

**Path identity:** Bard-inspired arcane support; songs, illusions, and mobile ranged combat. Primary Dexterity, secondary Charisma.

**Category:** Arcane support · mixed · arcane · light armor · instrument + rapier · support/controller · agile.

**Prompt cues:** Instrument in one hand, rapier ready; teal and gold performance colors; note-shaped glow; stage-light sparkle.

**Motion cue:** Instrument-ready; rapier feint; chord-blast cast.

**LPC base:** `avatar/assets/lpc/pairs/dex-cha.png` — Golden Archer (bow, bright garb).

| Tier | Title       | Meaning                          | Gear / weapon progression                         | Magic / apparel trait                |
| ---- | ----------- | -------------------------------- | ------------------------------------------------- | ------------------------------------ |
| 0    | Minstrel    | Entry band; basic kit.           | Lute; dagger; leather jerkin.                     | Colorful sash; performance mask.     |
| 1    | Lorekeeper  | Initiate band; first class kit.  | Leather armor; shortbow; rapier.                  | Lore journal; bardic focus.          |
| 2    | Blade Bard  | Adept band; specialization.      | Chain shirt; rapier; enchanted bow.               | Stage costume; chord focus.          |
| 3    | Virtuoso    | Veteran band; advanced kit.      | Mithral shirt; dueling sword; master instrument.  | Virtuoso's mantle; music-note sigil. |
| 4    | Maestro     | Elite band; masterwork kit.      | Masterwork regalia; enchanted rapier; grand harp. | Maestro's baton; star cloak.         |
| 5    | Star Orator | Paragon band; relic and regalia. | Legendary harp; relic rapier; radiant bow.        | Star mantle; orator's crown.         |

---

## 10. INT / STR — Warpriest

**Path identity:** Warpriest-inspired divine bruiser; heavy melee reinforced by blessings and buffs. Primary Intelligence, secondary Strength.

**Category:** Divine bruiser · melee · divine · heavy armor · hammer + blessings · striker/support · grounded.

**Prompt cues:** Heavy hammer stance; prayer beads; blue and gold divine light; blessing ring; armor reads heavier than a Paladin.

**Motion cue:** Hammer-rest guard; hammer slam; blessing-ring chant.

**LPC base:** `avatar/assets/lpc/pairs/int-str.png` — Battlemage (gold plate, staff).

| Tier | Title           | Meaning                          | Gear / weapon progression                         | Magic / apparel trait            |
| ---- | --------------- | -------------------------------- | ------------------------------------------------- | -------------------------------- |
| 0    | Acolyte         | Entry band; basic kit.           | Robe; mace; prayer book.                          | Holy symbol; novice vestments.   |
| 1    | Field Acolyte   | Initiate band; first class kit.  | Scale mail; blessed mace; light shield.           | Blessing charm; war sash.        |
| 2    | Blessed Hammer  | Adept band; specialization.      | Chainmail; warhammer; sacred shield.              | Prayer beads; blessed gauntlets. |
| 3    | Warpriest       | Veteran band; advanced kit.      | Plate armor; holy warhammer; aura shield.         | Warpriest vestments; censer.     |
| 4    | High Warpriest  | Elite band; masterwork kit.      | Gilded plate; relic maul; divine shield.          | High vestments; battle banner.   |
| 5    | Divine Crusader | Paragon band; relic and regalia. | God-forged plate; divine hammer; crusader shield. | Halo; crusader regalia.          |

---

## 11. INT / DEX — Investigator

**Path identity:** Investigator-inspired precision striker; studied combat, forensic skills, and precision tools. Primary Intelligence, secondary Dexterity.

**Category:** Precision striker · mixed · mundane/alchemical · light armor · rapier + crossbow · striker/skill · agile.

**Prompt cues:** Long coat and notebook silhouette; rapier and crossbow; blue and teal palette; lens glint and clue flash.

**Motion cue:** Notebook-closed guard; precision thrust; clue-flash cast.

**LPC base:** `avatar/assets/lpc/pairs/int-dex.png` — Shadowcaster (dark cloak, focus).

| Tier | Title             | Meaning                          | Gear / weapon progression                              | Magic / apparel trait                   |
| ---- | ----------------- | -------------------------------- | ------------------------------------------------------ | --------------------------------------- |
| 0    | Apprentice Clerk  | Entry band; basic kit.           | Notebook; dagger; light armor.                         | Magnifying lens; ink kit.               |
| 1    | Field Analyst     | Initiate band; first class kit.  | Leather armor; rapier; hand crossbow.                  | Clue journal; investigator's coat.      |
| 2    | Studied Striker   | Adept band; specialization.      | Chain shirt; precision blade; alchemy kit.             | Studied-strike gloves; case file.       |
| 3    | Lead Investigator | Veteran band; advanced kit.      | Mithral shirt; enchanted rapier; repeating crossbow.   | Investigator's badge; evidence satchel. |
| 4    | Chief Inspector   | Elite band; masterwork kit.      | Masterwork coat; relic dueling sword; arcane crossbow. | Chief's badge; command ledger.          |
| 5    | Casebreaker       | Paragon band; relic and regalia. | Legendary coat; relic blade; truth lens.               | Casebreaker's seal; grand ledger.       |

---

## 12. INT / CHA — Mesmerist

**Path identity:** Mesmerist-inspired psychic controller; illusions, charms, and mind magic. Primary Intelligence, secondary Charisma.

**Category:** Psychic controller · ranged · psychic · light armor · wand + gaze · controller/support · agile.

**Prompt cues:** Masked, veiled silhouette; wand or open palm; blue and gold hypnotic rings; mirror ripple around the head.

**Motion cue:** Open-palm guard; wand feint; gaze-beam ripple.

**LPC base:** `avatar/assets/lpc/pairs/int-cha.png` — Scholar (book, shield).

| Tier | Title          | Meaning                          | Gear / weapon progression                        | Magic / apparel trait                |
| ---- | -------------- | -------------------------------- | ------------------------------------------------ | ------------------------------------ |
| 0    | Charmspeaker   | Entry band; basic kit.           | Colorful clothes; dagger; wand.                  | Charm token; veiled hat.             |
| 1    | Gaze Whisperer | Initiate band; first class kit.  | Light armor; wand; light crossbow.               | Hypnotic veil; gaze focus.           |
| 2    | Mindweaver     | Adept band; specialization.      | Psychic focus; enchanted crossbow; light blade.  | Mind tattoos; mirror mask.           |
| 3    | Mesmerist      | Veteran band; advanced kit.      | Mithral shirt; relic wand; dueling blade.        | Mesmerist's veil; dream cloak.       |
| 4    | Dreambinder    | Elite band; masterwork kit.      | Masterwork regalia; dream staff; enchanted gaze. | Dream mask; psychic crown.           |
| 5    | Mesmer Archon  | Paragon band; relic and regalia. | Legendary mask; relic staff; illusion focus.     | Archon's regalia; crown of whispers. |

---

## 13. CHA / STR — Skald

**Path identity:** Skald-inspired war chanter; raging song, melee support, and battlefield leadership. Primary Charisma, secondary Strength.

**Category:** Melee support · melee · primal/arcane · medium armor · axe + horn · support/striker · grounded.

**Prompt cues:** Fur and horn silhouette; axe ready; gold and orange rune glow; sound-wave pulse from the horn; wolf pelt at higher tiers.

**Motion cue:** Horn-low guard; axe swing; war-chant pulse.

**LPC base:** `avatar/assets/lpc/pairs/cha-str.png` — Warlord (horned helm, axe).

| Tier | Title        | Meaning                          | Gear / weapon progression                      | Magic / apparel trait          |
| ---- | ------------ | -------------------------------- | ---------------------------------------------- | ------------------------------ |
| 0    | War Poet     | Entry band; basic kit.           | Horn; axe; leather jerkin.                     | War chant book; fur sash.      |
| 1    | Ragehowler   | Initiate band; first class kit.  | Leather armor; battle axe; light shield.       | Wolf pelt; runic drum.         |
| 2    | Skald        | Adept band; specialization.      | Chain shirt; skald's blade; round shield.      | Rune tattoos; skald's cloak.   |
| 3    | War Herald   | Veteran band; advanced kit.      | Mithral shirt; enchanted axe; heraldic shield. | Herald's banner; rage aura.    |
| 4    | Rune Chanter | Elite band; masterwork kit.      | Masterwork armor; rune axe; war horn.          | Rune mantle; hero's medallion. |
| 5    | Heroic Skald | Paragon band; relic and regalia. | Legendary horn; relic greataxe; saga shield.   | Hero's crown; saga cloak.      |

---

## 14. CHA / DEX — Swashbuckler

**Path identity:** Swashbuckler-inspired duelist; finesse, panache, and acrobatic melee. Primary Charisma, secondary Dexterity.

**Category:** Mobile duelist · melee · martial · light armor · rapier + buckler · striker/skirmisher · agile.

**Prompt cues:** Plumed hat and cape; rapier flourish; gold and teal palette; motion arcs and swirling cape; theatrical stance.

**Motion cue:** Rapier flourish; riposte lunge; cape-swirl pose.

**LPC base:** `avatar/assets/lpc/pairs/cha-dex.png` — Fixer (black hat, blade).

| Tier | Title             | Meaning                          | Gear / weapon progression                        | Magic / apparel trait             |
| ---- | ----------------- | -------------------------------- | ------------------------------------------------ | --------------------------------- |
| 0    | Bravo             | Entry band; basic kit.           | Buckler; rapier; flashy clothes.                 | Plume hat; panache token.         |
| 1    | Rapier Dancer     | Initiate band; first class kit.  | Leather armor; masterwork rapier; dagger.        | Silk sash; dueling gloves.        |
| 2    | Panache Duelist   | Adept band; specialization.      | Chain shirt; rapier; parrying dagger.            | Panache plume; mirrored buckler.  |
| 3    | Swashbuckler      | Veteran band; advanced kit.      | Mithral shirt; enchanted rapier; main-gauche.    | Swashbuckler's coat; hero's sash. |
| 4    | Riposte Legend    | Elite band; masterwork kit.      | Masterwork coat; relic blade; dueling cape.      | Legend's plume; riposte charm.    |
| 5    | Legendary Corsair | Paragon band; relic and regalia. | Legendary coat; relic rapier; sea-glass buckler. | Corsair's tricorn; storm cape.    |

---

## 15. CHA / INT — Oracle

**Path identity:** Oracle-inspired divine caster; prophecy, fate magic, and spontaneous divine spells. Primary Charisma, secondary Intelligence.

**Category:** Divine caster · ranged · divine · light armor · staff + orb · caster/support · grounded/float.

**Prompt cues:** Veiled staff caster; orb in off-hand; gold and blue fate threads; floating runes and stars; calm prophetic posture.

**Motion cue:** Staff-planted guard; staff sweep; fate-thread cast.

**LPC base:** `avatar/assets/lpc/pairs/cha-int.png` — Strategist (top hat, cane).

| Tier | Title          | Meaning                          | Gear / weapon progression                  | Magic / apparel trait            |
| ---- | -------------- | -------------------------------- | ------------------------------------------ | -------------------------------- |
| 0    | Seer           | Entry band; basic kit.           | Robes; quarterstaff; dagger.               | Veil; prophecy journal.          |
| 1    | Veiled Seer    | Initiate band; first class kit.  | Light armor; crossbow; oracle's staff.     | Veiled headdress; divine focus.  |
| 2    | Oracle         | Adept band; specialization.      | Enchanted robes; fate staff; light shield. | Oracle's curse mark; relic veil. |
| 3    | Prophet        | Veteran band; advanced kit.      | Mithral shirt; relic staff; divine focus.  | Prophet's mantle; vision mask.   |
| 4    | Fatespinner    | Elite band; masterwork kit.      | Masterwork vestments; fate staff; orb.     | Fate cloak; spinning runes.      |
| 5    | Fate Incarnate | Paragon band; relic and regalia. | Legendary regalia; relic orb; fate blade.  | Crown of stars; fate mantle.     |

---

## 16. Asset keys and naming

- Path key: lowercase hyphenated stat pair, such as `str-dex`.
- Tier: `0` through `5`.
- State: `idle`, `walk`, `run`, `attack`, `cast`, `hurt`, `defeat`, `emote`, `reveal`.
- Direction: `s`, `sw`, `w`, `nw`, `n`, `ne`, `e`, `se` when eight directions are used.

Working prompt assets:

```text
docs/avatar/assets/generated/paths/<path_key>/tier-<n>/<title-slug>.png
docs/avatar/assets/generated/paths/<path_key>/tier-<n>/<state>-<direction>.png
docs/avatar/assets/generated/prompts/<path_key>-tier-<n>.json
```

The final app asset contract can map these working files into `public/` without changing the prompt metadata.

---

## 17. Prompt QA checklist

- [ ] Path key, class inspiration, role, range, power source, and armor weight match the category table.
- [ ] Weapon family matches the path and tier.
- [ ] Gear and apparel match the tier row; no tier-inappropriate armor.
- [ ] Silhouette matches the path; no second path's signature.
- [ ] Palette stays inside the stat accents and path colors.
- [ ] VFX intensity matches the tier.
- [ ] Transparent background, crisp edges, no text.
- [ ] No extra limbs, weapons, or modern/science-fiction items.
