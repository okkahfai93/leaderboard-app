-- Every new character starts with a baseline of 5 in each of the four stats.

alter table public.characters
  alter column stat_totals set default '{"str":5,"dex":5,"int":5,"cha":5}'::jsonb,
  alter column total_stat_points set default 20;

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

  v_str := 5 + v_str;
  v_dex := 5 + v_dex;
  v_int := 5 + v_int;
  v_cha := 5 + v_cha;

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
    '{"str":5,"dex":5,"int":5,"cha":5}'::jsonb,
    20,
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