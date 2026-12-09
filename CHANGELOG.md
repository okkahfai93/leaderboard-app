# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Browser push notifications now always show an OS banner, even while the app is open and focused; the in-app notification bell still updates.

## [0.9.3] - 2026-12-09

### Fixed

- Turning on push reminders now requests browser permission before initializing OneSignal, so the click handler does not lose the permission prompt.
- The push reminders card now stays visible after subscribing, shows a blocked state when browser notifications are disabled, and aligns consistently.

## [0.9.2] - 2026-12-09

### Added

- Members can now opt in to browser push reminders for events they are going to and for season start/end, delivered when the member is away from the site.
- Admins now have a pilot insights page with participation, weekly activity, D7/D14 retention, cohorts, mode split, event funnels, notification engagement, progression, and feature usage.
- First-party analytics now records page and intent events through validated RPCs, with a 365-day retention job and no PII.

### Changed

- Avatar, stat-icon, and tier-up sound assets now ship as imported, content-hashed files, and generated source art stays outside the production build. Avatar sprites are delivered at 512x512 instead of 1024x1024.

### Fixed

- The What's new page now keeps proper spacing between the release header divider and the category labels on wider screens.
- Admins can update a member's email and permanently delete members again; both actions were failing with a misleading "Member not found" error.

## [0.9.1] - 2026-12-09

### Added

- Admins can permanently delete a member or organizer from the user detail page, including uploaded feedback images and cascading account data.

## [0.9.0] - 2026-12-09

### Added

- Members now have an in-app notification center with a header bell, unread badge, recent dropdown, and `/notifications` page for new versions, tier-ups, titles, level-ups, event reminders, new events, and season start/end notices.
- Members can read plain-language update notes at `/whats-new`, opened from the footer version or the account menu, with an unread marker for new updates.

### Changed

- Tier-up celebrations now play the dedicated tier-up sound effect instead of the synthesized progress cue.

## [0.8.1] - 2026-12-08

### Added

- Tier-up celebrations now play when a member actually reaches a new stage, including stage increases from organizer awards delivered later to offline members.
- Leaderboard avatars now show a gently floating enlarged preview on hover.

### Changed

- Novice characters on all twelve T0 paths now use full-resolution transparent pixel-art avatars; Fighter Adept, Champion, and Awakened characters now use tier-specific sprites, and other paths keep the procedural render.
- The Bard Minstrel T0 avatar now uses a transparent pixel-art render, and magenta-field sprites are keyed without the pink halo or enclosed background gaps.
- Avatar sprite processing now handles every approved costume tier and writes a per-tier asset folder, processing summary, and app path map.
- The adventure leaderboard podium now shows each top-three avatar on a separate stepped plinth, with gold, silver, and bronze tiers and rank crests, without the level and points block.

## [0.8.0] - 2026-12-08

### Changed

- Novice characters on the six completed T0 paths now use full-resolution transparent pixel-art avatars; other paths and later stages keep the procedural avatar.
- The `dex-str` Cutpurse T0 avatar now uses a cleaner transparent render with the teal hair and mint streaks preserved.
- T0 avatar sprites now derive the background key from each render's 10% corner blocks and remove the flat field with a 12-unit exclusion zone, keeping character colours, the cast shadow, and interior transparent pixels intact.
- Character stats now render as a four-corner diamond chart with stat icons, and stat values appear when hovering the chart instead of always showing bars and numbers.
- Charisma now uses a purple accent everywhere stats are shown, matching its character icon.
- Avatar progression now uses four costumes carrying six path rank titles, and the evolution stages are Novice, Adept, Champion, and Awakened, with updated stage gates.
- Stage pacing is smoother: Adept now unlocks at Level 4 and 14 total stats, Champion at Level 7 and 24, and Awakened stays at Level 10, 34 total stats, and 12 joined events, so the four stages are spaced about four events apart.
- Profiles now follow the viewer's Adventure/Standard preference, so Adventure Mode viewers see character sheets for every member, matching the leaderboard, while Standard Mode viewers see the standard profile for everyone.
- The optional feedback contact email is now shown only to signed-out visitors and guests; signed-in members send feedback with their account identity.
- Share messages now use a warmer community tone, with the event date included on RSVP invites and a single body emoji per message.
- Share actions are consolidated: Copy link now lives inside the share menu, and the duplicate Copy button beside Share has been removed.
- The admin feedback inbox is paginated at 25 items per page with a total count, and the Archive no longer auto-refreshes, so resolved feedback stays reachable without extra polling.
- Custom event titles now render as the same Crown/amber title type as common titles, sharing one legend and profile group instead of a separate Event title icon.

### Removed

- The celebration mute button and its saved sound preference; celebrations now always attempt to play the chime, subject to browser autoplay rules.

### Fixed

- Title celebrations now show the title's own icon (Crown for titles, Star for automatic achievements) instead of the join celebration trophy.
- The top header no longer overflows on small screens: the brand wordmark wraps to at most two lines and the tagline is hidden below the `sm` breakpoint.
- The public feedback share QR now uses the same gentle attention pulse as the join and event QR codes.

## [0.7.1] - 2026-12-05

### Added

- Admins can edit a member's display name and attach or replace the member's login email from the user detail page; a confirmed email promotes the account to organizer, or admin when the address is in `admin_emails`.
- Added a public feedback link at `/feedback/public` for signed-in members and name-only anonymous visitors, with an admin share/QR dialog on the feedback inbox.
- Feedback now accepts up to 3 screenshots (PNG, JPEG, WebP; 5 MB each) stored in a private Supabase Storage bucket and shown to admins through signed URLs.
- Admins can resolve feedback with an optional note, move it to an Archive tab, and restore it to Open; resolve and restore actions are audited.
- Members now see a congratulations celebration for each newly awarded title, including automatic titles, on their next sign-in or app load.
- Join and event links can now be shared through the native share sheet on supported devices, with WhatsApp, Telegram, email, and copy-link fallbacks elsewhere.

### Changed

- Feedback submissions now support an optional contact email and image paths; the admin inbox and 360 user detail show contact email, images, and resolution state.
- The admin feedback inbox now has Open and Archive views; resolved entries no longer appear in the open list.
- QR codes now gently pulse to draw attention, and the motion is disabled when reduced motion is preferred.
- Organizers can assign event titles to themselves after joining the event.
- Organizer event views now list RSVP-only responses separately from participants.
- Consolidated the top navigation into a Home hub with Events and Leaderboard tabs. The header now shows Home, Profile/Character, and Organizer, with Feedback in the account menu and footer, and the mobile bottom bar uses three role-aware items.
- Title kind labels, icons, colors, bonus ranges, and grouping now come from one shared reference (`src/lib/titles.ts`) used by the title chip, legend, and profile titles section.

### Fixed

- RSVP-only participants can no longer be assigned titles, including when an inconsistent participant row still has an active attendance award.
- Large QR codes are now centred inside the share and enlarge dialogs instead of sitting slightly left.

### Security

- Admin email attachment uses a JWT-verified Edge Function with the service-role key, blocks OAuth-managed and other admin accounts, refuses to remove the last admin, and audits the old and new addresses.
- Feedback resolution and member profile edits are admin-checked RPCs; feedback images use a private bucket with caller-folder uploads and admin-only signed reads.

## [0.7.0] - 2026-12-05

### Added

- Admins can browse a read-only user directory with search by name or email, role and account filters, sorting, pagination, and an admin-only email column.
- Admins can open a read-only 360 user detail view with identity and sign-in providers, current character and season history, titles, event and award history, feedback submissions, and recent audit entries.
- The app now defaults to a light, white-based theme, with a persistent toggle that lets members switch back to the dark theme.

## [0.6.4] - 2026-12-04

### Added

- Admins can permanently delete an event, or an entire recurring series, with full cleanup of RSVPs, event titles, profile titles and that event's attendance/title points, followed by a character recompute and an audit snapshot.

### Changed

- Organizers can now manage only the events they created; the organizer event and overview pages show only their own events, and other organizers' events expose member-level actions only.
- Quick events now default to all-day events, and new timed events default to the next round hour for one hour instead of 6:00 PM.

### Fixed

- Guest and email sign-in now show a clear bot-check error instead of Supabase's raw `no captcha token found` when CAPTCHA is enabled but the build is missing `VITE_TURNSTILE_SITE_KEY`.

### Security

- Event management RPCs and row-level security now enforce event ownership, so organizers can no longer edit, delete, or assign titles on events they did not create.

## [0.6.3] - 2026-12-04

### Added

- Organizers can undo a participant's join, removing that event's base and title points while keeping the RSVP so the member can join again.

### Changed

- Correction revoke/restore controls are temporarily disabled and marked as coming soon.

## [0.6.2] - 2026-12-04

### Fixed

- Headerless card content now keeps its top padding on wider screens, correcting cramped spacing in the "How scoring works" panel, the sign-in card, and other affected cards.

## [0.6.1] - 2026-12-03

### Added

- Event lists now collapse a recurring series into one entry, with the next or most recent occurrence shown on the card.
- Event details now include a series timeline with the current occurrence, upcoming occurrences, and collapsed past occurrences.
- Organizers can expand a recurring series in the organizer event list to manage individual occurrences.
- Recurring occurrences are rejected when their start and end fall on different local calendar days.

### Changed

- Route pages are now lazy-loaded and third-party libraries are split into vendor chunks, removing the production bundle-size warning and improving initial load performance.
- Joining an event now opens only at its start time and remains open until an organizer marks the event completed; RSVP stays available before the start.

### Fixed

- Events can no longer be joined before they start from the member or public share pages.

### Security

- Upgraded `react-router-dom` to 7.18.7 to address open redirect, constructor injection, and ReDoS advisories, and pinned the transitive `ws` dependency to 8.23.1 to resolve its denial-of-service advisory.

## [0.6.0] - 2026-12-03

### Added

- Per-event primary and secondary stat selection, with a live 10-point growth preview.
- English and Simplified Chinese UI localization, with browser-language detection, a persisted in-app language switcher, localized dates/numbers/recurrence summaries, and translated built-in stage, stat, and title catalog labels.

### Changed

- Event stat growth now uses the event's own primary and secondary stats. No stats means a General all-round event, a primary-only event gives 100% to that stat, and a primary plus secondary uses a fixed 60/40 split.
- Recurring series carry their stat settings to every occurrence and apply stat edits through the existing this/following/all scopes.
- Added CJK font fallbacks so Chinese headings and body text render consistently without downloading large web fonts.

### Removed

- Event types, event-type mappings, and the organizer Mappings page. Existing events and series were backfilled from their previous event type before the event-type data was removed.

## [0.5.1] - 2026-12-03

### Changed

- Refreshed the pilot overview to match the v0.5.0 build, including recurring event series, Helper and Host titles, join celebrations, auto-join authentication, and automatic organizer promotion.

## [0.5.0] - 2026-12-03

### Added

- Explicit all-stats title mode, used by the Helper title to spread its points across all four stats.
- Recurring event series with daily, weekly (selectable weekdays), monthly (day-of-month or nth weekday), yearly, and custom-interval patterns, plus season-bounded or count/date endings.
- Google Calendar-style edit and delete scopes for recurring events: this occurrence, this and following, or all future occurrences. Each occurrence keeps its own RSVP, join, attendance, points, and status, and past events are never changed or deleted.
- Community-level recurrence time zone in `community_settings`, defaulting to `Asia/Kuala_Lumpur`, with each series snapshotting the value.

### Changed

- Common titles are now Helper (+1, all stats) and Host (+2, CHA). Legacy Volunteer, Judge, Organizer, and MVP titles are archived so existing awards keep their history.
- Existing accounts with a confirmed email or linked Google identity are now promoted to organizer, matching new sign-ups. Name-only guests remain members. This automatic promotion is temporary and may be replaced by manual promotion or an application-and-approval flow.
- Organizer event creation and editing now include a recurrence builder with a live occurrence preview and explicit scope prompts for series edits and deletes.
- Event cards and event detail pages now label recurring occurrences with their repeat pattern.
- Event and season scheduling now use a calendar-based date and time picker instead of native browser inputs.

## [0.4.0] - 2026-12-03

### Added

- Full-screen achievement celebration for new event joins, with confetti, a synthesized Web Audio chime, a persistent mute preference, and queued celebrations for rapid joins.
- Development-only “Preview achievement” button for inspecting the celebration without joining an event.

### Changed

- New event joins now show the celebration instead of the previous “Joined event” success toast, including auto-joins after Google, magic-link, or guest authentication.
- Adventure Mode viewers now see every leaderboard entry with avatars, levels, and stats, including members whose own profile uses Standard Mode, instead of a per-row “Standard Mode” label.
- Community identity editing (name, join slug, and Adventure Mode default) and the community join QR surfaces are hidden in the organizer UI behind `VITE_SHOW_COMMUNITY_IDENTITY`, which defaults off. Event RSVP and event join QRs remain. Community values stay database-managed until full community management ships.
- Login, community join, and public event auth now share one minimal shell: guest-first on the community join page, Google-first on sign-in and event pages, with email collapsed behind a link and display names requested only during signup.
- Opening `/e/:eventId/join` now auto-joins signed-in members, and new members are auto-joined after guest, Google, or magic-link authentication.
- Public event pages now wait for the restored session before rendering, so members with a cached session no longer see the sign-in form.
- Sign-in redirects now return members to their requested page after Google or email authentication, and the redundant “already in” join page is removed.

### Fixed

- Auth panels now share one Turnstile widget across the name-only and email options, so switching methods no longer re-runs the bot check or renders duplicate widgets.

## [0.3.1] - 2026-12-02

### Changed

- App feedback is now a primary navigation destination on desktop and mobile, with a dismissible prompt on member pages.

### Removed

- The legacy `community_settings.organizer_email` column; `admin_emails` is the only admin-email setting.

## [0.3.0] - 2026-12-02

### Added

- Single-community model: one implicit community, one global seasonal leaderboard, and no group selection or group-scoped data.
- Auto-running seasons: `pg_cron` calls `private.ensure_active_season()` every five minutes to close expired seasons, retire characters, and start the next 12-week season.
- Admin role above organizer, with a SQL-managed `community_settings.admin_emails` list that promotes and demotes existing profiles.
- Admin-only editing of the current season name, start, and end; organizers see those fields read-only.
- App-wide feedback: signed-in members and name-only guests can submit a message with the current page path, and admins read submissions in a read-only `/organizer/feedback` inbox.
- Public event landing at `/e/:eventId` with QR/copy sharing and name, Google, or email join.
- Separate event RSVP and join QR codes and links at `/e/:eventId/rsvp` and `/e/:eventId/join`; the RSVP page accepts name, Google, or email and records headcount only.
- `join_event` RPC that awards the base 10 participation points immediately and idempotently, plus a safe anonymous `public_event_preview` read.
- `assign_event_title`, `character_progression`, and stat-aware `create_event_title` RPCs.
- Participant title management with remaining title slots and a visible +6 budget.
- `profiles.joined_as_guest`, organizer-by-default non-anonymous accounts, and guest promotion after email confirmation or Google linking.
- Quick event creation with title and date only; event type is now optional and defaults to General all-round stats.
- 12-week seed season, ten-level curve, and the Awakened stage with a 12-event gate.
- Progression breakdown panel backed by `character_progression`.
- SQL coverage for join idempotency, title caps, baseline recompute, level/stage curves, guest promotion, public preview safety, and RLS.

### Changed

- Seasons are created by the database rollover function instead of an organizer setup form; the manual close UI is removed and `/organizer/close` redirects to season settings.
- Season and community updates use column-level grants; only admins can change season dates, and `admin_emails` is server-only.
- Joining an event and creating a character now reject an expired season, not just a completed one.
- Joining an event is now the point-earning action; RSVP is informational only.
- Organisers can share the RSVP link at any time; the join link and QR remain locked until the event starts, using the event date or datetime when set.
- Scoring is title-only: base 10 points plus up to two 1–3 point single-stat titles, capped at +6 and 16 points per event.
- Event stat growth now splits 60/40 between primary and secondary; General events split evenly across all four stats.
- Character stat baseline changed from 5 to 1.
- Titles now use single-stat `stat_code` mappings instead of role/placement profiles.
- Level and stage thresholds rebalanced for roughly 12 weekly events per season.
- User-facing wording moved from attendance to Join, Joined, Participation, and Participants.
- Standard Mode surfaces updated to include join actions while still hiding stats, titles, and avatars.

### Removed

- Community-groups concept, group selection, group-scoped roles, and group-scoped leaderboards.
- Manual season setup and the organizer season-create flow.
- Human-readable event slugs and group/event slug-redirect history.
- Attendance roster page and no-show UI.
- Role, placement, achievement, and custom 0–30 point title bonuses.
- The 40-point event cap and one-title-per-event rule.

### Fixed

- Profile refresh now reruns when the auth user’s `updated_at` or `is_anonymous` changes, so linked guests see organizer access without a manual reload.
- Typeless General events no longer disappear from event lists.
- Toast close button now sits inside the top-right corner instead of overlapping and clipping the toast edge.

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

### Changed

- Upgraded React, Vite, and related dependencies to current versions.
- Updated app icons.

### Fixed

- Minor build and documentation corrections found during the initial pilot setup.

[0.1.0]: https://github.com/okkahfai93/leaderboard-app/releases/tag/v0.1.0
[0.2.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.1.0...v0.2.0
[0.3.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.2.0...v0.3.0
[0.3.1]: https://github.com/okkahfai93/leaderboard-app/compare/v0.3.0...v0.3.1
[0.4.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.3.1...v0.4.0
[0.5.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.4.0...v0.5.0
[0.5.1]: https://github.com/okkahfai93/leaderboard-app/compare/v0.5.0...v0.5.1
[0.6.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.5.1...v0.6.0
[0.6.1]: https://github.com/okkahfai93/leaderboard-app/compare/v0.6.0...v0.6.1
[0.6.2]: https://github.com/okkahfai93/leaderboard-app/compare/v0.6.1...v0.6.2
[0.6.3]: https://github.com/okkahfai93/leaderboard-app/compare/v0.6.2...v0.6.3
[0.6.4]: https://github.com/okkahfai93/leaderboard-app/compare/v0.6.3...v0.6.4
[0.7.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.6.4...v0.7.0
[0.7.1]: https://github.com/okkahfai93/leaderboard-app/compare/v0.7.0...v0.7.1
[0.8.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.7.1...v0.8.0
[0.8.1]: https://github.com/okkahfai93/leaderboard-app/compare/v0.8.0...v0.8.1
[0.9.0]: https://github.com/okkahfai93/leaderboard-app/compare/v0.8.1...v0.9.0
[0.9.1]: https://github.com/okkahfai93/leaderboard-app/compare/v0.9.0...v0.9.1
[0.9.2]: https://github.com/okkahfai93/leaderboard-app/compare/v0.9.1...v0.9.2
[0.9.3]: https://github.com/okkahfai93/leaderboard-app/compare/v0.9.2...v0.9.3
[Unreleased]: https://github.com/okkahfai93/leaderboard-app/compare/v0.9.3...HEAD
