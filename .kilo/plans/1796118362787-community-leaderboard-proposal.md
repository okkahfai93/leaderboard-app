# Community Leaderboard — Project Proposal

| Field | Value |
| --- | --- |
| Document type | Project proposal / delivery plan |
| Status | Draft for stakeholder review |
| Version | 1.0 |
| Date | 2026-12-01 |
| Owners | Community Operations + Engineering |

---

## 1. Executive Summary

### 1.1 Overview

The Community Leaderboard is a web application that turns everyday community participation into a visible, rewarding, and social experience. Members earn points for attending activities, competing in tournaments, volunteering, and taking on event roles. Those points feed seasonal leaderboards, profile achievements, and a historical archive that celebrates both long-term contributors and new participants.

The product is intentionally **season-based**. Each season has a clear start and end, its own theme, events, scoring rules, and champion. Seasons create natural onboarding points, prevent the leaderboard from becoming permanently locked by early joiners, and give organizers a repeatable engagement cadence.

### 1.2 Mission

> Make participation visible, reward contribution fairly, and turn competition into stronger community relationships.

### 1.3 What We Are Building

A single web application with two complementary experiences:

- **For members:** a seasonal leaderboard, event feed, tournament standings, personal profile, achievement badges, and historical records.
- **For moderators and organizers:** an operations console to create seasons and events, configure scoring rules, run tournaments, record results, resolve disputes, and close/archive seasons.

### 1.4 Expected Community Impact

| Outcome | How the product drives it |
| --- | --- |
| Active participation | Visible points, standings, and seasonal goals give members a reason to return and participate. |
| Healthy competition | Transparent scoring rules and auditable point awards reduce perceived favoritism and make results explainable. |
| Relationship building | Team tournaments, volunteer roles, event feeds, and profiles help members recognize and connect with each other. |
| Seasonal excitement | Season themes, countdowns, podium races, and final archives create recurring moments of anticipation and celebration. |
| Feedback loop | Activity logs, event outcomes, and participation analytics let organizers see what works and adjust the next season. |
| Operational efficiency | A structured organizer console replaces spreadsheets and ad-hoc messaging with a repeatable season workflow. |

### 1.5 Guiding Principles

1. **Fair by default.** Every point is traceable to a rule, an event, and an actor.
2. **Participation over elitism.** Baseline participation points ensure that showing up matters, not only winning.
3. **Visible contribution.** Volunteering, judging, and organizing are first-class ways to earn recognition.
4. **Seasonal freshness.** Resets are archival, not destructive; history is preserved and celebrated.
5. **Least privilege.** Members can only act on their own data; staff actions are explicit, logged, and auditable.
6. **Mobile-first.** Most community members will check standings and event details on a phone.

### 1.6 Success Metrics

| Category | Metric | Initial target |
| --- | --- | --- |
| Activation | Members who complete a profile after sign-up | ≥ 80% |
| Participation | Registered members who attend at least one event per season | ≥ 50% |
| Engagement | Weekly active members during an active season | ≥ 40% of registered members |
| Retention | Members active in consecutive seasons | ≥ 60% |
| Fairness | Point disputes resolved within the published service window | ≥ 95% |
| Operations | Results published from the organizer console without manual spreadsheet work | 100% |
| Community | Members who report the leaderboard made them feel more connected | ≥ 70% |

Targets are deliberately directional and should be recalibrated after the pilot season.

---

## 2. Tech Stack & Architecture

### 2.1 Stack Summary

| Layer | Choice | Responsibility |
| --- | --- | --- |
| Frontend framework | React 18+ | Component-based UI and routing |
| Build tool | Vite | Fast dev server, optimized production builds |
| Server-state/data fetching | SWR | Caching, revalidation, pagination, optimistic updates |
| Client state | Zustand | UI state, filters, drafts, ephemeral organizer workflows |
| Styling | Tailwind CSS + shadcn/ui (Radix primitives) | Design system, accessible components, responsive theming |
| Routing | React Router | Public, member, and organizer routes with auth guards |
| Backend platform | Supabase | Auth, PostgreSQL, Row-Level Security, Realtime, Storage, Edge Functions |
| Database | PostgreSQL (Supabase) | Relational source of truth, constraints, SQL functions, views |
| Authorization | Supabase RLS + database helper functions | Row- and column-level access control |
| Realtime | Supabase Realtime (Postgres Changes) | Live leaderboard and event updates |
| File storage | Supabase Storage | Avatars and event imagery |
| Hosting | Vercel or Cloudflare Pages | Static SPA hosting, preview deployments, CDN |
| CI/CD | GitHub Actions + Supabase CLI | Lint, typecheck, tests, migrations, deploys |
| Testing | Vitest, React Testing Library, Playwright, pgTAP, k6 | Unit, component, end-to-end, RLS, and load validation |
| Observability | Sentry + Supabase logs + product analytics | Error tracking, query visibility, engagement metrics |

### 2.2 Architecture Diagram

```mermaid
flowchart LR
  U[Members & Organizers] -->|HTTPS| CDN[CDN / Static Host]
  CDN --> SPA[React + Vite SPA]
  SPA -->|Supabase JS client| GW[Supabase API Gateway]

  GW --> AUTH[Supabase Auth]
  GW --> REST[PostgREST]
  GW --> RT[Supabase Realtime]
  GW --> STORAGE[Supabase Storage]

  REST --> PG[(PostgreSQL + RLS)]
  RT --> PG
  STORAGE --> PG

  PG --> SQL[SQL Functions & Triggers<br/>Scoring, Seasons, Audit]
  EDGE[Edge Functions<br/>Integrations & Admin Actions] --> PG
  PG --> CRON[pg_cron<br/>Season transitions & reconciliation]

  EDGE -.-> DISCORD[Discord / Slack]
  EDGE -.-> EMAIL[Email / Push Provider]
```

Source: `docs/diagrams/architecture.md`

### 2.3 Frontend Architecture

#### Application Structure

```text
src/
  app/
    router.tsx            # Route definitions and guards
    providers.tsx         # Supabase, SWR, theme, toasts
  features/
    auth/                 # Sign-in, callback, session guard
    leaderboard/          # Current and archived standings
    events/               # Event list, detail, registration
    tournaments/          # Brackets, standings, results
    profile/              # Member profile, badges, history
    organizer/            # Season, event, scoring, result tools
    feed/                 # Community activity feed
  components/ui/          # shadcn/ui primitives and shared layout
  lib/
    supabase.ts           # Typed Supabase client
    swr.ts                # SWR config, fetchers, keys
    rpc.ts                # Typed RPC wrappers
  stores/                 # Zustand stores
  types/                  # Database and domain types
```

#### Data Fetching with SWR

SWR owns all server-derived state. A small number of canonical, versioned cache keys keeps invalidation predictable:

| Key | Data |
| --- | --- |
| `['session']` | Current auth session |
| `['profile', handle]` | Public profile and stats |
| `['leaderboard', seasonId, filters]` | Ranked standings |
| `['events', seasonId, status]` | Event list |
| `['event', eventId]` | Event detail and participants |
| `['tournament', tournamentId]` | Tournament detail and bracket |
| `['feed', seasonId, cursor]` | Paginated activity feed |
| `['archives']` | Completed seasons |

Guidelines:

- Use `keepPreviousData` for season/filter transitions.
- Deduplicate requests in a short window to avoid request storms.
- On realtime events, call `mutate` for only the affected keys rather than revalidating everything.
- Use optimistic mutation for low-risk member actions (registration, profile edits) with rollback on error.
- Keep pagination cursor-based for the feed; offset pagination is acceptable for small event lists.

#### Client State with Zustand

Zustand handles state that is not owned by the server:

- Leaderboard filter selection and search text.
- Open modals, drawers, and toast queue.
- Multi-step draft state for the scoring-rule builder.
- Organizer-side bulk result entry before submission.
- Theme preference and compact/expanded leaderboard view.

Zustand must not become a second cache of server data. Shared server entities stay in SWR; Zustand holds UI intent and temporary drafts only.

#### UI and Design System

- **Tailwind CSS** for tokens, layout, responsive behavior, and dark mode.
- **shadcn/ui + Radix** for accessible dialogs, menus, tabs, tables, forms, and tooltips.
- CSS variables for season themes (accent color, banner art, podium styling).
- Mobile-first layouts: leaderboard rows must remain legible at 360 px width.
- Skeleton loading states and empty states for every data surface.
- Motion used sparingly for rank changes and podium reveals; respect `prefers-reduced-motion`.
- All interactive components keyboard-navigable and screen-reader labeled.

#### Routing and Guards

- Public: landing page, sign-in, current public leaderboard, public event feed.
- Member: profile, registration, personal history, notifications.
- Staff: organizer console, season management, scoring rules, result entry, moderation, audit log.
- Route guards check the session and the resolved role; the server still enforces authorization through RLS.

### 2.4 Backend Architecture

Supabase provides the backend as a managed PostgreSQL platform:

- **Supabase Auth** handles email magic links and OAuth providers (Discord and Google recommended for community products). Sessions are JWTs.
- **PostgREST** exposes tables and views to the client, filtered by RLS.
- **SQL functions** encapsulate privileged operations: awarding points, closing seasons, revoking awards, and computing standings.
- **Triggers** maintain profile creation, audit entries, updated timestamps, and derived counters.
- **Supabase Realtime** broadcasts row changes to subscribed clients.
- **Supabase Storage** holds avatars and event images with per-bucket policies.
- **Edge Functions** handle operations that need the service role or third-party secrets: role administration, Discord/Slack webhooks, scheduled exports, and integration callbacks.
- **pg_cron** runs scheduled jobs such as season activation, season closure, badge evaluation, and ledger reconciliation.

#### Security Boundary

The browser only ever receives the Supabase anon key. The service-role key stays in Edge Functions or CI secrets. Every table in the `public` schema has RLS enabled. Clients never insert directly into the points ledger or activity log; those writes happen through validated `SECURITY DEFINER` functions.

### 2.5 Key Data Flow: Awarding Points

```mermaid
sequenceDiagram
  autonumber
  participant O as Organizer
  participant SPA as React SPA
  participant RPC as award_points()
  participant DB as PostgreSQL
  participant RT as Realtime
  participant M as Member SPA

  O->>SPA: Submit event results / placements
  SPA->>RPC: award_points(event, member, rule)
  RPC->>RPC: Verify staff role and active season
  RPC->>DB: Validate rule and idempotency key
  DB->>DB: Insert point_awards row
  DB->>DB: Upsert season_standings
  DB->>DB: Insert activity_logs entry
  DB-->>RT: Row change on season_standings
  RT-->>M: Realtime event
  M->>M: SWR mutate leaderboard key
```

Source: `docs/diagrams/awarding-points.md`

The ledger (`point_awards`) is the source of truth. `season_standings` is a derived read model optimized for fast leaderboard queries. A reconciliation job can rebuild standings from the ledger at any time.

### 2.6 Environments and Deployment

| Environment | Purpose | Data |
| --- | --- | --- |
| Local | Development with Supabase CLI | Seeded synthetic data |
| Staging | Integration, RLS tests, organizer rehearsal | Anonymized or synthetic data |
| Production | Live community | Real member data |

- Frontend preview deployments per pull request.
- Supabase migrations are versioned in the repository and applied through CI.
- Separate Supabase projects for staging and production.
- Secrets stored in GitHub Environments and Supabase secrets; never committed.
- Backups enabled on production; restore procedure tested before launch.

### 2.7 Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| Performance | Leaderboard p95 response under 500 ms for 10,000 season participants; realtime propagation under 2 seconds. |
| Scale | Support 10,000 registered members, 100 concurrent users, and 500,000 point awards per season. |
| Availability | 99.9% target for the frontend and managed Supabase services. |
| Security | RLS on every public table, least-privilege grants, no service-role key in the browser, audited staff actions. |
| Accessibility | WCAG 2.1 AA for core flows: sign-in, leaderboard, event registration, profile, organizer forms. |
| Privacy | Minimal PII, profile visibility controls, data export and deletion process. |
| Reliability | Idempotent scoring writes, retriable jobs, ledger-to-standings reconciliation. |
| Maintainability | Typed database schema, migration history, automated tests for RLS and scoring. |

---

## 3. Core Features & User Roles

### 3.1 Role-Based Access Control

Four roles are proposed. The proposal refers to **General Members** and **Moderators/Organizers**; an `admin` role is included for platform ownership and role management.

| Capability | Member | Moderator | Organizer | Admin |
| --- | --- | --- | --- | --- |
| View public leaderboards, events, profiles | Yes | Yes | Yes | Yes |
| Register for events and tournaments | Yes | Yes | Yes | Yes |
| Edit own profile and preferences | Yes | Yes | Yes | Yes |
| Submit a point dispute | Yes | Yes | Yes | Yes |
| Hide/remove inappropriate content | No | Yes | Yes | Yes |
| View moderation and audit history | No | Yes | Yes | Yes |
| Create/edit seasons | No | No | Yes | Yes |
| Create/edit events and tournaments | No | No | Yes | Yes |
| Configure scoring rules | No | No | Yes | Yes |
| Record results and award points | No | No | Yes | Yes |
| Revoke a point award | No | No | Yes | Yes |
| Close or archive a season | No | No | Yes | Yes |
| Manage user roles | No | No | No | Yes |
| Configure integrations and system settings | No | No | No | Yes |

**Separation of duties.** Moderators focus on community safety and disputes. Organizers focus on competition operations. The same person may hold both roles, but the permissions remain distinct so a moderation action does not implicitly grant scoring authority.

**Role storage.** The canonical role lives in `profiles.role` and is resolved by a `SECURITY DEFINER` helper (`private.current_role()` / `private.is_staff()`). This keeps role administration inside the database and avoids requiring the service-role key for routine role changes. If scale later makes per-request lookups expensive, roles can be mirrored into JWT `app_metadata` claims without changing the permission model.

**Escalation protection.** Authenticated users receive column-level `UPDATE` grants only on safe profile fields. A trigger rejects changes to `role` or `is_active` unless the caller is staff. Organizers cannot promote themselves to admin.

### 3.2 Organizer Tools

#### Season Management

- Create a season with name, slug, description, theme, start/end timestamps, and timezone.
- Only one season may be `active` at a time, enforced by a partial unique index.
- Draft seasons can be prepared in advance with events and rules.
- Activate a season manually or via scheduled job.
- Close a season: freeze awards, compute final standings, persist an immutable archive, and optionally create the next draft season.
- Reopen a completed season only through an explicit admin action that is fully audited.

#### Event Management

- Create events with title, description, type, location or online link, capacity, visibility, and schedule.
- Event types: activity, volunteer, tournament, social, challenge.
- Publish to the community feed; support draft and cancelled states.
- Manage registrations, check-in, attendance, and participant roles (competitor, volunteer, judge, organizer).
- Record outcomes: completion, no-show, placement, team, and notes.
- Bulk import participants from CSV for organizer convenience.

#### Custom Scoring Rules

The scoring rule builder is the heart of the organizer experience. Rules are configured per season and optionally scoped to an event type or a specific event.

Supported rule categories:

| Category | Example |
| --- | --- |
| Participation | 10 points for completing any event. |
| Placement | 50 / 30 / 20 points for 1st / 2nd / 3rd in a tournament. |
| Role bonus | 15 points for volunteering; 25 points for judging or organizing. |
| Streak / bonus | 20 points for attending three events in a season. |
| Penalty | −5 points for a no-show without notice. |
| Manual adjustment | Staff-awarded correction with a required reason. |

Each rule includes:

- Name and description.
- Scope: season-wide, event type, or specific event/tournament.
- Category and point value.
- Conditions expressed as structured configuration (placement threshold, participant role, status, event type).
- Priority and active window.
- Optional per-season cap.
- Idempotency behavior: a member can receive a given rule's points once per event unless the rule explicitly allows repetition.

The UI presents a form-based builder for common rules and an advanced JSON editor for complex conditions. A rule preview shows the computed award for a sample participant before saving.

#### Tournament Management

- Create tournaments as a specialized event with format, registration window, participant cap, and bracket configuration.
- Supported formats: single elimination, double elimination, round robin, Swiss, and points-based.
- Bracket generation and seeding are handled by the backend or a dedicated helper module; manual seeding is always available.
- Record match results and placements. Placement data drives placement-based scoring rules.
- Publish standings and final podium to the tournament page and community feed.

#### Result Entry and Point Awarding

- Enter results per event or in bulk.
- The UI shows a preview of points to be awarded before submission.
- Submission calls a validated RPC that writes the ledger, updates standings, and records an audit entry.
- Duplicate submissions are prevented by an idempotency key.
- Staff can revoke an award with a required reason; revocation writes a compensating audit entry, never deletes history.

#### Season Reset and Archive

- Closing a season snapshots final standings into `season_final_standings`.
- The season status becomes `completed`, then `archived` after review.
- New seasons start with an empty standings read model; the ledger remains intact.
- Members can browse prior seasons, champions, their own past ranks, and earned badges.
- Awards cannot be added to a completed season unless an admin reopens it.

### 3.3 Member Experience

#### Seasonal Leaderboard

- Current season ranking with total points and key tiebreakers.
- Podium view for the top three, plus a searchable and paginated full table.
- Personal rank card pinned for quick reference.
- Filter by category (overall, volunteering, tournaments) if organizers enable category leaderboards.
- Clear explanation of how points are earned, linked to the active scoring rules.
- Live updates when results are posted.
- Countdown to season end and a season theme banner.

#### Historical Archives

- List of completed seasons with champion, dates, and participation totals.
- Season detail page with final standings and notable achievements.
- Personal history: rank, points, events attended, and badges per season.
- Shareable season recap card for community announcements.

#### Profile Pages

- Display name, username, avatar, bio, and timezone.
- Current season rank, total points, events completed, podiums, and volunteer count.
- Achievement badges grouped by season and category.
- Recent activity and event history.
- Privacy controls: public profile, members-only profile, or private stats.
- Organizer and moderator badges are visible but not editable by the member.

#### Achievement Badges

- Awarded automatically when criteria are met, or manually by staff for special recognition.
- Examples: first event, 10 events, first podium, season champion, volunteer of the season, tournament winner, streak milestones.
- Criteria are data-driven and evaluated after point awards or season close.
- Badges appear on profiles, in the feed, and in season recaps.

#### Event Feed and Notifications

- Chronological feed of upcoming events, published results, new tournaments, badge unlocks, and season announcements.
- Filter by event type and season.
- In-app notification center for registration confirmations, schedule changes, results, badge unlocks, and dispute outcomes.
- Optional email or Discord/Slack delivery in later phases.
- Organizers can publish announcements to the feed.

#### Disputes and Feedback

- Members can dispute a missing or incorrect award from their event history.
- Disputes create a moderation queue item with the relevant event, rule, and award context.
- Staff resolve with an award correction, revocation, or explanation; the member is notified.
- All dispute actions are recorded in the audit log.

### 3.4 Fair Play and Anti-Gaming

- Every award is tied to a rule and an event; free-form points require a reason and are visibly marked as manual.
- Idempotency keys prevent double-awarding from repeated submissions or retries.
- Per-season caps can limit farming of repetitive bonuses.
- Organizers cannot award points to themselves through the standard UI; self-awards require an admin and are flagged in the audit log.
- No-shows and cancellations can trigger penalties only if the rule was published before the event.
- Public scoring documentation and an audit trail make favoritism easier to detect.
- Rate limits and RLS prevent members from writing directly to scoring tables.

---

## 4. Data Schema Proposal

### 4.1 Entity Relationship Overview

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  PROFILES ||--o{ SEASONS : creates
  SEASONS ||--o{ EVENTS : contains
  SEASONS ||--o{ SCORING_RULES : defines
  SEASONS ||--o{ POINT_AWARDS : scopes
  SEASONS ||--o{ SEASON_STANDINGS : ranks
  SEASONS ||--o{ SEASON_FINAL_STANDINGS : archives
  EVENTS ||--o| TOURNAMENTS : specializes
  EVENTS ||--o{ EVENT_PARTICIPANTS : registers
  PROFILES ||--o{ EVENT_PARTICIPANTS : joins
  EVENTS ||--o{ POINT_AWARDS : generates
  TOURNAMENTS ||--o{ POINT_AWARDS : generates
  SCORING_RULES ||--o{ POINT_AWARDS : justifies
  PROFILES ||--o{ POINT_AWARDS : earns
  PROFILES ||--o{ ACTIVITY_LOGS : acts
  PROFILES ||--o{ MEMBER_ACHIEVEMENTS : earns
  ACHIEVEMENTS ||--o{ MEMBER_ACHIEVEMENTS : awarded
  PROFILES ||--o{ SEASON_STANDINGS : holds
```

Source: `docs/diagrams/entity-relationship.md`

### 4.2 Core Tables

#### `auth.users` (Supabase-managed)

Supabase Auth owns identity records. The application does not duplicate credentials or email addresses in a custom users table.

| Column | Notes |
| --- | --- |
| `id` | UUID primary key, referenced by `profiles.id` |
| `email` | Managed by Supabase Auth |
| `raw_user_meta_data` | Sign-up metadata used to seed the profile |
| `created_at` | Managed by Supabase Auth |

A `public.users` compatibility view may be added for read-only joins, but the canonical identity table is `auth.users`.

#### `public.profiles`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, FK → `auth.users(id)` on delete cascade |
| `username` | `citext` | Unique, URL-safe, immutable after onboarding unless admin changes it |
| `display_name` | `text` | Public name |
| `avatar_url` | `text` | Supabase Storage URL |
| `bio` | `text` | Max 280 characters |
| `role` | `app_role` | `member`, `moderator`, `organizer`, `admin`; default `member` |
| `timezone` | `text` | IANA timezone, default `UTC` |
| `notification_prefs` | `jsonb` | Per-channel preferences |
| `profile_visibility` | `text` | `public`, `members`, `private` |
| `is_active` | `boolean` | Soft-disable without deleting history |
| `created_at` / `updated_at` | `timestamptz` | Audit timestamps |

Profile creation is handled by an `AFTER INSERT` trigger on `auth.users`.

#### `public.seasons`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `name` | `text` | Display name |
| `slug` | `citext` | Unique URL slug |
| `description` | `text` | Season narrative |
| `theme` | `jsonb` | Accent color, banner, copy |
| `starts_at` / `ends_at` | `timestamptz` | Season window |
| `timezone` | `text` | Timezone used for display and boundaries |
| `status` | `season_status` | `draft`, `active`, `completed`, `archived` |
| `created_by` | `uuid` | FK → `profiles.id` |
| `created_at` / `updated_at` | `timestamptz` | Audit timestamps |

Constraints:

- `ends_at > starts_at`.
- Partial unique index ensures at most one `active` season.
- Season boundaries are stored in UTC and interpreted with the season timezone for display.

#### `public.events`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `season_id` | `uuid` | FK → `seasons.id`, not null |
| `title` | `text` | Event name |
| `slug` | `citext` | Unique within a season |
| `description` | `text` | Public details |
| `type` | `event_type` | `activity`, `volunteer`, `tournament`, `social`, `challenge` |
| `status` | `event_status` | `draft`, `published`, `registration`, `live`, `completed`, `cancelled` |
| `starts_at` / `ends_at` | `timestamptz` | Schedule |
| `location` | `text` | Physical or online location |
| `capacity` | `integer` | Nullable; enforced at registration |
| `image_url` | `text` | Storage URL |
| `created_by` | `uuid` | FK → `profiles.id` |
| `created_at` / `updated_at` | `timestamptz` | Audit timestamps |

#### `public.tournaments`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `event_id` | `uuid` | FK → `events.id`, unique, not null |
| `season_id` | `uuid` | Denormalized FK for query convenience; must match event season |
| `format` | `tournament_format` | `single_elim`, `double_elim`, `round_robin`, `swiss`, `points` |
| `registration_opens_at` / `registration_closes_at` | `timestamptz` | Registration window |
| `max_participants` | `integer` | Nullable |
| `seeding` | `jsonb` | Seeds, bracket configuration, manual overrides |
| `status` | `tournament_status` | `draft`, `registration`, `active`, `completed`, `cancelled` |
| `champion_profile_id` | `uuid` | FK → `profiles.id`, nullable until complete |
| `created_at` / `updated_at` | `timestamptz` | Audit timestamps |

A tournament is a specialized event. A trigger enforces that `events.type = 'tournament'` when a tournament row is created and that the event and tournament seasons match.

#### `public.scoring_rules`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `season_id` | `uuid` | FK → `seasons.id` |
| `event_id` | `uuid` | Nullable FK → `events.id`; null means season-wide |
| `name` | `text` | Organizer-facing rule name |
| `code` | `citext` | Stable identifier used by the scoring engine |
| `category` | `rule_category` | `participation`, `placement`, `role`, `bonus`, `penalty` |
| `points` | `integer` | Base point value; may be negative for penalties |
| `config` | `jsonb` | Structured conditions and caps |
| `priority` | `integer` | Evaluation order; higher priority wins conflicts |
| `is_active` | `boolean` | Toggle without deleting history |
| `effective_from` / `effective_to` | `timestamptz` | Optional rule window |
| `created_by` | `uuid` | FK → `profiles.id` |
| `created_at` / `updated_at` | `timestamptz` | Audit timestamps |

Example `config` payloads:

```json
{
  "applies_to": { "event_type": ["activity", "social"] },
  "conditions": { "participant_status": ["completed"] },
  "points": 10,
  "per": "event",
  "max_per_season": 20
}
```

```json
{
  "applies_to": { "event_type": ["tournament"] },
  "conditions": { "placement_lte": 3 },
  "placement_points": { "1": 50, "2": 30, "3": 20 },
  "per": "tournament"
}
```

```json
{
  "applies_to": { "participant_role": ["volunteer", "judge", "organizer"] },
  "conditions": { "participant_status": ["completed"] },
  "points": 15,
  "per": "event"
}
```

#### `public.event_participants`

Join table between members and events, including tournament participants.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `event_id` | `uuid` | FK → `events.id` |
| `profile_id` | `uuid` | FK → `profiles.id` |
| `role_in_event` | `participant_role` | `competitor`, `volunteer`, `judge`, `organizer`, `spectator` |
| `status` | `participant_status` | `registered`, `checked_in`, `completed`, `no_show`, `cancelled` |
| `placement` | `integer` | Nullable; 1-based final placement |
| `team_name` | `text` | Nullable |
| `seed` | `integer` | Nullable tournament seed |
| `notes` | `text` | Staff-only notes, excluded from public views |
| `registered_at` / `checked_in_at` | `timestamptz` | Timestamps |
| `metadata` | `jsonb` | Format-specific extras |

Constraints:

- Unique `(event_id, profile_id)`.
- `placement >= 1` when present.
- Capacity enforced by a registration function or trigger.

#### `public.point_awards` (immutable ledger)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `season_id` | `uuid` | FK → `seasons.id` |
| `profile_id` | `uuid` | FK → `profiles.id` |
| `event_id` | `uuid` | Nullable FK → `events.id` |
| `tournament_id` | `uuid` | Nullable FK → `tournaments.id` |
| `rule_id` | `uuid` | Nullable FK → `scoring_rules.id` |
| `points` | `integer` | Non-zero; negative for penalties |
| `reason` | `text` | Human-readable explanation |
| `dedupe_key` | `text` | Unique idempotency key |
| `awarded_by` | `uuid` | FK → `profiles.id`; null for system awards |
| `created_at` | `timestamptz` | Immutable award time |
| `revoked_at` | `timestamptz` | Null unless revoked |
| `revoked_by` | `uuid` | FK → `profiles.id` |
| `revoked_reason` | `text` | Required on revocation |

Constraints:

- `unique (dedupe_key)`.
- `points <> 0`.
- Revocation is an update that sets revocation fields; rows are never deleted.
- A check or trigger ensures `season_id` matches the event/tournament season.

#### `public.season_standings` (derived read model)

| Column | Type | Notes |
| --- | --- | --- |
| `season_id` | `uuid` | FK → `seasons.id` |
| `profile_id` | `uuid` | FK → `profiles.id` |
| `total_points` | `integer` | Sum of active awards |
| `events_completed` | `integer` | Completed participation count |
| `podiums` | `integer` | Top-three finishes |
| `last_award_at` | `timestamptz` | Tiebreaker support |
| `updated_at` | `timestamptz` | Refresh timestamp |

Primary key `(season_id, profile_id)`. Updated transactionally by the award and revocation functions. Rank is computed at read time using a deterministic window function, or materialized into a cached `rank` column refreshed after award batches.

Tiebreakers, in order: total points, podiums, events completed, earliest `last_award_at`, username.

#### `public.season_final_standings`

Immutable archive of final results per season.

| Column | Type | Notes |
| --- | --- | --- |
| `season_id` | `uuid` | FK → `seasons.id` |
| `profile_id` | `uuid` | FK → `profiles.id` |
| `final_rank` | `integer` | Final position |
| `final_points` | `integer` | Final total |
| `events_completed` | `integer` | Season total |
| `podiums` | `integer` | Season total |
| `snapshot` | `jsonb` | Optional denormalized display data |
| `archived_at` | `timestamptz` | Archive timestamp |

Primary key `(season_id, profile_id)`. Written only by the season-close function.

#### `public.achievements` and `public.member_achievements`

`achievements`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `code` | `citext` | Unique stable code |
| `name` | `text` | Display name |
| `description` | `text` | Criteria description |
| `icon` | `text` | Icon key or storage URL |
| `category` | `text` | `participation`, `tournament`, `volunteer`, `seasonal`, `special` |
| `criteria` | `jsonb` | Data-driven unlock conditions |
| `is_active` | `boolean` | Toggle availability |

`member_achievements`

| Column | Type | Notes |
| --- | --- | --- |
| `profile_id` | `uuid` | FK → `profiles.id` |
| `achievement_id` | `uuid` | FK → `achievements.id` |
| `season_id` | `uuid` | Nullable FK → `seasons.id` for seasonal badges |
| `awarded_at` | `timestamptz` | Unlock time |
| `awarded_by` | `uuid` | Nullable; null for automatic awards |
| `context` | `jsonb` | Supporting evidence |

Unique `(profile_id, achievement_id, season_id)` to prevent duplicate unlocks.

#### `public.activity_logs`

Audit trail for all meaningful actions.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` | PK, generated identity |
| `actor_id` | `uuid` | FK → `profiles.id`; nullable for system jobs |
| `action` | `text` | e.g. `season.created`, `award.granted`, `award.revoked`, `role.changed` |
| `entity_type` | `text` | e.g. `season`, `event`, `award`, `profile` |
| `entity_id` | `uuid` | Affected record |
| `target_profile_id` | `uuid` | Nullable; subject of the action |
| `metadata` | `jsonb` | Before/after values and context |
| `created_at` | `timestamptz` | Event time |

This table is append-only from the client's perspective. Inserts happen through `SECURITY DEFINER` functions or triggers.

### 4.3 Relationships and Integrity Rules

- `profiles` is 1:1 with `auth.users`.
- `seasons` 1:N `events`; events never move between seasons after publication.
- `events` 1:0..1 `tournaments`; a tournament always has a parent event.
- `scoring_rules` belong to a season and may optionally target an event.
- `event_participants` is many-to-many between profiles and events with participation metadata.
- `point_awards` references the season, member, optional event/tournament, and rule.
- `season_standings` is keyed by season and profile; it is derived from the ledger.
- `season_final_standings` is written once at season close and never updated by normal operations.
- `member_achievements` links profiles and achievements, optionally scoped to a season.
- `activity_logs` references actors and entities loosely to remain append-only even if an entity is archived.

Deletion policy:

- Profiles use soft deletion (`is_active = false`) to preserve leaderboard history.
- Seasons, events, and awards are never hard-deleted after publication.
- Draft records may be deleted only by their creator or an admin.
- Cascading deletes are limited to identity removal and draft cleanup; historical competition data is retained.

### 4.4 Row-Level Security Guidelines

**Baseline rules**

1. Enable RLS on every table in `public`.
2. Deny by default; add explicit policies per operation and role.
3. Use `TO authenticated` for member policies and avoid `TO public` unless a surface is intentionally anonymous.
4. Keep privileged helpers in a `private` schema that is not exposed through PostgREST.
5. Never allow client inserts into `point_awards`, `season_standings`, `season_final_standings`, or `activity_logs`.
6. Grant column-level `UPDATE` privileges on profiles; do not grant table-wide updates.
7. Test every policy with pgTAP using impersonated JWT claims before deployment.

**Helper functions**

```sql
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.current_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role from public.profiles p where p.id = auth.uid()),
    'member'::public.app_role
  );
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_role() in ('moderator', 'organizer', 'admin');
$$;

create or replace function private.is_organizer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_role() in ('organizer', 'admin');
$$;
```

The functions are `SECURITY DEFINER` and owned by the migration role, which bypasses RLS, preventing recursive policy evaluation on `profiles`. Keep `search_path = ''` and schema-qualify all objects.

**Representative policies**

```sql
-- Profiles: authenticated members can read public profiles; users update safe columns only.
alter table public.profiles enable row level security;

create policy profiles_read
  on public.profiles for select
  to authenticated
  using (
    profile_visibility = 'public'
    or id = auth.uid()
    or private.is_staff()
  );

create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke update on public.profiles from authenticated;
grant update (display_name, avatar_url, bio, timezone, notification_prefs, profile_visibility)
  on public.profiles to authenticated;

-- Seasons: everyone reads active/completed seasons; organizers manage drafts.
create policy seasons_read
  on public.seasons for select
  to authenticated
  using (status <> 'draft' or private.is_staff());

create policy seasons_manage
  on public.seasons for all
  to authenticated
  using (private.is_organizer())
  with check (private.is_organizer());

-- Events: published events are readable; drafts are staff-only; organizers write.
create policy events_read
  on public.events for select
  to authenticated
  using (status <> 'draft' or private.is_staff());

create policy events_manage
  on public.events for all
  to authenticated
  using (private.is_organizer())
  with check (private.is_organizer());

-- Participants: members see participants in published events; members manage their own registration.
create policy participants_read
  on public.event_participants for select
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = event_id and (e.status <> 'draft' or private.is_staff())
    )
  );

create policy participants_self_write
  on public.event_participants for insert
  to authenticated
  with check (
    profile_id = auth.uid()
    and exists (
      select 1 from public.events e
      where e.id = event_id and e.status in ('published', 'registration')
    )
  );

create policy participants_self_update
  on public.event_participants for update
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy participants_staff_manage
  on public.event_participants for all
  to authenticated
  using (private.is_staff())
  with check (private.is_staff());

-- Points ledger: readable for transparency; writes only through RPCs.
alter table public.point_awards enable row level security;

create policy awards_read
  on public.point_awards for select
  to authenticated
  using (true);

-- No INSERT/UPDATE/DELETE policies for authenticated or anon.
-- award_points() and revoke_points() run as SECURITY DEFINER and enforce staff checks.

-- Activity log: staff read all; members read their own actions.
create policy activity_read
  on public.activity_logs for select
  to authenticated
  using (actor_id = auth.uid() or target_profile_id = auth.uid() or private.is_staff());

-- Achievements: read-only catalog for members; staff manage.
create policy achievements_read
  on public.achievements for select
  to authenticated
  using (is_active or private.is_staff());

create policy achievements_manage
  on public.achievements for all
  to authenticated
  using (private.is_organizer())
  with check (private.is_organizer());
```

**Realtime and RLS**

Realtime Postgres Changes respects RLS for subscribed rows. Add only the tables needed for live updates to the publication, and prefer subscribing to `season_standings` rather than the full ledger:

```sql
alter publication supabase_realtime add table public.season_standings;
```

**Storage policies**

- `avatars` bucket: public read; authenticated users write only to a path prefixed with their user ID.
- `event-images` bucket: public read; organizers write.
- Enforce file size and MIME-type limits at the bucket level.

### 4.5 Indexing and Performance

Recommended indexes:

```sql
create unique index one_active_season
  on public.seasons (status) where status = 'active';

create index events_by_season_start
  on public.events (season_id, starts_at desc);

create index participants_by_event
  on public.event_participants (event_id, status);

create index participants_by_profile
  on public.event_participants (profile_id, registered_at desc);

create index awards_by_season_profile
  on public.point_awards (season_id, profile_id)
  where revoked_at is null;

create index awards_by_event
  on public.point_awards (event_id)
  where revoked_at is null;

create index standings_by_season_points
  on public.season_standings (season_id, total_points desc, podiums desc);

create index activity_logs_by_created
  on public.activity_logs (created_at desc);

create index activity_logs_by_entity
  on public.activity_logs (entity_type, entity_id);
```

Query strategy:

- Leaderboard reads hit `season_standings`, not the ledger.
- Rank is computed with `rank() over (order by total_points desc, podiums desc, events_completed desc, last_award_at asc, username asc)`.
- Rebuild `season_standings` from `point_awards` through a reconciliation function after incidents or schema migrations.
- Paginate leaderboards and feeds; never return an unbounded list.

### 4.6 Scoring and Season Functions

**`award_points`**

- Callable only by authenticated staff.
- Validates the season is active, the event belongs to the season, the rule is active, and the participant is eligible.
- Computes points from the rule configuration, with an optional staff override that requires a reason.
- Inserts into `point_awards` using a deterministic `dedupe_key` such as `event:{event_id}:profile:{profile_id}:rule:{rule_id}`.
- Upserts `season_standings`.
- Appends an `activity_logs` entry.
- Returns the created award or a no-op result for a duplicate.

**`revoke_points`**

- Staff-only.
- Sets `revoked_at`, `revoked_by`, and `revoked_reason`.
- Decrements the standing counters transactionally.
- Appends an audit entry.
- Does not delete the award.

**`close_season`**

- Staff-only and idempotent.
- Verifies the season is active.
- Recomputes final standings from the ledger.
- Writes `season_final_standings`.
- Sets the season to `completed`.
- Optionally creates the next draft season.
- Appends an audit entry.
- Subsequent award calls against the completed season are rejected.

**`reconcile_standings`**

- Internal job callable by service role or `pg_cron`.
- Recomputes `season_standings` from `point_awards` for a season.
- Logs discrepancies for investigation.

### 4.7 Realtime Strategy

- Subscribe to `season_standings` changes filtered by the active season.
- Debounce client-side revalidation (for example, 300–500 ms) so a bulk result submission produces one refresh.
- Update the current leaderboard and the member's personal rank card from the same event.
- Fall back to periodic SWR revalidation if the realtime connection drops.
- Do not subscribe every client to the raw `point_awards` table; the standings read model is smaller and row-level changes are easier to scope.
- For large result batches, consider broadcasting a single "results published" signal and revalidating once, instead of streaming every award row.

---

## 5. Implementation Roadmap

Phases are sequenced by dependency and gated by exit criteria. Calendar durations are intentionally omitted here and should be set with the delivery team after the pilot scope is confirmed.

### 5.1 Phase Plan

| Phase | Scope | Key milestones | Exit criteria |
| --- | --- | --- | --- |
| **0. Foundation** | Repository scaffold, Supabase staging project, CI, design tokens, schema v1, RLS model, auth flow. | App shell deploys; migrations run in staging; sign-in and profile creation work; RLS helpers tested. | A new member can sign in, get a profile, and read a seeded leaderboard; no table is accessible without a policy. |
| **1. MVP** | Seasons, events, registrations, manual point awarding, current leaderboard, basic member profiles, organizer event CRUD. | Organizer creates a season and event; member registers; staff awards points; leaderboard updates. | End-to-end pilot season can run with manual operations; audit entries exist for every award. |
| **2. Scoring & Tournaments** | Rule builder, automated scoring RPC, tournament formats and placements, bulk results, revocations, live standings. | Configurable participation, placement, role, and penalty rules; tournament results drive awards. | Organizers can run a full tournament and publish results without spreadsheets; duplicate submissions are rejected. |
| **3. Engagement** | Historical archives, achievement badges, activity feed, notifications, profile stats, season recaps. | Completed season archived; badges unlock; members browse history and share recaps. | Members can review past seasons and their achievements; feed and notifications work on mobile. |
| **4. Hardening & Launch** | RLS audit, load testing, accessibility pass, moderation and dispute flows, analytics, onboarding, production cutover. | Security review complete; performance targets met; pilot feedback resolved. | Production launch checklist signed off; rollback and restore procedures verified. |
| **5. Post-Launch** | Discord/Slack integrations, automated reminders, team competition, public API, PWA improvements, advanced analytics. | Integration beta; automation jobs live; roadmap reprioritized from usage data. | Integrations run reliably; engagement metrics reviewed and next season planned. |

### 5.2 Dependency Map

```mermaid
flowchart LR
  P0[Phase 0<br/>Foundation] --> P1[Phase 1<br/>MVP]
  P1 --> P2[Phase 2<br/>Scoring & Tournaments]
  P2 --> P3[Phase 3<br/>Engagement]
  P3 --> P4[Phase 4<br/>Hardening & Launch]
  P4 --> P5[Phase 5<br/>Post-Launch]

  P1 -.-> D1[Staging pilot season]
  P2 -.-> D2[Rule and tournament validation]
  P3 -.-> D3[Member feedback loop]
```

Source: `docs/diagrams/dependency-map.md`

### 5.3 MVP Scope Boundary

In scope for MVP:

- Supabase Auth with one provider plus magic links.
- Profile creation and editing.
- One active season at a time.
- Event creation, publishing, and registration.
- Manual point awarding with audit trail.
- Current-season leaderboard with realtime refresh.
- Basic organizer and member roles.

Out of scope for MVP (deferred):

- Automated bracket generation for every tournament format.
- Category leaderboards.
- Achievements and badges.
- Historical archives and recaps.
- Discord/Slack integrations.
- Email digests and push notifications.
- Team-based competition.

### 5.4 Future Enhancements

- **Discord integration:** slash commands for standings and personal rank, role sync for season champions, event announcements, and result notifications.
- **Slack integration:** channel notifications for results, season milestones, and organizer approvals.
- **Automated reminders:** registration deadlines, event start times, and season-end countdowns.
- **Team competitions:** teams, team standings, and team-based scoring rules.
- **Advanced formats:** Swiss pairings, custom bracket seeding, and multi-stage tournaments.
- **Public API and embeds:** read-only API and embeddable leaderboard widgets for community sites.
- **Prediction and fantasy features:** low-stakes engagement mechanics for spectators.
- **Rich recognition:** animated badge reveals, season recap videos, and printable certificates.
- **Analytics dashboard:** participation funnels, retention cohorts, and event performance for organizers.
- **Mobile PWA:** installable experience with offline event details.

### 5.5 Validation Plan

| Layer | Validation |
| --- | --- |
| Unit | Scoring calculations, tiebreakers, rule conditions, season boundary logic. |
| Component | Leaderboard rows, rule builder, result entry forms, profile badges. |
| Integration | Supabase RPCs, triggers, realtime subscription behavior, storage policies. |
| RLS | pgTAP tests impersonating member, moderator, organizer, and admin; positive and negative cases for every table. |
| End-to-end | Playwright flows: sign-in, register for event, organizer awards points, member sees updated rank, season close and archive. |
| Load | k6 scenarios for leaderboard reads, registration spikes, and result-submission bursts. |
| Security | Manual review of policies, function grants, service-role usage, and storage rules. |
| Accessibility | Automated axe checks plus manual keyboard and screen-reader passes on core flows. |
| Launch rehearsal | Full pilot season on staging with real organizer workflows and exported results. |

### 5.6 Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| RLS policy gap exposes member or staff data | High | Deny-by-default policies, pgTAP coverage, staging RLS audit, and a security review gate before launch. |
| Scoring disputes undermine trust | High | Immutable ledger, published rules, award reasons, revocation audit trail, and a member dispute flow. |
| Season boundary bugs | Medium | Store UTC timestamps, display in season timezone, make close/activate jobs idempotent, and test boundary cases. |
| Realtime load from bulk awards | Medium | Write to the standings read model, debounce client revalidation, and broadcast one results-published signal for batches. |
| Role escalation | High | Column-level grants, trigger guards, staff-only role administration, and negative RLS tests. |
| Low member adoption | Medium | Onboarding checklist, visible personal rank, organizer announcements, and a pilot feedback loop. |
| Scope creep during MVP | Medium | Enforce the MVP boundary, defer integrations and advanced formats, and review scope at each phase gate. |
| Data loss or accidental deletion | High | Soft deletes for profiles, no hard deletes for published competition data, backups, and tested restore procedure. |
| Organizer workload | Medium | Bulk result entry, rule templates, CSV import, and clear season checklists. |

### 5.7 Assumptions

- The community is invitation-friendly but may include public spectators; the initial implementation can default to authenticated-only access.
- Points are the primary competitive metric; skill ratings or matchmaking are out of scope.
- A season contains multiple events, and tournaments are a specialized event type.
- Organizers are trusted staff, but their actions are auditable and reversible.
- English is the initial interface language; copy should be externalized for future localization.
- The expected initial scale is thousands of members, not hundreds of thousands.

### 5.8 Decisions to Confirm Before Build

1. **Community domain and tone.** Gaming, sports, professional, or general community affects event types, tournament formats, and visual design.
2. **Public versus members-only visibility.** Should leaderboards and profiles be visible to anonymous visitors?
3. **Tournament operations.** Are brackets generated in-app, or do organizers run tournaments externally and only record placements?
4. **Scoring complexity.** Are simple fixed rules sufficient for season one, or are streaks, multipliers, and team scoring required immediately?
5. **Identity providers.** Discord is recommended for community products; confirm whether Google, email magic links, or another provider is required.
6. **Notification channels.** Confirm whether launch requires email, Discord, Slack, or in-app only.
7. **Season cadence and timezone.** Confirm the community's primary timezone and expected season length for copy and scheduling defaults.

---

## Appendix A — Scoring Rule Examples

| Rule | Category | Points | Scope | Notes |
| --- | --- | --- | --- | --- |
| Event participation | Participation | 10 | Any completed event | Baseline reward for showing up. |
| Volunteer shift | Role bonus | 15 | Participant role = volunteer | Encourages non-playing contribution. |
| Judge or organizer | Role bonus | 25 | Participant role = judge/organizer | Recognizes operational work. |
| Tournament 1st place | Placement | 50 | Tournament placement = 1 | Stacks with participation. |
| Tournament 2nd place | Placement | 30 | Tournament placement = 2 | |
| Tournament 3rd place | Placement | 20 | Tournament placement = 3 | |
| Three-event streak | Bonus | 20 | Season cap = 1 | Requires computed streak support. |
| No-show without notice | Penalty | −5 | Status = no_show | Only if rule published before event. |
| Manual recognition | Bonus | Variable | Staff-selected member | Requires a reason; flagged as manual. |

## Appendix B — MVP Launch Checklist

- [ ] All public tables have RLS enabled and tested policies.
- [ ] Service-role key exists only in server-side secrets.
- [ ] Profile role escalation is blocked by grants and triggers.
- [ ] Point awarding is idempotent and audited.
- [ ] Season close writes an immutable archive.
- [ ] Leaderboard meets the performance target under load.
- [ ] Core flows pass accessibility checks.
- [ ] Backups and restore procedure are verified.
- [ ] Organizer runbook and member scoring guide are published.
- [ ] Pilot feedback is triaged and launch blockers are resolved.

---

*End of proposal.*
