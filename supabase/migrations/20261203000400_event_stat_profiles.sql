-- Replace event-type stat mappings with per-event primary/secondary stats.
-- General events have both stats null and split growth evenly across all four
-- stats. A primary-only event gives the primary 100%; a primary plus secondary
-- uses the fixed 60/40 split.

alter table public.events
  add column if not exists primary_stat public.stat_code,
  add column if not exists secondary_stat public.stat_code;

alter table public.event_series
  add column if not exists primary_stat public.stat_code,
  add column if not exists secondary_stat public.stat_code;

update public.events e
  set primary_stat = et.primary_stat,
      secondary_stat = et.secondary_stat
  from public.event_types et
  where e.event_type_id = et.id;

update public.event_series s
  set primary_stat = et.primary_stat,
      secondary_stat = et.secondary_stat
  from public.event_types et
  where s.event_type_id = et.id;

alter table public.events
  drop constraint if exists events_stat_pair_valid;
alter table public.events
  add constraint events_stat_pair_valid check (
    (primary_stat is null and secondary_stat is null)
    or (primary_stat is not null and (secondary_stat is null or secondary_stat <> primary_stat))
  );

alter table public.event_series
  drop constraint if exists event_series_stat_pair_valid;
alter table public.event_series
  add constraint event_series_stat_pair_valid check (
    (primary_stat is null and secondary_stat is null)
    or (primary_stat is not null and (secondary_stat is null or secondary_stat <> primary_stat))
  );

create or replace function private.event_stat_profile(
  p_primary public.stat_code,
  p_secondary public.stat_code
)
returns jsonb
language sql
immutable
as $$
  select case
    when p_primary is null then '{"mode":"all"}'::jsonb
    when p_secondary is null or p_secondary = p_primary then
      jsonb_build_object(
        'primary', p_primary::text,
        'secondary', null,
        'secondary_share', 0
      )
    else
      jsonb_build_object(
        'primary', p_primary::text,
        'secondary', p_secondary::text,
        'secondary_share', 40
      )
  end;
$$;

revoke all on function private.event_stat_profile(public.stat_code, public.stat_code)
  from public, anon, authenticated;

-- Base participation restore path only.
create or replace function public.award_attendance(
  p_event_id uuid,
  p_profile_id uuid,
  p_title_id uuid default null,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_season public.seasons;
  v_profile public.profiles;
  v_char public.characters;
  v_participant public.event_participants;
  v_event_profile jsonb;
  v_base_delta jsonb;
  v_base_award public.point_awards;
  v_previous_level integer;
  v_base_key text;
  v_auto_count integer := 0;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;

  if p_title_id is not null then
    raise exception 'Use assign_event_title to assign titles';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  select * into v_season from public.seasons where id = v_event.season_id;
  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  select * into v_profile from public.profiles where id = p_profile_id;
  if not found then
    raise exception 'Member not found';
  end if;

  -- Organizers do not award base participation; this RPC only restores an
  -- existing (revoked) participation award.
  if not exists (
    select 1
    from public.point_awards a
    join public.characters c on c.id = a.character_id
    where a.event_id = p_event_id
      and c.profile_id = p_profile_id
      and a.source = 'attendance'
  ) then
    raise exception 'Members join themselves; organizers can only restore a revoked participation';
  end if;

  insert into public.event_participants (event_id, profile_id, attendance_status)
  values (p_event_id, p_profile_id, 'attended')
  on conflict (event_id, profile_id) do update
    set attendance_status = 'attended',
        updated_at = now()
  returning * into v_participant;

  v_char := private.ensure_character_for(p_profile_id, v_event.season_id);
  v_previous_level := v_char.level;

  v_event_profile := private.event_stat_profile(v_event.primary_stat, v_event.secondary_stat);

  v_base_delta := private.compute_stat_delta(10, v_event_profile);
  v_base_key := format('event:%s:profile:%s:source:attendance', p_event_id, p_profile_id);

  insert into public.point_awards (
    season_id, character_id, event_id, source, points,
    stat_delta, stat_profile, dedupe_key, awarded_by
  )
  values (
    v_event.season_id, v_char.id, p_event_id, 'attendance', 10,
    v_base_delta, v_event_profile, v_base_key, auth.uid()
  )
  on conflict (dedupe_key) do update
    set points = excluded.points,
        stat_delta = excluded.stat_delta,
        stat_profile = excluded.stat_profile,
        awarded_by = excluded.awarded_by,
        revoked_at = null,
        revoked_by = null,
        revoked_reason = null
  returning * into v_base_award;

  v_char := private.recompute_character(v_char.id);
  v_auto_count := private.award_auto_titles(v_char, p_event_id, auth.uid());
  v_char := private.recompute_character(v_char.id);

  perform private.audit(
    auth.uid(),
    'award_attendance',
    'point_award',
    v_base_award.id,
    jsonb_build_object(
      'event_id', p_event_id,
      'profile_id', p_profile_id,
      'idempotency_key', p_idempotency_key,
      'base_points', 10,
      'previous_level', v_previous_level,
      'new_level', v_char.level
    )
  );

  return jsonb_build_object(
    'character', to_jsonb(v_char),
    'participant', to_jsonb(v_participant),
    'base_award_id', v_base_award.id,
    'title_award_id', null,
    'auto_titles_added', v_auto_count,
    'level_up', v_char.level > v_previous_level
  );
end;
$$;

create or replace function public.join_event(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_season public.seasons;
  v_profile public.profiles;
  v_participant public.event_participants;
  v_char public.characters;
  v_award public.point_awards;
  v_event_profile jsonb;
  v_base_delta jsonb;
  v_base_key text;
  v_previous_level integer;
  v_auto_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  if v_event.status = 'completed' then
    raise exception 'This event is closed';
  end if;

  select * into v_season from public.seasons where id = v_event.season_id for share;
  if v_season.status <> 'active' or v_season.ends_at <= now() then
    raise exception 'This season is closed';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if not found then
    raise exception 'Profile not found';
  end if;

  select a.* into v_award
    from public.point_awards a
    join public.characters c on c.id = a.character_id
    where a.event_id = p_event_id
      and c.profile_id = auth.uid()
      and a.source = 'attendance'
    order by a.created_at desc
    limit 1;

  if found then
    select * into v_participant
      from public.event_participants
      where event_id = p_event_id and profile_id = auth.uid();
    select * into v_char
      from public.characters
      where profile_id = auth.uid() and season_id = v_event.season_id;

    return jsonb_build_object(
      'already_joined', true,
      'revoked', v_award.revoked_at is not null,
      'revoked_reason', v_award.revoked_reason,
      'points', v_award.points,
      'level_up', false,
      'award_id', v_award.id,
      'participant', to_jsonb(v_participant),
      'character', to_jsonb(v_char)
    );
  end if;

  insert into public.event_participants (
    event_id, profile_id, rsvp_status, attendance_status
  )
  values (p_event_id, auth.uid(), 'going', 'attended')
  on conflict (event_id, profile_id) do update
    set rsvp_status = 'going',
        attendance_status = 'attended',
        updated_at = now()
  returning * into v_participant;

  v_char := private.ensure_character_for(auth.uid(), v_event.season_id);
  v_previous_level := v_char.level;

  v_event_profile := private.event_stat_profile(v_event.primary_stat, v_event.secondary_stat);

  v_base_delta := private.compute_stat_delta(10, v_event_profile);
  v_base_key := format('event:%s:profile:%s:source:attendance', p_event_id, auth.uid());

  insert into public.point_awards (
    season_id, character_id, event_id, source, points,
    stat_delta, stat_profile, dedupe_key, awarded_by
  )
  values (
    v_event.season_id, v_char.id, p_event_id, 'attendance', 10,
    v_base_delta, v_event_profile, v_base_key, auth.uid()
  )
  on conflict (dedupe_key) do nothing
  returning * into v_award;

  if v_award.id is null then
    select a.* into v_award
      from public.point_awards a
      join public.characters c on c.id = a.character_id
      where a.event_id = p_event_id
        and c.profile_id = auth.uid()
        and a.source = 'attendance'
      order by a.created_at desc
      limit 1;

    return jsonb_build_object(
      'already_joined', true,
      'revoked', coalesce(v_award.revoked_at is not null, false),
      'revoked_reason', v_award.revoked_reason,
      'points', coalesce(v_award.points, 0),
      'level_up', false,
      'award_id', v_award.id,
      'participant', to_jsonb(v_participant),
      'character', to_jsonb(v_char)
    );
  end if;

  v_char := private.recompute_character(v_char.id);
  v_auto_count := private.award_auto_titles(v_char, p_event_id, auth.uid());
  v_char := private.recompute_character(v_char.id);

  perform private.audit(
    auth.uid(),
    'join_event',
    'point_award',
    v_award.id,
    jsonb_build_object(
      'event_id', p_event_id,
      'profile_id', auth.uid(),
      'points', 10,
      'auto_titles_added', v_auto_count,
      'previous_level', v_previous_level,
      'new_level', v_char.level
    )
  );

  return jsonb_build_object(
    'already_joined', false,
    'revoked', false,
    'revoked_reason', null,
    'points', 10,
    'level_up', v_char.level > v_previous_level,
    'award_id', v_award.id,
    'participant', to_jsonb(v_participant),
    'character', to_jsonb(v_char)
  );
end;
$$;

create or replace function public.public_event_preview(p_event_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_season public.seasons;
  v_settings public.community_settings;
  v_participant public.event_participants;
  v_award public.point_awards;
  v_going integer := 0;
  v_joined integer := 0;
  v_viewer jsonb := null;
begin
  select * into v_event from public.events where id = p_event_id;
  if not found then
    return null;
  end if;

  select * into v_season from public.seasons where id = v_event.season_id;
  select * into v_settings from public.community_settings limit 1;

  select count(*) filter (where rsvp_status = 'going'),
         count(*) filter (where attendance_status = 'attended')
    into v_going, v_joined
    from public.event_participants
    where event_id = p_event_id;

  if auth.uid() is not null then
    select * into v_participant
      from public.event_participants
      where event_id = p_event_id and profile_id = auth.uid();

    select a.* into v_award
      from public.point_awards a
      join public.characters c on c.id = a.character_id
      where a.event_id = p_event_id
        and c.profile_id = auth.uid()
        and a.source = 'attendance'
      order by a.created_at desc
      limit 1;

    v_viewer := jsonb_build_object(
      'rsvp_status', v_participant.rsvp_status,
      'attendance_status', v_participant.attendance_status,
      'attendance_award', case
        when v_award.id is null then null
        else jsonb_build_object(
          'points', v_award.points,
          'revoked_at', v_award.revoked_at,
          'revoked_reason', v_award.revoked_reason
        )
      end
    );
  end if;

  return jsonb_build_object(
    'id', v_event.id,
    'title', v_event.title,
    'description', v_event.description,
    'location', v_event.location,
    'starts_at', v_event.starts_at,
    'ends_at', v_event.ends_at,
    'status', v_event.status,
    'primary_stat', v_event.primary_stat,
    'secondary_stat', v_event.secondary_stat,
    'season_status', v_season.status,
    'community', jsonb_build_object('name', v_settings.name, 'slug', v_settings.slug),
    'going_count', v_going,
    'joined_count', v_joined,
    'joinable', v_event.status = 'published'
      and v_season.status = 'active'
      and v_season.ends_at > now(),
    'viewer', v_viewer
  );
end;
$$;

-- Replace the series RPCs with per-event stat arguments.
drop function if exists public.create_event_series(
  uuid, uuid, text, text, text, text, text, integer, timestamptz[]
);
drop function if exists public.revise_event_series(
  uuid, text, timestamptz, uuid, text, text, text, text, text, integer, timestamptz[]
);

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
    v_season, p_occurrence_starts, p_duration_minutes, null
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
    starts_at, ends_at, status, series_id, series_starts_at, created_by
  )
  select
    p_season_id, p_primary_stat, p_secondary_stat, trim(p_title), nullif(trim(p_description), ''),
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
    v_season, p_occurrence_starts, p_duration_minutes, v_cutoff
  );

  if p_mode = 'following' then
    insert into public.event_series (
      season_id, primary_stat, secondary_stat, title, description, location,
      first_starts_at, duration_minutes, time_zone, rrule, created_by
    ) values (
      v_old_series.season_id, p_primary_stat, p_secondary_stat, trim(p_title),
      nullif(trim(p_description), ''), nullif(trim(p_location), ''),
      p_occurrence_starts[1], p_duration_minutes, p_time_zone, p_rrule, auth.uid()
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
    starts_at, ends_at, status, series_id, series_starts_at, created_by
  )
  select
    v_target_series.season_id, p_primary_stat, p_secondary_stat, trim(p_title),
    nullif(trim(p_description), ''), nullif(trim(p_location), ''), i.start_at,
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

-- Remove the old event-type path.
drop function if exists private.resolve_stat_profile(public.title_stat_mode, uuid, uuid);

alter table public.events drop column if exists event_type_id;
alter table public.event_series drop column if exists event_type_id;
drop table if exists public.event_types;
