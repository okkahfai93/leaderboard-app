-- Recurring occurrences must start and end on the same local calendar date in
-- the series time zone. Also copy the logical series group id onto every
-- materialized occurrence and keep it across series revisions.

drop function if exists private.validate_series_occurrences(
  public.seasons, timestamptz[], integer, timestamptz
);

create or replace function private.validate_series_occurrences(
  p_season public.seasons,
  p_occurrence_starts timestamptz[],
  p_duration_minutes integer,
  p_min_start timestamptz,
  p_time_zone text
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
  if p_time_zone is null or char_length(trim(p_time_zone)) < 1 then
    raise exception 'Invalid time zone';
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

  if exists (
    select 1
    from unnest(p_occurrence_starts) as t(start_at)
    where (start_at at time zone p_time_zone)::date
          <> ((start_at + make_interval(mins => p_duration_minutes))
              at time zone p_time_zone)::date
  ) then
    raise exception 'Recurring occurrences must start and end on the same day';
  end if;
end;
$$;

create or replace function public.create_event_series(
  p_season_id uuid,
  p_primary_stat public.stat_code,
  p_secondary_stat public.stat_code,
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
    v_season, p_occurrence_starts, p_duration_minutes, null, p_time_zone
  );

  insert into public.event_series (
    season_id, primary_stat, secondary_stat, title, description, location,
    first_starts_at, duration_minutes, time_zone, rrule, created_by
  ) values (
    p_season_id, p_primary_stat, p_secondary_stat, trim(p_title), nullif(trim(p_description), ''),
    nullif(trim(p_location), ''), p_occurrence_starts[1], p_duration_minutes,
    p_time_zone, p_rrule, auth.uid()
  ) returning * into v_series;

  insert into public.events (
    season_id, primary_stat, secondary_stat, title, description, location,
    starts_at, ends_at, status, series_id, series_starts_at, series_group_id, created_by
  )
  select
    p_season_id, p_primary_stat, p_secondary_stat, trim(p_title), nullif(trim(p_description), ''),
    nullif(trim(p_location), ''), t.start_at,
    t.start_at + make_interval(mins => p_duration_minutes),
    'published'::public.event_status, v_series.id, t.start_at,
    v_series.series_group_id, auth.uid()
  from unnest(p_occurrence_starts) with ordinality as t(start_at, ord)
  order by t.ord;

  return v_series;
end;
$$;

create or replace function public.revise_event_series(
  p_series_id uuid,
  p_mode text,
  p_cutoff timestamptz,
  p_primary_stat public.stat_code,
  p_secondary_stat public.stat_code,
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
    v_season, p_occurrence_starts, p_duration_minutes, v_cutoff, p_time_zone
  );

  if p_mode = 'following' then
    insert into public.event_series (
      season_id, primary_stat, secondary_stat, title, description, location,
      first_starts_at, duration_minutes, time_zone, rrule, series_group_id, created_by
    ) values (
      v_old_series.season_id, p_primary_stat, p_secondary_stat, trim(p_title),
      nullif(trim(p_description), ''), nullif(trim(p_location), ''),
      p_occurrence_starts[1], p_duration_minutes, p_time_zone, p_rrule,
      v_old_series.series_group_id, auth.uid()
    ) returning * into v_target_series;
  else
    update public.event_series
    set primary_stat = p_primary_stat,
        secondary_stat = p_secondary_stat,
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
      series_group_id = v_target_series.series_group_id,
      starts_at = i.start_at,
      ends_at = i.start_at + make_interval(mins => p_duration_minutes),
      primary_stat = p_primary_stat,
      secondary_stat = p_secondary_stat,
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
    season_id, primary_stat, secondary_stat, title, description, location,
    starts_at, ends_at, status, series_id, series_starts_at, series_group_id, created_by
  )
  select
    v_target_series.season_id, p_primary_stat, p_secondary_stat, trim(p_title),
    nullif(trim(p_description), ''), nullif(trim(p_location), ''), i.start_at,
    i.start_at + make_interval(mins => p_duration_minutes),
    'published'::public.event_status, v_target_series.id, i.start_at,
    v_target_series.series_group_id, auth.uid()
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

revoke all on function private.validate_series_occurrences(
  public.seasons, timestamptz[], integer, timestamptz, text
) from public, anon, authenticated;
revoke all on function public.create_event_series(
  uuid, public.stat_code, public.stat_code, text, text, text, text, text, integer, timestamptz[]
) from public, anon;
revoke all on function public.revise_event_series(
  uuid, text, timestamptz, public.stat_code, public.stat_code, text, text, text, text, text, integer, timestamptz[]
) from public, anon;

grant execute on function public.create_event_series(
  uuid, public.stat_code, public.stat_code, text, text, text, text, text, integer, timestamptz[]
) to authenticated;
grant execute on function public.revise_event_series(
  uuid, text, timestamptz, public.stat_code, public.stat_code, text, text, text, text, text, integer, timestamptz[]
) to authenticated;
