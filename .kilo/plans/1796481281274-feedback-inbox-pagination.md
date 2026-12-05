# Feedback Inbox Pagination + Non-Live Archive

## Goal

Make the admin feedback inbox scale beyond the current hard `limit 200`: paginate Open and Archive at 25/page with a true total count, keep resolved items reachable, and stop the Archive from polling every 30s (Open stays live). Include page clamping after resolve/restore so a shrinking list never strands the user on an empty page.

## Context / Current State

- `admin_app_feedback(p_view text)` returns all matching rows, ordered, with `limit 200` and no offset or total. Source: `supabase/migrations/20261205140000_feedback_public_images.sql:114-172`.
- The client passes only `p_view`: `src/lib/api.ts:691-696`; types at `src/types/db.ts:619-621`.
- `AdminFeedbackPage` renders `data.map(...)` with no paging: `src/features/feedback/AdminFeedbackPage.tsx:201-266`.
- The hook keys only by view and uses `liveSwrOptions` (30s `refreshInterval`): `src/lib/api.ts:1111-1117`, `:1019-1022`; global `revalidateOnFocus: true` at `src/app/providers.tsx:20`.
- The repo already has the desired pattern to mirror: `admin_user_directory` (`supabase/migrations/20261205120000_admin_user_directory.sql:18-24`, `:56-57`, `:179`) and its client/types/UI (`src/lib/api.ts:769-782`, `src/types/db.ts:243-277`, `src/features/admin/UserDirectoryPage.tsx:29`, `:61-85`, `:276-300`).
- `app_feedback` has indexes on `created_at` and `profile_id` (`supabase/migrations/20261202001600_app_feedback.sql:15-16`) but none on `resolved_at`, which the archive filter/sort uses.

## Decisions

- Page size **25**, matching `UserDirectoryPage`.
- Paginate **both** views; API returns `{ rows, total }` derived from `total_count`.
- Archive is **non-live**: no `refreshInterval`, `revalidateOnFocus: false`; mutations still invalidate so it refreshes on next mount/after restore.
- Keys include view + limit + offset, mirroring `adminUsers` params stringify; invalidation uses a key-prefix predicate.
- Clamp the page in the UI after totals shrink (resolve/restore) instead of showing an empty page.

## Tasks

1. **Add migration** `supabase/migrations/20261205144000_feedback_pagination.sql` (timestamp after `20261205143000`):
   - `create index if not exists app_feedback_resolved_at_idx on public.app_feedback (resolved_at desc) where resolved_at is not null;`
   - `drop function if exists public.admin_app_feedback(text);` (return type changes, so `create or replace` is not allowed).
   - Recreate with `p_view text default 'open', p_limit integer default 25, p_offset integer default 0`.
   - Return table = existing 13 columns plus `total_count integer`.
   - Body: keep the same admin/view validation; clamp `v_limit := greatest(1, least(coalesce(p_limit, 25), 100)); v_offset := greatest(0, coalesce(p_offset, 0));`.
   - Select the existing columns plus `(count(*) over())::integer as total_count`; keep the existing `order by`; replace `limit 200` with `limit v_limit offset v_offset`.
   - Re-apply `revoke all ... from public, anon;` and `grant execute ... to authenticated;`.
   - Note: `count(*) over()` is evaluated before LIMIT/OFFSET, so it reports the full filtered total. An offset past the end returns zero rows (client must clamp; see task 6).

2. **Update types** in `src/types/db.ts`:
   - Add `total_count: number` to `AdminAppFeedbackRow` (`:224-238`).
   - Add `AdminAppFeedbackResult { rows: AdminAppFeedbackRow[]; total: number }` (mirror `AdminUserDirectoryResult`).
   - Update `admin_app_feedback` Args to `{ p_view?: FeedbackView; p_limit?: number; p_offset?: number }` and keep `Returns: AdminAppFeedbackRow[]` (`:619-621`).

3. **Update API** in `src/lib/api.ts`:
   - Change `swrKeys.adminFeedback` (`:64`) to include pagination, e.g. `(view, limit, offset) => \`admin-app-feedback:${view}:${limit}:${offset}\``.
   - `fetchAdminAppFeedback(view, params = {})` (`:691-696`): accept `{ limit?, offset? }`, pass `p_view`, `p_limit: params.limit ?? 25`, `p_offset: params.offset ?? 0`; unwrap rows and return `{ rows, total: rows[0]?.total_count ?? 0 }`.
   - `useAdminAppFeedback(view, params)` (`:1111-1117`): build the key from view+limit+offset; choose options per view — Open uses `liveSwrOptions`; Archive uses a new `archiveSwrOptions = { keepPreviousData: true, revalidateOnFocus: false }`.
   - `invalidateAdminFeedback` (`:1001-1005`): replace the two explicit keys with a predicate `void mutate((key) => typeof key === "string" && key.startsWith("admin-app-feedback:"))`; keep the `admin-user:` predicate. (`invalidateAdminMember` at `:1010` already uses that prefix.)

4. **Update i18n** in `src/i18n/locales/en.ts` and `src/i18n/locales/zh-CN.ts` (`feedback` block, en `:522-601`, zh `:496-576`):
   - Add `showing: "Showing {{from}}–{{to}} of {{total}}"`, `previous: "Previous"`, `next: "Next"` (zh: `显示 {{from}}–{{to}}，共 {{total}} 条`, `上一页`, `下一页`).

5. **Update `AdminFeedbackPage`** `src/features/feedback/AdminFeedbackPage.tsx`:
   - Add `const PAGE_SIZE = 25;` and `const [page, setPage] = useState(0);`.
   - Reset `page` to 0 when `view` changes (set it in the tab `onValueChange` alongside `setView`, or a `useEffect` on `view`).
   - Call `useAdminAppFeedback(view, { limit: PAGE_SIZE, offset: page * PAGE_SIZE })`.
   - Derive `const rows = data?.rows ?? []` and `const total = data?.total ?? 0`; replace `data.length` / `data.map` with `total` / `rows`.
   - Keep the loading/error/empty guards; empty state shows when `data && total === 0`.
   - Add the footer from `UserDirectoryPage.tsx:276-300`: `from`/`to` from `total` and `page`, Prev disabled at `page === 0`, Next disabled when `(page + 1) * PAGE_SIZE >= total`.
   - Add a clamp effect: once not loading, if `page > 0` and (`total === 0` or `page * PAGE_SIZE >= total`), set `page` to `max(0, ceil(total / PAGE_SIZE) - 1)`. Guard to avoid loops.
   - Refresh button behavior stays `mutate()` (current page only).

6. **Tests** in `supabase/tests/app_feedback.test.sql` (and keep `feedback_resolution.test.sql` passing):
   - Existing `select count(*)` / `select *` calls keep working via the default limit 25.
   - Add explicit pagination assertions using the existing seeded rows (3 open): `admin_app_feedback('open', 2, 0)` returns 2 rows with `total_count = 3`; `admin_app_feedback('open', 2, 2)` returns 1 row with `total_count = 3`; `limit 0`/negative clamps to 1; `offset` past the end returns 0 rows.
   - Confirm archive pagination after resolve in `feedback_resolution.test.sql` still counts correctly.

7. **Changelog** `CHANGELOG.md`: add a bullet under `## [Unreleased]` → `### Changed` (e.g. "The admin feedback inbox is paginated 25 items per page with a total count, and the archive no longer auto-refreshes, so resolved feedback stays reachable without extra polling."). No version bump (not a release).

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm test`
- If local Supabase is available: `npm run db:reset && npm run db:test` (runs the updated SQL tests).
- Manual (dev): seed >25 feedback rows; verify Open and Archive show 25/page, footer counts and Prev/Next bounds, page resets on tab switch; resolve items on the last page and confirm the page clamps; in DevTools Network confirm the Archive makes no 30s request and no fetch on window focus, while Open still polls.

## Risks / Notes

- Dropping/recreating `admin_app_feedback` briefly removes privileges; re-grant in the same migration (transactional).
- `count(*) over()` as `bigint` cast to `integer` is safe for realistic volumes and keeps the TS type `number`.
- With `keepPreviousData: true`, changing page briefly shows the prior page while the next loads; acceptable and consistent with the directory.
- Archive freshness relies on invalidation plus SWR's default revalidate-on-mount; after resolve (open view) the archive cache is invalidated and refetched the next time the tab is opened.

## Out of Scope

- Search/filter/sort for feedback.
- Converting the tabs into a collapsible archive UI (the earlier UX question); pagination works with either.
- Bumping the Open view off live polling; only the Archive becomes non-live.
