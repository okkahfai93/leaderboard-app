-- Title assignment now requires actual joined participation and allows
-- organizers to assign titles to themselves once they have joined.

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
  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  if not private.can_manage_event(v_event) then
    raise exception 'Organizer access required';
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
  if v_title.archived_at is not null then
    raise exception 'This title is no longer available';
  end if;
  if v_title.kind = 'event' and v_title.event_id <> p_event_id then
    raise exception 'This title belongs to a different event';
  end if;
  if v_title.bonus_points < 1 or v_title.bonus_points > 3 then
    raise exception 'Title points must be between 1 and 3';
  end if;
  if v_title.stat_mode = 'all' then
    if v_title.stat_code is not null then
      raise exception 'All-stat titles cannot set a stat';
    end if;
  elsif v_title.stat_code is null then
    raise exception 'A title must assign exactly one stat';
  end if;

  select * into v_participant
    from public.event_participants
    where event_id = p_event_id and profile_id = p_profile_id;

  if not found or v_participant.attendance_status <> 'attended' then
    raise exception 'Only joined members can receive event titles';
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

  v_title_profile := case
    when v_title.stat_mode = 'all' then '{"mode":"all"}'::jsonb
    else private.title_stat_profile(v_title.stat_code)
  end;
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

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id,
      'name', t.name,
      'points', t.bonus_points,
      'stat_code', t.stat_code,
      'stat_mode', t.stat_mode,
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
      'stat_mode', v_title.stat_mode,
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
