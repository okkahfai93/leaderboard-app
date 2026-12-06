# Titles Catalog

| Field | Value |
| --- | --- |
| Product | Community Quest |
| Document type | As-built reference |
| Status | Current |
| Date | 2026-12-05 |
| Related | [Documentation index](README.md), [Adventure Progression Design](ADVENTURE_PROGRESSION.md), [PRD](PRD.md) |

This document lists every title the pilot ships, where each one is defined, and the rules that govern it. The database is the source of truth: titles are rows in `public.titles`, seeded by [`supabase/seed.sql`](../supabase/seed.sql) and shaped by the migrations under [`supabase/migrations/`](../supabase/migrations/). This page is a readable mirror; if it disagrees with the SQL, the SQL wins.

---

## 1. Title kinds

Every title row carries one `kind` from the `title_kind` enum (`supabase/migrations/20261202000000_init.sql`):

| `kind` | UI label (EN) | Presentation | Bonus | Scope | Awarded by | Examples |
| --- | --- | --- | --- | --- | --- | --- |
| `common` | Title | Crown, amber, "Title · 1–3 bonus" | +1 to +3 | Reusable across events | Organizer, manually | Helper, Host |
| `event` | Title | Same Title presentation as `common` | +1 to +3 | One event only | Organizer creates then assigns | Per-event custom titles |
| `auto` | Achievement | Star, muted, "Achievement · cosmetic" | 0 (cosmetic) | Profile + season | Automatic | First Step, Apprentice |

`common` and `event` are one visible title type. They share the same Crown/amber chip, "Title · 1–3 bonus" legend, and profile titles group. The `event` kind is only a data distinction for event scope (`event_id`).

"Achievement" and "cosmetic" are the same thing: an `auto` title with `is_cosmetic = true` and zero bonus points. There is no separate achievements table.

---

## 2. Row shape

`public.titles` (`supabase/migrations/20261202000000_init.sql:92`):

| Column | Meaning |
| --- | --- |
| `id` | Primary key. |
| `code` | Stable unique slug (e.g. `helper`, `first_step`). |
| `name` | Display name (localized overrides live in `catalog.titles.<code>`). |
| `kind` | `common` \| `event` \| `auto`. |
| `bonus_points` | Points added to the event award. |
| `stat_mode` | `all` (all stats) or `none` (single stat / no stat). Legacy `role`/`event` values remain in the enum. |
| `stat_code` | `str` \| `dex` \| `int` \| `cha`; `null` when `stat_mode = 'all'` or for auto titles. |
| `event_id` | Set only for `event` titles; `null` for `common` and `auto`. |
| `is_cosmetic` | `true` only for auto titles. |
| `archived_at` | Set when a title is retired; archived titles stay for history but cannot be assigned. |

Enforced by `titles_stat_code_valid` (`supabase/migrations/20261203000300_helper_host_titles.sql:9`):

- `auto` → `bonus_points = 0`, `stat_code is null`, `stat_mode = 'none'`.
- `common` / `event` → `bonus_points between 1 and 3`, and either `stat_mode = 'all'` with no stat, or a single `stat_code`.

---

## 3. The seeded catalog

Current active titles, exactly as seeded in [`supabase/seed.sql:45`](../supabase/seed.sql):

| Code | Name | Kind | Bonus | Stat | Cosmetic | Scope | How it is awarded |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `helper` | Helper | `common` | +1 | All stats (`stat_mode = all`) | No | Any event | Organizer assigns via `assign_event_title` |
| `host` | Host | `common` | +2 | CHA (`stat_mode = none`) | No | Any event | Organizer assigns via `assign_event_title` |
| `first_step` | First Step | `auto` | 0 | — | Yes | Profile / season | Automatic: first positive point award |
| `apprentice` | Apprentice | `auto` | 0 | — | Yes | Profile / season | Automatic: character reaches level 3 |

Localized names live at `catalog.titles.<code>` in `src/i18n/locales/en.ts` and `zh-CN.ts`; `localizedTitleName()` falls back to the DB `name` when no translation exists.

---

## 4. Event titles

Event titles are not in the seed. Organizers create them per event with `public.create_event_title(event_id, name, bonus_points, stat_code)` (`supabase/migrations/20261203170000_event_ownership_and_admin_delete.sql:565`):

- `bonus_points` must be 1–3.
- `stat_code` is required (single stat).
- Stored with `kind = 'event'`, `stat_mode = 'none'`, `is_cosmetic = false`, and a generated `event:<event-id>:<hash>` code.
- Listed in the event detail and assignment pickers, and deleted with the event (`on delete cascade`).
- The `event` kind is a data/scoping distinction only. The UI renders these titles with the same Title chip, legend, and profile group as common titles.

---

## 5. Legacy archived titles

These common titles were retired on 2026-12-03 (`supabase/migrations/20261203000300_helper_host_titles.sql:21`) and replaced by Helper and Host:

| Code | Former name |
| --- | --- |
| `volunteer` | Volunteer |
| `judge` | Judge |
| `organizer` | Organizer |
| `mvp` | MVP |

They are archived (`archived_at` set), not deleted, so old point awards and profile titles keep their history. They can no longer be assigned.

---

## 6. Award rules

### Manual (common and event titles)

`public.assign_event_title(event_id, profile_id, title_id)` (`supabase/migrations/20261205130000_title_assignment_rules.sql:4`):

- Only the event's organizer/admin can assign.
- The season must be active.
- Automatic (`auto`) titles cannot be assigned manually; archived titles cannot be assigned.
- An `event` title must belong to the target event.
- The member must have joined and attended the event.
- Bonus must be 1–3; exactly one stat unless `stat_mode = 'all'`.
- At most **2 titles per event**, with a combined **+6** cap.
- Undo join removes that event's title awards.

### Automatic (cosmetic)

`private.award_auto_titles(...)` (`supabase/migrations/20261202000100_functions.sql:272`) awards, once per profile per season:

| Code | Unlock condition |
| --- | --- |
| `first_step` | The character has at least one non-revoked award with `points > 0`. |
| `apprentice` | The character's level is ≥ 3. |

`apprentice` is a cosmetic achievement at level 3. It is not one of the four evolution stages; the stages are Novice, Adept, Champion, and Awakened.

Auto awards write a `source = 'auto'`, `points = 0` ledger row and a `profile_titles` row, and are never revocable.

---

## 7. Where titles surface

- Data access: `src/lib/api.ts` selects from `titles` for assignment pickers and display; auto titles are fetched by id when building profile/title history.
- Presentation: `src/components/TitleChip.tsx` renders individual chips and the `TitleLegend`. Kind label, icon, color tone, bonus range, and group heading come from `src/lib/titles.ts` (`TITLE_KINDS`, `TITLE_KIND_META`).
- Grouping: `src/features/profile/CharacterSheet.tsx` groups earned titles by `TITLE_KINDS` order.
- Celebration: newly awarded titles (including auto) trigger the congratulations card via `TitleAchievementWatcher` and `profile_titles.celebrated_at`.

---

## 8. Adding or changing a title

1. **New common or auto title:** insert a row in `supabase/seed.sql` (and a migration for existing deployments) following the `titles_stat_code_valid` rules.
2. **New auto title:** also add its code to the `array[...]` and eligibility branch in `private.award_auto_titles`.
3. **Display name:** optionally add `catalog.titles.<code>` to both locale files.
4. **New kind (rare):** update the Postgres `title_kind` enum, the `TitleKind` union in `src/types/db.ts`, `TITLE_KINDS` / `TITLE_KIND_META` in `src/lib/titles.ts`, and the check constraint.
5. **This document:** update the tables above in the same change.

---

## 9. Source of truth

| Concern | Authoritative file |
| --- | --- |
| Table, enum, constraints | `supabase/migrations/20261202000000_init.sql`, `20261203000300_helper_host_titles.sql` |
| Seeded active titles | `supabase/seed.sql` |
| Manual assignment rules | `supabase/migrations/20261205130000_title_assignment_rules.sql` |
| Event title creation | `supabase/migrations/20261203170000_event_ownership_and_admin_delete.sql` |
| Auto title unlocks | `supabase/migrations/20261202000100_functions.sql` |
| Client presentation metadata | `src/lib/titles.ts` |
