# Community Quest

### An alternate proposal: turn participation into a character you grow, not just a rank you chase

| | |
| --- | --- |
| Prepared for | Community leadership and event organizers |
| Status | Proposal v2 for review |
| Date | 2026-12-01 |
| Relation to v1 | An alternative to the [Community Leaderboard proposal](PROPOSAL.md), sharing the same objectives |
| Visual assets | Supplied by a dedicated artist/designer; final progression designs are still pending |
| Supporting documents | [Product Requirements Document](PRD.md), [Adventure Progression Design](ADVENTURE_PROGRESSION.md), [v1 technical plan](../.kilo/plans/1796118362787-community-leaderboard-proposal.md) |

> **The idea in one sentence:** Give every member a character sheet that grows as they take part — earned EXP raises their level, different activities build different stats, and their avatar visibly evolves as they develop — so progress feels personal, not just competitive.

> **Design note:** The implementation details for progression, seasonal character retirement, level, and Adventure Mode are defined in [Adventure Progression Design](ADVENTURE_PROGRESSION.md). Where this proposal describes lifetime stat persistence, the design document's seasonal character model takes precedence.

---

## 1. The Short Version

The v1 proposal gives the community a seasonal scoreboard. It answers "where do I stand?" This proposal keeps that goal but changes the feeling: instead of a single number that only goes up or down against other people, each member grows a **character**.

Every event gives EXP and feeds one or more stats. Sports and physical activities build **Strength**. Hands-on and agility-based activities build **Dexterity**. Board games, puzzles, and strategy build **Intelligence**. Community, service, and social activities build **Charisma**. Levels unlock badges, titles, and — most visibly — changes to the member's avatar, from a starting novice to a seasoned, visibly developed character.

The leaderboard still exists, but it becomes one view among several. The primary loop is personal: *"I showed up, I grew, and I can see it."* That loop is what brings people back, and it works even for members who will never top the table.

Underneath the game layer, the same app handles the practical work: **permanent shareable links and QR codes, guest access with later account claiming, live standings, event RSVP, attendance check-in, post-event feedback, community announcements and news, tournament brackets and match scoring, and casual game-night scoring.** One place runs the event; the character sheet makes the participation feel worth it.

Gamification is optional. **Adventure Mode** can be switched off for a plain experience — attendance, organizing, participation points, and the leaderboard still work without stats, levels, or avatars. Progression keeps tracking behind the scenes, so turning it back on reveals the member's current growth.

---

## 2. Why Try a Different Approach

The v1 leaderboard is strong, but it has a known weakness: ranking is zero-sum. For every member who rises, someone else falls. Members who join late, or who are not naturally competitive, can feel permanently behind and disengage.

A character-progression model changes the psychology:

- **Growth instead of comparison.** A member can always gain EXP and raise a stat, regardless of where they rank.
- **Identity instead of a number.** "I'm the person who grows Charisma" is a stronger reason to return than "I'm 34th this season."
- **Visible reward.** An avatar that changes shape gives progress a face, which is far more memorable than a points total.
- **Many valid paths.** A volunteer, a board-game regular, and a sports competitor each have a stat to build and a look to earn.
- **Friendlier onboarding.** New members start at Level 1 with a clear path forward, not at the bottom of a table full of veterans.

The two proposals are not mutually exclusive. Community Quest can run its own seasonal leaderboard underneath, so the competitive surface from v1 is preserved while the growth loop does the retention work.

---

## 3. Objectives

The objectives intentionally mirror v1, so leadership can compare the two ideas on equal terms.

| Objective | What it means here | How we will measure it |
| --- | --- | --- |
| **Get more people participating** | Make every event feed a visible, personal progression. | At least half of registered members take part in one event per season. |
| **Welcome first-timers** | Start everyone at Level 1 with an obvious first quest and first level-up. | More first-time participants; most reach Level 2 within their first two events. |
| **Bring members back** | Use levels, stat growth, evolution stages, and seasonal prestige to create return reasons. | At least 60% of active members return the following season. |
| **Recognize every kind of contribution** | Stats and badges cover sports, games, service, volunteering, and organizing. | Volunteers, judges, and organizers earn EXP and visible badges. |
| **Build belonging** | Characters, titles, and evolution moments become conversation and identity. | At least 70% of surveyed members say it helped them feel more connected. |
| **Reduce organizer workload** | One place to publish events, record participation, and award EXP. | All results published without manual reconciliation. |
| **Make scoring feel fair** | Publish EXP rules, show exactly why EXP was earned, allow corrections. | At least 75% of surveyed members say progression feels fair. |
| **Fit every group** | Let groups run with or without the game layer. | Standard Mode groups can run a full season with attendance, points, and leaderboard. |

Targets are starting points for a pilot season and should be recalibrated with real data.

---

## 4. The Core Idea: A Character Sheet for Every Member

Each member has a profile that reads like a simple role-playing character sheet.

### 4.1 The four stats

| Stat | Represents | Built by (examples) |
| --- | --- | --- |
| **Strength (STR)** | Physical effort, stamina, teamwork under pressure | Sports events, fitness challenges, physical volunteer work, team tournaments |
| **Dexterity (DEX)** | Skill, precision, coordination, quickness | Crafts, cooking, music, dance, racing, ping pong, esports, setup and hands-on roles |
| **Intelligence (INT)** | Knowledge, problem-solving, learning | Trivia, quizzes, workshops, chess, strategy games, coding or study groups |
| **Charisma (CHA)** | Social presence, communication, service, and community-building | Social events, volunteering, hosting, welcoming newcomers, charitable and community service |

The exact mapping is configurable by organizers. The important principle is that **every activity in the community calendar feeds at least one stat**, so no one's contribution is invisible.

### 4.2 What a character sheet shows

- **Level and total EXP** — overall progression.
- **Stat values** — how the member has developed across the four pillars.
- **Titles** — earned names such as "Steady Hand," "Keeper of the Hall," or "The Faithful."
- **Badges** — one-off achievements and milestones.
- **Evolution stage** — the current visual form of the character.
- **Recent quests** — recent events and the EXP each one gave.
- **Seasonal prestige** — this season's standing, kept separate from the retired character legacy.

### 4.3 EXP sources

EXP is the display name for positive points; it is not a separate ledger. Progress is earned for:

| Source | Example | Notes |
| --- | --- | --- |
| **Participation** | Attending an event | Primary award: 10 base points for any event; event type changes stat mapping, not the base award |
| **Role** | Volunteering, judging, organizing | Secondary; capped with other bonuses |
| **Performance** | Game win, MVP, podium finish, tournament win, personal best | Secondary; capped with other bonuses |
| **Consistency** | Attending several events in a row or across a season | Secondary; streak and milestone bonuses |
| **Community** | Mentoring, welcoming a newcomer, helping run a channel | Secondary; recognizes invisible labour |
| **Achievements** | Unlocking a badge | Secondary; one-time points reward |

Participation is primary. Role, performance, consistency, community, and achievement bonuses are secondary and capped at **30 total bonus points per event**, so a single event award cannot exceed 40 points.

Each award shows its source and reason, in plain language, on the member's history.

### 4.4 Leveling

Levels give a simple, always-moving goal. Each level requires more EXP than the last, so early levels arrive quickly (good for new members) and later levels feel earned.

| Level band | Feel | Unlocks (examples) |
| --- | --- | --- |
| 1–3 | Fast, welcoming | First badge, avatar customization |
| 4–6 | Early identity | First title, first evolution check |
| 7–9 | Committed member | Stat-specific badges, profile flair |
| 10–11 | Veteran | Advanced titles, evolution stage |
| 12 | Pillar of the community | Mentor badge, special frames, awakened form |

Exact EXP thresholds are set by organizers and can be tuned between seasons. Because the curve is public and visible, members always know what their next level needs.

### 4.5 Stats actually grow

EXP raises the level. Participation in a given category raises the matching **stat**, so a member's sheet tells a story: a sports regular becomes visibly strong, a board-game regular becomes sharp, a community volunteer becomes a trusted connector.

Design rules that keep this meaningful:

- **Primary and secondary stats.** Each event type has a primary stat (most growth) and sometimes a secondary stat (smaller growth).
- **Diminishing returns within a category.** A member cannot max Strength by repeating one easy event; variety and breadth are rewarded.
- **Season caps on repeatable bonuses.** Prevents farming a single activity.
- **Stat milestones unlock content.** Reaching a stat threshold can unlock a badge, a title, an avatar accessory, or an evolution branch.

### 4.6 Adventure Mode: the game layer is optional

Not every group wants characters and stat growth. A church, a workplace, or a casual social group may want the operational features and a simple leaderboard without the role-playing layer. The system therefore treats gamification as a **display mode**, not a requirement.

**The toggle**

Adventure Mode is a member-level preference, with a group default set by the owner or organizer:

- **Adventure Mode ON** — stats, EXP, levels, badges, titles, evolution, and character sheets are shown.
- **Adventure Mode OFF** — the app runs in **Standard Mode**: RSVP, attendance, organizing roles, feedback, announcements, tournaments, game scoring, and a points-based leaderboard stay visible. Gamified surfaces are hidden.

Members can switch at any time. The group default decides what new members see first, but each member can turn the layer on or off for themselves.

**Progression continues behind the scenes**

The toggle changes what is *shown*, not what is *tracked*.

- Every point award still updates the existing totals, and the progression engine still calculates EXP, stats, and evolution behind the scenes.
- A member in Standard Mode is still growing; they simply do not see it.
- Turning Adventure Mode on reveals current progress immediately, with no backfill step and no lost participation.
- Turning it off hides the gamified surfaces without deleting or freezing anything.

**What stays in Standard Mode**

- Participation still earns **points**, so the leaderboard remains meaningful.
- Attendance, volunteering, judging, and organizing are still recorded and recognized.
- Tournaments, casual game scoring, RSVP, feedback, and announcements are unchanged.
- Members keep a simple profile with their history, event count, and standing.
- Optional badges can stay on as lightweight recognition even when progression is hidden.

**What is hidden in Standard Mode**

- Stat values and stat growth.
- EXP totals, levels, and level-up moments.
- Evolution stages, avatars, and character customization.
- Progression-specific titles and character-sheet language.

**Switching safely**

- **Nothing is deleted or paused.** Points, event history, and progression values remain current in both modes.
- **The switch is instant.** No season boundary or backfill is required, because the calculation runs continuously.
- **The mode is visible on the group page**, so members know whether the layer is on and can change it themselves.
- **Members can hide their public character** even while Adventure Mode is on, if they prefer not to display it.

This keeps the product honest: the leaderboard and event operations stand on their own, and adventure mode is a layer a member or group can show or hide at will.

---

## 5. Visual Growth: Evolution and Awakening

This is the feature that makes the idea memorable. The member's avatar is not a static picture — it develops.

### 5.1 How it works

- The character starts as a **Novice** form, visually simple.
- As total level and the relevant stats grow, the character passes **evolution checkpoints**.
- Each checkpoint changes the avatar's look and unlocks a short, celebratory reveal moment.
- Evolution is driven by **stats as well as level**, so the shape of a character reflects *how* the member contributes, not only how much.

### 5.2 Illustrative stages

The table below describes the intended progression. **The final stage names, triggers, and artwork are still being designed by the artist/designer and are expected to change.**

| Stage | Trigger (illustrative) | Visual direction |
| --- | --- | --- |
| **Novice** | Start | Simple, neutral silhouette |
| **Apprentice** | Level 3 | Small accessories, clearer silhouette |
| **Adept** | Level 5 and a stat at 20+ | Category-specific details begin to show |
| **Veteran** | Level 8 and a stat at 40+ | Stronger, more defined build and gear |
| **Champion** | Level 10 and a stat at 60+ | Distinctive, confident form |
| **Awakened** | Level 12 and two stats at 40+ | Aura, special effects, legacy frame |

### 5.3 Stat-driven appearance

Growth is not generic. The character reflects the member's strongest pillars. The directions below are illustrative; the exact visual treatment is being defined by the artist/designer.

- **Strength growth** → bulkier, sturdier build, heavier gear, confident stance.
- **Dexterity growth** → leaner, agile build, lighter gear, movement accents.
- **Intelligence growth** → scholarly details: satchels, books, tools, focused expression.
- **Charisma growth** → open posture, expressive details, social and community motifs.

A member who grows mostly Charisma looks different from one who grows mostly Strength — even at the same level. That difference is the point: **the avatar becomes a portrait of how someone contributes.**

### 5.4 Art direction and asset plan

A dedicated **artist/designer will supply the image assets**, and the final progression designs — stage names, silhouettes, stat variants, and evolution moments — are still pending. The proposal therefore separates the *system* from the *art* so the two can progress without blocking each other.

**Design and delivery split**

- **Artist/designer owns:** the visual direction, the evolution stages, stat-specific looks, badges, titles, frames, and reveal effects.
- **Engineering owns:** a layered avatar system that loads assets by a stable naming convention, so final designs can drop in without code changes.
- **Placeholders during development:** simple silhouettes or temporary layers stand in until final assets arrive. The pilot is not held up by art production.

**What the art pipeline needs from the designer**

- A clear definition of each evolution stage and its stat variants.
- Assets in a consistent format (for example transparent PNG or SVG) with agreed sizes and anchors.
- A predictable naming scheme that maps each image to a stage and stat, so the app can select the right look automatically.
- A simple spec for layered pieces (base, outfit, accessory, aura, frame) if the layered approach is used.

**Keeping it practical for the pilot**

- A small set of base silhouettes plus swappable layers.
- Stage-based upgrades that change scale, posture, and effects.
- A short reveal animation for each evolution.
- Placeholder-compatible components, so every stage can be previewed before final art exists.

This delivers the emotional payoff without needing bespoke art for every member, and it keeps the pending design work on the artist's timeline instead of blocking engineering.

### 5.5 Procedurally generated sprites and icons

Because the final progression designs are still pending, the app can also **generate character sprites, stat icons, badges, and frames procedurally**. Instead of waiting for every asset, the system composes visuals from rules and a small set of designer-controlled parts.

**How it works**

- A **deterministic seed** is derived from the member's profile, stats, and evolution stage. The same member always gets the same look.
- The generator composes **layers and parameters** — silhouette, build, palette, gear, accessory, aura, frame — rather than drawing free-form.
- Each stat biases the parameters: Strength changes build and stance, Dexterity changes posture and motion accents, Intelligence changes gear and expression, Charisma changes presence and social accents.
- Evolution stages increase the parameter ranges, so growth is visible even when the exact final designs are not ready.
- Icons and badges can be generated from the same rules, giving each stat and achievement a consistent visual family.

**What the artist/designer controls**

Procedural generation does not replace the designer. The designer defines:

- The style guide, palette, proportions, and silhouette language.
- The parts library and the parameters the generator may vary.
- The rules for which combinations are valid at each stage and stat.
- The final look of milestone stages, where hand-crafted art matters most.

The generator then produces **infinite variations within that direction**, and can be constrained or exported to match final art.

**Why it helps this project**

- **No blocking on final assets.** The pilot can launch with a coherent visual system immediately.
- **Infinite personal variety.** Members get a look that is theirs, not one of a few fixed avatars.
- **Consistent cost.** Sprites and icons are code, not a growing art backlog.
- **Easy evolution.** New stages and stats are parameter changes, not new illustration commissions.
- **Graceful handover.** Hand-crafted milestone art can replace or sit alongside generated forms as designs are finalized.

**Guardrails**

- Generation stays inside the designer's style guide and part library.
- Seeds are stored so a member's look is stable and reproducible.
- Output is cached and served as lightweight SVG or sprite sheets.
- Generated art is reviewed for accessibility, contrast, and reduced-motion support.
- If a generated result looks off-model, the designer can pin an override for that stage.

---

## 6. Running Events: RSVP, Attendance, and Feedback

The character system only works if events run smoothly underneath it. These are the operational basics the app also covers.

### 6.1 RSVP

- Members respond **Going**, **Maybe**, or **Can't go**, with an optional waitlist when an event is full.
- Organizers set capacity, RSVP deadlines, and whether guests or plus-ones are allowed.
- Members see their commitments in one place and can add events to their calendar.
- Reminders reduce no-shows and help organizers plan headcount.
- Cancellations automatically promote the next person on the waitlist.
- Organizers get an expected-attendance view before the event starts.

### 6.2 Attendance

- Check-in by a member's personal code or QR scan, or by an organizer, either individually or in bulk.
- Support for walk-ins, late arrivals, partial attendance, and no-shows.
- Every member has a clean attendance history across seasons.
- Attendance is what triggers participation EXP and stat growth, so the reward loop is tied to real presence rather than sign-ups.
- Corrections are possible with a reason, so mistakes do not become permanent.

### 6.3 Event feedback

- After an event, members can rate it and leave optional comments or select quick tags (for example: well organized, too long, great venue, would attend again).
- Comments can be moderated and kept private to organizers.
- Organizers see response rates, average ratings, and trends across events and seasons.
- Feedback can optionally give a small, one-time EXP award to encourage responses without making it farmable.
- Feedback results help organizers plan better events, closing the loop between participation and improvement.

### 6.4 Announcements and community news

The app is also the community's noticeboard, so important information does not get lost in chat threads.

- **Announcements and news posts** for schedule changes, new seasons, venue updates, results, and community news.
- **Rich but simple posts** with text, images, links, and an optional linked event.
- **Targeting** by group, event, or the whole community, so people only see what is relevant to them.
- **Pinning and scheduling** for important posts and pre-written announcements.
- **Read and acknowledgement tracking** where it matters, so organizers know a critical notice was seen.
- **Comments and reactions** can be enabled per post, with moderation.
- **A single feed** that combines announcements, upcoming events, published results, and badge or level-up moments.
- **Optional delivery to chat platforms** in a later phase, for members who live in Discord or Slack.
- **Moderator controls** for editing, hiding, and auditing posts.

Announcements are informational and do not award EXP, so the progression system stays tied to real participation rather than posting volume.

### 6.5 Permanent links, sharing, and QR codes

A community runs on links that get forwarded. A link that breaks after a rename is a lost member, so sharing needs to be a first-class part of the product.

- **A stable public URL for every group and event**, such as `/g/sunday-hoops` or `/e/christmas-musical-2026`.
- **Slugs are set once** at creation and can be changed by the owner. Old slugs redirect (301) so already-shared links and printed posters never break.
- **Read-only access without login** for public boards, event standings, and schedules.
- **A Share button** on every group and event that copies the permanent link and shows a QR code beside it.
- **Two QR types**:
  - a **public read-only QR** for posters, table tents, jerseys, and sign-in sheets;
  - a **guest-join QR** that carries a short-lived, single-use token for instant guest access.
- **Downloadable QR images** (PNG or SVG) generated client-side, with an option to cache server-side for print runs.
- **A printed caption** baked in at render time, such as “Scan to join Sunday Hoops.”
- **Custom-domain vanity URLs** where available, so the code on a poster is short and recognizable.

The public QR must expose only public data. The guest-join QR is a credential, so it is short-lived, rate-limited, and never reused on public materials.

### 6.6 Guest access with a later claim

Many people will not create an account just to see a leaderboard or join one event. Guest access lowers that first step without creating a dead end.

- **Magic-link entry**: a guest receives a link by email or WhatsApp, clicks it, and lands in the group as a guest identity — no password.
- **Guests are first-class profiles**, not anonymous session blobs, flagged as guests and linked to a claimable slot.
- **Claim later**: at any point a guest can choose “Claim this profile” and sign in with an OAuth provider (Google, GitHub, or Apple). Their scores, attendance, badges, and standing move to the real account.
- **History is never lost.** Claiming is a merge, not a re-registration.
- **Collision handling**: if the OAuth account already has a profile in that group, the default is to merge the two, keep both names as aliases, and recompute standings. The member can be asked to confirm instead.
- **Safety limits**: single-use tokens with a short expiry, a re-issue flow, rate-limited claims, and an email hint bound to the token to reduce forwarding abuse.
- **Optional, not mandatory.** A guest can keep participating without ever claiming an account.

### 6.7 Live boards and projector mode

Standings should feel immediate during an event, when the room is watching.

- **Live updates over Supabase Realtime** as results are published, with no refresh and no polling.
- **Subscribe to aggregated standings**, not the raw score rows, so a bulk result entry does not flood every viewer.
- **Scoped channels and row-level security** so a viewer can only subscribe to their own group or event.
- **Debounced, animated rank changes** rather than rows snapping around.
- **Fallback to polling** if the socket drops on mobile networks or venue Wi-Fi.
- **Projector mode**: a large-type, high-contrast board for a screen in the room, using the same data as the phone view.
- **One results-published signal** for large batches, so the board refreshes once instead of streaming every award.
- **Target**: visible update within two seconds of publishing a result, and a clear “reconnecting” state when live updates pause.

---

## 7. Tournaments and Game Scoring

Most communities run more than casual meetups. Some events are structured competitions, and others are informal game nights. Both need scoring that is simple for organizers and credible for members.

### 7.1 Tournament formats

| Format | How it works | Best for | Key needs |
| --- | --- | --- | --- |
| **Knockout (single elimination)** | One loss eliminates a participant; winners advance through a bracket. | Fast, high-stakes events | Bracket generation, seeding, byes |
| **Double elimination** | A participant is eliminated after two losses, with a winners and losers bracket. | Fairer competitive events | Losers bracket, reset final |
| **Round robin** | Everyone plays everyone; standings decide the winner. | Small groups, social competitions | Schedule generation, tiebreakers |
| **Swiss system** | Players are paired by similar records each round, with no early elimination. | Larger events with limited time | Pairing logic, round count, tiebreakers |
| **Groups then knockout** | Participants are split into groups, play round robin, then top finishers advance to a knockout stage. | Larger events that mix fair play and finals | Group assignment, advancement rules |

Organizers choose the format, set the number of rounds or groups, seed participants manually or automatically, and publish the bracket or standings to members.

### 7.2 Match scoring

- Configurable match format: win/loss, points, sets or games, timed matches, or a custom scheme.
- Best-of-N series, draws, forfeits, walkovers, and penalties.
- Automatic advancement through brackets and automatic standings updates.
- Clear tiebreakers, published before the event starts.
- Rescheduling and result corrections with an audit trail.
- Match results feed placement EXP and the relevant stats, so tournament performance is part of character growth.

### 7.3 General game scoring

Not every game needs a bracket. Casual board games, card games, party games, and video games can use lightweight session scoring:

- A game library with simple, configurable rules per game.
- Quick score entry for a single session or a full game night.
- Session leaderboards and per-game standings.
- Optional house rules, handicaps, or team scoring.
- Optional ladders or ratings for recurring groups.
- Participation gives EXP, with a smaller bonus for winners, so casual play still grows the character.

### 7.4 One consistent results engine

Tournaments and casual game sessions write to the **same results and progression engine**. A win in a knockout bracket, a board-game session, or a church volleyball match all produce a consistent record, feed the same stats, and show up in the same history. Organizers do not reconcile separate spreadsheets, and members see one coherent story.

---

## 8. Badges and Titles

Badges mark specific achievements; titles express identity.

| Badge family | Examples |
| --- | --- |
| **Onboarding** | First Step (first event), First Level-Up |
| **Pillar mastery** | Iron Bound (Strength), Quick Study (Dexterity), Deep Thinker (Intelligence), Connector (Charisma) |
| **Participation** | Three in a Row, Season Regular, Ten Events |
| **Competition** | First Podium, Tournament Champion, Giant Slayer |
| **Community** | Welcome Wagon (mentored a newcomer), Reliable (volunteered repeatedly), Hall Keeper (organized events) |
| **Seasonal** | Season Champion, Most Improved, Pillar of the Season |
| **Evolution** | Adept, Veteran, Champion, Awakened |

Titles are shorter labels displayed next to a member's name. They are earned, not bought, and can be changed by the member among the titles they own.

---

## 9. How a Season Works

Seasons give the growth loop a rhythm and a fresh starting line.

1. **The season opens.** Members see their character, their current level, and the season's quest board.
2. **Members take part.** Each event gives EXP, builds stats, and may unlock a badge or evolution.
3. **The character grows.** Level-ups, stat milestones, and evolutions are celebrated with small reveals.
4. **The seasonal ladder runs alongside.** A traditional leaderboard tracks the season's most active members, while everyone's personal growth continues independently.
5. **The season closes.** Seasonal standings are archived, seasonal badges are awarded, and a recap shows each member how their character changed.
6. **A new season begins.** Seasonal standing resets and a new character starts at Level 1. The previous character is retired with its final stats, stage, badges, and an `S1`-style season label, so progress is preserved in the member's legacy collection. Account-level titles and persistent badges carry forward.

### Adventure Mode across a season

Adventure Mode is a display preference, not a separate progression path. With it on, the steps above describe the full experience. With it off, the same season runs visibly on points, attendance, and organizing; the progression engine keeps calculating EXP, stats, and evolution in the background from the same awards. A member can switch the layer on or off at any time, and the numbers they see are always current rather than reconstructed.

### Character growth vs. seasonal competition

This is the key separation that makes the model fair:

- **Character growth** is personal. Retired characters preserve their final stats, stage, badges, and titles, so no one can be "demoted" out of the work they did.
- **Seasonal competition** resets each season, so new and returning members always have a fair race.
- **Account legacy** (retired characters, persistent badges, and unlocked titles) is the long-term reward, while **seasonal prestige** is the reward for competing.
- **Each season's character** starts fresh, so late joiners are never permanently behind.

---

## 10. What Members Get

- **A character that is theirs.** Stats, titles, badges, and an avatar that reflects their journey.
- **A plain mode when preferred.** Adventure Mode can be off; participation and the leaderboard still work, and progress keeps tracking quietly for whenever they turn it back on.
- **One link to share.** A permanent group or event URL with a QR code that works on posters and phones.
- **No account needed to start.** Guest entry by magic link, with the option to claim the profile later without losing standing.
- **Live, big-screen standings.** Rankings update as results are posted, with a projector mode for events.
- **Easy event participation.** RSVP, waitlists, calendar links, and reminders in one place.
- **Visible attendance history.** A record of events attended, including casual and competitive play.
- **A voice in the community.** Post-event feedback that helps organizers improve.
- **One place to catch up.** Announcements, news, events, results, and milestones in a single feed.
- **Competition for every level.** Structured tournaments and casual game-night scoring.
- **Progress that never stops.** Even a quiet season still grows the character.
- **A friendly first experience.** Fast early levels and a clear "first quest."
- **Visible variety.** Sport, games, study, service, and faith each have a path.
- **Recognition beyond the podium.** Volunteering and helping are first-class ways to grow.
- **Moments to share.** Level-ups, evolutions, and titles are natural things to post and celebrate.
- **A history of who they have become.** The profile remembers growth across seasons.

## 11. What Organizers Get

- **A participation model that is easy to explain.** "Every event gives EXP; different events grow different stats."
- **A choice of modes.** Adventure Mode can be turned off per member or as a group default, without pausing or losing the progression that runs underneath.
- **Permanent shareable links and QR codes.** One URL per group or event, with rename-safe redirects and printable codes.
- **Guest onboarding that converts.** Magic-link entry now, OAuth claim later, without losing scores or history.
- **Live boards and projector mode.** Standings update as results are published, with a polling fallback.
- **Event operations in one place.** RSVP, waitlists, check-in, attendance, and feedback without separate forms.
- **Announcements and news.** Targeted, pinnable posts with scheduling and acknowledgement tracking.
- **Tournament formats built in.** Knockout, double elimination, round robin, Swiss, and groups-then-knockout.
- **Match scoring and casual game scoring.** One results engine for brackets, sessions, and house rules.
- **Configurable stat mapping.** Decide which event types feed which stats.
- **Configurable EXP values.** Set participation, role, performance, and bonus awards.
- **Automatic computation.** Award EXP once; levels, stats, and evolution are derived, not hand-managed.
- **Correction tools.** Reverse an award or result with a reason; the history stays intact.
- **A seasonal ladder for the competitive members.**
- **A dashboard of what needs attention.** Unpublished results, pending corrections, low feedback response, and upcoming events.
- **Insight into what people value.** See which activities grow engagement and which stats members pursue.

---

## 12. What Makes This Different

### It rewards growth, not just rank

The v1 leaderboard answers "who is winning?" Community Quest answers "who am I becoming?" Both matter, but growth is the stronger long-term motivator for most members.

### It gives every activity a home

Sports build Strength. Games build Intelligence. Service builds Charisma. No member's contribution is a side category — it is a path with its own rewards.

### It makes progress visible

A number going up is abstract. A character visibly growing stronger, sharper, or more connected is concrete and emotional.

### It is fair to late joiners

Retired character growth is permanent, but seasonal competition always resets. A new member can compete on day one and build a legacy across seasons.

### It creates identity and conversation

"My Charisma build," "I finally awakened," "I'm going for the Charisma title" are social, shareable statements that a scoreboard alone rarely produces.

### It does not force the game

A group that only wants attendance, organizing, points, and a leaderboard can turn Adventure Mode off and get exactly that. The same product serves both tastes without maintaining two systems, and progression keeps tracking for anyone who switches the layer back on.

---

## 13. What We Are Asking For

To test the idea without committing to the full system, we propose a focused pilot:

1. **Approval to proceed** with one pilot season using a representative set of events.
2. **A small pilot group** of organizers and members for honest feedback, ideally including one group that runs in Standard Mode.
3. **A season owner** to choose the mode, stat mapping, EXP values, and evolution thresholds.
4. **Time from the artist/designer** to define the final progression designs and supply image assets, with placeholder art used until those assets are ready.
5. **A review at season end** against the objectives in this proposal, compared alongside the v1 results.

The pilot question is simple: **does personal character growth bring people back more reliably than a shared scoreboard alone — and does the choice of mode help each group get the experience it actually wants?**

---

## 14. Delivery Approach

### Phase 1 — Pilot essentials

Profiles with the four stats, EXP awarding, levels, the character sheet, a layered and procedurally generated avatar with two evolution stages, and a seasonal ladder. The **Adventure Mode toggle**, with a complete Standard Mode that runs on attendance, organizing, points, and the leaderboard alone. Permanent group and event URLs, rename-safe redirects, a Share button with QR codes, guest magic-link entry with later OAuth claiming, and live standings with realtime updates and a polling fallback. Event RSVP, waitlists, attendance check-in, post-event feedback, and community announcements are included, along with simple casual game scoring. The avatar renders from placeholder or generated art behind a stable asset contract while the artist/designer finalizes the progression designs. Organizers can map event types to stats, publish events and announcements, record participation, and correct awards.

**Success looks like:** both modes run a real pilot season end to end — one member grows a visible character, another keeps Adventure Mode off and still earns points, and toggling either way reveals current progression instantly.

### Phase 2 — The full progression experience

Adds the complete tournament system (knockout, double elimination, round robin, Swiss, and groups-then-knockout) with match scoring, seeding, brackets, and standings. Adds projector mode for venue screens, guest-merge collision handling and aliases, and the full claim experience. Integrates the artist's final progression designs and adds the complete evolution ladder, stat-driven avatar branches, titles, badge families, seasonal recaps, and achievement celebrations.

**Success looks like:** organizers run a full tournament and casual games without spreadsheets, and members pursue distinct builds using the finished visual designs.

### Phase 3 — Growth and connection

Adds team quests, guilds or small groups, cross-season legacy prestige, integrations with the community's chat platforms, and organizer insight into which paths drive retention.

**Success looks like:** the system becomes part of the community's regular rhythm and vocabulary.

---

## 15. How We Will Know It Is Working

| Question | Measure | Starting target |
| --- | --- | --- |
| Are more members taking part? | Registered members who take part in at least one event per season | 50% or more |
| Are new members joining in? | First-time participants reaching Level 2 | Majority within two events |
| Are members coming back? | Active members who return the next season | 60% or more |
| Is growth visible and understood? | Members who can correctly explain how to raise a stat | 70% or more |
| Is contribution being recognized? | Volunteers, judges, and organizers earning EXP and badges | Visible on profiles |
| Does the character matter? | Members who view or customize their character weekly | 40% or more |
| Do RSVPs turn into attendance? | Members who RSVP and check in | 70% or more |
| Are members giving feedback? | Feedback submitted per completed event | 50% or more |
| Do important notices reach members? | Acknowledged or read announcement posts | 80% or more |
| Do shared links convert? | QR or link visits that become RSVPs or guest joins | 30% or more |
| Do guests become members? | Guest profiles claimed within a season | 25% or more |
| Is the live board reliable? | Result published to visible update, with successful reconnect | Under 2 seconds; 99% reconnect |
| Do members use the toggle? | Members who try both modes or keep their chosen mode | 50% or more |
| Is Standard Mode complete? | Standard-Mode members participating for a full season without needing progression | 100% |
| Can organizers run competitions? | Tournaments published and completed without spreadsheets | 100% |
| Does the community feel more connected? | Member survey | 70% or more agree |
| Does progression feel fair? | Member survey | 75% or more agree |

We will also listen for the informal signals: whether members talk about their build, whether evolution moments get shared, and whether organizers want to run another season.

---

## 16. Risks and How We Will Manage Them

| Risk | What it could look like | How we will handle it |
| --- | --- | --- |
| **Fairness concerns** | Members disagree about EXP or stat growth. | Publish the rules, show the reason for every award, keep a clear record, and allow corrections. |
| **Farming or gaming** | Members repeat easy events to inflate a stat. | Diminishing returns, per-season caps, variety bonuses, and organizer verification. |
| **Stat imbalance** | One stat is much easier to grow than others. | Calibrate EXP per event type during the pilot and review growth distribution each season. |
| **Visual scope creep** | Avatar art becomes expensive and slow. | Use a layered asset system with procedural generation and placeholders; expand hand-crafted art only after the concept is proven. |
| **Inconsistent generated art** | Procedural sprites look off-model or random. | Keep generation inside the designer's style guide and part library, cache seeds, and allow designer overrides. |
| **Pending design work** | Final progression designs and asset delivery slip. | Keep the avatar system asset-driven and design-agnostic, agree an asset contract early, and let the pilot run on placeholders or generated art. |
| **Tournament disputes** | Members disagree about brackets, seeding, or match results. | Publish formats and tiebreakers before the event, record results with an audit trail, and allow corrections with a reason. |
| **Feedback abuse or low response** | Comments are unkind, or few members respond. | Moderation, optional anonymity, short tag-based forms, and a small one-time EXP incentive. |
| **Misleading or stale news** | Wrong or outdated announcements spread confusion. | Moderator-only publishing, edit history, scheduling and expiry, pinning, and a single official feed. |
| **Guest link abuse** | A forwarded magic link lets someone else act as the guest. | Single-use, short-lived tokens, email hints, rate limits, re-issue flow, and no sensitive data in the link. |
| **Claim collisions** | A guest claims into an account that already has a profile in the group. | Default merge with aliases, never delete scores, recompute standings, and let the member confirm when unsure. |
| **Realtime dropouts** | The live board stalls on venue or mobile Wi-Fi. | Subscribe to aggregated standings, debounce updates, show a reconnecting state, and fall back to polling. |
| **Printed QR goes stale** | A poster points at an old slug after a rename. | Permanent slugs with 301 redirects, and generated QR codes that encode the stable URL. |
| **Mode confusion** | Members cannot tell whether they are earning stats or only points. | Show the active mode on the group and profile, keep labels explicit, and state that progression keeps tracking in the background. |
| **Hidden progress surprise** | A member turns the layer on and sees a large jump they did not expect. | Show a subtle “progress is still tracking” hint in Standard Mode and a short reveal when the layer is enabled. |
| **Default vs. preference** | The group default conflicts with what a member wants to see. | Treat the group setting as a default only; the member-level toggle always wins and is easy to find. |
| **Comparison anxiety** | Members still feel behind on the seasonal ladder. | Keep retired character growth and seasonal rank separate; celebrate personal milestones as loudly as ranks. |
| **Confusing rules** | Members do not understand how to grow. | Plain-language explanations, an in-app "how to grow" guide, and a clear next-level indicator. |
| **Organizer workload** | New mechanics feel like extra admin. | Derive levels and evolution automatically; keep organizer input to recording participation only. |
| **Privacy concerns** | Members are unsure who sees their stats. | Profile visibility controls and minimal collected data. |

---

## 17. Frequently Asked Questions

**Do I have to care about stats?**
No. Stats appear automatically from participation. A member can ignore them and still see their level and badges, or lean into them and chase a build.

**Can we turn the game layer off entirely?**
Yes. Adventure Mode can be turned off per member, with a group default set by the organizer. With it off, the app runs in Standard Mode: RSVP, attendance, organizing, points, and the leaderboard still work, while stats, levels, and evolution are hidden. The group can still be fully operational without the role-playing layer.

**What happens to what we already earned if the mode changes?**
Nothing is lost. Progression keeps tracking behind the scenes while Adventure Mode is off, so turning it back on simply reveals the current EXP, stats, and evolution. There is no backfill wait and no loss of participation.

**What happens if I join mid-season?**
You start at Level 1 and grow immediately. Seasonal standing is a separate, fresh race, so you are never permanently behind.

**Does my character reset each season?**
Yes. Each season starts a new character at Level 1. The previous character is retired with its final stats, stage, and badges and stays in your legacy collection. Account-level titles and persistent badges carry forward.

**Can I choose my stats?**
Indirectly. You grow the stats of the activities you take part in, and you choose which activities to join. Some unlocks let you pick titles and cosmetic details.

**Will everyone end up with the same character?**
No. Because growth follows what a member actually does, characters diverge by pillar. A Strength-focused member and a Charisma-focused member look different even at the same level.

**How is this different from the v1 leaderboard?**
v1 is a shared scoreboard built around ranking. This proposal is a personal growth system built around a character, with a seasonal ladder underneath. They share the same objectives and can be run together.

**Why start with placeholder avatars?**
The artist/designer is still finalizing the progression designs and assets. Using placeholders early lets engineering prove the system — stats, stages, and evolution triggers — without waiting on final art. When the designs are ready, they drop in through the agreed asset contract.

**Where do announcements and news live?**
In the same app, in one feed alongside events, results, and milestones. Organizers can target posts, pin important notices, schedule them, and track acknowledgement. Announcements are informational and do not award EXP.

**Do I need an account to join?**
No. You can join a group or event as a guest through a magic link. If you want to keep your progress long-term, you can claim the profile later with Google, GitHub, or Apple — your scores, attendance, and standing carry over.

**What happens if I claim a profile and I already have one in that group?**
The default is a merge: scores are combined under one identity, both names are kept as aliases, and standings are recomputed. You may be asked to confirm if the app cannot safely decide.

**Can shared links change?**
The public URL stays stable. If an owner renames a group or event, the old slug redirects to the new one, so posters and previously shared links keep working.

**Can we put the board on a projector at an event?**
Yes. Projector mode is a large-type, high-contrast view of the same live standings. It updates as results are published and falls back to polling if the venue connection drops.

**How are the sprites and icons made?**
The app can generate them procedurally from a deterministic seed, composed from a designer-controlled parts library and style guide. That gives every member a consistent, personal look without waiting for bespoke art for each stage. Final hand-crafted art can replace or sit alongside generated forms.

**Which tournament formats are supported?**
Knockout (single elimination), double elimination, round robin, Swiss, and groups followed by knockout. Each format has its own match scoring, tiebreakers, and bracket or standings view.

**Can we score casual games?**
Yes. Board games, card games, party games, and video games can use quick session scoring with per-game rules, session leaderboards, and optional house rules. Casual play still earns EXP and grows the relevant stats.

**Does a tournament win affect my character?**
Yes. Participation, placement, and wins in structured events feed EXP and the relevant stats, just like casual participation. The results engine is shared, so every result counts consistently.

---

## 18. Conclusion

The Community Leaderboard made participation visible. Community Quest makes it **personal**.

By giving every member a character that grows — with stats that reflect what they actually do, levels that always move forward, badges and titles that mark who they are, and an avatar that visibly evolves — we turn a calendar of events into a journey. The competitive can still race the seasonal ladder. Everyone else gets something better: proof that showing up is changing them.

**The ask is the same as v1 — one season, one pilot group, and a fair review — but with one sharper question: does growing a character bring people back more reliably than chasing a rank?**

---

*Prepared as a non-technical project proposal and an alternative to [Community Leaderboard](PROPOSAL.md). Technical delivery details can reuse the v1 plan with an added progression engine.*

---

## Appendix A — Sharing, access, and infrastructure notes

*Working assumptions, not final decisions. These notes keep the product ideas and the delivery shape pointing in the same direction.*

### A.1 Working stack shape

| Layer | Working choice | Responsibility |
| --- | --- | --- |
| Frontend | SPA on Cloudflare Pages | App shell, read-only boards, projector mode, static build per branch |
| Data, auth, realtime | Supabase | PostgreSQL, row-level security, OAuth for claiming, Realtime channels per group |
| Server-side logic | Supabase Edge Functions | Magic-link issue and validation, claim merge, token checks |
| Edge glue (optional) | Cloudflare Workers | Only if a custom edge path is needed; not required for the pilot |
| Guest identity | `profiles` flagged `is_guest` | First-class, claimable row linked to an auth user when claimed |
| Standings | Aggregated table per group or event | The small read model that Realtime broadcasts |
| QR generation | Client-side library | Instant share codes, with optional server-side caching for print |

### A.2 Data model additions

- `groups` — id, slug, name, owner_id, adventure_mode_default, created_at
- `events` — id, group_id, slug, name, starts_at, ends_at, status
- `profiles` — id, group_id, display_name, is_guest, auth_user_id (null until claimed), adventure_mode, hide_character, created_at
- `scores` — id, event_id, profile_id, points, note, created_by, created_at
- `standings` — (event_id or group_id, profile_id), total, rank, updated_at — what live viewers subscribe to
- `progress` — profile_id, exp, level, stat_totals, stage, updated_at — maintained continuously regardless of display mode
- `magic_links` — token_hash, profile_id, expires_at, used_at, claimed_at
- `slug_redirects` — old_slug, new_slug — serves the 301 redirects
- `group_mode_history` — group_id, mode, changed_by, changed_at, reason — audit of group default changes

The `progress` row is updated by the same award transaction that writes points. The `adventure_mode` flag affects only which surfaces the client renders, never whether progression is calculated.

### A.3 Claim-merge flow

1. The guest clicks **Claim this profile** and signs in with OAuth.
2. An Edge Function resolves the guest profile from the session or token.
3. If the auth user already has a profile in that group, treat it as a collision. The default is to merge scores under one identity and keep both names as aliases; the member can be asked to confirm.
4. Repoint `scores.profile_id` to the surviving profile, recompute standings, and tombstone the duplicate.
5. Never delete score rows. History stays intact and auditable.

### A.4 Deployment fit and constraints

- Cloudflare Pages is static and edge hosting: a good fit for the app shell and read-only boards. Anything server-side — magic-link issuing, token validation, write APIs — needs Workers, Functions, or Supabase Edge Functions.
- Realtime stays on Supabase Realtime over WebSocket. Pages does not provide persistent WebSockets on its own, and browsers connect directly to Supabase.
- Pages cannot run a Node server for `socket.io`. Swapping off Supabase Realtime would mean Workers plus Durable Objects or a separate host.
- A custom domain and Cloudflare DNS give short vanity URLs for QR codes.
- Preview deployments per branch make design changes easy to review.
- Watch build limits and per-file asset caps. Generate QR PNGs and posters rather than committing them.
- Supabase URL and anon key go in Pages environment variables. The service-role key must never touch the frontend.

### A.5 Open questions to resolve

- Which OAuth providers to support for claiming: Google only, or Google plus GitHub and Apple?
- Do guests count on the leaderboard before claiming? (Assumed yes.)
- What are the link expiry and re-send policies?
- Is Supabase confirmed for auth, database, and realtime? (Assumed yes for now.)
- Does the public QR open the read-only board by default, with a separate guest-join QR? (Assumed two types.)
- Which frontend framework for Pages — Next.js static export, Vite + React, or SvelteKit — and how does it wire Supabase auth and realtime?
- Are magic links issued by Supabase Auth or by custom tokens in Edge Functions? WhatsApp delivery would need a custom path either way.
