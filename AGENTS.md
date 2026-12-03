# Agent Rules

## Changelog

- After completing the implementation of any plan or major task, update `CHANGELOG.md` immediately, as part of the same piece of work, before reporting the task complete.
- Follow the existing [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html) format already used in the file.
- Add entries under the `## [Unreleased]` section, or under a new version/section header when the work is a release. Each header uses `## [version] - YYYY-MM-DD` (for example, `## [0.5.0] - 2026-12-03`).
- Categorize entries by change type using the standard headings, in this order: `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed`, `### Security`. Include only the headings that apply.
- Write each entry as a concise, user-facing summary of the change, one bullet per change, without repeating the bullet style used by the task tracker.

## Ignored paths

- `_deprecated/` is deprecated and out of scope for all work unless explicitly mentioned by the user. Do not read, search, index, edit, reference, or use files in this folder to inform implementation or decisions. Otherwise, treat it as if it does not exist.
