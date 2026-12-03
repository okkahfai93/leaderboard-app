-- Stable logical identity for a recurring event across "This and following"
-- revisions. Each event_series row keeps a series_group_id that survives
-- creation of a replacement series row, and each materialized occurrence keeps
-- the same id so detached single-occurrence edits stay in the group.

alter table public.event_series
  add column if not exists series_group_id uuid;

update public.event_series
  set series_group_id = id
  where series_group_id is null;

alter table public.event_series
  alter column series_group_id set default gen_random_uuid();
alter table public.event_series
  alter column series_group_id set not null;

create index if not exists event_series_group_idx
  on public.event_series (series_group_id);

alter table public.events
  add column if not exists series_group_id uuid;

update public.events e
  set series_group_id = s.series_group_id
  from public.event_series s
  where e.series_id = s.id
    and e.series_group_id is null;

create index if not exists events_series_group_starts_idx
  on public.events (series_group_id, starts_at)
  where series_group_id is not null;
