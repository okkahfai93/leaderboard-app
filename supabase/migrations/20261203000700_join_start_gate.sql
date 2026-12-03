-- Joining opens when the event starts and stays open until an organizer marks
-- the event completed. RSVP remains open before the start for headcounts.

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

  if v_event.starts_at > now() then
    raise exception 'This event has not started yet';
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
  v_rsvp_open boolean;
begin
  select * into v_event from public.events where id = p_event_id;
  if not found then
    return null;
  end if;

  select * into v_season from public.seasons where id = v_event.season_id;
  select * into v_settings from public.community_settings limit 1;

  v_rsvp_open := v_event.status = 'published'
    and v_season.status = 'active'
    and v_season.ends_at > now();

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
    'rsvp_open', v_rsvp_open,
    'joinable', v_rsvp_open and v_event.starts_at <= now(),
    'viewer', v_viewer
  );
end;
$$;
