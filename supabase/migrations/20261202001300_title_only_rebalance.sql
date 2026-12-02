-- Title-only bonuses, baseline 1 stats, and the 12-week progression curve.

-- Baseline stats -------------------------------------------------------------

alter table public.characters
  alter column stat_totals set default '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb,
  alter column total_stat_points set default 4;

-- Title schema ---------------------------------------------------------------

alter table public.titles add column if not exists stat_code public.stat_code;

update public.titles set bonus_points = 2, stat_code = 'cha', stat_mode = 'none' where code = 'volunteer';
update public.titles set bonus_points = 3, stat_code = 'int', stat_mode = 'none' where code = 'judge';
update public.titles set bonus_points = 3, stat_code = 'int', stat_mode = 'none' where code = 'organizer';
update public.titles set bonus_points = 2, stat_code = 'cha', stat_mode = 'none' where code = 'mvp';
update public.titles set bonus_points = 0, stat_code = null, stat_mode = 'none' where kind = 'auto';

-- Any other common title keeps a valid 1–3 bonus and falls back to CHA.
update public.titles
  set bonus_points = greatest(1, least(3, bonus_points)),
      stat_code = coalesce(stat_code, 'cha'),
      stat_mode = 'none'
  where kind = 'common';

update public.titles t
  set bonus_points = greatest(1, least(3, t.bonus_points)),
      stat_code = coalesce(
        (
          select et.primary_stat
          from public.events e
          join public.event_types et on et.id = e.event_type_id
          where e.id = t.event_id
        ),
        'cha'
      ),
      stat_mode = 'none'
  where t.kind = 'event';

alter table public.titles drop constraint if exists titles_bonus_range;
alter table public.titles
  add constraint titles_bonus_range check (bonus_points between 0 and 3);
alter table public.titles
  add constraint titles_stat_code_valid check (
    (kind = 'auto' and bonus_points = 0 and stat_code is null)
    or (kind in ('common', 'event') and bonus_points between 1 and 3 and stat_code is not null)
  );

create or replace function private.title_stat_profile(p_stat_code public.stat_code)
returns jsonb
language sql
immutable
as $$
  select case
    when p_stat_code is null then '{}'::jsonb
    else jsonb_build_object(
      'primary', p_stat_code::text,
      'secondary', null,
      'secondary_share', 0
    )
  end;
$$;

-- Level and stage thresholds -------------------------------------------------

-- Typed events split the 10 base points 6/4 between primary and secondary.
-- General events stay an even all-round split. Only migrate the old 70/30 default;
-- organizers who already chose a different share keep it.
alter table public.event_types alter column secondary_share set default 40;
update public.event_types
  set secondary_share = 40
  where secondary_share = 30;

delete from public.level_thresholds;
insert into public.level_thresholds (level, min_points) values
  (1, 0), (2, 10), (3, 20), (4, 35), (5, 50),
  (6, 65), (7, 80), (8, 95), (9, 110), (10, 120);

alter table public.stage_thresholds add column if not exists min_total_stat numeric(10, 2);
alter table public.stage_thresholds add column if not exists min_events integer not null default 0;

delete from public.stage_thresholds;
insert into public.stage_thresholds (
  stage, min_level, min_stat, stat_count, sort_order, min_total_stat, min_events
) values
  ('novice', 1, null, 0, 1, null, 0),
  ('apprentice', 3, null, 0, 2, null, 0),
  ('adept', 5, null, 0, 3, 16, 0),
  ('veteran', 7, null, 0, 4, 24, 0),
  ('champion', 9, null, 0, 5, 31, 0),
  ('awakened', 10, null, 0, 6, 34, 12);

drop function if exists private.stage_for(integer, jsonb);

create or replace function private.stage_for(
  p_level integer,
  p_stats jsonb,
  p_total_stat numeric,
  p_attended_events integer
)
returns text
language sql
stable
security definer
set search_path = public, private
as $$
  select coalesce(
    (
      select st.stage
      from public.stage_thresholds st
      where st.min_level <= greatest(coalesce(p_level, 1), 1)
        and (st.min_total_stat is null or greatest(coalesce(p_total_stat, 0), 0) >= st.min_total_stat)
        and (st.min_events = 0 or greatest(coalesce(p_attended_events, 0), 0) >= st.min_events)
      order by st.min_level desc, st.sort_order desc
      limit 1
    ),
    'novice'
  );
$$;

revoke all on function private.stage_for(integer, jsonb, numeric, integer) from public, anon, authenticated;
revoke all on function private.title_stat_profile(public.stat_code) from public, anon, authenticated;

-- Recompute from the ledger with baseline 1 and attended-event gating --------

create or replace function private.recompute_character(p_character_id uuid)
returns public.characters
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_char public.characters;
  v_points integer;
  v_str numeric := 0;
  v_dex numeric := 0;
  v_int numeric := 0;
  v_cha numeric := 0;
  v_stats jsonb;
  v_total numeric := 0;
  v_level integer;
  v_stage text;
  v_attended integer := 0;
begin
  select * into v_char from public.characters where id = p_character_id for update;
  if not found then
    raise exception 'Character % not found', p_character_id;
  end if;

  -- Retired characters and their snapshots are immutable.
  if v_char.status <> 'active' then
    return v_char;
  end if;

  select coalesce(sum(a.points) filter (where a.points > 0), 0)
    into v_points
    from public.point_awards a
    where a.character_id = p_character_id
      and a.revoked_at is null;

  select
    greatest(0, coalesce(sum((a.stat_delta ->> 'str')::numeric), 0)),
    greatest(0, coalesce(sum((a.stat_delta ->> 'dex')::numeric), 0)),
    greatest(0, coalesce(sum((a.stat_delta ->> 'int')::numeric), 0)),
    greatest(0, coalesce(sum((a.stat_delta ->> 'cha')::numeric), 0))
    into v_str, v_dex, v_int, v_cha
    from public.point_awards a
    where a.character_id = p_character_id
      and a.revoked_at is null;

  select count(*)
    into v_attended
    from public.point_awards a
    where a.character_id = p_character_id
      and a.source = 'attendance'
      and a.revoked_at is null;

  v_str := 1 + v_str;
  v_dex := 1 + v_dex;
  v_int := 1 + v_int;
  v_cha := 1 + v_cha;

  v_stats := jsonb_build_object(
    'str', round(v_str, 2),
    'dex', round(v_dex, 2),
    'int', round(v_int, 2),
    'cha', round(v_cha, 2)
  );
  v_total := round(v_str + v_dex + v_int + v_cha, 2);
  v_level := private.level_for_points(v_points);
  v_stage := private.stage_for(v_level, v_stats, v_total, v_attended);

  update public.characters
    set positive_points = greatest(v_points, 0),
        level = v_level,
        stat_totals = v_stats,
        total_stat_points = v_total,
        stage = v_stage
    where id = p_character_id
    returning * into v_char;

  return v_char;
end;
$$;

create or replace function private.ensure_character_for(p_profile_id uuid, p_season_id uuid)
returns public.characters
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_season public.seasons;
  v_char public.characters;
begin
  select * into v_season from public.seasons where id = p_season_id;
  if not found then
    raise exception 'Season not found';
  end if;
  if v_season.status <> 'active' then
    raise exception 'Season is not active';
  end if;

  select * into v_char
    from public.characters
    where profile_id = p_profile_id and season_id = p_season_id;
  if found then
    return v_char;
  end if;

  v_char := null;

  insert into public.characters (
    profile_id, season_id, status, positive_points, level, stat_totals,
    total_stat_points, stage, avatar_seed
  )
  values (
    p_profile_id,
    p_season_id,
    'active',
    0,
    1,
    '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb,
    4,
    'novice',
    substr(md5(p_profile_id::text || ':' || p_season_id::text), 1, 16)
  )
  on conflict (profile_id, season_id) do nothing
  returning * into v_char;

  if v_char.id is null then
    select * into v_char
      from public.characters
      where profile_id = p_profile_id and season_id = p_season_id;
  end if;

  return v_char;
end;
$$;

-- Title assignment RPC -------------------------------------------------------

create or replace function public.assign_event_title(
  p_event_id uuid,
  p_profile_id uuid,
  p_title_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_season public.seasons;
  v_title public.titles;
  v_char public.characters;
  v_participant public.event_participants;
  v_award public.point_awards;
  v_title_profile jsonb;
  v_title_delta jsonb;
  v_title_key text;
  v_existing_count integer := 0;
  v_existing_points integer := 0;
  v_previous_level integer;
  v_titles jsonb;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  select * into v_season from public.seasons where id = v_event.season_id;
  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  select * into v_title from public.titles where id = p_title_id;
  if not found then
    raise exception 'Title not found';
  end if;
  if v_title.kind = 'auto' then
    raise exception 'Automatic titles cannot be assigned manually';
  end if;
  if v_title.kind = 'event' and v_title.event_id <> p_event_id then
    raise exception 'This title belongs to a different event';
  end if;
  if v_title.bonus_points < 1 or v_title.bonus_points > 3 then
    raise exception 'Title points must be between 1 and 3';
  end if;
  if v_title.stat_code is null then
    raise exception 'A title must assign exactly one stat';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'Organizers cannot assign a bonus title to themselves';
  end if;

  select c.*
    into v_char
    from public.characters c
    join public.point_awards a on a.character_id = c.id
    where c.profile_id = p_profile_id
      and c.season_id = v_event.season_id
      and a.event_id = p_event_id
      and a.source = 'attendance'
      and a.revoked_at is null
    limit 1;

  if v_char.id is null then
    raise exception 'This member has no active participation for the event';
  end if;

  select count(*), coalesce(sum(points), 0)
    into v_existing_count, v_existing_points
    from public.point_awards a
    where a.character_id = v_char.id
      and a.event_id = p_event_id
      and a.source = 'title'
      and a.revoked_at is null
      and a.title_id is distinct from p_title_id;

  if v_existing_count >= 2 then
    raise exception 'A member can receive at most two titles per event';
  end if;
  if v_existing_points + v_title.bonus_points > 6 then
    raise exception 'Combined title points for an event cannot exceed 6';
  end if;

  v_previous_level := v_char.level;

  v_title_profile := private.title_stat_profile(v_title.stat_code);
  v_title_delta := private.compute_stat_delta(v_title.bonus_points, v_title_profile);
  v_title_key := format(
    'event:%s:profile:%s:title:%s:source:title',
    p_event_id, p_profile_id, p_title_id
  );

  insert into public.point_awards (
    season_id, character_id, event_id, title_id, source, points,
    stat_delta, stat_profile, conversion_rate, dedupe_key, awarded_by
  )
  values (
    v_event.season_id, v_char.id, p_event_id, v_title.id, 'title', v_title.bonus_points,
    v_title_delta, v_title_profile, 0.25, v_title_key, auth.uid()
  )
  on conflict (dedupe_key) do update
    set title_id = excluded.title_id,
        points = excluded.points,
        stat_delta = excluded.stat_delta,
        stat_profile = excluded.stat_profile,
        conversion_rate = excluded.conversion_rate,
        awarded_by = excluded.awarded_by,
        revoked_at = null,
        revoked_by = null,
        revoked_reason = null
  returning * into v_award;

  insert into public.profile_titles (profile_id, title_id, season_id, event_id, awarded_by)
  values (p_profile_id, v_title.id, v_event.season_id, p_event_id, auth.uid())
  on conflict do nothing;

  v_char := private.recompute_character(v_char.id);

  select * into v_participant
    from public.event_participants
    where event_id = p_event_id and profile_id = p_profile_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id,
      'name', t.name,
      'points', t.bonus_points,
      'stat_code', t.stat_code,
      'award_id', a.id
    ) order by t.name), '[]'::jsonb)
    into v_titles
    from public.profile_titles pt
    join public.titles t on t.id = pt.title_id
    join public.point_awards a
      on a.title_id = t.id
     and a.event_id = p_event_id
     and a.character_id = v_char.id
     and a.source = 'title'
     and a.revoked_at is null
    where pt.profile_id = p_profile_id
      and pt.season_id = v_event.season_id
      and pt.event_id = p_event_id;

  perform private.audit(
    auth.uid(),
    'assign_event_title',
    'point_award',
    v_award.id,
    jsonb_build_object(
      'event_id', p_event_id,
      'profile_id', p_profile_id,
      'title_id', p_title_id,
      'points', v_title.bonus_points,
      'stat_code', v_title.stat_code,
      'previous_level', v_previous_level,
      'new_level', v_char.level
    )
  );

  return jsonb_build_object(
    'character', to_jsonb(v_char),
    'participant', to_jsonb(v_participant),
    'titles', v_titles,
    'level_up', v_char.level > v_previous_level
  );
end;
$$;

-- Base participation restore path only --------------------------------------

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

  if v_event.event_type_id is null then
    v_event_profile := '{"mode":"all"}'::jsonb;
  else
    v_event_profile := private.resolve_stat_profile('event', v_event.event_type_id, null);
    if v_event_profile = '{}'::jsonb then
      v_event_profile := '{"mode":"all"}'::jsonb;
    end if;
  end if;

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

drop function if exists public.create_event_title(uuid, text, integer);

create or replace function public.create_event_title(
  p_event_id uuid,
  p_name text,
  p_bonus_points integer,
  p_stat_code public.stat_code
)
returns public.titles
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_season public.seasons;
  v_title public.titles;
  v_code text;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;

  if p_name is null or char_length(trim(p_name)) < 1 or char_length(trim(p_name)) > 60 then
    raise exception 'Title name must be between 1 and 60 characters';
  end if;

  if p_bonus_points is null or p_bonus_points < 1 or p_bonus_points > 3 then
    raise exception 'Custom title points must be between 1 and 3';
  end if;

  if p_stat_code is null then
    raise exception 'Choose one stat for the title';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  select * into v_season from public.seasons where id = v_event.season_id;
  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  v_code := format(
    'event:%s:%s',
    p_event_id,
    substr(md5(lower(trim(p_name)) || p_event_id::text || clock_timestamp()::text), 1, 10)
  );

  insert into public.titles (
    code, name, kind, bonus_points, stat_mode, stat_code, event_id, is_cosmetic, created_by
  )
  values (
    v_code,
    trim(p_name),
    'event',
    p_bonus_points,
    'none',
    p_stat_code,
    p_event_id,
    false,
    auth.uid()
  )
  returning * into v_title;

  perform private.audit(
    auth.uid(),
    'create_event_title',
    'title',
    v_title.id,
    jsonb_build_object(
      'event_id', p_event_id,
      'bonus_points', p_bonus_points,
      'stat_code', p_stat_code,
      'name', trim(p_name)
    )
  );

  return v_title;
end;
$$;

revoke all on function public.assign_event_title(uuid, uuid, uuid) from public, anon;
grant execute on function public.assign_event_title(uuid, uuid, uuid) to authenticated;

revoke all on function public.create_event_title(uuid, text, integer, public.stat_code) from public, anon;
grant execute on function public.create_event_title(uuid, text, integer, public.stat_code) to authenticated;

-- Traceable progression read -------------------------------------------------

create or replace function public.character_progression(p_character_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_char public.characters;
  v_base integer := 0;
  v_title_points integer := 0;
  v_str numeric := 0;
  v_dex numeric := 0;
  v_int numeric := 0;
  v_cha numeric := 0;
  v_growth jsonb;
  v_attended integer := 0;
  v_next integer;
  v_requirements jsonb;
  v_unmet jsonb;
begin
  select * into v_char from public.characters where id = p_character_id;
  if not found then
    raise exception 'Character not found';
  end if;

  if v_char.profile_id <> auth.uid() and not private.is_staff() then
    raise exception 'Access denied';
  end if;

  select
    coalesce(sum(a.points) filter (where a.source = 'attendance' and a.points > 0), 0),
    coalesce(sum(a.points) filter (where a.source = 'title' and a.points > 0), 0)
    into v_base, v_title_points
    from public.point_awards a
    where a.character_id = p_character_id
      and a.revoked_at is null;

  select
    greatest(0, coalesce(sum((a.stat_delta ->> 'str')::numeric), 0)),
    greatest(0, coalesce(sum((a.stat_delta ->> 'dex')::numeric), 0)),
    greatest(0, coalesce(sum((a.stat_delta ->> 'int')::numeric), 0)),
    greatest(0, coalesce(sum((a.stat_delta ->> 'cha')::numeric), 0))
    into v_str, v_dex, v_int, v_cha
    from public.point_awards a
    where a.character_id = p_character_id
      and a.revoked_at is null;

  select count(*)
    into v_attended
    from public.point_awards a
    where a.character_id = p_character_id
      and a.source = 'attendance'
      and a.revoked_at is null;

  v_growth := jsonb_build_object(
    'str', round(v_str, 2),
    'dex', round(v_dex, 2),
    'int', round(v_int, 2),
    'cha', round(v_cha, 2)
  );

  select min_points into v_next
    from public.level_thresholds
    where level = v_char.level + 1;

  select coalesce(jsonb_agg(jsonb_build_object(
      'stage', st.stage,
      'min_level', st.min_level,
      'min_total_stat', st.min_total_stat,
      'min_events', st.min_events,
      'met', st.min_level <= v_char.level
        and (st.min_total_stat is null or v_char.total_stat_points >= st.min_total_stat)
        and (st.min_events = 0 or v_attended >= st.min_events)
    ) order by st.sort_order), '[]'::jsonb)
    into v_requirements
    from public.stage_thresholds st;

  select coalesce(jsonb_agg(st.stage order by st.sort_order), '[]'::jsonb)
    into v_unmet
    from public.stage_thresholds st
    where not (
      st.min_level <= v_char.level
      and (st.min_total_stat is null or v_char.total_stat_points >= st.min_total_stat)
      and (st.min_events = 0 or v_attended >= st.min_events)
    );

  return jsonb_build_object(
    'character', to_jsonb(v_char),
    'points', jsonb_build_object(
      'base', v_base,
      'titles', v_title_points,
      'total', v_base + v_title_points
    ),
    'stats', jsonb_build_object(
      'growth', v_growth,
      'baseline', '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb,
      'displayed', v_char.stat_totals
    ),
    'attended_events', v_attended,
    'level', v_char.level,
    'next_level_threshold', v_next,
    'stage', v_char.stage,
    'stage_requirements', v_requirements,
    'unmet_stages', v_unmet,
    'constants', jsonb_build_object(
      'base_points', 10,
      'title_points_min', 1,
      'title_points_max', 3,
      'titles_per_event_max', 2,
      'title_points_per_event_max', 6,
      'conversion_rate', 0.25,
      'baseline_stat', 1
    )
  );
end;
$$;

revoke all on function public.character_progression(uuid) from public, anon;
grant execute on function public.character_progression(uuid) to authenticated;

-- Recompute every active character from the ledger under baseline 1.
-- Retired characters and their snapshots stay immutable.
do $$
declare
  v_character_id uuid;
begin
  for v_character_id in
    select id from public.characters where status = 'active'
  loop
    perform private.recompute_character(v_character_id);
  end loop;
end;
$$;
