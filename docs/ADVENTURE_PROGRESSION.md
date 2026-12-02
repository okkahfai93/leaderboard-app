# Adventure Progression Design

| Field | Value |
| --- | --- |
| Product | Community Quest |
| Document type | Design specification |
| Version | 1.1 |
| Status | Draft for review |
| Date | 2026-12-02 |
| Related | [PRD](PRD.md), [Avatar and Visual Progression](AVATAR_ART.md), [Documentation index](README.md), [Pilot MVP plan](../.kilo/plans/1796120241516-community-quest-mvp.md) |

---

## 1. Purpose

This document records the recommended design for Adventure Mode progression. It defines how these pieces fit together:

- Seasonal points for the leaderboard.
- Character stats for Adventure Mode.
- A derived season level.
- Seasonal characters that retire at season close.
- Persistent account achievements, titles, and retired-character history.
- Adventure Mode being optional without making Standard Mode feel incomplete.

It is a design specification, not a migration plan. The schema sketch in Section 8 is intended to guide implementation.

The [PRD](PRD.md) is the source of truth for product requirements. This document provides the detailed design that satisfies them. The [Avatar and Visual Progression](AVATAR_ART.md) document covers the visual system and asset contract.

---

## 2. Design decisions at a glance

| ID | Decision | Rationale |
| --- | --- | --- |
| D1 | Points are the only competitive currency and are season-scoped. | The leaderboard already ranks by points; a second competitive number creates confusion. |
| D2 | Stats are character-scoped and reset each season. | Stats describe this season's build and feed the retirement snapshot. |
| D3 | The account is persistent and owns legacy. | Retired characters, persistent badges, and titles must survive season resets. |
| D4 | Level is derived, character-scoped, and cosmetic. | Level gives a single progress bar without a second EXP ledger. |
| D5 | Adventure Mode is a display layer over the same awards. | Both modes receive the same points; only the rendered surfaces differ. |
| D6 | One active character per member per season. | Prevents duplicate progression and makes retirement deterministic. |
| D7 | Stats never affect points, tiebreakers, seeding, or eligibility. | Adventure Mode must not create a competitive advantage. |
| D8 | Retirement is automatic, idempotent, and immutable. | Season close must be retriable without duplicating snapshots. |
| D9 | No account-wide mechanical power. | Legacy is collection, history, and cosmetics, not a permanent stat advantage. |
| D10 | Standard Mode receives a simplified final record. | Both modes get a retirement artifact, so neither feels like a lesser experience. |

---

## 3. Points economy

Points are awarded once per qualifying action. The same award produces season points and character stat deltas; there is no separate EXP currency.

### 3.1 Event base points

Every event type awards **10 base participation points**. Event type changes stat mapping, not the base award.

Participation is the primary score. Winning, MVP, role, and achievement bonuses are secondary and cannot replace or dominate the participation award.

### 3.2 Bonuses and penalties

| Award | Points | Notes |
| --- | ---: | --- |
| Volunteer role | +15 | Secondary; additive to participation |
| Judge role | +25 | Secondary; additive to participation |
| Organizer role | +25 | Secondary; additive to participation |
| Game win | +5 | Secondary; per game, within the 30-point cap |
| Game MVP | +15 | Secondary; uses the event profile |
| Tournament 1st place | +30 | Secondary; capped at 30 |
| Tournament 2nd place | +20 | |
| Tournament 3rd place | +10 | |
| Tournament 4th-8th place | +5 | Optional; keeps deeper fields engaged |
| Three-event streak | +20 | Achievement bonus |
| Post-event feedback | +2 | Achievement bonus; once per event, optional |
| First event ever | +10 | Achievement bonus; one-time onboarding |
| No-show without notice | -5 | Penalty only |

Participation is primary. Each secondary award is capped at **30 points**, and the total secondary bonus for a single event is capped at **30 points**. A single event award therefore cannot exceed **40 points** (10 base participation + 30 secondary). For example, a tournament winner who is also a judge receives 40 points, not 65.

### 3.3 Resulting examples

| Action | Points |
| --- | ---: |
| Social attendance | 10 |
| Activity attendance | 10 |
| Volunteer shift (volunteer event plus volunteer role) | 25 |
| Judge at an activity | 35 |
| Judge at a tournament | 35 |
| Organizer at an activity | 35 |
| Organizer at a tournament | 35 |
| Tournament winner | 40 |
| No-show | -5 |

Participation is the primary award. Role, game-win, MVP, placement, and achievement bonuses are secondary and additive only up to the 30-point secondary cap.

---

## 4. Stats

### 4.1 Default stat mapping by event type

Event type is a fallback. Each event or event template may override its stat profile. A board-game tournament should not build Strength simply because it is typed `tournament`.

| Event type | Primary stat | Secondary stat |
| --- | --- | --- |
| `social` | Charisma (CHA) | Intelligence (INT) |
| `activity` | Dexterity (DEX) | Strength (STR) |
| `volunteer` | Charisma (CHA) | Intelligence (INT) |
| `challenge` | Intelligence (INT) | Dexterity (DEX) |
| `tournament` | Strength (STR) | Dexterity (DEX) |

### 4.2 Role and placement mapping

Role bonuses use role weights, not the event's stat profile. This prevents a judge at a sports tournament from gaining Strength for judging.

| Award source | Primary stat | Secondary stat |
| --- | --- | --- |
| Volunteer role | CHA | INT |
| Judge role | INT | CHA |
| Organizer role | INT | CHA |
| Game win | Event primary | Event secondary |
| MVP bonus | Event primary | Event secondary |
| Placement bonus | Event primary | Event secondary |
| Base participation | Event primary | Event secondary |

### 4.3 Conversion formula

```text
stat_delta = points * 0.25 * weight
```

| Weight | Value |
| --- | ---: |
| Primary stat | 1.0 |
| Secondary stat | 0.4 |
| All other stats | 0 |

Recommended pilot rate: **0.25**. Tuning range:

| Rate | Effect |
| ---: | --- |
| 0.20 | Slower, more prestige per milestone |
| 0.25 | Recommended pilot default |
| 0.33 | Faster visible growth |
| 0.50 | Very fast; needs tighter caps |

### 4.4 Worked examples

| Action | Points | Primary stat | Secondary stat |
| --- | ---: | ---: | ---: |
| Social attendance (CHA/INT) | 10 | +2.50 CHA | +1.00 INT |
| Activity attendance (DEX/STR) | 10 | +2.50 DEX | +1.00 STR |
| Volunteer shift (CHA/INT) | 25 | +6.25 CHA | +2.50 INT |
| Judge at a tournament (base STR/DEX, role INT/CHA) | 35 | +2.50 STR, +6.25 INT | +1.00 DEX, +2.50 CHA |
| Tournament 1st place (STR/DEX) | 40 | +10.00 STR | +4.00 DEX |

The judge example shows the split: base participation uses the event profile, and the role bonus uses the role profile.

### 4.5 Stat guardrails

- Only verified completion awards stats. Registration or RSVP alone awards nothing.
- Penalties reduce season points only. They never reduce career or character stats.
- Streaks, feedback, and announcements award points but no stats.
- Apply diminishing returns per event type per season:
  - 100% for the first 5 occurrences.
  - 75% for occurrences 6-10.
  - 50% for further occurrences.
- Apply a hard cap as a backstop: **80-120 total stat points per event type per season** (recommended default: 90). After the cap, the member still earns points from that event type but no further stat growth from it.
- Store stat deltas as `numeric(10,2)` or scaled integers to avoid rounding drift.
- Revocations reverse the corresponding stat delta, clamped at zero.

---

## 5. Seasonal characters

### 5.1 Three layers

| Layer | Lifetime | Resets | Contains |
| --- | --- | --- | --- |
| **Account** | Yes | Never | Identity, persistent badges, unlocked titles, retired characters, derived career totals |
| **Character** | No | Each season | Season points, stats, level, stage, avatar, seasonal badges, final rank, retired title |
| **Award ledger** | Yes | Never | Immutable source of truth: season, character, points, stat deltas, rule, actor |

A member has one active character at a time. At season close, that character is retired and preserved. A new character begins at Level 1 in the next season.

### 5.2 Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Active: season starts / first activity
  Active --> Active: awards update points and stats
  Active --> Retired: season close
  Retired --> Legacy: shown in the member's legacy collection
  [*] --> Active: new season
```

### 5.3 Retirement process

At season close:

1. Freeze awards for the season.
2. Compute final standings and per-character totals.
3. Assign seasonal badges and the retired title.
4. Write an immutable character snapshot.
5. Set `status = 'retired'`, `season_label = 'S1'`, and `retired_at`.
6. Publish the season recap.
7. At the next season's first activity or first visit, lazily create a new active character.

The snapshot contains:

- Final stats and total stat points.
- Final level and stage.
- Avatar parameters or seed.
- Final points and rank.
- Event counts and role counts.
- Seasonal badge IDs.
- Retired title.
- Season label.

Retirement must be idempotent. Enforce a unique constraint on `(profile_id, season_id)` and guard the transition with `status = 'active'`.

### 5.4 Retired titles

Store both a machine label and a display title:

- `season_label`: `S1`
- `retired_title`: `S1 Adventurer`, `S1 Champion`, `S1 Volunteer`

Recommended title rules:

| Condition | Retired title |
| --- | --- |
| Any participation | `S1 Adventurer` |
| Top 3 | `S1 Podium` |
| Season champion | `S1 Champion` |
| High volunteer or organizer contribution | `S1 Pillar` |
| Highest in a stat | `S1 Sage`, `S1 Ironbound`, and similar |

Display as `S1 - Retired` plus the earned title. The title belongs to the retired character. A persistent account version may be unlocked separately if desired.

### 5.5 What carries forward

| Item | Retired character | New character | Account |
| --- | --- | --- | --- |
| Season points | Frozen | Reset | Career total optional |
| Stats | Frozen | Reset | Career stats derived |
| Level | Frozen | Level 1 | Best level optional |
| Stage | Frozen | Novice | Legacy frame optional |
| Seasonal badges | Frozen on card | Empty | Persistent badges retained |
| Titles | Kept on old card | Can equip account titles | Unlocked titles persist |
| Rank | Final rank frozen | New race | Season history |

### 5.6 Edge cases

- **Did not participate:** no character is created. The member starts with the next season.
- **Joined mid-season:** create the active character at first activity; stats start at the 5-point baseline in each stat.
- **Guest claim:** merge the guest into the account, re-point awards, and keep one character per season. Recompute stats and standings from the ledger rather than adding cached totals.
- **Season reopen:** admin-only and audited. Do not silently mutate a retired snapshot. Create a new snapshot version or an append-only correction.
- **Deactivated member:** retain retired characters but hide them from public surfaces.
- **Mode toggle:** toggling Adventure Mode never creates, deletes, or pauses a character.

---

## 6. Level

### 6.1 What level is for

Level is a **derived, character-scoped summary of participation**. It is worth having because it does four jobs well:

- Gives one progress number instead of four separate stats.
- Creates clear next-step feedback: "30 points to Level 5."
- Provides a predictable cadence for level-up moments.
- Gives evolution stages a simple gate to combine with stat thresholds.

### 6.2 What level is not

- It is not a second leaderboard.
- It is not a separate EXP currency.
- It is not account-wide in v1.
- It is not used for matchmaking, team balancing, or seeding.
- It does not gate event access or Standard Mode recognition.

### 6.3 Formula

```text
character_level = level_curve(sum(max(award.points, 0)) for the character)
```

Using positive cumulative points keeps level monotonic when penalties or revocations occur. Store the threshold curve in a configurable table so organizers can tune it between seasons.

### 6.4 Recommended season thresholds

| Level | Cumulative positive points |
| ---: | ---: |
| 1 | 0 |
| 2 | 10 |
| 3 | 25 |
| 4 | 45 |
| 5 | 70 |
| 6 | 100 |
| 7 | 135 |
| 8 | 175 |
| 9 | 220 |
| 10 | 270 |
| 11 | 325 |
| 12 | 385 |

At 10 points per activity, that is approximately:

- Level 2 after one event.
- Level 3 after three events.
- Level 5 after seven events.
- Level 8 after about seventeen events.
- Level 10 after about twenty-seven events.

These are pilot defaults for a season of roughly 30 events. Scale the curve if the calendar is much smaller or larger.

### 6.5 Evolution stages

Stage uses level plus stats. Both are season-scoped and reset with the new character.

| Stage | Level requirement | Stat requirement |
| --- | ---: | --- |
| Novice | 1 | None |
| Apprentice | 3 | None |
| Adept | 5 | One stat at 20+ |
| Veteran | 8 | One stat at 40+ |
| Champion | 10 | One stat at 60+ |
| Awakened | 12 | Two stats at 40+ |

The stage is frozen on the retired character. The new character starts at Novice. A legacy frame or visual accent may be equipped based on prior seasons, but it grants no mechanical benefit.

Avatar appearance, asset contracts, and procedural generation are defined in [Avatar and Visual Progression](AVATAR_ART.md).

### 6.6 Level and Adventure Mode

Level is computed for every member regardless of display mode. It is hidden in Standard Mode and visible in Adventure Mode. It never gates points or event eligibility. Any level-gated rewards are Adventure Mode cosmetics only.

---

## 7. Adventure Mode on and off

### 7.1 Core rule

> Adventure Mode changes what is rendered, never what is awarded.

Both modes receive the same awards, the same points, the same season close, and the same retirement. Stats and level are calculated for everyone.

### 7.2 Parity table

| Surface | Standard Mode | Adventure Mode |
| --- | --- | --- |
| Leaderboard and rank | Yes, flat rank/name/points | Yes, with podium and character detail |
| Points and event history | Yes | Yes |
| Season record | Yes, final points, rank, and events | Yes, as a full Character Card |
| Retired season history | Yes, basic | Yes, full |
| Badges and achievements | Hidden | Yes |
| Stats | Hidden | Visible |
| Level | Hidden | Visible |
| Stage and avatar | Hidden | Visible |
| Titles | Hidden | Visible |
| Mechanical advantage | None | None |

Standard Mode is the default for new members and the community default. Gating is viewer-centric: choosing Standard hides gamified surfaces for every member the viewer sees, not only for the viewer's own record.

### 7.3 Season Card and Character Card

Both modes get a persistent artifact at season end.

Standard Mode season record:

```text
Final standing - 340 pts - Rank 12 - 8 events
```

Adventure Mode Character Card:

```text
S1 - Level 7 - Adept
STR 18  DEX 31  INT 9  CHA 14
340 pts - Rank 12 - 8 events - 2 badges - S1 Adventurer
```

The data underneath is the same. Only the presentation differs.

### 7.4 Balance rules

1. Stats never affect points, tiebreakers, seeding, or eligibility.
2. The same award ledger feeds both modes.
3. No recognition is exclusive to Adventure Mode. Adventure-only cosmetics are acceptable; Adventure-only status is not.
4. The toggle is instant and lossless. Stats are computed continuously.
5. The group owner sets the default; each member can override it. Standard Mode is the default.
6. Keep the Adventure Mode toggle available and explain that Standard hides stats, levels, titles, achievements, and avatars while points and rank still count.
7. Retirement is identical in both modes. Standard Mode members still receive a final record; it shows only points, rank, and events.
8. Keep level and stats personal. Do not publish a level leaderboard.

### 7.5 What to avoid

- Do not let Adventure Mode members earn more points.
- Do not make stats a second leaderboard.
- Do not reset account-level badges or titles when a character retires.
- Do not make retired characters grant mechanical bonuses to the new character.
- Do not use level for matchmaking or team balancing.
- Do not require Adventure Mode for season rewards or recognition.

---

## 8. Data model sketch

| Entity | Scope | Purpose | Key fields |
| --- | --- | --- | --- |
| `profiles` | Account | Persistent identity | `id`, `display_name`, `adventure_mode`, `group_default_mode` |
| `seasons` | Account | Season lifecycle | `id`, `label`, `status`, `starts_at`, `ends_at` |
| `characters` | Season | Active and retired characters | `id`, `profile_id`, `season_id`, `status`, `positive_points`, `level`, `stat_totals`, `total_stat_points`, `stage`, `avatar_seed`, `points_final`, `rank_final`, `season_label`, `retired_title`, `retired_at`, `snapshot` |
| `character_badges` | Season | Seasonal achievements | `character_id`, `badge_id`, `awarded_at` |
| `profile_badges` | Account | Persistent achievements | `profile_id`, `badge_id`, `awarded_at` |
| `titles` | Account | Title catalog | `id`, `name`, `scope`, `criteria` |
| `profile_titles` | Account | Unlocked titles | `profile_id`, `title_id`, `unlocked_at` |
| `point_awards` | Season | Immutable ledger | `season_id`, `character_id`, `points`, `stat_delta`, `stat_profile`, `conversion_rate`, `rule_id`, `actor_id` |
| `level_thresholds` | Config | Tunable level curve | `level`, `min_points` |
| `stage_thresholds` | Config | Tunable evolution gates | `stage`, `min_level`, `min_stat`, `stat_count` |

Constraints:

- One character per profile per season: unique `(profile_id, season_id)`.
- One active character per profile: partial unique index on `profile_id` where `status = 'active'`.
- Retirement transition guard: only `status = 'active'` may become `retired`.
- Award idempotency: unique key on the rule, event, character, and award source.
- Immutable snapshots: retired character snapshots are append-only or versioned.

```text
characters
  id                 uuid primary key
  profile_id         uuid references profiles
  season_id          uuid references seasons
  name               text
  status             text check (status in ('active', 'retired'))
  positive_points    integer not null default 0
  level              integer not null default 1
  stat_totals        jsonb not null default '{"str":5,"dex":5,"int":5,"cha":5}'
  total_stat_points  numeric(10,2) not null default 20
  stage              text not null default 'novice'
  avatar_seed        text
  points_final       integer
  rank_final         integer
  season_label       text
  retired_title      text
  retired_at         timestamptz
  snapshot           jsonb
  created_at         timestamptz not null default now()
```

---

## 9. Tuning and open decisions

| Item | Recommended default | Range | Decision owner |
| --- | --- | ---: | --- |
| Starting stat value | 5 in each stat | 0-10 | Product |
| Stat conversion rate | 0.25 | 0.20-0.33 | Season owner |
| Per-event-type stat cap | 90 total stat points | 80-120 | Season owner |
| Diminishing returns | 5 full, 5 at 75%, rest at 50% | Adjust per event volume | Season owner |
| Level 2 threshold | 10 positive points | 5-15 | Season owner |
| Champion stage | Level 10 plus one stat at 60+ | Calibrate to calendar | Season owner |
| Group default mode | Pilot: on. General communities: off by default; game-focused groups: on | Per group | Group owner |
| Retired titles on new character | Cosmetic only, equip allowed | Cosmetic only vs. locked to retired card | Product |
| Career stats visibility | Private by default, members-only optional | Private, members, public | Product |
| Season reopen snapshot behavior | New snapshot version | Versioned vs. append-only correction | Engineering |

---

## 10. Success measures

Pilot measures adapted from the [PRD](PRD.md):

| Measure | Target |
| --- | --- |
| Members reaching Level 2 within two events | Majority |
| Members trying both Adventure Mode and Standard Mode | 50% or more |
| Members in Standard Mode completing a season without needing Adventure Mode | 100% |
| Fairness perception in surveys | 75% or more |
| Retired characters viewed after season close | 40% or more |
| Participants returning the following season | 60% or more |
| Points and stat discrepancies after reconciliation | Zero |

---

## 11. Summary

The recommended model is:

- **Points** for the seasonal leaderboard.
- **Stats** for the character's identity.
- **Level** as a derived progress summary and stage gate.
- **A seasonal character** that grows, then retires with its final snapshot.
- **A persistent account** that keeps titles, badges, and the retired collection.
- **Adventure Mode** as an optional presentation layer over the same awards.

This gives members both kinds of progress: a fair seasonal race and a personal history that is never lost.
