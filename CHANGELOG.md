# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-12-02

### Changed

- Standard Mode is now the default for new members and the community default. Existing profiles keep their chosen mode.
- Member-facing surfaces are gated by the **viewer's** mode, so a Standard viewer no longer sees other members' stats, levels, titles, achievements, or avatars.
- Standard Mode shows a flat leaderboard and a simplified profile with points, rank, and attended events. Organizer stat mappings and title UI are hidden, while attendance and season management remain available.

## [0.1.0] - 2026-12-02

First tagged release: the Community Quest pilot MVP.

### Added

- Community Quest loop: join, RSVP, attend, earn points, grow stats and level, then retire the character into a card.
- Guest join flow using name-only anonymous Supabase sessions, including the guest join form and guest join table migration.
- Google sign-in for the sign-in and join pages, with OAuth callback handling.
- Linking an email to an anonymous account after guest sign-in.
- Manual Google linking with a verification badge shown after linking an email.
- Turnstile captcha on public entry points.
- Progression and stats schema, migrations, and integration tests covering award composition, stat rounding, caps, idempotency, revocation, and season close.
- Cloudflare Workers static-assets deployment configuration with Supabase and community settings environment variables.
- Project documentation: PRD, adventure progression, avatar art, OAuth providers, proposal, and pitch deck.
- Agent skills and project rules for React, Supabase, and Postgres best practices.

### Changed

- Upgraded React, Vite, and related dependencies to current versions.
- Updated app icons.
- Untracked local Kilo configuration from the repository.

### Fixed

- Minor build and documentation corrections found during the initial pilot setup.

[0.1.0]: https://github.com/okkahfai93/leaderboard-app/releases/tag/v0.1.0
[0.2.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.1.0...v0.2.0
