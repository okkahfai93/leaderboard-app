-- Deterministic progression helpers. Every cached character value is rebuilt
-- from the active point_awards ledger by private.recompute_character.

create or replace function private.level_for_points(p_points integer)
returns integer
language sql
stable
security definer
set search_path = public, private
as $$
  select coalesce(max(level), 1)
  from public.level_thresholds
  where min_points <= greatest(coalesce(p_points, 0), 0);
$$;

create or replace function private.stage_for(p_level integer, p_stats jsonb)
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
        and (
          st.min_stat is null
          or (
            select count(*)
            from jsonb_each_text(coalesce(p_stats, '{}'::jsonb)) e
            where (e.value)::numeric >= st.min_stat
          ) >= st.stat_count
        )
      order by st.min_level desc, st.sort_order desc
      limit 1
    ),
    'novice'
  );
$$;

create or replace function private.resolve_stat_profile(
  p_stat_mode public.title_stat_mode,
  p_event_type_id uuid,
  p_title_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_code text;
  v_event_type public.event_types;
  v_profile jsonb;
begin
  if p_stat_mode = 'none' then
    return '{}'::jsonb;
  end if;

  if p_stat_mode = 'role' then
    select lower(t.code) into v_code from public.titles t where t.id = p_title_id;

    v_profile := case v_code
      when 'volunteer' then jsonb_build_object('primary', 'cha', 'secondary', 'int', 'secondary_share', 30)
      when 'judge' then jsonb_build_object('primary', 'int', 'secondary', 'cha', 'secondary_share', 30)
      when 'organizer' then jsonb_build_object('primary', 'int', 'secondary', 'cha', 'secondary_share', 30)
      else jsonb_build_object('primary', 'cha', 'secondary', 'int', 'secondary_share', 30)
    end;

    return v_profile;
  end if;

  select * into v_event_type from public.event_types where id = p_event_type_id;
  if not found then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'primary', v_event_type.primary_stat::text,
    'secondary', v_event_type.secondary_stat::text,
    'secondary_share', v_event_type.secondary_share
  );
end;
$$;

create or replace function private.compute_stat_delta(p_points numeric, p_profile jsonb)
returns jsonb
language plpgsql
immutable
as $$
declare
  v_primary text;
  v_secondary text;
  v_share numeric;
  v_primary_delta numeric;
  v_secondary_delta numeric;
  v_result jsonb := '{}'::jsonb;
begin
  if p_profile is null or p_profile = '{}'::jsonb then
    return '{}'::jsonb;
  end if;

  v_primary := p_profile ->> 'primary';
  if v_primary is null or v_primary = '' then
    return '{}'::jsonb;
  end if;

  v_secondary := nullif(p_profile ->> 'secondary', '');
  if v_secondary is not null and v_secondary = v_primary then
    v_secondary := null;
  end if;

  if v_secondary is null then
    v_share := 0;
  else
    v_share := greatest(0, least(100, coalesce((p_profile ->> 'secondary_share')::numeric, 30)));
  end if;

  v_primary_delta := round(coalesce(p_points, 0) * 0.25 * ((100 - v_share) / 100), 2);
  if v_primary_delta <> 0 then
    v_result := jsonb_set(v_result, array[v_primary], to_jsonb(v_primary_delta), true);
  end if;

  if v_secondary is not null then
    v_secondary_delta := round(coalesce(p_points, 0) * 0.25 * (v_share / 100), 2);
    if v_secondary_delta <> 0 then
      v_result := jsonb_set(v_result, array[v_secondary], to_jsonb(v_secondary_delta), true);
    end if;
  end if;

  return v_result;
end;
$$;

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
begin
  select * into v_char from public.characters where id = p_character_id for update;
  if not found then
    raise exception 'Character % not found', p_character_id;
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

  v_stats := jsonb_build_object(
    'str', round(v_str, 2),
    'dex', round(v_dex, 2),
    'int', round(v_int, 2),
    'cha', round(v_cha, 2)
  );
  v_total := round(v_str + v_dex + v_int + v_cha, 2);
  v_level := private.level_for_points(v_points);
  v_stage := private.stage_for(v_level, v_stats);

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
    '{"str":0,"dex":0,"int":0,"cha":0}'::jsonb,
    0,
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

create or replace function private.audit(
  p_actor_id uuid,
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = public, private
as $$
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_actor_id, p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
$$;

-- Auto titles are cosmetic only. They never affect points, stats, or level.
create or replace function private.award_auto_titles(
  p_character public.characters,
  p_event_id uuid,
  p_actor_id uuid
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_code text;
  v_title public.titles;
  v_count integer := 0;
  v_eligible boolean;
  v_dedupe text;
begin
  foreach v_code in array array['first_step', 'apprentice']
  loop
    v_eligible := false;

    if v_code = 'first_step' then
      select exists (
        select 1 from public.point_awards a
        where a.character_id = p_character.id
          and a.revoked_at is null
          and a.points > 0
      ) into v_eligible;
    elsif v_code = 'apprentice' then
      v_eligible := p_character.level >= 3;
    end if;

    if not v_eligible then
      continue;
    end if;

    select * into v_title from public.titles where code = v_code and kind = 'auto';
    if not found then
      continue;
    end if;

    insert into public.profile_titles (profile_id, title_id, season_id, event_id, awarded_by)
    values (p_character.profile_id, v_title.id, p_character.season_id, null, p_actor_id)
    on conflict do nothing;

    v_dedupe := format('auto:%s:profile:%s:season:%s', v_code, p_character.profile_id, p_character.season_id);
    insert into public.point_awards (
      season_id, character_id, event_id, title_id, source, points,
      stat_delta, stat_profile, dedupe_key, awarded_by
    )
    values (
      p_character.season_id, p_character.id, p_event_id, v_title.id, 'auto', 0,
      '{}'::jsonb, '{}'::jsonb, v_dedupe, p_actor_id
    )
    on conflict (dedupe_key) do nothing;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;
