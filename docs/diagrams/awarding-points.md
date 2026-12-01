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
