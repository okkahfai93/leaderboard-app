-- Recurring events: materialize each occurrence as a normal events row linked
-- to an event_series template. Organizers create and revise series through
-- security-definer RPCs so a series and its occurrences stay consistent.

alter table public.community_settings
  add column if not exists time_zone text not null default 'Asia/Kuala_Lumpur';

alter table public.community_settings
  drop constraint if exists community_settings_time_zone_length;
alter table public.community_settings
  add constraint community_settings_time_zone_length
  check (char_length(time_zone) between 1 and 64);

grant select (time_zone) on public.community_settings to anon, authenticated;

create table public.event_series (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  event_type_id uuid references public.event_types (id) on delete set null,
  title text not null,
  description text,
  location text,
  first_starts_at timestamptz not null,
  duration_minutes integer not null,
  time_zone text not null,
  rrule text not null,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_series_title_length check (char_length(title) between 1 and 100),
  constraint event_series_duration_positive check (duration_minutes > 0),
  constraint event_series_time_zone_length check (char_length(time_zone) between 1 and 64),
  constraint event_series_rrule_length check (char_length(rrule) between 1 and 1000)
);

create index event_series_season_idx on public.event_series (season_id);

create trigger event_series_touch_updated_at
  before update on public.event_series
  for each row execute function private.touch_updated_at();

alter table public.events
  add column if not exists series_id uuid references public.event_series (id) on delete set null;
alter table public.events
  add column if not exists series_starts_at timestamptz;

alter table public.events
  drop constraint if exists events_series_link_valid;
alter table public.events
  add constraint events_series_link_valid
  check (series_starts_at is null or series_id is not null);

create unique index if not exists events_series_occurrence_unique_idx
  on public.events (series_id, series_starts_at)
  where series_id is not null and series_starts_at is not null;

create index if not exists events_series_starts_idx
  on public.events (series_id, starts_at);

alter table public.event_series enable row level security;

grant select, insert, update, delete on public.event_series to authenticated;
grant delete on public.events to authenticated;

create policy "event series readable"
  on public.event_series for select
  to authenticated
  using (true);

create policy "organizers create event series"
  on public.event_series for insert
  to authenticated
  with check (private.is_staff());

create policy "organizers update event series"
  on public.event_series for update
  to authenticated
  using (private.is_staff())
  with check (private.is_staff());

create policy "organizers delete event series"
  on public.event_series for delete
  to authenticated
  using (private.is_staff());

create policy "organizers delete events"
  on public.events for delete
  to authenticated
  using (private.is_staff());

create or replace function private.validate_series_occurrences(
  p_season public.seasons,
  p_occurrence_starts timestamptz[],
  p_duration_minutes integer,
  p_min_start timestamptz
)
returns void
language plpgsql
set search_path = public, private
as $$
begin
  if p_occurrence_starts is null or cardinality(p_occurrence_starts) < 1 then
    raise exception 'At least one occurrence is required';
  end if;
  if cardinality(p_occurrence_starts) > 200 then
    raise exception 'A recurring event cannot have more than 200 occurrences';
  end if;
  if p_duration_minutes is null or p_duration_minutes < 1 then
    raise exception 'Event duration must be positive';
  end if;

  if exists (
    select 1
    from unnest(p_occurrence_starts) with ordinality as t(start_at, ord)
    where start_at is null
       or start_at < p_season.starts_at
       or start_at + make_interval(mins => p_duration_minutes) > p_season.ends_at
       or (p_min_start is not null and start_at < p_min_start)
  ) then
    raise exception 'Occurrences must fit inside the season';
  end if;

  if exists (
    select 1
    from (
      select start_at, lag(start_at) over (order by ord) as previous_start
      from unnest(p_occurrence_starts) with ordinality as t(start_at, ord)
    ) s
    where previous_start is not null and start_at <= previous_start
  ) then
    raise exception 'Occurrences must be in ascending order';
  end if;
end;
$$;

create or replace function public.create_event_series(
  p_season_id uuid,
  p_event_type_id uuid,
  p_title text,
  p_description text,
  p_location text,
  p_time_zone text,
  p_rrule text,
  p_duration_minutes integer,
  p_occurrence_starts timestamptz[]
)
returns public.event_series
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_series public.event_series;
  v_season public.seasons;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;

  if p_title is null or char_length(trim(p_title)) < 1 or char_length(trim(p_title)) > 100 then
    raise exception 'Event title must be between 1 and 100 characters';
  end if;
  if p_rrule is null or char_length(trim(p_rrule)) < 1 or char_length(p_rrule) > 1000 then
    raise exception 'Invalid recurrence rule';
  end if;
  if p_time_zone is null or char_length(trim(p_time_zone)) < 1 or char_length(p_time_zone) > 64 then
    raise exception 'Invalid time zone';
  end if;

  select * into v_season from public.seasons where id = p_season_id;
  if not found then
    raise exception 'Season not found';
  end if;
  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  perform private.validate_series_occurrences(
    v_season, p_occurrence_starts, p_duration_minutes, null
  );

  insert into public.event_series (
    season_id, event_type_id, title, description, location,
    first_starts_at, duration_minutes, time_zone, rrule, created_by
  ) values (
    p_season_id, p_event_type_id, trim(p_title), nullif(trim(p_description), ''),
    nullif(trim(p_location), ''), p_occurrence_starts[1], p_duration_minutes,
    p_time_zone, p_rrule, auth.uid()
  ) returning * into v_series;

  insert into public.events (
    season_id, event_type_id, title, description, location,
    starts_at, ends_at, status, series_id, series_starts_at, created_by
  )
  select
    p_season_id, p_event_type_id, trim(p_title), nullif(trim(p_description), ''),
    nullif(trim(p_location), ''), t.start_at,
    t.start_at + make_interval(mins => p_duration_minutes),
    'published'::public.event_status, v_series.id, t.start_at, auth.uid()
  from unnest(p_occurrence_starts) with ordinality as t(start_at, ord)
  order by t.ord;

  return v_series;
end;
$$;

create or replace function public.revise_event_series(
  p_series_id uuid,
  p_mode text,
  p_cutoff timestamptz,
  p_event_type_id uuid,
  p_title text,
  p_description text,
  p_location text,
  p_time_zone text,
  p_rrule text,
  p_duration_minutes integer,
  p_occurrence_starts timestamptz[]
)
returns public.event_series
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_old_series public.event_series;
  v_target_series public.event_series;
  v_season public.seasons;
  v_cutoff timestamptz;
  v_existing_count integer;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;
  if p_mode not in ('following', 'all') then
    raise exception 'Invalid recurrence edit scope';
  end if;
  if p_title is null or char_length(trim(p_title)) < 1 or char_length(trim(p_title)) > 100 then
    raise exception 'Event title must be between 1 and 100 characters';
  end if;
  if p_rrule is null or char_length(trim(p_rrule)) < 1 or char_length(p_rrule) > 1000 then
    raise exception 'Invalid recurrence rule';
  end if;
  if p_time_zone is null or char_length(trim(p_time_zone)) < 1 or char_length(p_time_zone) > 64 then
    raise exception 'Invalid time zone';
  end if;

  select * into v_old_series from public.event_series where id = p_series_id;
  if not found then
    raise exception 'Event series not found';
  end if;

  select * into v_season from public.seasons where id = v_old_series.season_id;
  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  v_cutoff := greatest(coalesce(p_cutoff, now()), now());

  perform private.validate_series_occurrences(
    v_season, p_occurrence_starts, p_duration_minutes, v_cutoff
  );

  if p_mode = 'following' then
    insert into public.event_series (
      season_id, event_type_id, title, description, location,
      first_starts_at, duration_minutes, time_zone, rrule, created_by
    ) values (
      v_old_series.season_id, p_event_type_id, trim(p_title), nullif(trim(p_description), ''),
      nullif(trim(p_location), ''), p_occurrence_starts[1], p_duration_minutes,
      p_time_zone, p_rrule, auth.uid()
    ) returning * into v_target_series;
  else
    update public.event_series
    set event_type_id = p_event_type_id,
        title = trim(p_title),
        description = nullif(trim(p_description), ''),
        location = nullif(trim(p_location), ''),
        first_starts_at = p_occurrence_starts[1],
        duration_minutes = p_duration_minutes,
        time_zone = p_time_zone,
        rrule = p_rrule
    where id = p_series_id
    returning * into v_target_series;
  end if;

  drop table if exists pg_temp._recurring_event_remap;
  create temporary table _recurring_event_remap on commit drop as
  select id, row_number() over (order by starts_at, id) as rn
  from public.events
  where series_id = p_series_id
    and starts_at >= v_cutoff;

  select coalesce(max(rn), 0) into v_existing_count from _recurring_event_remap;

  update public.events e
  set series_id = null,
      series_starts_at = null
  from _recurring_event_remap r
  where e.id = r.id;

  with incoming as (
    select start_at, row_number() over (order by ord) as rn
    from unnest(p_occurrence_starts) with ordinality as t(start_at, ord)
  )
  update public.events e
  set series_id = v_target_series.id,
      series_starts_at = i.start_at,
      starts_at = i.start_at,
      ends_at = i.start_at + make_interval(mins => p_duration_minutes),
      event_type_id = p_event_type_id,
      title = trim(p_title),
      description = nullif(trim(p_description), ''),
      location = nullif(trim(p_location), '')
  from _recurring_event_remap r
  join incoming i on i.rn = r.rn
  where e.id = r.id;

  delete from public.events e
  using _recurring_event_remap r
  where e.id = r.id
    and r.rn > cardinality(p_occurrence_starts);

  with incoming as (
    select start_at, row_number() over (order by ord) as rn
    from unnest(p_occurrence_starts) with ordinality as t(start_at, ord)
  )
  insert into public.events (
    season_id, event_type_id, title, description, location,
    starts_at, ends_at, status, series_id, series_starts_at, created_by
  )
  select
    v_target_series.season_id, p_event_type_id, trim(p_title), nullif(trim(p_description), ''),
    nullif(trim(p_location), ''), i.start_at,
    i.start_at + make_interval(mins => p_duration_minutes),
    'published'::public.event_status, v_target_series.id, i.start_at, auth.uid()
  from incoming i
  where i.rn > v_existing_count
  order by i.rn;

  if p_mode = 'following'
     and not exists (select 1 from public.events where series_id = p_series_id) then
    delete from public.event_series where id = p_series_id;
  end if;

  return v_target_series;
end;
$$;

create or replace function public.delete_event_occurrences(
  p_event_id uuid,
  p_scope text
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_count integer := 0;
  v_cutoff timestamptz;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;
  if p_scope not in ('this', 'following', 'all') then
    raise exception 'Invalid delete scope';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  if p_scope = 'this' or v_event.series_id is null then
    if v_event.starts_at <= now() then
      raise exception 'Past events cannot be deleted';
    end if;
    delete from public.events where id = v_event.id;
    get diagnostics v_count = row_count;

    if v_event.series_id is not null
       and not exists (select 1 from public.events where series_id = v_event.series_id) then
      delete from public.event_series where id = v_event.series_id;
    end if;

    return v_count;
  end if;

  if p_scope = 'following' then
    v_cutoff := greatest(coalesce(v_event.series_starts_at, v_event.starts_at), now());
  else
    v_cutoff := now();
  end if;

  delete from public.events
  where series_id = v_event.series_id
    and starts_at >= v_cutoff;
  get diagnostics v_count = row_count;

  if not exists (select 1 from public.events where series_id = v_event.series_id) then
    delete from public.event_series where id = v_event.series_id;
  end if;

  return v_count;
end;
$$;

revoke all on function private.validate_series_occurrences(public.seasons, timestamptz[], integer, timestamptz)
  from public, anon, authenticated;
revoke all on function public.create_event_series(uuid, uuid, text, text, text, text, text, integer, timestamptz[])
  from public, anon;
revoke all on function public.revise_event_series(uuid, text, timestamptz, uuid, text, text, text, text, text, integer, timestamptz[])
  from public, anon;
revoke all on function public.delete_event_occurrences(uuid, text)
  from public, anon;

grant execute on function public.create_event_series(uuid, uuid, text, text, text, text, text, integer, timestamptz[])
  to authenticated;
grant execute on function public.revise_event_series(uuid, text, timestamptz, uuid, text, text, text, text, text, integer, timestamptz[])
  to authenticated;
grant execute on function public.delete_event_occurrences(uuid, text)
  to authenticated;
