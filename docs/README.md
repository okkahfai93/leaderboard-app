# Documentation

This directory is the documentation set for **Community Quest**. It keeps product requirements, progression design, visual design, and as-built behavior separate so they do not drift into competing descriptions.

## Read in this order

| Order | Document                                                 | What it answers                                                                                                                             | Status                                  |
| ----- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 1     | [Product Requirements Document](PRD.md)                  | What the product must do, for whom, with which release gates, plus the product narrative and pilot ask.                                     | Normative source of truth               |
| 2     | [Adventure Progression Design](ADVENTURE_PROGRESSION.md) | How points, stats, level, characters, retirement, and Adventure Mode work.                                                                  | Normative design specification          |
| 3     | [Avatar System](AVATAR_SYSTEM.md)           | How avatars evolve, how stats shape appearance, and how art and procedural generation fit together.                                         | Design specification; final art pending |
| 4     | [Sprite Codex](avatar/SPRITE_CODEX.md)                       | The four stat meanings, 12 path identities, categories, four-costume progression, four rank titles, gear, magic, apparel, prompt cues, and motion context for sprite and animation generation. | Design reference; prompt context        |
| 5     | [Animation](avatar/ANIMATION.md)                         | Animation states, per-path signatures, costume VFX, frame and direction rules, and motion prompts.                                             | Design reference; prompt context        |
| 6     | [Sprite Usage Guide](avatar/USAGE_GUIDE.md)              | The staged procedure for rolling identity, building the master sheet and blockout, assembling prompts, generating, QA, approving, laddering costumes, animating states, and validating the corpus. | Operating procedure                     |
| 7     | [Asset Organization](ASSETS.md)                          | Where source art, shipped assets, and fixed public files live, plus the publishing commands and build-size guard.                                                                                            | As-built reference                      |
| 8     | [Pilot implementation](../README.md)                     | What is built and runnable today.                                                                                                           | As-built reference                      |
| 9     | [Diagrams](diagrams/)                                    | Architecture, data model, award flow, and delivery shape.                                                                                   | Supporting reference                    |
| 10    | [OAuth Provider Setup](OAUTH_PROVIDERS.md)               | What each sign-in provider requires before it can be added, including the paid Apple Developer Program membership for Apple sign-in.        | Supporting reference                    |
| 11    | [Product overview](overview.html)                        | A visual overview of the product story for presentations.                                                                                   | Supporting presentation                 |
| 12    | [Titles Catalog](TITLES.md)                              | Every title the pilot ships, its kind, bonus, scope, award rules, and source of truth.                                                      | As-built reference                      |

## Plans

Implementation plans live in `.kilo/plans/` and are working documents. They are intentionally not linked from the documentation set because each plan is superseded as its work lands; use the [root README](../README.md) for as-built behavior.

## Source of truth

| Question                                                                 | Authoritative document                                   |
| ------------------------------------------------------------------------ | -------------------------------------------------------- |
| What are we building, and why?                                           | [PRD](PRD.md)                                            |
| How does progression behave?                                             | [Adventure Progression Design](ADVENTURE_PROGRESSION.md) |
| How do avatars and visual progression work?                              | [Avatar System](AVATAR_SYSTEM.md)           |
| What do the stats mean, and what are the path identities, rank titles, and sprite/animation prompts? | [Sprite Codex](avatar/SPRITE_CODEX.md)                       |
| How do I roll, generate, QA, approve, ladder, animate, and validate sprites? | [Sprite Usage Guide](avatar/USAGE_GUIDE.md)               |
| How should avatar animations behave?                                     | [Animation](avatar/ANIMATION.md)                         |
| Where do source art, shipped assets, and public files live?               | [Asset Organization](ASSETS.md)                          |
| What is implemented today?                                               | [Root README](../README.md)                              |
| What titles exist and how are they awarded?                              | [Titles Catalog](TITLES.md)                              |
| What does adding a sign-in provider require?                             | [OAuth Provider Setup](OAUTH_PROVIDERS.md)               |
| How is the system shaped?                                                | [Diagrams](diagrams/)                                    |

When documents disagree, use this precedence:

1. **PRD** for required behavior and scope.
2. **Adventure Progression Design** for progression rules.
3. **Avatar System** for art and avatar behavior.
4. **Sprite Codex and Animation** for path, sprite, and motion prompt detail.
5. **Root README** for as-built behavior.

Update the PRD first when requirements change, then the design documents, then code. The PRD is the only place where product scope is decided.

## Terminology

| Term                              | Canonical meaning                                                                                                                                                                                                                               |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Points**                        | The only competitive currency. Points are season-scoped and drive standings, tiebreakers, and rank.                                                                                                                                             |
| **EXP**                           | The Adventure Mode display label for points in narrative and member-facing copy. It is not a second ledger and never changes rank independently of points.                                                                                      |
| **Stats**                         | Season-scoped STR, DEX, INT, and CHA values derived from the same award ledger as points. They are cosmetic and never affect standings, seeding, or eligibility.                                                                                |
| **Character**                     | One season-scoped progression record per member: points, stats, derived level, stage, avatar, and seasonal badges.                                                                                                                              |
| **Retired character**             | An immutable character snapshot preserved at season close, with a season label and retired title.                                                                                                                                               |
| **Season Card**                   | The Standard Mode artifact shown at season close. It contains points, rank, events, badges, and retired status, but no stats, level, or avatar.                                                                                                 |
| **Adventure Mode**                | A member-level display layer over the same awards. Turning it off hides stats, level, stage, and avatar; it never changes awards or the leaderboard.                                                                                            |
| **Standard Mode**                 | The operational experience with points, attendance, RSVP, roles, and the leaderboard visible. It is complete on its own, not a degraded Adventure Mode.                                                                                         |
| **Original leaderboard proposal** | The earlier seasonal-leaderboard direction. It is archived and out of scope; do not link to or revive it.                                                                                                                                       |
| **Pilot MVP**                     | The current build: one implicit community, an auto-running 12-week season, profile, events, RSVP, join-based participation awards and titles, points, stats, level, four stages, Standard/Adventure toggle, retirement cards, and an admin role. |

## Current pilot vs. full product

The current codebase is deliberately narrower than the PRD's full product:

- **Built today:** one implicit community, name-only guest join plus magic-link and Google auth, an auto-running 12-week season that closes and rolls over via `pg_cron`, per-event primary/secondary stat mapping, events and RSVP, join-based participation awards with optional titles, points, stats, derived level, four evolution stages (Novice, Adept, Champion, Awakened), procedural avatar, Standard Mode default with Adventure Mode opt-in, leaderboard, season close with Character and Season Cards, an admin role above organizer, and app-wide feedback with an admin-only inbox.
- **Deferred:** guest claiming/merge, OAuth providers other than Google, waitlists, tournaments and brackets, casual game scoring, per-event feedback, announcements, slug redirects, personal QR codes, live boards and projector mode, realtime updates, the full badge catalog, manual season creation, multiple communities/groups, diminishing returns, and stat caps.

The PRD describes the full target product. The root README describes the current build. Do not treat a PRD requirement as shipped unless the root README or the implementation confirms it.

## Archived material

`_deprecated/` is out of scope for all work. It is not part of this documentation set and must not be read, indexed, edited, linked, or used to inform implementation. If an old document is needed for historical context, fetch it from git history instead of restoring it to `docs/`.
