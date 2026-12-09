# Agent Rules

## Changelog

- After completing the implementation of any plan or major task, update `CHANGELOG.md` immediately, as part of the same piece of work, before reporting the task complete.
- Follow the existing [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html) format already used in the file.
- Add entries under the `## [Unreleased]` section, or under a new version/section header when the work is a release. Each header uses `## [version] - YYYY-MM-DD` (for example, `## [0.5.0] - 2026-12-03`).
- Categorize entries by change type using the standard headings, in this order: `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed`, `### Security`. Include only the headings that apply.
- Write each entry as a concise, user-facing summary of the change, one bullet per change, without repeating the bullet style used by the task tracker.
- Only log changes that affect the app itself. Do not add entries for non-app work such as documentation or docs changes, generated assets (e.g. avatar PNGs), or other internal/tooling artifacts.

## Release

- A release is one patch-minor-major bump applied consistently: update `package.json`, `package-lock.json` (both `version` fields), `CHANGELOG.md` (move `Unreleased` into a `## [version] - YYYY-MM-DD` section and add the compare links), and `docs/overview.html`.
- In `docs/overview.html`, update every version stamp, not just the nav badge: the nav `Pilot build · vX.Y.Z` tag, the roadmap `Shipped · vX.Y.Z` status, and the footer `Reflects pilot build vX.Y.Z` line. Grep for the previous version to confirm none remain.
- Also fold user-visible changes shipped in that release into the overview's as-built content (feature cards, shipped list), so the page stays accurate.
- Also add or update the matching entry in `src/content/releaseNotes.ts` for the in-app What's new page. Use plain language and include member- and organizer-visible changes only; keep admin tooling and backend/security internals out. If a release contains only admin or internal changes, add a generic placeholder entry such as "Bug fixes and stability improvements" so the page still has an entry for that version.
- After updating, commit the release bump, tag `vX.Y.Z` with an annotated tag, and push both the branch and the tag.

## Ignored paths

- `_deprecated/` is deprecated and out of scope for all work unless explicitly mentioned by the user. Do not read, search, index, edit, reference, or use files in this folder to inform implementation or decisions. Otherwise, treat it as if it does not exist.

## Assets

- Source-only art belongs in `art/`: raw generations, master sheets, blockouts, prompts, unused SFX, and brand masters. Never import from `art/` or copy it into `public/`.
- Shipped assets belong in `src/assets/` and must be imported by code so Vite emits only referenced files. Do not use string URLs to shipped sprites or sounds.
- `public/` is reserved for the fixed-URL allowlist: favicons, PWA icons, `site.webmanifest`, and `_headers`. Do not place generated images or SFX there.
- Run `npm run assets:avatars` after approving sprite manifests and `npm run check:assets` before finishing asset work. The build runs both asset checks.
- See `docs/ASSETS.md` for the lanes, naming, publishing flow, and size limits.
