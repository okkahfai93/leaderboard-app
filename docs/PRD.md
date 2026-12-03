# Product Requirements Document (PRD)

## Community Quest

| Field | Value |
| --- | --- |
| Product | Community Quest |
| Document type | Product Requirements Document |
| Version | 1.2 |
| Status | Draft for review |
| Date | 2026-12-02 |
| Owners | Product + Community Operations |
| Supporting documents | [Adventure Progression Design](ADVENTURE_PROGRESSION.md), [Avatar and Visual Progression](AVATAR_ART.md), [Documentation index](README.md), [Pilot implementation](../README.md) |

---

## 1. Purpose

This PRD defines the product requirements for a community progression web application that increases member engagement through seasonal points, events, tournaments, and recognition. It translates the product narrative into testable requirements, user journeys, release scopes, and acceptance criteria.

The document is the source of truth for **what** the product must do. The [Adventure Progression Design](ADVENTURE_PROGRESSION.md) covers progression rules; the [Avatar and Visual Progression](AVATAR_ART.md) covers the visual system; the [root README](../README.md) covers what is built today.

**Document precedence:** PRD for required behavior and scope, Adventure Progression Design for progression mechanics, Avatar and Visual Progression for art and avatar behavior, root README for as-built behavior. The PRD's full product scope is broader than the current pilot; see the [documentation index](README.md) for the current build status.

### 1.1 Product summary

**Product model:** one implicit community, a list of events, and one global seasonal leaderboard. There are no community groups, group memberships, group selection, or per-group leaderboards. Event links use the event UUID; the only human-readable join link is the community slug.

> **The idea in one sentence:** Give every member a character sheet that grows as they take part — points raise their level, different activities build different stats, and their avatar visibly evolves as they develop — so progress feels personal, not just competitive.

The original leaderboard answers "where do I stand?" Community Quest keeps the seasonal leaderboard but changes the feeling: instead of a single number that only moves against other people, each member grows a **character**. Every event earns points and feeds one or more stats. Sports and physical activities build **Strength**. Hands-on and agility-based activities build **Dexterity**. Board games, puzzles, and strategy build **Intelligence**. Community, service, and social activities build **Charisma**. Points raise the member's level; levels and stats unlock stages, badges, titles, and visible avatar changes.

The primary loop is personal: *"I showed up, I grew, and I can see it."* That loop works even for members who will never top the table. The leaderboard remains one view among several. Underneath the game layer, the same app handles permanent shareable links and QR codes, guest access with later account claiming, live standings, event RSVP, attendance check-in, post-event feedback, announcements, tournament brackets and match scoring, and casual game-night scoring.

Gamification is optional. **Adventure Mode** can be switched off for a plain experience — attendance, organizing, points, and the leaderboard still work without stats, levels, or avatars. Progression keeps tracking behind the scenes, so turning it back on reveals current growth. **Standard Mode is the default for new members and the community default**; members opt into Adventure Mode.

### 1.2 Why character progression

The original leaderboard is strong, but ranking is zero-sum. For every member who rises, someone else falls. Members who join late, or who are not naturally competitive, can feel permanently behind and disengage. A character-progression model changes the psychology:

- **Growth instead of comparison.** A member can always earn points and raise a stat, regardless of where they rank.
- **Identity instead of a number.** "I'm the person who grows Charisma" is a stronger reason to return than "I'm 34th this season."
- **Visible reward.** An avatar that changes shape gives progress a face, which is more memorable than a points total.
- **Many valid paths.** A volunteer, a board-game regular, and a sports competitor each have a stat to build and a look to earn.
- **Friendlier onboarding.** New members start at Level 1 with a clear path forward, not at the bottom of a table full of veterans.

The two directions are not mutually exclusive. Community Quest runs a seasonal leaderboard underneath, so the competitive surface is preserved while the growth loop does the retention work.

### 1.3 Pilot ask

To test the idea without committing to the full system, the pilot asks for:

1. **Approval to proceed** with one pilot community and one auto-running 12-week season using a representative set of events.
2. **A small pilot cohort** of organizers and members for honest feedback, with some members in Standard Mode.
3. **A community owner** to choose the mode, stat mapping, point values, and evolution thresholds.
4. **Time from the artist/designer** to define the final progression designs and supply image assets, with placeholder art used until those assets are ready.
5. **A review at season end** against the objectives in this PRD, compared alongside the original leaderboard results.

The pilot question is simple: **does personal character growth bring people back more reliably than a shared scoreboard alone — and does the choice of mode give the community the experience it actually wants?**

---

## 2. Background and Problem Statement

Community participation today is often invisible between events. Members who attend, volunteer, judge, or organize receive little durable recognition, while organizers rely on spreadsheets and chat threads to track attendance and results. This creates four problems:

1. **Participation is hard to see.** Members cannot easily tell where they stand, what they have contributed, or what is happening next.
2. **Recognition is inconsistent.** Volunteering and organizing are often invisible compared with winning, which discourages broader contribution.
3. **Operations do not scale.** Manual spreadsheets create errors, disputes, and duplicated work for organizers.
4. **Momentum decays.** Without seasons, early joiners dominate permanently and there is no recurring moment to re-engage lapsed members.

The Community Quest model addresses these problems with a transparent points system, seasonal resets, organizer tooling, and a member-facing history of achievements.

### 2.1 Product Vision

> A community where every contribution is visible, every season is a fresh start, and competition strengthens relationships instead of excluding people.

### 2.2 Product Principles

- **Participation matters.** Showing up earns recognition, not only winning.
- **Every point is explainable.** Awards trace back to a published rule and an auditable action.
- **Seasons create rhythm.** Resets are archival, never destructive.
- **Contribution is broad.** Volunteering, judging, and organizing are first-class scoring paths.
- **Adventure Mode is optional, never inferior.** Progression is a display layer over the same awards, so Standard Mode keeps full recognition and history.
- **Staff actions are accountable.** Organizers can act quickly, and every action is logged and reversible.
- **Mobile-first and accessible.** Core flows must work on a phone and with assistive technology.

---

## 3. Goals, Success Metrics, and Non-Goals

### 3.1 Goals

| ID | Goal |
| --- | --- |
| G1 | Make participation and contribution visible through a seasonal leaderboard and member profiles. |
| G2 | Increase event registration and attendance through points, standings, and seasonal goals. |
| G3 | Reduce organizer manual work with structured events, scoring rules, and result entry. |
| G4 | Build trust through transparent rules, auditable awards, and a dispute process. |
| G5 | Preserve community history through archives, badges, and season recaps. |
| G6 | Create a repeatable season cadence that re-engages lapsed members. |
| G7 | Make personal progression visible through a seasonal character without compromising competitive fairness. |

### 3.2 Success Metrics

Metrics are measured per season and compared with the previous season unless noted.

| Metric | Definition | Initial target |
| --- | --- | --- |
| Profile completion | New members who complete display name and avatar after sign-up | ≥ 80% |
| Event participation | Registered members who attend at least one event in a season | ≥ 50% |
| Weekly engagement | Registered members active in a week during an active season | ≥ 40% |
| Consecutive-season retention | Members active in season N who are active in season N+1 | ≥ 60% |
| Organizer efficiency | Results published through the console without spreadsheet reconciliation | 100% |
| Dispute health | Disputes resolved within the published service window | ≥ 95% |
| Belonging | Survey respondents who agree the leaderboard helped them feel connected | ≥ 70% |
| Fairness perception | Survey respondents who agree scoring feels fair and transparent | ≥ 75% |
| Adventure Mode adoption | Members who try both modes or keep a chosen mode | ≥ 50% |
| Progression clarity | Members who can explain how to raise a stat | ≥ 70% |
| Retirement engagement | Members who view a retired character after season close | ≥ 40% |

Targets are hypotheses for the pilot season and will be recalibrated after baseline data is collected.

### 3.3 Non-Goals

The following are explicitly out of scope for the initial releases:

- Skill ratings, matchmaking, or Elo/MMR systems.
- Real-money prizes, payments, or paid entry.
- Native mobile applications (a responsive PWA is the target).
- Multi-community or multi-tenant hosting.
- User-generated public posting and comments at launch.
- Full tournament bracket automation for every format at launch.
- Automated anti-cheat detection beyond rule limits and audit review.
- Account-wide mechanical progression, stat-based matchmaking, or level-based team balancing.
- Anonymous participation or editing; public read-only boards are in scope (see Section 7.16).
- Group creation, group membership, group selection, group pages/settings, group-scoped roles, group-scoped data, or per-group leaderboards.
- Human-readable event slugs and slug-redirect history.

### 3.4 Value by audience

**Members**

- A character that is theirs: stats, titles, badges, and an avatar that reflects their journey.
- A plain mode when preferred; participation and the leaderboard still work, and progress keeps tracking quietly.
- One community join link and one public link per event, each with a QR code that works on posters and phones.
- No account needed to start: guest entry by magic link, with the option to claim the profile later without losing standing.
- Live, big-screen standings, with a projector mode for events.
- Easy event participation: RSVP, waitlists, calendar links, and reminders in one place.
- Visible attendance history across casual and competitive play.
- Post-event feedback that helps organizers improve.
- Announcements, news, events, results, and milestones in a single feed.
- Competition for every level: structured tournaments and casual game-night scoring.
- Recognition beyond the podium: volunteering and helping are first-class ways to grow.
- Moments to share: level-ups, evolutions, and titles.

**Organizers**

- A participation model that is easy to explain: "Every event gives points; different events grow different stats."
- A choice of modes, with Standard Mode as the default and Adventure Mode opt-in per member without pausing progression.
- Permanent shareable links and QR codes with rename-safe redirects.
- Guest onboarding that converts: magic-link entry now, OAuth claim later, without losing scores or history.
- Event operations in one place: RSVP, waitlists, check-in, attendance, and feedback.
- Targeted, pinnable announcements with scheduling and acknowledgement tracking.
- Tournament formats, match scoring, and casual game scoring on one results engine.
- Configurable stat mapping and point values.
- Automatic computation: award points once; levels, stats, and evolution are derived.
- Correction tools that reverse an award or result with a reason while keeping history intact.
- A dashboard of what needs attention: unpublished results, pending corrections, low feedback response, and upcoming events.
- Insight into which activities grow engagement and which stats members pursue.

### 3.5 What makes this different

- **It rewards growth, not just rank.** The leaderboard answers "who is winning?" Community Quest also answers "who am I becoming?"
- **It gives every activity a home.** Sports build Strength, games build Intelligence, service builds Charisma; no contribution is a side category.
- **It makes progress visible.** A character visibly growing stronger, sharper, or more connected is concrete and emotional.
- **It is fair to late joiners.** Retired character growth is permanent, but seasonal competition always resets.
- **It creates identity and conversation.** "My Charisma build" and "I finally awakened" are social statements a scoreboard alone rarely produces.
- **It does not force the game.** A community that only wants attendance, organizing, points, and a leaderboard can turn Adventure Mode off and get exactly that.

---

## 4. Target Users and Personas

### 4.1 General Member — "Priya"

- **Context:** Attends events occasionally, follows the community chat, wants to contribute more.
- **Needs:** Know what is happening, see how to earn points, track personal progress, feel recognized.
- **Pains:** Unclear standings, missed announcements, effort feels unnoticed.
- **Success:** Priya checks the leaderboard, registers for an event, sees her rank rise, and earns a first-event badge.

### 4.2 Competitive Member — "Diego"

- **Context:** Plays in every tournament and cares about placement.
- **Needs:** Accurate standings, tournament brackets, tiebreaker transparency, season history.
- **Pains:** Perceived favoritism, late result updates, ambiguous rules.
- **Success:** Diego can explain exactly why he has a given rank and can see his past season results.

### 4.3 Volunteer or Judge — "Amara"

- **Context:** Contributes time rather than competing.
- **Needs:** Recognition for non-playing roles, a profile that reflects contribution, badges for service.
- **Pains:** Volunteer work is invisible compared with podium finishes.
- **Success:** Amara earns role-bonus points and a volunteer badge that appears on her profile.

### 4.4 Organizer — "Marcus"

- **Context:** Runs events and tournaments, currently uses spreadsheets and chat messages.
- **Needs:** Create seasons and events quickly, configure scoring, enter results in bulk, publish standings.
- **Pains:** Duplicate data entry, calculation errors, disputes, repetitive announcements.
- **Success:** Marcus runs a full event and publishes results from one console without manual reconciliation.

### 4.5 Moderator — "Elena"

- **Context:** Maintains community standards and handles complaints.
- **Needs:** A dispute queue, award context, audit history, ability to hide inappropriate content.
- **Pains:** Missing evidence, unclear ownership, no record of past decisions.
- **Success:** Elena resolves a dispute with full context and the member receives a clear outcome.

### 4.6 Administrator — "Sam"

- **Context:** Owns the platform, roles, and integrations.
- **Needs:** Role management, system configuration, season reopening, audit access, health visibility.
- **Pains:** Accidental privilege escalation, unclear system state.
- **Success:** Sam can grant organizer access and review an audit trail without touching the database directly.

---

## 5. Roles and Permissions

| Capability | Member | Moderator | Organizer | Admin |
| --- | --- | --- | --- | --- |
| Sign in and manage own account | Yes | Yes | Yes | Yes |
| View standings, events, profiles, archives | Yes | Yes | Yes | Yes |
| Register for events and tournaments | Yes | Yes | Yes | Yes |
| Edit own profile and privacy settings | Yes | Yes | Yes | Yes |
| Submit a dispute | Yes | Yes | Yes | Yes |
| Hide or remove inappropriate content | No | Yes | Yes | Yes |
| View moderation queue and audit history | No | Yes | Yes | Yes |
| Create and edit seasons | No | No | No | Yes |
| Create and edit events and tournaments | No | No | Yes | Yes |
| Configure scoring rules | No | No | Yes | Yes |
| Enter results and award points | No | No | Yes | Yes |
| Revoke an award | No | No | Yes | Yes |
| Close or archive a season | No | No | No | Yes |
| Edit the current season name and dates | No | No | No | Yes |
| Reopen a completed season | No | No | No | Yes |
| Manage user roles | No | No | No | Yes |
| Manage the SQL admin email list | No | No | No | Yes |
| Configure integrations | No | No | No | Yes |

Rules:

- A user has exactly one primary role. Non-anonymous sign-ups become organizers; emails in `community_settings.admin_emails` become admins. The admin list is SQL-managed and authoritative.
- Admins and organizers both access the organizer console. Only admins can edit the current season name, start, and end; organizers see those fields read-only.
- Members cannot change their own role, active status, or staff flags.
- Every staff action is recorded in the audit log with actor, target, and before/after context.
- Organizers cannot award points to themselves through the standard result-entry flow; self-awards require an admin and are flagged.

---

## 6. User Journeys

### 6.1 Member: Join a Season and Earn Recognition

1. Priya opens the community link and signs in.
2. She completes her profile: username, display name, avatar, timezone, visibility.
3. The home page shows the active season, her current rank, upcoming events, and a short explanation of how points work.
4. She opens an event, reviews the details, and registers.
5. After the event, she is checked in and marked complete by an organizer.
6. Points appear on her profile and the leaderboard; she receives an in-app notification.
7. She unlocks a "First Event" badge, which appears on her profile.
8. She checks the leaderboard, sees her rank, and registers for the next event.
9. At season end, she reviews the final standings and her archived season history.

### 6.2 Organizer: Run a Tournament and Publish Results

1. Marcus opens the organizer console and creates a tournament event inside the active season.
2. He selects the tournament format, registration window, capacity, and scoring rules.
3. Members register; Marcus reviews the participant list and seeds the bracket.
4. He records match results and final placements.
5. The console previews points for each participant based on active rules.
6. He submits results; the system writes the ledger, updates standings, and posts a feed item.
7. Members see updated standings in near real time.
8. A participant disputes a placement; the dispute appears in the moderation queue with event context.
9. Marcus or Elena resolves the dispute, and a correction is audited.

### 6.3 Moderator: Resolve a Dispute

1. Elena opens the dispute queue and selects an open dispute.
2. She reviews the event, participant status, rule, award, and audit history.
3. She chooses to uphold, correct, or revoke the award, adding a required explanation.
4. The member receives a notification with the outcome.
5. The decision appears in the audit log.

### 6.4 Admin: Adjust the Season Window

1. Sam opens **Season** in the organizer console.
2. He reviews the automatically running season and its next rollover date.
3. He can rename the season and edit its start or end date; organizers see the same fields read-only.
4. The season closes automatically when it ends; characters are retired and snapshots are written.
5. A new 12-week season starts immediately with no gap, and old seasons remain in the database.
6. Members see the new season on the leaderboard, events, and join surfaces.

### 6.5 Member: Grow and Retire a Character

1. Priya opens her character sheet and sees her level, stats, stage, and next milestone.
2. She attends events; the same awards update both the leaderboard and her character stats.
3. She reaches a stat threshold and unlocks a new stage and title.
4. At season close, her character is retired with a final snapshot and an `S1` season label.
5. She browses the retired character in her legacy collection and starts a new character next season.

### 6.6 Member: Switch Adventure Mode

1. Priya opens her profile settings and sees the active mode.
2. She turns Adventure Mode off.
3. Stats, level, stage, and avatar surfaces are hidden, while points, rank, event history, and a simplified final record remain visible.
4. She turns Adventure Mode back on at any time and sees her current progression immediately, with no backfill step.

---

## 7. Functional Requirements

Priority legend:

- **P0** — Required for the first release (MVP).
- **P1** — Required for the full launch.
- **P2** — Post-launch enhancement.

### 7.1 Authentication and Onboarding

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| AUTH-01 | Members can sign in with email magic link and at least one OAuth provider. | P0 | A new user can complete sign-in and lands on the home page with an active session. |
| AUTH-02 | A profile is created automatically on first sign-in. | P0 | First sign-in creates exactly one profile linked to the auth user; no duplicate profiles on repeated sign-in. |
| AUTH-03 | New members are prompted to complete username, display name, and timezone. | P0 | Profile is usable with defaults; onboarding prompt appears until required fields are confirmed. |
| AUTH-04 | Sessions expire and refresh securely. | P0 | Expired sessions redirect to sign-in; refresh does not lose the intended destination. |
| AUTH-05 | Sign-out clears the session on the device. | P0 | After sign-out, protected routes are inaccessible until sign-in again. |
| AUTH-06 | The system supports at least one additional OAuth provider. | P1 | A user can sign in with the second provider and receive one profile. |

### 7.2 Profiles and Privacy

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| PROF-01 | Members can view and edit display name, avatar, bio, and timezone. | P0 | Changes persist and appear on the profile after refresh. |
| PROF-02 | Usernames are unique, URL-safe, and changeable only by the member or an admin. | P0 | Duplicate or invalid usernames are rejected with a clear error. |
| PROF-03 | Profiles show current season rank, total points, events completed, and podiums. | P0 | These values match the leaderboard and event history for the same season. |
| PROF-04 | Members can set profile visibility to public, members-only, or private. | P1 | Unauthorized viewers cannot read hidden profile fields; progression and totals visibility follow the setting. |
| PROF-05 | Profiles display earned badges grouped by season and category. | P1 | Badges match the member's achievement records; manual badges show an award date. |
| PROF-06 | Profiles show recent event history and awards with rule explanations. | P1 | Each award links to its event and rule; revoked awards are visually distinct. |
| PROF-07 | Members can export their profile and participation data. | P2 | Export includes profile, awards, events, and badges in a machine-readable format. |

Profile fields:

- Required: username, display name, timezone.
- Optional: avatar, bio (max 280 characters), notification preferences, visibility.
- System-managed: role, active status, created/updated timestamps, achievements, active character, legacy.

### 7.3 Seasons

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| SEAS-01 | Seasons auto-provision and run for 12 weeks; an admin can rename the current season and edit its start and end. | P0 | A fresh community gets an active season automatically; only one season is active at a time; the label stays automatic. |
| SEAS-02 | Only one season may be active at a time. | P0 | Creating or activating a second season is blocked; rollover closes the current season before creating the next. |
| SEAS-03 | New seasons start automatically at the rollover time. | P0 | The active season appears on the home page and leaderboard; awards are enabled without manual setup. |
| SEAS-04 | Seasons close automatically, freezing awards and archiving final standings. | P0 | Closing writes final standings, retires active characters with immutable snapshots, sets status, and rejects new awards for that season. Admin-only manual close remains available for operations. |
| SEAS-05 | Season boundaries are stored in UTC and displayed in the season timezone. | P0 | Start/end times display consistently for members in different timezones. |
| SEAS-06 | Admins can extend the current season by editing its end date. | P1 | Extending the end date delays the next rollover; there is no gap or maintenance mode. |
| SEAS-07 | Admins can reopen a completed season with an audited reason. | P2 | Reopen restores award eligibility, records the action in the audit log, and versions any affected retired character snapshot. |

### 7.4 Events and Registration

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| EVT-01 | Organizers can create, edit, publish, and cancel events. | P0 | Draft events are staff-only; published events appear in the event list and feed. |
| EVT-02 | Events support type, schedule, location or online link, capacity, and image. | P0 | All fields validate; capacity is enforced at registration. |
| EVT-03 | Members can register for published events while registration is open. | P0 | Registration creates one participant record per member per event. |
| EVT-04 | Members can cancel their registration before the event starts. | P0 | Cancellation updates status and frees capacity. |
| EVT-05 | Organizers can check in participants and mark completion or no-show. | P0 | Status changes persist and drive scoring eligibility. |
| EVT-06 | Events can be filtered by season, type, status, and date. | P1 | Filters update results without full page reload and preserve state on navigation. |
| EVT-07 | Organizers can bulk import participants from CSV. | P1 | Valid rows are imported; invalid rows are reported with row-level errors. |
| EVT-08 | Events expose a shareable public detail page for published events. | P2 | Link opens the event detail without requiring staff access; private events remain protected. |
| EVT-09 | Full events can use a waitlist that automatically promotes the next member on cancellation. | P1 | Joining a full event places the member on the waitlist; cancellation promotes the next member and notifies them. |
| EVT-10 | Members can submit post-event feedback with a rating and optional quick tags or comments. | P1 | Feedback is accepted only for completed events and responses can be limited to one per member per event. |
| EVT-11 | Organizers can review feedback response rates, averages, and trends, and moderate comments. | P2 | Organizer view reconciles with submitted feedback; hidden comments are removed from member view and the action is audited. |

Event types are data-driven. Common types include `activity`, `arts`, `bible_study`, `board_game`, `book_club`, `challenge`, `cooking`, `craft`, `dance`, `discussion`, `fitness`, `fundraiser`, `gaming`, `music`, `outdoors`, `photography`, `social`, `sports`, `teaching`, `tournament`, `trivia`, and `volunteer`; organizers can add custom types.

Participant statuses: `registered`, `checked_in`, `completed`, `no_show`, `cancelled`.

Participant roles: `competitor`, `volunteer`, `judge`, `organizer`, `spectator`.

Attendance supports member check-in by personal code or QR scan, or organizer check-in individually or in bulk. Walk-ins, late arrivals, partial attendance, and no-shows are supported. Attendance is what triggers participation points and stat growth, and corrections require a reason so mistakes do not become permanent.

### 7.5 Tournaments

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| TRN-01 | A tournament is a specialized event with format, registration window, capacity, and seeding. | P0 | Creating a tournament requires a parent event of type `tournament`; season matches the parent event. |
| TRN-02 | Organizers can record placements for tournament participants. | P0 | Placement is unique per event where required; placement drives placement scoring. |
| TRN-03 | Organizers can manually seed participants. | P0 | Seeds persist and can be edited before the tournament starts. |
| TRN-04 | The system supports single elimination, double elimination, round robin, Swiss, and points formats for configuration. | P1 | Format selection is available; at minimum, placement entry works for every format. |
| TRN-05 | The system generates and updates brackets for supported formats. | P1 | Generated bracket matches the participant list and seeding; organizers can override results. |
| TRN-06 | Tournament standings and the champion are published on the tournament page and feed. | P1 | Champion and placements match recorded results; completed tournament becomes read-only. |
| TRN-07 | Organizers can record match-level results in addition to final placements. | P2 | Match results recalculate standings and preserve an audit history. |

Tournament formats:

| Format | How it works | Best for | Key needs |
| --- | --- | --- | --- |
| **Knockout (single elimination)** | One loss eliminates a participant; winners advance through a bracket. | Fast, high-stakes events | Bracket generation, seeding, byes |
| **Double elimination** | A participant is eliminated after two losses, with winners and losers brackets. | Fairer competitive events | Losers bracket, reset final |
| **Round robin** | Everyone plays everyone; standings decide the winner. | Small groups, social competitions | Schedule generation, tiebreakers |
| **Swiss system** | Players are paired by similar records each round, with no early elimination. | Larger events with limited time | Pairing logic, round count, tiebreakers |
| **Groups then knockout** | Participants are split into groups, play round robin, then top finishers advance to a knockout stage. | Larger events that mix fair play and finals | Group assignment, advancement rules |

Match scoring supports configurable win/loss, points, sets or games, timed matches, or a custom scheme. Best-of-N series, draws, forfeits, walkovers, and penalties are supported. Brackets advance automatically, standings update from results, tiebreakers are published before the event, and rescheduling or corrections keep an audit trail. Match results feed placement points and the relevant stats through the shared results engine.

### 7.6 Scoring Engine

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| SCR-01 | Organizers can create scoring rules scoped to a season, event type, or specific event. | P0 | Rule saves with scope and appears in the active rule list. |
| SCR-02 | Rules support participation, placement, role bonus, MVP, achievement, and penalty categories. | P0 | Each category computes expected points for a sample participant. |
| SCR-03 | Placement rules support configurable point tiers for 1st, 2nd, 3rd, and lower placements. | P0 | A 1st-place participant receives the configured 1st-place points in addition to tournament participation points. |
| SCR-04 | Role rules can award points for volunteer, judge, organizer, or competitor roles. | P0 | A volunteer with a completed status receives the role bonus once per event, in addition to participation points. |
| SCR-05 | Rules can include a per-season cap and an effective window. | P1 | Awards stop at the cap; rules outside their window do not apply. |
| SCR-06 | Awards are idempotent and cannot be duplicated by retries. | P0 | Submitting the same result twice creates one ledger entry. |
| SCR-07 | Organizers can preview points before publishing results. | P0 | Preview matches the points written after submission for the same inputs. |
| SCR-08 | Staff can revoke an award with a required reason. | P0 | Revocation updates standings, preserves the original award, and writes an audit entry. |
| SCR-09 | Staff can make a manual adjustment with a required reason. | P1 | Manual awards are marked as manual, appear in the member's history, and are audited. |
| SCR-10 | The system prevents awarding points to a completed or archived season. | P0 | Award attempt is rejected; no ledger or standings change occurs. |
| SCR-11 | Organizers can define streak or multiplier bonuses. | P2 | Streak awards trigger only when the configured condition is met and are capped. |
| SCR-12 | Scoring rules are visible to members in a plain-language explanation. | P1 | The member-facing rules page matches active rules and updates when rules change. |
| SCR-13 | Participation is the primary award and secondary bonuses are capped. | P0 | A single event award cannot exceed 40 points; total role, game-win, MVP, placement, and achievement bonuses per event are capped at 30. |

Default participation points (seeded and editable):

All event types award **10 base participation points**. Event type affects stat mapping, not the base award.

Default bonus and penalty values (seeded and editable):

| Rule | Points |
| --- | --- |
| Volunteer role | 15 |
| Judge or organizer role | 25 |
| Game win | 5 |
| Game MVP | 15 |
| Tournament 1st place | 30 |
| Tournament 2nd place | 20 |
| Tournament 3rd place | 10 |
| Tournament 4th-8th place | 5 |
| Three-event streak | 20 |
| Post-event feedback | 2 |
| First event | 10 |
| No-show without notice | −5 |

Participation is the primary award. Role, game-win, MVP, placement, and achievement bonuses are secondary: each is capped at 30 points, and the total secondary bonus for a single event is capped at 30 points. A single event award therefore cannot exceed 40 points (10 base participation + 30 secondary).

Role and placement bonuses are additive to participation. Progression stats derive from the same awards as defined in Section 7.15.

Rule precedence: event-specific rules override event-type rules, which override season-wide defaults. Higher `priority` wins when two rules of the same scope apply. A member receives a given rule's points once per event unless the rule explicitly allows repetition.

### 7.7 Leaderboards

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| LDR-01 | Members can view the active season leaderboard ranked by total points. | P0 | Rows are ordered by the published tiebreakers; totals match the ledger. |
| LDR-02 | The leaderboard highlights the top three and the current member's rank. | P0 | Personal rank card is visible even when the member is outside the top page. |
| LDR-03 | Standings update in near real time after results are published. | P0 | Leaderboard reflects published results within 2 seconds under normal conditions. |
| LDR-04 | The leaderboard supports search and pagination. | P1 | Search finds members by username or display name; pagination preserves filters. |
| LDR-05 | Members can view the tiebreaker rules and how points are earned. | P0 | A help surface explains points and tiebreakers without leaving the leaderboard. |
| LDR-06 | Category leaderboards can be enabled for volunteering, tournaments, or other categories. | P2 | Category standings reconcile with category-scoped awards. |
| LDR-07 | The leaderboard handles ties deterministically. | P0 | Equal totals are ordered by podiums, events completed, earliest last award, then username. |
| LDR-08 | The leaderboard has loading, empty, and error states. | P1 | No blank screen; retry is available on error. |
| LDR-09 | A projector mode renders live standings in a large-type, high-contrast layout. | P1 | Projector mode uses the same standings data as the phone view and remains readable from across a room. |
| LDR-10 | Live standings degrade gracefully when realtime is unavailable. | P0 | The surface shows a reconnecting state, falls back to polling, and recovers without a full page reload. |

### 7.8 Historical Archives

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| ARC-01 | Members can browse completed seasons with dates, champion, and participation totals. | P1 | Archived seasons appear in reverse chronological order. |
| ARC-02 | Each archived season has a detail page with final standings. | P1 | Final standings match the snapshot written at season close. |
| ARC-03 | Members can view their personal rank, points, events, badges, and retired character for a past season. | P1 | Personal history matches the archived data and character snapshot for that member. |
| ARC-04 | Season recap content can be shared as a link or image card. | P2 | Shared recap renders correctly on mobile and includes season and champion. |

### 7.9 Achievements and Badges

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| ACH-01 | The system supports data-driven achievement criteria. | P1 | Criteria evaluate against points, event count, podiums, role counts, or season placement. |
| ACH-02 | Badges unlock automatically after qualifying actions. | P1 | Unlock happens once per member per badge per season and appears on the profile. |
| ACH-03 | Organizers can award special badges manually with a reason. | P1 | Manual badge appears on the profile and is recorded in the audit log. |
| ACH-04 | Members receive a notification when a badge unlocks. | P2 | In-app notification is delivered and links to the badge. |
| ACH-05 | Badges are displayed on profiles, event context, and season recaps. | P1 | Badge display is consistent across surfaces. |
| ACH-06 | Achievements can be scoped to a season/character or to the account. | P1 | Seasonal achievements freeze on character retirement; account achievements persist across seasons. |

Badge families (initial catalog; names and criteria are editable):

| Family | Examples |
| --- | --- |
| **Onboarding** | First Step (first event), First Level-Up |
| **Pillar mastery** | Iron Bound (Strength), Quick Study (Dexterity), Deep Thinker (Intelligence), Connector (Charisma) |
| **Participation** | Three in a Row, Season Regular, Ten Events |
| **Competition** | First Podium, Tournament Champion, Giant Slayer |
| **Community** | Welcome Wagon (mentored a newcomer), Reliable (volunteered repeatedly), Hall Keeper (organized events) |
| **Seasonal** | Season Champion, Most Improved, Pillar of the Season |
| **Evolution** | Adept, Veteran, Champion, Awakened |

### 7.10 Feed and Notifications

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| FEED-01 | The home page shows an activity feed for the active season. | P1 | Feed includes upcoming events, published results, season announcements, and badge unlocks. |
| FEED-02 | Organizers can publish announcements to the feed. | P1 | Published announcement appears immediately and can be edited or archived by staff. |
| FEED-03 | Feed items are filterable by type and season. | P2 | Filters update without full reload and preserve pagination state. |
| FEED-04 | Members receive in-app notifications for registrations, schedule changes, results, disputes, and badges. | P1 | Notification center shows unread count and read state. |
| FEED-05 | Members can control notification preferences. | P2 | Preferences persist and are respected for supported channels. |
| FEED-06 | Results and announcements can be delivered to Discord or Slack. | P3 | Integration posts configured events to the selected channel. |
| FEED-07 | Organizers can target, pin, schedule, and expire announcements by event or the whole community. | P1 | Targeted posts appear only to the intended audience; pinned and scheduled posts follow their configured window. |
| FEED-08 | Organizers can require read or acknowledgement tracking on critical announcements. | P2 | Acknowledgement state is recorded per member and summarized for organizers. |
| FEED-09 | Comments and reactions can be enabled per announcement, with moderation. | P2 | Disabled posts hide the interaction surface; moderated content is hidden from members and audited. |

Announcements are informational and do not award points. A single feed combines announcements, upcoming events, published results, and badge or level-up moments. Posts support text, images, links, and an optional linked event. Moderators can edit, hide, expire, and audit posts.

### 7.11 Organizer Console

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| ORG-01 | Organizers have a dashboard showing active season status, upcoming events, pending results, and open disputes. | P0 | Dashboard counts match underlying records. |
| ORG-02 | Organizers can manage seasons, events, tournaments, rules, and participants in one console. | P0 | Each entity can be created, edited, and published from the console. |
| ORG-03 | Organizers can enter results individually or in bulk and see a points preview. | P0 | Bulk entry validates all rows before submission and reports errors. |
| ORG-04 | Organizers can view an audit history for awards and season actions. | P1 | Audit entries include actor, action, target, timestamp, and context. |
| ORG-05 | Organizers have a season-close checklist. | P1 | Checklist surfaces unresolved disputes, missing results, and archive status. |
| ORG-06 | Organizers can duplicate a prior season's rules and event templates. | P2 | Duplication creates drafts and does not modify the prior season. |

### 7.12 Moderation and Disputes

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| MOD-01 | Members can submit a dispute for an event result or award. | P1 | Dispute requires a category and description; it appears in the staff queue. |
| MOD-02 | Disputes have statuses: open, under review, resolved, rejected. | P1 | Status transitions are visible to the member and logged. |
| MOD-03 | Staff can resolve a dispute by upholding, correcting, or revoking the award. | P1 | Resolution updates standings if needed and notifies the member. |
| MOD-04 | Moderators can hide or remove inappropriate profile content or announcements. | P1 | Hidden content is not visible to members; the action is audited. |
| MOD-05 | Staff can view the full context of an award or event in the dispute queue. | P1 | Queue links to participant status, rule, award, and audit history. |
| MOD-06 | Members can see the outcome and explanation of their dispute. | P1 | Member-facing dispute detail shows status and resolution notes. |

### 7.13 Administration and Audit

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| ADM-01 | Admins can assign and remove member, moderator, organizer, and admin roles. In the pilot, admin membership is the SQL-managed `community_settings.admin_emails` list. | P0 | Role change takes effect on the next request and is audited; changing the admin list promotes and demotes existing profiles. |
| ADM-02 | Admins can deactivate a member without deleting history. | P1 | Deactivated member cannot sign in to protected surfaces; historical awards remain. |
| ADM-03 | Admins can view and search the audit log. | P1 | Audit log filters by actor, action, entity, and date. |
| ADM-04 | Admins can configure integrations and season defaults. | P2 | Settings persist and are applied to new seasons. |
| ADM-05 | Only admins can reopen completed seasons and manage staff roles. | P0 | Non-admin attempts are rejected by the server, not only the UI. |

### 7.14 Analytics and Reporting

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| ANL-01 | Product analytics capture core member and organizer actions. | P1 | Event schema in Section 12 is emitted with season and role context. |
| ANL-02 | Organizers can view per-event participation and points totals. | P2 | Totals reconcile with participant and ledger data. |
| ANL-03 | Admins can export season participation and standings data. | P2 | Export is machine-readable and respects privacy settings. |

### 7.15 Adventure Mode and Progression

Adventure Mode is an optional display layer over the same award ledger. It never changes points, standings, eligibility, or season rewards. Standard Mode is the default and gating is viewer-centric: a Standard viewer sees no gamified surfaces for any member. The detailed design is in [Adventure Progression Design](ADVENTURE_PROGRESSION.md).

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| ADV-01 | Points remain the only competitive currency and are season-scoped. | P1 | Leaderboard totals derive only from points; progression stats never affect rank, tiebreakers, seeding, or eligibility. |
| ADV-02 | Each member has at most one active character per season. | P1 | A second active character for the same member and season is rejected. |
| ADV-03 | Characters earn stats from the same award ledger as points. | P1 | Every stat delta traces to an award, rule, and event; no separate EXP ledger exists. |
| ADV-04 | Stat mapping is configurable by event type and overridable per event. | P1 | An event without an override uses its type's primary and secondary stats; organizer overrides persist. |
| ADV-05 | Stat conversion uses a published rate and weights. | P1 | Preview matches stored deltas for the same inputs; the rate used is stored on the award. |
| ADV-06 | Level is derived from positive season points and is not a separate currency. | P1 | Level is recomputable from the ledger and never gates event access or Standard Mode recognition. |
| ADV-07 | Evolution stages require configured level and stat thresholds. | P1 | A character enters a stage only when both conditions are met; the stage is frozen at retirement. |
| ADV-08 | Adventure Mode is a member-level toggle with a community-wide default. | P1 | Standard Mode is the default for the community and new members; toggling changes visible surfaces only, awards, stats, and history stay unchanged, and member overrides win. |
| ADV-09 | Standard Mode receives a simplified season record. | P1 | The season record shows only final points, final rank, and attended events. Titles, achievements, levels, stats, and season labels stay hidden. |
| ADV-10 | Season close retires the active character with an immutable snapshot. | P1 | Retiring twice does not duplicate snapshots; the new season starts a new character at Level 1. |
| ADV-11 | Retired characters display a season label and earned retired title. | P1 | Every participant receives at least an `S1 Adventurer`-style title; higher titles follow published rules. |
| ADV-12 | Persistent account badges and titles survive character retirement. | P1 | Retiring a character does not delete account-level unlocks. |
| ADV-13 | Stat gain applies diminishing returns and a per-event-type season cap. | P1 | Repeated event types stop granting stats after the configured cap; points continue to accrue. |
| ADV-14 | Penalties and revocations do not reduce stats or level below earned values. | P1 | A no-show reduces season points only; revocation reverses the original delta and clamps at zero. |
| ADV-15 | Guest claims and season reopenings preserve or version retired snapshots. | P2 | Merged awards recompute stats from the ledger; a reopened season creates a new snapshot version or an audited correction. |
| ADV-16 | Avatars are generated deterministically from a stored seed and a designer-controlled part set. | P1 | The same character always renders the same look; regenerating from the seed is stable and cached. |
| ADV-17 | The avatar system accepts final art through a stable asset contract without client code changes. | P1 | Stage and stat assets resolve by naming convention; placeholder assets can be swapped for final art without a schema or route change. |

Default stat mapping (seeded and editable):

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

The list is illustrative, not exhaustive. New event types are data rows in `event_types`; they do not add a fifth stat. Custom event templates choose an ordered (`primary_stat`, `secondary_stat`) pair from the four stats, default `secondary_share` to 40 (60/40), and preview the split at 10 points.

Role bonuses use role weights rather than the event profile: volunteer uses CHA/INT; judge and organizer use INT/CHA; game win, placement, and MVP use the event profile.

Default progression parameters (seeded and editable):

| Parameter | Default |
| --- | --- |
| Starting stat value | 1 in each stat (4 total) |
| Conversion rate | 0.25 stat points per point |
| Primary stat share | 60% |
| Secondary stat share | 40% |
| Stat cap | 52 total stat points per event type per season |
| Diminishing returns | 100% for the first 12 events, 75% for the next 5, 50% thereafter |
| Level curve | Configurable; Level 2 at 10 positive points, Level 5 at 50, Level 10 at 120 |
| Stage gates | Novice at Level 1; Apprentice at Level 3; Adept at Level 5 and 16 total stats; Veteran at Level 7 and 24 total stats; Champion at Level 9 and 31 total stats; Awakened at Level 10, 34 total stats, and 12 attended events |

Progression rules:

- Participation is the primary award. Game wins, MVP, role, and achievement bonuses are secondary and are capped at 30 total bonus points per event.
- Stats are character-scoped and reset with each new season. Retired characters preserve their final stats.
- Level is a derived, cosmetic summary of positive season points and is not ranked publicly.
- The account is persistent and owns retired characters, persistent badges, and unlocked titles.
- Stats and level are computed for all members regardless of display mode, but are hidden in Standard Mode.
- No stat or level may grant points, bonuses, matchmaking priority, or event eligibility.
- Career stats are derived by summing character snapshots and the active character; no separate career progression engine is maintained.

Avatar stages, stat-driven visual variants, and the asset contract are specified in [Avatar and Visual Progression](AVATAR_ART.md).

### 7.16 Sharing, Guest Access, and Public Links

Public sharing is a first-class surface, not a marketing afterthought. Public pages expose read-only data only; participation, private profile data, and awards require authentication.

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| SHARE-01 | The community has one stable join URL using the community slug, and every published event has a stable public URL using the event UUID. | P1 | The community join URL resolves for published public content; event URLs use the UUID and resolve without staff access. |
| SHARE-02 | Changing the community slug invalidates previously shared join links until redirects are added later. | P1 | The new slug resolves; old join links do not redirect in this release. |
| SHARE-03 | Public boards, event standings, and schedules are readable without login when marked public. | P1 | Anonymous visitors see only published public data and no private profile fields. |
| SHARE-04 | A Share action copies the permanent link and displays a QR code beside it. | P1 | The copied link and QR encode the same stable URL. |
| SHARE-05 | The system supports a public read-only QR and a short-lived guest-join QR. | P1 | The public QR exposes public data only; the guest-join QR carries a single-use token and cannot be reused. |
| SHARE-06 | QR images can be downloaded as PNG or SVG with an optional printed caption. | P2 | The downloaded image renders correctly at print scale and includes the configured caption. |
| SHARE-07 | Custom-domain vanity URLs can be configured where available. | P2 | A vanity URL resolves to the same public board and is used by generated QR codes. |
| GUEST-01 | A guest can enter the community through a magic link without creating a password. | P1 | The link creates or restores a guest identity scoped to the community and redirects to the community join page. |
| GUEST-02 | Guest profiles are first-class, flagged records linked to a claimable slot. | P1 | Guest attendance, scores, and standing persist across sessions and are visible to organizers. |
| GUEST-03 | A guest can claim the profile later with an OAuth provider. | P1 | Claiming moves guest awards and history to the authenticated profile without re-registration. |
| GUEST-04 | Claim collisions merge by default without deleting scores. | P1 | Scores are repointed, aliases are preserved, standings are recomputed, and the member can confirm ambiguous merges. |
| GUEST-05 | Guest and claim tokens are short-lived, single-use, rate-limited, and re-issuable. | P1 | Expired, reused, or rate-limited tokens are rejected; re-issue creates a new token without exposing the old one. |
| GUEST-06 | Claiming is optional; a guest can keep participating without an account. | P1 | No core guest flow requires OAuth or a claimed profile. |

### 7.17 Casual Game Scoring

Casual game sessions use the same award ledger and stat mapping as structured events. They are not a separate scoring system.

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| GAME-01 | Organizers can define a game with configurable scoring rules. | P2 | A game saves its rule set and can be reused across sessions. |
| GAME-02 | Organizers can enter results for a single session or a full game night. | P2 | Bulk entry validates all rows before publishing and reports row-level errors. |
| GAME-03 | Sessions produce per-game and session standings. | P2 | Standings reconcile with session results and the shared point ledger. |
| GAME-04 | Games can use house rules, handicaps, or team scoring where configured. | P2 | Configured variants are applied consistently and shown on the session view. |
| GAME-05 | Casual participation awards points, with a smaller optional winner bonus. | P2 | Participation is primary; winner bonuses stay within the per-event secondary cap. |
| GAME-06 | Casual results feed the same stats, history, and leaderboard as other events. | P2 | A casual result appears in the member's award history and changes the same character stats as an equivalent event award. |

### 7.18 Titles

Titles are earned labels that express identity. They are distinct from badges and do not grant mechanical power.

| ID | Requirement | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| TITLE-01 | The system maintains a title catalog with account or season scope and award criteria. | P1 | A title resolves to its scope and criteria and cannot be equipped by a member who has not earned it. |
| TITLE-02 | Retired characters receive a season label and a retired title at season close. | P1 | Every participant receives at least an `S1 Adventurer`-style title; higher titles follow published rules. |
| TITLE-03 | Members can equip an owned cosmetic title on their active profile. | P2 | Equipping changes only the displayed label and never points, stats, level, or eligibility. |
| TITLE-04 | Title creation, award, and revocation record the actor in the audit log. | P1 | Every title mutation has an actor, timestamp, and target; members cannot grant themselves titles. |

---

## 8. Information Architecture and Key Screens

### 8.1 Navigation

- **Home / Season hub** — active season summary, personal rank, upcoming events, feed.
- **Leaderboard** — full standings, search, tiebreaker explanation, projector mode.
- **Events** — list and detail; registration, participants, waitlist, and post-event feedback.
- **Tournaments** — list, detail, standings, bracket.
- **Games** — casual session scoring, per-game rules, and session standings.
- **Public community join and event pages** — stable join URL, read-only board, and QR code.
- **Archives** — completed seasons and personal history.
- **Profile** — personal or member profile, badges, titles, history, and Adventure Mode setting.
- **Character / Legacy** — active character sheet, stats, stage, retired characters, and season cards.
- **Notifications** — in-app notification center.
- **Organizer** — dashboard, seasons, events, tournaments, games, scoring rules, results, feedback, disputes, audit.
- **Admin** — roles, settings, integrations, sharing configuration, audit.

### 8.2 Key Screens

| Screen | Primary users | Required content | Priority |
| --- | --- | --- | --- |
| Sign-in | All | Provider buttons, magic link, error states | P0 |
| Onboarding | New members | Username, display name, timezone, avatar | P0 |
| Season hub | Members | Season banner, personal rank, next events, feed | P0 |
| Leaderboard | Members | Podium, full table, personal rank, search | P0 |
| Event detail | Members | Schedule, location, capacity, registration, participants | P0 |
| Tournament detail | Members | Format, bracket/standings, champion | P1 |
| Profile | Members | Season totals, badges, history, privacy controls, mode setting | P0 |
| Character sheet | Members | Level, stats, stage, avatar, recent awards, next milestone | P1 |
| Legacy collection | Members | Retired characters by season, final stats, badges, titles | P1 |
| Mode settings | Members | Community default, personal Adventure Mode toggle, progress-tracking hint | P1 |
| Archives | Members | Season list and season detail | P1 |
| Organizer dashboard | Staff | Season status, pending work, disputes | P0 |
| Season manager | Organizers | Create/edit/activate/close season | P0 |
| Event manager | Organizers | Create/edit/publish event, participants | P0 |
| Rule builder | Organizers | Rule list, form, conditions, preview | P0 |
| Results entry | Organizers | Participant rows, placements, points preview, publish | P0 |
| Dispute queue | Staff | Filters, context, resolution actions | P1 |
| Admin roles | Admins | Member search, role assignment, audit | P0 |
| Public community join / event | Visitors | Read-only schedule or standings, Share action, QR | P1 |
| Event feedback | Members | Rating, quick tags, optional comment | P1 |
| Game session | Members / organizers | Game rules, score entry, session standings | P2 |
| Projector board | Event audience | Large-type live standings, reconnect state | P1 |

### 8.3 Empty, Loading, and Error States

Every data surface must define:

- A skeleton or progress state while loading.
- An empty state with a next action.
- An error state with retry and support guidance.
- A permission-denied state that does not leak protected data.

---

## 9. UX Requirements

### 9.1 Usability

- Core member tasks must be completable in three taps or fewer from the season hub: check rank, register for an event, view profile.
- Organizer result entry must support keyboard-only operation and bulk paste/import.
- Destructive or irreversible-looking actions (revoke, close season, reopen season) require confirmation and a reason where specified.
- Points changes must be explained in plain language, not only numeric deltas.
- The active Adventure Mode must be visible on the community join page and profile, and switching it must not require a season boundary.
- Progression copy must state that stats and level are personal, cosmetic, and never affect standings.

### 9.2 Accessibility

- WCAG 2.1 AA for all core flows.
- Visible focus rings, semantic headings, labeled form controls, and accessible error messages.
- Color is not the only indicator of rank, status, or point changes.
- Tables have proper headers and captions; leaderboard remains usable with a screen reader.
- Motion respects `prefers-reduced-motion`.

### 9.3 Responsive Design

- Mobile-first breakpoints; leaderboard rows remain readable at 360 px.
- Sticky personal-rank card on mobile leaderboard.
- Organizer tables may use horizontal scroll on small screens with a clear affordance.
- Touch targets at least 44 × 44 px.

### 9.4 Design System

- Tailwind CSS tokens for color, spacing, typography, and radius.
- shadcn/ui and Radix primitives for accessible components.
- Season theme tokens for accent color and banner art, with contrast validation.
- Consistent badge, status, and podium components across surfaces.
- Dark mode supported through semantic tokens.

### 9.5 Content and Tone

- Celebratory but inclusive; avoid language that shames low-ranked members.
- Scoring copy is factual and links to the active rule.
- Error messages state what happened and what the member can do next.
- Season names and badge names are community-authored and moderated.

---

## 10. Data Requirements

The detailed schema is defined in the [Adventure Progression Design](ADVENTURE_PROGRESSION.md) and the [diagrams](diagrams/entity-relationship.md); the current pilot schema lives in `supabase/migrations/`. The PRD requires the following capabilities:

| Data domain | Requirement |
| --- | --- |
| Identity | Supabase Auth owns credentials; one profile per auth user. |
| Community | Singleton community identity, join slug, Adventure Mode default, current season, and the SQL-managed admin email list. |
| Profiles | Public identity, role, visibility, preferences, and account status. |
| Seasons | Active/completed lifecycle; one active season at a time; seasons auto-create and roll over every 12 weeks. |
| Events | Season-scoped, typed, scheduled, and publishable. |
| Tournaments | Specialized event with format, seeding, placements, and champion. |
| Scoring rules | Season-scoped rules with category, points, conditions, caps, and priority. |
| Participation | Member-event relationship with role, status, placement, and team. |
| Characters | One active character per member per season; season-scoped stats, level, stage, and retirement snapshot. |
| Progression config | Stat mapping, conversion rate, stat caps, level thresholds, and stage thresholds. |
| Point ledger | Immutable, idempotent award records with rule and actor attribution. |
| Standings | Derived read model for fast leaderboard queries. |
| Archives | Immutable final standings written at season close. |
| Achievements | Badge catalog and member awards, optionally season-scoped. |
| Titles | Title catalog, account or season scope, unlock rules, and equipped title. |
| Legacy | Retired character snapshots, persistent account badges and titles, and derived career totals. |
| Sharing | One community join slug, event UUID links, public visibility, and QR metadata. |
| Guests | Guest profiles, claim state, magic-link tokens, and merge aliases. |
| Feedback | Per-member event ratings, tags, moderated comments, and organizer aggregates. |
| Games | Game definitions, session results, house rules, and per-game standings. |
| Audit | Append-only log of staff and system actions. |
| Disputes | Member-raised issues with status, resolution, and audit context. |
| Notifications | Per-member in-app notifications with read state. |
| Feed | Season announcements and system-generated activity items. |

Data rules:

- The point ledger is the source of truth; standings are derived and reconcilable.
- Character stats and level derive from the award ledger; retired character snapshots are immutable.
- Stats and level never affect standings, tiebreakers, seeding, or eligibility.
- Retiring a character never deletes account-level achievements or titles.
- Each member has at most one active character per season.
- Awards are never hard-deleted; revocation is recorded.
- Completed seasons and published events are never hard-deleted by normal operations.
- Deactivated members retain historical competition records.
- There is no groups table, no `group_id`, and no group slugs; the community is a singleton row.
- All public tables use Row-Level Security; clients cannot write to the ledger or audit log directly.
- Profiles store minimal PII; email and credentials remain in Supabase Auth.

---

## 11. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| Performance | Leaderboard p95 under 500 ms for 10,000 season participants; page interactions responsive on mid-range mobile devices. |
| Realtime | Published results visible to connected members within 2 seconds under normal conditions; graceful fallback to polling. |
| Scalability | 10,000 registered members, 100 concurrent users, 500,000 awards per season. |
| Availability | 99.9% target for frontend hosting and managed backend services. |
| Security | RLS on every public table; least-privilege grants; no service-role key in the browser; audited staff actions. |
| Authorization | Role checks enforced server-side; UI hiding is not a security control. |
| Privacy | Visibility controls, minimal PII, data export, and account deactivation/deletion process. |
| Reliability | Idempotent scoring writes, retriable jobs, and ledger-to-standings reconciliation. |
| Accessibility | WCAG 2.1 AA for core flows. |
| Compatibility | Latest two versions of Chrome, Safari, Firefox, and Edge; iOS Safari and Android Chrome. |
| Observability | Error tracking, slow-query visibility, failed job alerts, and audit log retention. |
| Maintainability | Typed database schema, versioned migrations, automated tests, and documented runbooks. |
| Localization | English-only at launch; copy externalized for future localization. |

---

## 12. Analytics Events

| Event | Trigger | Key properties |
| --- | --- | --- |
| `sign_up_completed` | New auth user created | `provider` |
| `profile_completed` | Required profile fields saved | `has_avatar`, `has_bio` |
| `season_viewed` | Season hub or archive opened | `season_id`, `season_status` |
| `leaderboard_viewed` | Leaderboard rendered | `season_id`, `surface`, `page` |
| `event_viewed` | Event detail opened | `event_id`, `event_type`, `season_id` |
| `event_registered` | Registration succeeds | `event_id`, `event_type`, `season_id` |
| `event_checked_in` | Organizer marks check-in | `event_id`, `participant_role` |
| `result_published` | Organizer publishes results | `event_id`, `award_count`, `season_id` |
| `award_revoked` | Staff revokes an award | `award_id`, `rule_id`, `season_id` |
| `badge_unlocked` | Achievement awarded | `achievement_id`, `season_id`, `source` |
| `adventure_mode_toggled` | Member changes mode or community default changes | `mode`, `source` |
| `character_leveled_up` | Derived level increases | `character_id`, `season_id`, `level` |
| `stat_milestone_reached` | Stat crosses a configured threshold | `character_id`, `stat`, `value`, `season_id` |
| `character_retired` | Season close retires a character | `character_id`, `season_id`, `final_level`, `final_rank` |
| `retired_character_viewed` | Member opens a retired character | `character_id`, `season_id`, `surface` |
| `season_card_viewed` | Member opens a Standard Mode Season Card | `season_id`, `surface` |
| `share_link_copied` | Member copies the community join link or an event link | `target_type`, `target_id`, `surface` |
| `qr_downloaded` | Member or organizer downloads a QR image | `target_type`, `target_id`, `format` |
| `public_board_viewed` | Anonymous or signed-in visitor opens a public board | `target_type`, `target_id`, `surface` |
| `guest_joined` | Guest enters through a magic link | `source` |
| `guest_claimed` | Guest claims a profile | `provider`, `merge` |
| `event_feedback_submitted` | Member submits event feedback | `event_id`, `rating`, `has_comment`, `season_id` |
| `announcement_acknowledged` | Member acknowledges a critical announcement | `announcement_id`, `season_id` |
| `game_session_published` | Organizer publishes a casual game session | `event_id`, `game_id`, `participant_count`, `season_id` |
| `projector_mode_opened` | Projector board is opened | `season_id`, `event_id` |
| `dispute_submitted` | Member submits dispute | `event_id`, `award_id`, `category` |
| `dispute_resolved` | Staff resolves dispute | `dispute_id`, `resolution` |
| `season_archived` | Season close completes | `season_id`, `participant_count` |
| `notification_opened` | Notification opened | `notification_type`, `surface` |

Analytics must not include email addresses, free-text dispute descriptions, or other unnecessary PII.

---

## 13. Release Plan

The current codebase implements the focused pilot described in the [root README](../README.md): one community, a 12-week season, magic-link, Google, and name-only guest auth, event types and stat mappings, events and RSVP, join-based participation awards with optional titles, points, stats, derived level, the six evolution stages, Standard Mode default with Adventure Mode opt-in, the leaderboard, and season close with Character and Season Cards. That build is a subset of Release 1 below. The releases describe the full target product; the [documentation index](README.md) is the authoritative build-status map.

### 13.1 Release 1 — MVP

**Objective:** Run a real pilot season end to end with structured events, configurable basic scoring, the progression core, and a live leaderboard.

**Scope (P0):**

- Auth and onboarding with magic link; at least one OAuth provider may be added in the same release if guest claiming is included.
- Profiles with season totals and edit controls.
- Seasonal lifecycle: create, activate, close.
- Event creation, publishing, registration, check-in, and completion.
- Tournament as an event type with manual placements and placement scoring.
- Basic scoring rules: participation, placement tiers, role bonuses, penalties.
- Result entry with preview, idempotent awards, revocation, and audit.
- Current-season leaderboard with personal rank and realtime updates.
- Role-based access control for member, moderator, organizer, admin.
- Organizer console for seasons, events, participants, rules, and results.
- Audit log for awards and role changes.
- Progression core: seasonal character, points-derived stats and level, six evolution stages, Standard Mode default with Adventure Mode opt-in, and retirement into Character and Season Cards.

**Exit criteria:**

- A pilot season with real members and events runs without spreadsheet reconciliation.
- Every award is traceable to a rule and an audit entry.
- Duplicate submissions are rejected.
- RLS tests pass for all roles.
- Leaderboard performance target is met under load.
- Adventure Mode and Standard Mode pilot members complete a season with identical points and retired-character history.

### 13.2 Release 2 — Full Launch

**Objective:** Deliver the complete member experience and competition toolkit.

**Scope (P1):**

- Advanced rule conditions, caps, effective windows, and manual adjustments.
- Tournament formats and bracket generation for supported formats.
- Historical archives and season detail pages.
- Achievement badges, automatic unlocks, and profile display.
- Activity feed and in-app notifications.
- Disputes and moderation queue.
- Profile visibility and privacy controls.
- Bulk CSV participant import.
- Audit search and organizer season-close checklist.
- Analytics instrumentation for core actions.
- Advanced progression: full evolution ladder, stat-driven avatar branches, the full badge and title catalogs, seasonal recaps, and achievement celebrations.
- Avatar asset contract and procedural generation guardrails, including designer overrides and placeholder replacement.
- Sharing and guest access: one community join URL, event UUID links, public read-only boards, Share actions, QR codes, guest magic-link entry, and OAuth claim/merge.
- Event operations: waitlists, post-event feedback, targeted and pinned announcements, scheduling, and acknowledgement tracking.
- Live experience: projector mode, aggregated realtime subscriptions, debouncing, and a polling fallback.
- Casual game scoring with configurable game rules, session standings, and the shared award ledger.

**Exit criteria:**

- Members can browse past seasons and badges.
- Adventure Mode and Standard Mode complete a season with identical points and retired-character history.
- Organizers can run a multi-format tournament with bracket support.
- Disputes resolve with full context and notification.
- Shared links and QR codes resolve to the correct public surface; guest claims preserve history.
- Accessibility and performance checks pass.
- Launch checklist is signed off.

### 13.3 Release 3 — Post-Launch Enhancements

**Scope (P2/P3):**

- Discord and Slack integrations.
- Category leaderboards.
- Team competitions and team scoring.
- Streak and multiplier bonuses.
- Email digests and push notifications.
- Season recap image generation.
- Public read-only API and embeddable widgets.
- Organizer analytics dashboard and data export.
- PWA installation and offline event details.
- Account data export.
- Admin season reopening and integration settings.
- Custom-domain vanity URLs.
- Announcement comments and reactions with moderation.

**Exit criteria:**

- Integrations run reliably with retry and error reporting.
- Usage data informs the next season roadmap.
- No P0 regressions in core scoring or leaderboard accuracy.

---

## 14. Assumptions, Dependencies, and Constraints

### 14.1 Assumptions

- The community is a single tenant for the pilot; multi-community hosting is out of scope for Release 1.
- The community join page and public events use stable, read-only pages. Participation, private profile data, and awards require authentication; anonymous visitors cannot edit or earn.
- Points are the primary competitive metric; no matchmaking rating is needed. EXP is the Adventure Mode display label for points, not a separate currency or ledger.
- A season contains multiple events, and tournaments are a specialized event type.
- Organizers are trusted staff, and their actions are auditable and reversible.
- The initial interface is English-only.
- Expected initial scale is thousands of members.
- Organizers will record tournament placements even if brackets are run externally.
- Adventure Mode is optional; Standard Mode is fully usable without progression surfaces.
- Progression is computed for every member regardless of display mode; the toggle changes rendered surfaces only.
- Stats and level are cosmetic and never affect standings, tiebreakers, seeding, or eligibility.
- Each season has one active character per member; retired characters are preserved.
- Level is derived from positive season points, not a separate EXP ledger, and is not a second leaderboard.
- Retired characters do not grant mechanical power to the new character.
- Guests are first-class, claimable profiles; claiming is optional and preserves history.
- The current pilot is one community and a 12-week season. The full product scope in this PRD is the roadmap, not the as-built scope.

### 14.2 Dependencies

- Supabase project for staging and production, including Auth, PostgreSQL, Realtime, and Storage.
- At least one OAuth provider configured for guest claiming and account sign-in.
- Frontend hosting with preview deployments.
- Transactional email provider if email notifications are enabled.
- Discord and/or Slack workspace access for later integrations.
- Community operations owner to define season cadence, rules, and moderation policy.
- A designer or art owner to define the avatar style guide, part library, and final stage assets.

### 14.3 Constraints

- Browser-only delivery at launch.
- No service-role credentials in client code.
- All privileged writes go through SQL functions or Edge Functions.
- Historical competition data is retained.
- Season rules must be published before events for penalties to apply.
- Public pages must expose only public data; guest tokens must be short-lived, single-use, and rate-limited.
- Generated avatar output must respect the designer's style guide and reduced-motion and contrast requirements.

---

## 15. Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| RLS gap exposes data | High | Deny-by-default policies, pgTAP coverage, security review gate. |
| Scoring disputes erode trust | High | Immutable ledger, published rules, dispute flow, auditable revocations. |
| Organizer errors during result entry | Medium | Preview before publish, bulk validation, revocation with reason. |
| Duplicate awards from retries | Medium | Idempotency keys and unique constraints. |
| Realtime overload during bulk results | Medium | Debounced revalidation and a single results-published signal. |
| Low member adoption | Medium | Onboarding, personal rank visibility, organizer announcements, pilot feedback. |
| Scope creep | Medium | Release gates and explicit non-goals. |
| Season boundary confusion | Medium | UTC storage, season timezone display, idempotent close job, boundary tests. |
| Privilege escalation | High | Column-level grants, trigger guards, server-side role checks, negative tests. |
| Data loss | High | Soft deletes, backups, tested restore, no hard deletes of published data. |
| Stat farming | Medium | Verified attendance only, diminishing returns, and per-event-type season caps. |
| Mode confusion | Medium | Visible mode indicator, progress-tracking hint in Standard Mode, and parity tests. |
| Retirement confusion | Medium | Immutable snapshot, clear `S1`-style label, retired title, and season recap. |
| Level becoming a power metric | Medium | Keep level cosmetic; no matchmaking, bonuses, or eligibility based on level. |
| Visual scope creep | Medium | Layered asset system, procedural generation, and placeholders; expand hand-crafted art only after the concept is proven. |
| Inconsistent generated art | Medium | Constrain generation to the designer's style guide, cache seeds, and allow designer overrides. |
| Pending design work | Medium | Keep the avatar system asset-driven and design-agnostic, agree the asset contract early, and run the pilot on placeholders. |
| Feedback abuse or low response | Medium | Moderation, optional anonymity, short tag-based forms, and a small one-time point incentive. |
| Misleading or stale news | Medium | Moderator-only publishing, edit history, scheduling and expiry, pinning, and a single official feed. |
| Guest link abuse | High | Single-use, short-lived tokens, email hints, rate limits, re-issue flow, and no sensitive data in the link. |
| Claim collisions | High | Default merge with aliases, never delete scores, recompute standings, and let the member confirm when unsure. |
| Realtime dropouts | Medium | Subscribe to aggregated standings, debounce updates, show a reconnecting state, and fall back to polling. |
| Printed QR goes stale | Medium | Permanent slugs with 301 redirects, and generated QR codes that encode the stable URL. |
| Hidden progress surprise | Medium | Show a quiet "progress is still tracking" hint in Standard Mode and a short reveal when the layer is enabled. |
| Default vs. preference conflict | Medium | Treat the community setting as a default only; the member-level toggle always wins and is easy to find. |
| Comparison anxiety | Medium | Keep retired character growth and seasonal rank separate; celebrate personal milestones as loudly as ranks. |
| Confusing rules | Medium | Plain-language explanations, an in-app "how to grow" guide, and a clear next-level indicator. |
| Organizer workload | Medium | Derive levels and evolution automatically; keep organizer input to recording participation only. |
| Privacy concerns | Medium | Profile visibility controls and minimal collected data. |

---

## 16. Decisions and Remaining Questions

### 16.1 Resolved decisions

These decisions are reflected in the requirements and should not be reopened without updating the PRD.

| Topic | Decision | Where it lives |
| --- | --- | --- |
| **Visibility model** | Public read-only boards, event standings, and schedules may be viewed without login. Participation, private profile data, and awards require authentication. | Section 7.16 |
| **Points vs. EXP** | Points are the only competitive currency. EXP is the Adventure Mode display label for points; there is no second ledger. | Sections 7.6, 7.15 |
| **Tournament operations** | The MVP records placements for tournament events. Full bracket generation is Release 2. | Section 7.5 |
| **Scoring complexity** | Fixed participation, placement, role, and capped secondary bonuses for the pilot. Streaks, multipliers, and team scoring are later releases. | Section 7.6 |
| **Identity providers** | Magic link is the launch sign-in. At least one OAuth provider supports account sign-in and guest claiming. | Sections 7.1, 7.16 |
| **Notification channels** | In-app notifications and feed are the core. Email, Discord, and Slack delivery are later phases. | Section 7.10 |
| **Season cadence** | The current pilot runs a 12-week season with roughly one event per week. Production cadence is set by the season owner. | Section 13 |
| **Moderation scope** | Feed posts are organizer-authored at launch. Member comments and reactions are opt-in and moderated. | Sections 7.10, 7.16, 3.3 |
| **Adventure Mode release** | The progression core ships in the pilot and Release 1. Advanced evolution, full badges, and titles ship in Release 2. | Section 13 |
| **Community default mode** | Standard Mode defaults on for new members and for the community. The member-level toggle always overrides the community default. | Sections 4.6, 7.15 |
| **Retired titles** | Retired titles are cosmetic and attached to the retired character card. Equipping a cosmetic account title on the active character is optional. | Sections 7.15, 7.18 |
| **Career stats visibility** | Derived career stats are private by default, with members-only visibility as an option. | Section 7.15 |
| **Level and stat tuning** | Pilot defaults are in the design document; the season owner tunes the level curve, conversion rate, and stat cap between seasons. | [Adventure Progression Design](ADVENTURE_PROGRESSION.md) |
| **Community tone** | The pilot is a general community with configurable event types and stat mappings. | [Root README](../README.md) |
| **Badge and title ownership** | Product and community operations own names and criteria; the designer owns badge and title art. | Sections 7.9, 7.18 |

### 16.2 Remaining questions

These need an owner and a decision before the affected release.

1. **Production season cadence and primary timezone.** Confirm the default season length, start/end day, and display timezone for the real community.
2. **Dispute window and service level.** How long after an event can a member dispute a result, and what response time is promised?
3. **OAuth provider set.** Google only, or Google plus GitHub and Apple, for account sign-in and guest claiming?
4. **Custom domain and vanity URLs.** Which domain should public boards and QR codes use, and when is it available?
5. **Career stats exposure.** Should members be able to publish derived career stats beyond the members-only option?
6. **Announcement comments.** Do comments and reactions launch in Release 2 or Release 3, and who moderates them?
7. **Season rollover communication.** Confirm who announces a rollover to members and which surface carries the notice.
8. **Season reopen snapshots.** Confirm whether a reopened season creates a new snapshot version or an append-only correction. Engineering owns the final choice.
9. **Post-pilot calibration.** Use real pilot data to recalibrate the level curve, conversion rate, stat caps, and diminishing-returns thresholds.
10. **Guest delivery channels.** Confirm whether magic links are delivered by email only or also by WhatsApp in the first release.

---

## 17. Definition of Done and Launch Criteria

A release is done when:

- All requirements in its scope meet their acceptance criteria.
- Unit, component, integration, end-to-end, and RLS tests pass in CI.
- Role checks are enforced server-side and verified with negative tests.
- Accessibility checks pass for core flows.
- Performance targets are validated under representative load.
- Analytics events are instrumented and verified.
- Error states, empty states, and permission-denied states are implemented.
- Documentation is updated: member scoring guide, organizer runbook, and admin guide.
- Backups and restore procedures are verified.
- Release notes and known limitations are published.

### Launch Checklist

- [ ] RLS enabled and tested on every public table.
- [ ] Service-role key restricted to server-side secrets.
- [ ] Role escalation blocked by grants and triggers.
- [ ] Point awards are idempotent and audited.
- [ ] Season close writes an immutable archive.
- [ ] Leaderboard meets the performance target.
- [ ] Dispute flow and notification work end to end.
- [ ] Mobile and accessibility checks pass.
- [ ] Backups and restore are verified.
- [ ] Organizer and member guides are published.
- [ ] Adventure Mode and Standard Mode parity verified.
- [ ] Character retirement snapshots are immutable and idempotent.
- [ ] Progression stats reconcile to the award ledger.
- [ ] Pilot feedback is triaged; no open launch blockers.

---

## Appendix A — User Stories

| ID | Story | Requirements |
| --- | --- | --- |
| US-01 | As a new member, I want to sign in and create a profile so that I can participate. | AUTH-01, AUTH-02, AUTH-03, PROF-01 |
| US-02 | As a member, I want to see the active season and my rank so that I know where I stand. | SEAS-03, LDR-01, LDR-02 |
| US-03 | As a member, I want to find and register for an event so that I can earn points. | EVT-01, EVT-03, EVT-06 |
| US-04 | As a member, I want to see why I earned points so that scoring feels fair. | PROF-06, SCR-12, LDR-05 |
| US-05 | As a member, I want to collect badges so that my contribution is recognized. | ACH-01, ACH-02, PROF-05 |
| US-06 | As a member, I want to browse past seasons so that I can see my history. | ARC-01, ARC-02, ARC-03 |
| US-07 | As a member, I want to dispute an incorrect result so that mistakes can be corrected. | MOD-01, MOD-02, MOD-06 |
| US-08 | As an organizer, I want to publish events inside the auto-running season so that the community has a schedule. | EVT-01, EVT-02 |
| US-09 | As an organizer, I want to configure scoring rules so that contribution is rewarded consistently. | SCR-01–SCR-04, SCR-12 |
| US-10 | As an organizer, I want to enter results in bulk and preview points so that publishing is fast and accurate. | ORG-03, SCR-07, SCR-06 |
| US-11 | As an organizer, I want to run a tournament and publish placements so that competition is recognized. | TRN-01–TRN-03, TRN-06 |
| US-12 | As an admin, I want to adjust the current season and rely on automatic rollover so that the next season starts cleanly. | SEAS-04, SEAS-06, ARC-01, ARC-02 |
| US-13 | As a moderator, I want a dispute queue with context so that I can resolve issues fairly. | MOD-02–MOD-05 |
| US-14 | As an admin, I want to manage roles and review audit history so that access stays controlled. | ADM-01, ADM-03, ADM-05 |
| US-15 | As a member, I want a character that grows and retires each season so that my progress is visible and preserved. | ADV-02, ADV-06, ADV-10, ADV-11 |
| US-16 | As a member, I want to turn Adventure Mode on or off without losing progress or recognition. | ADV-08, ADV-09, ADV-12 |
| US-17 | As a member or organizer, I want to share a permanent link or QR code so that people can find the community or event. | SHARE-01–SHARE-06 |
| US-18 | As a guest, I want to join without an account and claim my profile later so that my history is preserved. | GUEST-01–GUEST-06 |
| US-19 | As a member, I want to give feedback after an event so that organizers can improve. | EVT-10, EVT-11 |
| US-20 | As a member, I want casual game sessions to count toward the same progress as other events. | GAME-01–GAME-06 |

---

## Appendix B — Glossary

| Term | Definition |
| --- | --- |
| Season | A bounded competition period with its own events, rules, standings, and archive. |
| Event | A scheduled community activity that members can attend or participate in. |
| Tournament | A competitive event with seeding, placements, and optional bracket. |
| Scoring rule | A configured condition that determines how many points an action earns. |
| Point award | An immutable ledger entry granting or deducting points from a member. |
| Standing | A member's aggregated points and tiebreakers for a season. |
| Archive | The immutable final standings and recap of a completed season. |
| Adventure Mode | Optional display layer that shows character stats, level, stage, titles, achievements, and avatar; it never changes awards or standings. |
| Standard Mode | The default operational experience with points, attendance, RSVP, roles, and the leaderboard visible. It is viewer-centric: it hides stats, levels, titles, achievements, and avatars for every member and is complete without progression surfaces. |
| EXP | The Adventure Mode display label for points in narrative and member-facing copy. It is not a separate ledger and never changes rank independently of points. |
| Character | A member's season-scoped progression record, including stats, level, stage, and seasonal achievements. |
| Retired character | An immutable character snapshot preserved at season close with a season label and retired title. |
| Season Card | Standard Mode final record of a season's points, rank, and attended events. |
| Stat | A progression value (STR, DEX, INT, CHA) derived from the award ledger. |
| Level | A derived, cosmetic summary of a character's positive season points. |
| Stage | The character's evolution state, gated by configured level and stat thresholds. |
| Title | An earned label with account or season scope. Titles are cosmetic and never grant mechanical power. |
| Legacy | Persistent account-level history: retired characters, unlocked titles, and persistent badges. |
| Badge | A visible achievement awarded automatically or manually. |
| Guest | A first-class, claimable profile created through a magic link without a password. |
| Share link | A stable public URL for the community join page or an event, with an optional QR code. |
| QR code | A scannable code encoding a stable public link or a short-lived guest-join token. |
| Game session | A casual game event scored through the shared award ledger and stat mapping. |
| Projector mode | A large-type, high-contrast view of live standings for a venue screen. |
| Dispute | A member-raised request to review a result or award. |
| RLS | Row-Level Security, PostgreSQL's per-row authorization mechanism used by Supabase. |

---

## Appendix C — Stakeholder FAQ

**Do I have to care about stats?**
No. Stats appear automatically from participation. A member can ignore them and still see their level and badges, or lean into them and chase a build.

**Can we turn the game layer off entirely?**
Yes. Standard Mode is the default for new members and the community default, and members can opt into Adventure Mode. With Standard Mode active, the app runs with RSVP, attendance, organizing, points, and the leaderboard while stats, levels, titles, achievements, and evolution are hidden. A Standard viewer does not see those gamified surfaces for other members either. The community can still be fully operational without the role-playing layer.

**What happens to what we already earned if the mode changes?**
Nothing is lost. Progression keeps tracking behind the scenes while Adventure Mode is off, so turning it back on simply reveals the current points, stats, level, and evolution. There is no backfill wait and no loss of participation.

**What happens if I join mid-season?**
You start at Level 1 and grow immediately. Seasonal standing is a separate, fresh race, so you are never permanently behind. The previous season's retired characters stay in the community archive.

**Does my character reset each season?**
Yes. Each season starts a new character at Level 1. The previous character is retired with its final stats, stage, and badges and stays in your legacy collection. Account-level titles and persistent badges carry forward.

**Can I choose my stats?**
Indirectly. You grow the stats of the activities you take part in, and you choose which activities to join. Some unlocks let you pick titles and cosmetic details.

**Will everyone end up with the same character?**
No. Because growth follows what a member actually does, characters diverge by pillar. A Strength-focused member and a Charisma-focused member look different even at the same level.

**How is this different from the original leaderboard?**
The original is a shared scoreboard built around ranking. Community Quest is a personal growth system built around a character, with a seasonal ladder underneath. They share the same objectives and can be run together.

**Why start with placeholder avatars?**
The artist/designer is still finalizing the progression designs and assets. Using placeholders early lets engineering prove the system — stats, stages, and evolution triggers — without waiting on final art. When the designs are ready, they drop in through the agreed asset contract. See [Avatar and Visual Progression](AVATAR_ART.md).

**Where do announcements and news live?**
In the same app, in one feed alongside events, results, and milestones. Organizers can target posts, pin important notices, schedule them, and track acknowledgement. Announcements are informational and do not award points.

**Do I need an account to join?**
No. You can join the community or an event as a guest through a magic link. If you want to keep your progress long-term, you can claim the profile later with Google, GitHub, or Apple — your scores, attendance, and standing carry over.

**What happens if I claim a profile and I already have one in this community?**
The default is a merge: scores are combined under one identity, both names are kept as aliases, and standings are recomputed. You may be asked to confirm if the app cannot safely decide.

**Can shared links change?**
The community join URL uses the community slug. Changing that slug invalidates previously shared join links until redirects are added later. Event links use the event UUID and stay stable.

**Can we put the board on a projector at an event?**
Yes. Projector mode is a large-type, high-contrast view of the same live standings. It updates as results are published and falls back to polling if the venue connection drops.

**How are the sprites and icons made?**
The app can generate them procedurally from a deterministic seed, composed from a designer-controlled parts library and style guide. That gives every member a consistent, personal look without waiting for bespoke art for each stage. Final hand-crafted art can replace or sit alongside generated forms.

**Which tournament formats are supported?**
Knockout (single elimination), double elimination, round robin, Swiss, and groups followed by knockout. Each format has its own match scoring, tiebreakers, and bracket or standings view.

**Can we score casual games?**
Yes. Board games, card games, party games, and video games can use quick session scoring with per-game rules, session leaderboards, and optional house rules. Casual play still earns points and grows the relevant stats.

**Does a tournament win affect my character?**
Yes. Participation, placement, and wins in structured events feed points and the relevant stats, just like casual participation. The results engine is shared, so every result counts consistently.

---

*End of PRD.*
