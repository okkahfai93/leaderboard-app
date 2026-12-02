# Documentation

This directory is the documentation set for **Community Quest**. It keeps product requirements, progression design, visual design, and as-built behavior separate so they do not drift into competing descriptions.

## Read in this order

| Order | Document | What it answers | Status |
| --- | --- | --- | --- |
| 1 | [Product Requirements Document](PRD.md) | What the product must do, for whom, with which release gates, plus the product narrative and pilot ask. | Normative source of truth |
| 2 | [Adventure Progression Design](ADVENTURE_PROGRESSION.md) | How points, stats, level, characters, retirement, and Adventure Mode work. | Normative design specification |
| 3 | [Avatar and Visual Progression](AVATAR_ART.md) | How avatars evolve, how stats shape appearance, and how art and procedural generation fit together. | Design specification; final art pending |
| 4 | [Pilot implementation](../README.md) | What is built and runnable today. | As-built reference |
| 5 | [Diagrams](diagrams/) | Architecture, data model, award flow, and delivery shape. | Supporting reference |
| 6 | [Pilot MVP plan](../.kilo/plans/1796120241516-community-quest-mvp.md) | The fixed decisions and tasks for the current pilot build. | Delivery plan |
| 7 | [OAuth Provider Setup](OAUTH_PROVIDERS.md) | What each sign-in provider requires before it can be added, including the paid Apple Developer Program membership for Apple sign-in. | Supporting reference |
| 8 | [Product pitch](pitch.html) | A visual overview of the product story for presentations. | Supporting presentation |

## Source of truth

| Question | Authoritative document |
| --- | --- |
| What are we building, and why? | [PRD](PRD.md) |
| How does progression behave? | [Adventure Progression Design](ADVENTURE_PROGRESSION.md) |
| How do avatars and visual progression work? | [Avatar and Visual Progression](AVATAR_ART.md) |
| What is implemented today? | [Root README](../README.md) and [Pilot MVP plan](../.kilo/plans/1796120241516-community-quest-mvp.md) |
| What does adding a sign-in provider require? | [OAuth Provider Setup](OAUTH_PROVIDERS.md) |
| How is the system shaped? | [Diagrams](diagrams/) |

When documents disagree, use this precedence:

1. **PRD** for required behavior and scope.
2. **Adventure Progression Design** for progression rules.
3. **Avatar and Visual Progression** for art and avatar behavior.
4. **Root README** and the MVP plan for as-built behavior.

Update the PRD first when requirements change, then the design documents, then code. The PRD is the only place where product scope is decided.

## Terminology

| Term | Canonical meaning |
| --- | --- |
| **Points** | The only competitive currency. Points are season-scoped and drive standings, tiebreakers, and rank. |
| **EXP** | The Adventure Mode display label for points in narrative and member-facing copy. It is not a second ledger and never changes rank independently of points. |
| **Stats** | Season-scoped STR, DEX, INT, and CHA values derived from the same award ledger as points. They are cosmetic and never affect standings, seeding, or eligibility. |
| **Character** | One season-scoped progression record per member: points, stats, derived level, stage, avatar, and seasonal badges. |
| **Retired character** | An immutable character snapshot preserved at season close, with a season label and retired title. |
| **Season Card** | The Standard Mode artifact shown at season close. It contains points, rank, events, badges, and retired status, but no stats, level, or avatar. |
| **Adventure Mode** | A member-level display layer over the same awards. Turning it off hides stats, level, stage, and avatar; it never changes awards or the leaderboard. |
| **Standard Mode** | The operational experience with points, attendance, RSVP, roles, and the leaderboard visible. It is complete on its own, not a degraded Adventure Mode. |
| **Original leaderboard proposal** | The earlier seasonal-leaderboard direction. It is archived and out of scope; do not link to or revive it. |
| **Pilot MVP** | The current one-group, one-week build: profile, season, events, RSVP, attendance, points, stats, level, two stages, toggle, and retirement cards. |

## Current pilot vs. full product

The current codebase is deliberately narrower than the PRD's full product:

- **Built today:** one community, name-only guest join plus magic-link auth, one active season, event types and stat mappings, events and RSVP, attendance awards, common and event titles, points, stats, derived level, Novice/Apprentice stages, procedural avatar, Adventure Mode toggle, leaderboard, and season close with Character and Season Cards.
- **Deferred:** guest claiming/merge, OAuth providers other than Google, waitlists, tournaments and brackets, casual game scoring, feedback, announcements, permanent event URLs and slug redirects, personal QR codes, live boards and projector mode, realtime updates, the full badge catalog, new-season creation, multi-group support, diminishing returns, and stat caps.

The PRD describes the full target product. The root README and the MVP plan describe the current build. Do not treat a PRD requirement as shipped unless the root README or the implementation confirms it.

## Archived material

`_deprecated/` is out of scope for all work. It is not part of this documentation set and must not be read, indexed, edited, linked, or used to inform implementation. If an old document is needed for historical context, fetch it from git history instead of restoring it to `docs/`.