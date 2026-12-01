```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  COMMUNITY_SETTINGS }o--o| SEASONS : current_season
  SEASONS ||--o{ EVENTS : contains
  EVENT_TYPES ||--o{ EVENTS : classifies
  PROFILES ||--o{ EVENTS : creates
  PROFILES ||--o{ EVENT_PARTICIPANTS : joins
  EVENTS ||--o{ EVENT_PARTICIPANTS : registers
  EVENTS ||--o{ TITLES : scopes
  TITLES ||--o{ PROFILE_TITLES : awarded
  PROFILES ||--o{ PROFILE_TITLES : owns
  SEASONS ||--o{ PROFILE_TITLES : scopes
  EVENTS ||--o{ PROFILE_TITLES : scopes
  PROFILES ||--o{ CHARACTERS : has
  SEASONS ||--o{ CHARACTERS : scopes
  CHARACTERS ||--o{ POINT_AWARDS : earns
  SEASONS ||--o{ POINT_AWARDS : scopes
  EVENTS ||--o{ POINT_AWARDS : generates
  TITLES ||--o{ POINT_AWARDS : justifies
  PROFILES ||--o{ AUDIT_LOGS : acts
```

`level_thresholds` and `stage_thresholds` are configuration tables used to derive character level and stage; they are not foreign-key parents of `characters`.

The current pilot schema is in `supabase/migrations/`. The design target in [Adventure Progression Design](../ADVENTURE_PROGRESSION.md) adds season labels, retired snapshots, badge tables, and title scopes; the diagram below stays close to the pilot so implementation and docs do not drift.

Core rules:

- `point_awards` is the immutable award ledger. `characters` are derived from active award rows.
- One profile has at most one active character, enforced by a partial unique index.
- Character snapshots are written at season close and are not silently mutated.
- `event_participants` carries RSVP and attendance; attendance is what triggers awards.
- `audit_logs` records award, revocation, season close, title, attendance, and profile bootstrap actions.
- The target product adds public slugs, guest profiles, feedback, announcements, and game sessions; those are requirements in the [PRD](../PRD.md), not yet in the pilot schema.