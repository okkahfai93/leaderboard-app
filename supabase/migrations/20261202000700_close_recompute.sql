-- Recompute every active character from the ledger before freezing ranks.
create or replace function public.close_season(p_season_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_season public.seasons;
  v_count integer := 0;
  v_character_id uuid;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;

  select * into v_season from public.seasons where id = p_season_id for update;
  if not found then
    raise exception 'Season not found';
  end if;

  if v_season.status = 'completed' then
    return jsonb_build_object(
      'season_id', p_season_id,
      'already_closed', true,
      'retired_characters', (select count(*) from public.characters where season_id = p_season_id and status = 'retired')
    );
  end if;

  for v_character_id in
    select id from public.characters
    where season_id = p_season_id and status = 'active'
  loop
    perform private.recompute_character(v_character_id);
  end loop;

  with ranked as (
    select c.id,
           row_number() over (
             order by c.positive_points desc, c.created_at asc, c.id asc
           )::integer as rank
    from public.characters c
    where c.season_id = p_season_id
      and c.status = 'active'
  )
  update public.characters c
    set status = 'retired',
        points_final = c.positive_points,
        rank_final = r.rank,
        retired_at = now(),
        snapshot = jsonb_build_object(
          'season_id', p_season_id,
          'season_label', v_season.label,
          'season_name', v_season.name,
          'display_name', (select p.display_name from public.profiles p where p.id = c.profile_id),
          'level', c.level,
          'stage', c.stage,
          'stat_totals', c.stat_totals,
          'total_stat_points', c.total_stat_points,
          'points_final', c.positive_points,
          'rank_final', r.rank,
          'avatar_seed', c.avatar_seed,
          'attended_events', (
            select count(*)
            from public.point_awards a
            where a.character_id = c.id
              and a.source = 'attendance'
              and a.revoked_at is null
          ),
          'titles', coalesce((
            select jsonb_agg(t.name order by t.name)
            from public.profile_titles pt
            join public.titles t on t.id = pt.title_id
            where pt.profile_id = c.profile_id
              and pt.season_id = c.season_id
          ), '[]'::jsonb),
          'retired_title', case
            when r.rank = 1 then v_season.label || ' Champion'
            when r.rank <= 3 then v_season.label || ' Podium'
            else v_season.label || ' Adventurer'
          end
        )
    from ranked r
    where c.id = r.id;

  get diagnostics v_count = row_count;

  update public.seasons
    set status = 'completed'
    where id = p_season_id;

  update public.community_settings
    set current_season_id = null
    where current_season_id = p_season_id;

  perform private.audit(
    auth.uid(),
    'close_season',
    'season',
    p_season_id,
    jsonb_build_object('retired_characters', v_count)
  );

  return jsonb_build_object(
    'season_id', p_season_id,
    'already_closed', false,
    'retired_characters', v_count
  );
end;
$$;
