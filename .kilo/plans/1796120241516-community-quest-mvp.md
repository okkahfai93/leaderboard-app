# Community Quest MVP — Implementation Plan

## 1. Goal

Ship a one-group, one-week pilot that answers one question: **does visible character growth increase participation beyond a points-only leaderboard?**

Keep event operations thin. Build the smallest complete loop: join → RSVP → attend → earn points → grow stats/level → see a character → retire it into a card.

## 2. Fixed decisions

| Area | Decision |
| --- | --- |
| MVP shape | Progression Core + thin event ops (RSVP + attendance) |
| Pilot | One group, one 1-week season, 2–3 events, roughly 20–50 members |
| Stack | React 18 + Vite + TypeScript, Tailwind + shadcn/ui, SWR, Supabase Postgres/Auth/RLS, Cloudflare Pages |
| Auth | Supabase email magic link. No OAuth, guests, or claim flow in the MVP |
| Join | Public join QR encodes `/join/<community-slug>`; the page collects email and sends a magic link |
| Stats | STR, DEX, INT, CHA |
| Mapping | Per event type: primary stat required, secondary optional, secondary share default 30% |
| Economy | Points only. No separate EXP ledger. Level is derived from cumulative positive points |
| Season | Stats and level are season-scoped; a character retires at season close |
| Adventure Mode | Member-level toggle; group default ON for this pilot; stats always compute |
| Titles | Common titles carry fixed bonuses; event-exclusive custom titles are capped and inherit the event stat profile |
| Avatar | Deterministic procedural avatar with two visible stages: Novice and Apprentice |
| Leaderboard | Seasonal points; simple deterministic tiebreakers |
| Realtime | Not in MVP; use SWR revalidation on focus and a short refresh interval |
| Deployment | Cloudflare Pages for the SPA; Supabase for data/auth/RLS |

## 3. Out of scope

- Guest identities, magic-link claiming, OAuth providers, and merge flows.
- Tournaments, brackets, match scoring, and casual game sessions.
- Post-event feedback, announcements, and community feed.
- Waitlists, capacity limits, plus-ones, and reminders.
- Permanent group/event URLs, slug redirects, personal QR codes, and projector mode.
- Realtime standings and live updates.
- Full badge catalog, persistent account titles beyond the MVP set, and new-season creation.
- Final artist-designed avatars; procedural art only.
- Multi-group support and organizer role management beyond a seeded organizer.
- Diminishing returns and per-event-type stat caps (record fields now, enforce later).

## 4. User flows

### Member
1. Scan the public join QR or open `/join/<community-slug>`.
2. Enter email, receive a Supabase magic link, and sign in.
3. Land on the current season leaderboard with their Level 1 character.
4. RSVP to an event as Going or Can't go.
5. After the organizer marks attendance, see points, stat growth, level, title, and avatar stage.
6. Toggle Adventure Mode off to hide stats/level/avatar while still earning points.
7. After season close, view a Character Card (Adventure) or Season Card (Standard).

### Organizer
1. Sign in with a seeded organizer account.
2. Create the season and 2–3 events, choosing an event type for each.
3. Edit event-type stat mappings if needed.
4. After each event, mark attendance and optionally assign one title per attendee.
5. Correct a mistaken award with a reason.
6. Close the season, which freezes standings and writes character snapshots.

## 5. Scoring rules

### 5.1 Points

| Award | Points | Notes |
| --- | ---: | --- |
| Attendance | +10 | Base award for every attended event |
| Volunteer title | +15 | Common title |
| Judge title | +25 | Common title |
| Organizer title | +25 | Common title |
| MVP title | +15 | Common title |
| Custom event title | 0–30 | Organizer sets the value; inherits event stat profile |
| No-show | 0 | MVP records no-show but does not subtract points |

Rules:

- One optional title per member per event.
- Base + title cannot exceed **40 points** per event.
- A custom title bonus is capped at **30 points**.
- Achievements such as “First Step” and “Apprentice” are cosmetic titles with 0 points.

### 5.2 Stat growth

Each award component carries a stat profile:

- **Base attendance** uses the event type's profile.
- **Common role titles** use the role profile: Volunteer CHA/INT, Judge INT/CHA, Organizer INT/CHA.
- **MVP title and custom titles** use the event type's profile.

Formula:

```text
primary_share   = 100 - secondary_share        (100 if no secondary)
stat_delta      = points * 0.25 * (share / 100)
```

- Default secondary share: **30%** (primary 70%).
- Round to 2 decimals and store as `numeric`.
- Example: board game CHA 70 / INT 30, 10 points → CHA +1.75, INT +0.75.
- Example: Bible study INT 70 / CHA 30, 10 points → INT +1.75, CHA +0.75.

### 5.3 Level and stage

- Level is derived from the sum of positive awarded points for the character.
- Use the thresholds from `docs/ADVENTURE_PROGRESSION.md`: L2 10, L3 25, L4 45, L5 70, L6 100, L7 135, L8 175, and so on.
- Penalties and revocations do not reduce accumulated positive points or level.
- MVP stages only:
  - **Novice** — Level 1.
  - **Apprentice** — Level 3 or higher.
- Levels and stages reset with the new season; they are frozen on retirement.

### 5.4 Titles

- Seed common titles: Volunteer, Judge, Organizer, MVP.
- Seed automatic cosmetic titles: First Step (first award), Apprentice (stage reached).
- Organizer may create an event-exclusive title with a 0–30 bonus.
- Event-exclusive titles are scoped to one event and inherit that event's stat profile.
- Titles persist on the profile and appear on the season card.
- Organizers cannot assign a bonus title to themselves; they can attend without a title.
- All title creation, assignment, and revocation records the actor.

## 6. Data model

Single implicit community for the MVP. No `groups` table.

| Table | Key fields |
| --- | --- |
| `profiles` | `id` → auth.users, `display_name`, `role` (`member`/`organizer`), `adventure_mode` boolean, `created_at` |
| `community_settings` | single row: `name`, `slug`, `adventure_mode_default`, `current_season_id` |
| `seasons` | `id`, `label`, `name`, `starts_at`, `ends_at`, `status` (`active`/`completed`), `created_by` |
| `event_types` | `id`, `code`, `name`, `primary_stat`, `secondary_stat` nullable, `secondary_share` int default 30, `is_active` |
| `events` | `id`, `season_id`, `event_type_id`, `title`, `starts_at`, `ends_at`, `status` (`published`/`completed`), `created_by` |
| `event_participants` | `id`, `event_id`, `profile_id`, `rsvp_status` (`going`/`not_going`), `attendance_status` (`registered`/`attended`/`no_show`), `title_id` nullable, unique `(event_id, profile_id)` |
| `titles` | `id`, `code`, `name`, `kind` (`common`/`event`/`auto`), `bonus_points`, `stat_mode` (`role`/`event`/`none`), `event_id` nullable, `is_cosmetic`, `created_by` |
| `profile_titles` | `profile_id`, `title_id`, `season_id`, `event_id` nullable, `awarded_at`, `awarded_by` |
| `characters` | `id`, `profile_id`, `season_id`, `status` (`active`/`retired`), `positive_points`, `level`, `stat_totals` jsonb, `total_stat_points` numeric, `stage`, `avatar_seed`, `points_final`, `rank_final`, `snapshot`, `retired_at`; unique `(profile_id, season_id)`; partial unique active per profile |
| `point_awards` | `id`, `season_id`, `character_id`, `event_id`, `title_id` nullable, `source` (`attendance`/`title`/`auto`), `points`, `stat_delta` jsonb, `stat_profile` jsonb, `conversion_rate`, `dedupe_key` unique, `awarded_by`, `created_at`, `revoked_at`, `revoked_by`, `revoked_reason` |
| `level_thresholds` | `level`, `min_points` |
| `stage_thresholds` | `stage`, `min_level`, `min_stat`, `stat_count` |
| `audit_logs` | `id`, `actor_id`, `action`, `entity_type`, `entity_id`, `metadata`, `created_at` |

Indexes:

- `point_awards(season_id, character_id)` where `revoked_at is null`.
- `characters(season_id, positive_points desc)`.
- `event_participants(event_id, attendance_status)`.
- `events(season_id, starts_at)`.

## 7. Security and integrity

- Enable RLS on every public table.
- Members read public leaderboard/profile data, update only their own display name and Adventure Mode flag.
- Members insert/update only their own RSVP row and only before attendance is recorded.
- Organizers manage seasons, events, event types, attendance, titles, and season close.
- Clients never write directly to `point_awards`, `characters`, `profile_titles`, or `audit_logs`.
- All scoring writes go through `SECURITY DEFINER` RPCs with staff checks.
- Self-award protection: reject bonus title assignment where `profile_id = auth.uid()`.
- Idempotency: `award_attendance` uses `dedupe_key = event:{event_id}:profile:{profile_id}:source:{source}`.
- Revocation is an update with a reason; rows are never deleted.
- Character recomputation is deterministic from active awards.

## 8. RPCs

| RPC | Purpose |
| --- | --- |
| `award_attendance(event_id, profile_id, title_id, idempotency_key)` | Writes base attendance and optional title awards, updates character points/stats/level/stage, auto-awards cosmetic titles |
| `revoke_award(award_id, reason)` | Reverses points and stat deltas, recomputes character, logs audit |
| `close_season(season_id)` | Freezes standings, writes final character snapshots, retires characters, sets season completed |
| `ensure_character(season_id)` | Lazily creates the signed-in member's active character at Level 1 |
| `set_adventure_mode(enabled)` | Updates the member preference only; never touches progression |

## 9. App structure and routes

```text
src/
  app/            router, providers, layouts
  features/
    auth/         magic link, callback, session guard
    join/         public join page and QR target
    leaderboard/  seasonal standings
    profile/      character sheet, season card, Adventure Mode toggle
    events/       list, detail, RSVP
    organizer/    season, event types, events, attendance, titles, close
  components/ui/  shared primitives
  lib/            supabase client, SWR keys, RPC wrappers
  stores/         UI state only
  types/          DB and domain types
```

Routes:

- `/join/:slug` — public join and magic-link request.
- `/leaderboard` — active season standings.
- `/events` and `/events/:id` — schedule and RSVP.
- `/me` — own character sheet and toggle.
- `/profile/:id` — public character or season card.
- `/organizer` — dashboard.
- `/organizer/season`, `/organizer/events`, `/organizer/attendance/:eventId`, `/organizer/mappings`, `/organizer/close`.
- `/login` and `/auth/callback`.

## 10. Implementation tasks

### Phase 0 — Foundation
1. Scaffold Vite + React + TypeScript, Tailwind, shadcn/ui, React Router, SWR, Supabase client.
2. Add env handling: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`; no service-role key in the SPA.
3. Add lint, typecheck, unit test, and CI scripts.
4. Create a Supabase local project and migration structure.

### Phase 1 — Schema and seed
1. Create enums, tables, indexes, RLS policies, helper functions, and `updated_at` triggers.
2. Seed community settings, one organizer, one active season, level/stage thresholds, and common/auto titles.
3. Seed event types:
   - Sports: STR / DEX 30
   - Activity: DEX / STR 30
   - Board game: CHA / INT 30
   - Bible study: INT / CHA 30
   - Volunteer: CHA / INT 30
   - Social: CHA / INT 30
   - Challenge: INT / DEX 30
4. Seed 2–3 pilot events.

### Phase 2 — Auth and join
1. Implement magic-link sign-in and `/auth/callback`.
2. Bootstrap a `profiles` row on first sign-in.
3. Implement `/join/:slug` and the public join QR generation.
4. Add session guards and organizer route guard.

### Phase 3 — Progression engine
1. Implement `ensure_character` and `award_attendance`.
2. Implement stat-profile resolution, weighted stat deltas, caps, level/stage derivation, and auto titles.
3. Implement `revoke_award`, deterministic recomputation, and audit logging.
4. Add unit tests for the formulas and idempotency.

### Phase 4 — Member UI
1. Leaderboard with rank, points, level, and current character.
2. Character sheet: stats, level progress, titles, two-stage procedural avatar.
3. Adventure Mode toggle; hide/show surfaces without affecting calculation.
4. Event list, event detail, and RSVP.
5. Empty, loading, and error states; mobile-first layout.

### Phase 5 — Organizer UI
1. Season setup and publish.
2. Event CRUD and event-type selection.
3. Event-type mapping editor: primary required, secondary optional, 30% default.
4. Attendance roster: mark attended/no-show, assign one optional title, award.
5. Custom event-title creation with 0–30 bonus.
6. Revoke/correct an award with a reason.
7. Close-season preview and confirmation.

### Phase 6 — Season close and cards
1. Implement `close_season` idempotently.
2. Write character snapshots and final ranks.
3. Render Character Card for Adventure Mode and Season Card for Standard Mode.
4. Show season label and retired state.

### Phase 7 — Validation and pilot
1. RLS tests for member and organizer paths.
2. Integration tests for award, duplicate award, revoke, and close.
3. Playwright: join → RSVP → organize attendance → leaderboard/profile update → toggle → close.
4. Seed a demo dataset and run a full dry-run.
5. Deploy to Cloudflare Pages with Supabase staging; verify magic-link email delivery.

## 11. Validation checklist

- [ ] A new member can join from the QR URL and sign in by magic link.
- [ ] RSVP does not award points; only attendance does.
- [ ] Base + title never exceeds 40 points per event.
- [ ] Custom title cannot exceed 30 points and uses the event profile.
- [ ] One title per member per event is enforced.
- [ ] Organizer cannot self-award a bonus title.
- [ ] Duplicate attendance submission does not double-award.
- [ ] Revocation restores points, stats, level, and stage deterministically.
- [ ] Adventure Mode off hides stats/level/avatar; points and leaderboard remain.
- [ ] Turning Adventure Mode back on shows current values immediately.
- [ ] Season close is idempotent and produces cards for both modes.
- [ ] Members cannot read or write another member's private data.
- [ ] All core flows work at 360 px width.

## 12. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Magic-link email deliverability | Test Supabase email early; add custom SMTP (e.g., Resend) before the pilot if needed |
| Public join QR abused | Add an optional join code or allowlist toggle if the pilot is private |
| Title bonuses inflate scores | One title per event, 30-point title cap, 40-point event cap, no self-award |
| Stat rounding drift | Store `numeric(10,2)` and recompute from the ledger |
| One-week pilot too short for progression | Apprentice unlocks at Level 3, reachable within 2–3 events |
| Seasonal reset confuses members | Show season label on profile and card; explain reset in the join/onboarding copy |
| RLS policy gap | Deny by default, test member vs organizer with pgTAP, no client ledger writes |
| Custom titles become inconsistent | Cap values, inherit event profile, audit creation and assignment |

## 13. Assumptions to confirm before build

1. **Community identity:** a name and slug for the join URL (e.g., `community-quest`).
2. **Email:** Supabase Auth default email for the pilot, or a custom SMTP provider from day one.
3. **Organizer:** one seeded organizer account; no role-management UI.
4. **Event types:** the seeded list above; custom event types are deferred, but mappings are editable.
5. **Custom titles:** organizers can create event-exclusive titles; bonus 0–30; one per event.
6. **Self-award:** organizers cannot assign bonus titles to themselves.
7. **No realtime:** leaderboard refreshes on focus and after mutations; no websocket channel.
8. **No badges:** titles cover recognition in the MVP.
9. **No stat caps/diminishing returns:** fields and rules exist in the doc but are not enforced in the MVP.

## 14. Success criteria

| Measure | Target |
| --- | --- |
| Registered members who RSVP to at least one event | 50% or more |
| RSVPs that convert to attendance | 70% or more |
| Members reaching Level 2 within two events | Majority |
| Members reaching Apprentice (Level 3) | At least 50% of active members |
| Members who view their character weekly | 40% or more |
| Members who try both Adventure and Standard Mode | 50% or more |
| Points/stat discrepancies after reconciliation | Zero |
| Members who say progression feels fair | 75% or more |
