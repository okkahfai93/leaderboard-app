-- Function fixes discovered during end-to-end validation.
create or replace function public.revoke_award(
  p_award_id uuid,
  p_reason text
)
returns public.characters
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_award public.point_awards;
  v_char public.characters;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;

  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'A reason of at least 3 characters is required';
  end if;

  select * into v_award from public.point_awards where id = p_award_id for update;
  if not found then
    raise exception 'Award not found';
  end if;

  if v_award.source = 'auto' then
    raise exception 'Automatic cosmetic awards cannot be revoked';
  end if;

  if v_award.revoked_at is not null then
    return private.recompute_character(v_award.character_id);
  end if;

  update public.point_awards
    set revoked_at = now(),
        revoked_by = auth.uid(),
        revoked_reason = trim(p_reason)
    where id = p_award_id;

  if v_award.source = 'attendance' then
    update public.point_awards
      set revoked_at = now(),
          revoked_by = auth.uid(),
          revoked_reason = 'Attendance revoked: ' || trim(p_reason)
      where event_id = v_award.event_id
        and character_id = v_award.character_id
        and source = 'title'
        and revoked_at is null;

    delete from public.profile_titles
      where profile_id = (select profile_id from public.characters where id = v_award.character_id)
        and season_id = v_award.season_id
        and event_id = v_award.event_id;

    update public.event_participants
      set attendance_status = 'registered',
          title_id = null
      where event_id = v_award.event_id
        and profile_id = (select profile_id from public.characters where id = v_award.character_id);
  elsif v_award.source = 'title' then
    delete from public.profile_titles
      where profile_id = (select profile_id from public.characters where id = v_award.character_id)
        and title_id = v_award.title_id
        and season_id = v_award.season_id
        and event_id = v_award.event_id;

    update public.event_participants
      set title_id = null
      where event_id = v_award.event_id
        and profile_id = (select profile_id from public.characters where id = v_award.character_id)
        and title_id = v_award.title_id;
  end if;

  v_char := private.recompute_character(v_award.character_id);

  perform private.audit(
    auth.uid(),
    'revoke_award',
    'point_award',
    p_award_id,
    jsonb_build_object(
      'reason', trim(p_reason),
      'source', v_award.source,
      'points', v_award.points,
      'event_id', v_award.event_id,
      'character_id', v_award.character_id
    )
  );

  return v_char;
end;
$$;
create or replace function public.close_season(p_season_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_season public.seasons;
  v_count integer := 0;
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
