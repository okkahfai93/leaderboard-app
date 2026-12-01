```mermaid
flowchart LR
  P0[Phase 0<br/>Foundation] --> P1[Phase 1<br/>Schema and seed]
  P1 --> P2[Phase 2<br/>Auth and join]
  P2 --> P3[Phase 3<br/>Progression engine]
  P3 --> P4[Phase 4<br/>Member UI]
  P4 --> P5[Phase 5<br/>Organizer UI]
  P5 --> P6[Phase 6<br/>Season close and cards]
  P6 --> P7[Phase 7<br/>Validation and pilot]
  P7 --> R1[Release 1<br/>MVP]
  R1 --> R2[Release 2<br/>Full launch]
  R2 --> R3[Release 3<br/>Post-launch]
```

The pilot path is fixed in the [Pilot MVP plan](../../.kilo/plans/1796120241516-community-quest-mvp.md). The release path is defined in the [PRD](../PRD.md).

Dependency notes:

- The progression engine depends on the award ledger, level thresholds, stage thresholds, and stat mappings.
- The member UI depends on the progression engine and the auth/session layer.
- The organizer UI depends on RLS, staff RPCs, and the season lifecycle.
- Season close depends on immutable awards and a deterministic recomputation path.
- Public sharing, guests, feedback, announcements, tournaments, and game scoring depend on the Release 1 foundations but do not block the pilot.