```mermaid
sequenceDiagram
  autonumber
  participant O as Organizer
  participant SPA as React SPA
  participant RPC as award_attendance()
  participant DB as PostgreSQL + RLS
  participant M as Member SPA

  O->>SPA: Mark attendance and choose an optional title
  SPA->>RPC: award_attendance(event, profile, title, idempotency key)
  RPC->>RPC: Verify organizer role and active season
  RPC->>DB: Resolve event-type stat profile and role profile
  DB->>DB: Compute points and weighted stat deltas
  DB->>DB: Insert point_awards row with dedupe_key
  DB->>DB: Recompute character points, stats, level, and stage
  DB->>DB: Insert audit_logs entry
  DB-->>SPA: Return updated character
  SPA->>SPA: Revalidate leaderboard and profile with SWR
  M->>M: See updated standings on next focus or refresh
```

Important properties:

- The award ledger is immutable in normal operation. Revocation updates the original row with a reason and recomputes the character from active rows; it does not delete history.
- `dedupe_key` makes the award idempotent. A retried request cannot double-award.
- Points and stats come from the same award. There is no separate EXP ledger.
- Negative awards, such as no-shows, reduce points only and never reduce earned stats or level.
- Organizers may assign a title to themselves after joining the event; the same per-event title caps apply.
- Season close is separate: it freezes awards, computes final standings, writes an immutable character snapshot, and retires the active character.

The broader product adds a single results-published signal for bulk entry, realtime invalidation, and a polling fallback. Those are optimizations around the same ledger, not a different scoring path.