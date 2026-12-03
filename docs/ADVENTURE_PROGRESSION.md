# Adventure Progression Design

| Field | Value |
| --- | --- |
| Product | Community Quest |
| Document type | Design specification |
| Version | 1.1 |
| Status | Draft for review |
| Date | 2026-12-02 |
| Related | [PRD](PRD.md), [Avatar and Visual Progression](AVATAR_ART.md), [Documentation index](README.md) |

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

Joining an event awards **10 base participation points** immediately and idempotently while the event is published and its season is active. RSVP is informational only and never changes points.

Joining auto-joins the community. Organizers do not award base participation; they only correct mistakes (revoke/restore) and optionally assign titles.

### 3.2 Titles are the only bonus

| Award | Points | Notes |
| --- | ---: | --- |
| Base participation (join) | +10 | Once per event |
| Manual title | +1 to +3 | Optional; exactly one stat |
| Automatic cosmetic title | 0 | No stat; outside the event cap |

A member may receive up to **two titles per event**, with a combined title cap of **+6**. One event therefore awards at most **16 points**. Titles are optional; an event with zero titles still awards 10 base points.

Roles and achievements are no longer separate scoring systems. Common role titles are ordinary titles. There are no role, placement, or achievement point bonuses. Cosmetic auto titles stay 0 points and add no stats.

### 3.3 Resulting examples

| Action | Points |
| --- | ---: |
| Join a social event | 10 |
| Join plus one 2-point title | 12 |
| Join plus a 3-point and a 2-point title | 15 |
| Join plus the maximum two 3-point titles | 16 |
| Automatic cosmetic title | 0 |

Revoked participation stays revoked. A member cannot rejoin to undo an organizer correction; only an organizer restore re-awards the base points. Restoring base points does not restore titles revoked with them.

---

## 4. Stats

### 4.1 Default stat mapping by event type

Event type is a fallback. Each event or event template may override its stat profile. A board-game tournament should not build Strength simply because it is typed `tournament`.

| Event type | Primary stat | Secondary stat |
| --- | --- | --- |
| `social` | Charisma (CHA) | Intelligence (INT) |
| `activity` | Dexterity (DEX) | Strength (STR) |
| `board_game` | Charisma (CHA) | Intelligence (INT) |
| `bible_study` | Intelligence (INT) | Charisma (CHA) |
| `volunteer` | Charisma (CHA) | Intelligence (INT) |
| `sports` | Strength (STR) | Dexterity (DEX) |
| `tournament` | Strength (STR) | Dexterity (DEX) |
| `challenge` | Intelligence (INT) | Dexterity (DEX) |
| `outdoors` | Dexterity (DEX) | Strength (STR) |
| `fitness` | Strength (STR) | Dexterity (DEX) |
| `dance` | Dexterity (DEX) | Charisma (CHA) |
| `arts` | Charisma (CHA) | Dexterity (DEX) |
| `music` | Charisma (CHA) | Dexterity (DEX) |
| `craft` | Dexterity (DEX) | Intelligence (INT) |
| `cooking` | Dexterity (DEX) | Intelligence (INT) |
| `photography` | Dexterity (DEX) | Intelligence (INT) |
| `book_club` | Intelligence (INT) | Charisma (CHA) |
| `discussion` | Intelligence (INT) | Charisma (CHA) |
| `trivia` | Intelligence (INT) | Charisma (CHA) |
| `gaming` | Intelligence (INT) | Dexterity (DEX) |
| `fundraiser` | Charisma (CHA) | Intelligence (INT) |
| `teaching` | Intelligence (INT) | Charisma (CHA) |
| General (no type) | All-round | All-round |

The list is illustrative, not exhaustive. Event types are data-driven: adding a type is a row in `event_types`, not a code change or a new stat. Keep the stat set fixed at STR, DEX, INT, and CHA.

For a custom event template, choose an ordered (`primary_stat`, `secondary_stat`) pair from the four stats. The template editor defaults `secondary_share` to 40 (a 60/40 split), previews the split at 10 points, and rejects a secondary stat equal to the primary. Use `all-round` only when an event genuinely contributes to every stat.

### 4.2 Title mapping

Each manual title converts at the same 25% rate as event points. Single-stat titles put all of their points into one stat; Helper uses the explicit all-stats mode.

| Title | Points | Stat |
| --- | ---: | --- |
| Helper | 1 | All stats |
| Host | 2 | CHA |
| Custom event title | 1–3 | Chosen when created |

### 4.3 Conversion formula

```text
event_delta = points * 0.25 * event_share
title_delta = title_points * 0.25
all_stats_title_delta = title_points * 0.25 / 4 per stat
```

| Share | Value |
| --- | ---: |
| Event primary stat | 60% by default (`100 - secondary_share`) |
| Event secondary stat | 40% by default |
| Single-stat title | 100% to its stat |
| All-stats title | 25% of the title points to each stat |
| General event (no type) | 25% split evenly: 0.63 per stat for 10 points |

Every character starts at a **baseline of 1** in each stat, for a total baseline of 4. Displayed stat totals include that baseline. Twelve base events produce 30 stat growth, so displayed totals become 34.

### 4.4 Worked examples

| Action | Points | Stat delta |
| --- | ---: | --- |
| Social join (CHA/INT, 60/40) | 10 | +1.50 CHA, +1.00 INT |
| General join (all-round) | 10 | +0.63 each |
| 1-point Helper title | 1 | +0.06 each stat |
| 2-point Host title | 2 | +0.50 CHA |
| Join plus Host and Helper titles | 13 | Base event delta plus +0.50 CHA and +0.06 each |

### 4.5 Stat guardrails

- Only joining an event awards the base points and stats. RSVP alone awards nothing.
- Titles require an active participation award and a stat code.
- Store stat deltas as `numeric(10,2)` to avoid rounding drift.
- Revocations reverse the corresponding stat delta, clamped at zero.
- The stat set is fixed at STR, DEX, INT, and CHA. New event types and custom templates map to one of these four stats; do not add a fifth stat.
- All point and stat rules must be calculable from `point_awards`, `level_thresholds`, `stage_thresholds`, and the published scoring constants. No hidden adjustments.

---

## 5. Seasonal characters

### 5.1 Three layers

| Layer | Lifetime | Resets | Contains |
| --- | --- | --- | --- |
| **Account** | Yes | Never | Identity, persistent badges, unlocked titles, retired characters, derived career totals |
| **Character** | No | Each season | Season points, stats, level, stage, avatar, seasonal badges, final rank, retired title |
| **Award ledger** | Yes | Never | Immutable source of truth: season, character, points, stat deltas, rule, actor |

A member has one active character at a time. Seasons auto-create and roll over every 12 weeks. At season close, that character is retired and preserved. A new character begins at Level 1 in the next season.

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
- **Joined mid-season:** create the active character at first activity; stats start at the 1-point baseline in each stat (4 total).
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
| 3 | 20 |
| 4 | 35 |
| 5 | 50 |
| 6 | 65 |
| 7 | 80 |
| 8 | 95 |
| 9 | 110 |
| 10 | 120 |

The season target is 12 weeks with roughly one event per week. At 10 base points per event, a member who joins every event reaches exactly 120 points and Level 10.

- Level 2 after one event.
- Level 3 after two events.
- Level 5 after five events.
- Level 9 after eleven events.
- Level 10 after twelve events.

Titles can accelerate level, but the stage gate below still requires the attended-event count.

### 6.5 Evolution stages

Stage uses level, displayed total stats (including the 4-point baseline), and attended events. All are season-scoped and reset with the new character.

| Stage | Level requirement | Total stat requirement | Events |
| --- | ---: | ---: | ---: |
| Novice | 1 | None | 0 |
| Apprentice | 3 | None | 0 |
| Adept | 5 | 16 | 0 |
| Veteran | 7 | 24 | 0 |
| Champion | 9 | 31 | 0 |
| Awakened | 10 | 34 | 12 |

Awakened is the final tier. Perfect base attendance just qualifies: twelve events produce 120 points and 34 displayed total stats. Titles can accelerate level and add stats but cannot bypass the 12-event gate, so one missed event leaves the member at Champion.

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
Final standing - 100 pts - Rank 12 - 8 events
```

Adventure Mode Character Card:

```text
S1 - Level 8 - Veteran
STR 10  DEX 14  INT 2  CHA 3
100 pts - Rank 12 - 8 events - 2 badges - S1 Adventurer
```

The data underneath is the same. Only the presentation differs.

### 7.4 Balance rules

1. Stats never affect points, tiebreakers, seeding, or eligibility.
2. The same award ledger feeds both modes.
3. No recognition is exclusive to Adventure Mode. Adventure-only cosmetics are acceptable; Adventure-only status is not.
4. The toggle is instant and lossless. Stats are computed continuously.
5. The community default is set by an admin; each member can override it. Standard Mode is the default.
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
| `profiles` | Account | Persistent identity | `id`, `display_name`, `adventure_mode` |
| `seasons` | Community | Auto-running season lifecycle | `id`, `label`, `status`, `starts_at`, `ends_at` |
| `event_types` | Community | Data-driven stat mappings and custom templates | `id`, `code`, `name`, `primary_stat`, `secondary_stat`, `secondary_share`, `is_active` |
| `characters` | Season | Active and retired characters | `id`, `profile_id`, `season_id`, `status`, `positive_points`, `level`, `stat_totals`, `total_stat_points`, `stage`, `avatar_seed`, `points_final`, `rank_final`, `season_label`, `retired_title`, `retired_at`, `snapshot` |
| `character_badges` | Season | Seasonal achievements | `character_id`, `badge_id`, `awarded_at` |
| `profile_badges` | Account | Persistent achievements | `profile_id`, `badge_id`, `awarded_at` |
| `titles` | Account | Title catalog | `id`, `name`, `scope`, `criteria` |
| `profile_titles` | Account | Unlocked titles | `profile_id`, `title_id`, `unlocked_at` |
| `point_awards` | Season | Immutable ledger | `season_id`, `character_id`, `points`, `stat_delta`, `stat_profile`, `conversion_rate`, `rule_id`, `actor_id` |
| `level_thresholds` | Config | Tunable level curve | `level`, `min_points` |
| `stage_thresholds` | Config | Tunable evolution gates | `stage`, `min_level`, `min_total_stat`, `min_events`, `sort_order` |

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
  stat_totals        jsonb not null default '{"str":1,"dex":1,"int":1,"cha":1}'
  total_stat_points  numeric(10,2) not null default 4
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

The 1-point-per-stat baseline is included in `stat_totals` and `total_stat_points`; a new character starts at 4 total stats. Twelve base events produce 30 stat growth and 34 displayed total stats, which is the Awakened stat gate.

---

## 9. Tuning and open decisions

| Item | Recommended default | Range | Decision owner |
| --- | --- | ---: | --- |
| Starting stat value | 1 in each stat | 0-10 | Product |
| Stat conversion rate | 0.25 | 0.20-0.33 | Season owner |
| Custom template secondary share | 40% (60/40 split) | 30-40% | Season owner |
| Per-event-type stat cap | 52 total stat points | 34-60 | Season owner |
| Diminishing returns | 12 full-value events, then 75% for 5 and 50% after | 12-20 full events | Season owner |
| Level 2 threshold | 10 positive points | 5-15 | Season owner |
| Champion stage | Level 9 and 31 total stats | Calibrate to calendar | Season owner |
| Awakened stage | Level 10, 34 total stats, 12 events | Calibrate to calendar | Season owner |
| Community default mode | Pilot: on. General communities: off by default; game-focused communities: on | Per community | Admin |
| Retired titles on new character | Cosmetic only, equip allowed | Cosmetic only vs. locked to retired card | Product |
| Career stats visibility | Private by default, members-only optional | Private, members, public | Product |
| Season reopen snapshot behavior | New snapshot version | Versioned vs. append-only correction | Engineering |

The stat cap and diminishing-returns defaults preserve the 12-event calibration: base attendance still reaches 120 points and 34 displayed total stats. A single event type can reach at most 52 displayed total stats in a 12-event season with maximum titles.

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
