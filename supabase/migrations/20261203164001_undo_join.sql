-- Organizer clean rewind for an accidental event join.
--
-- Unlike revoke_award, this removes the attendance and title award rows for the
-- member/event, keeps the RSVP row, and lets the member join again later. The
-- audit log records the removed awards because the ledger rows are deleted.
create or replace function public.undo_event_join(
  p_event_id uuid,
  p_profile_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_season public.seasons;
  v_participant public.event_participants;
  v_char public.characters;
  v_previous_level integer;
  v_removed_points integer := 0;
  v_removed_title_awards integer := 0;
  v_removed_awards jsonb := '[]'::jsonb;
  v_had_join boolean := false;
begin
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  select * into v_season from public.seasons where id = v_event.season_id for share;
  if not found then
    raise exception 'Season not found';
  end if;

  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  select * into v_participant
    from public.event_participants
    where event_id = p_event_id and profile_id = p_profile_id
    for update;
  if not found then
    raise exception 'This member has not joined this event';
  end if;

  select * into v_char
    from public.characters
    where profile_id = p_profile_id and season_id = v_event.season_id
    for update;
  if not found then
    -- RSVP-only participants have no character and nothing to undo.
    if v_participant.attendance_status <> 'attended' then
      return jsonb_build_object(
        'undone', false,
        'character', null,
        'participant', to_jsonb(v_participant),
        'removed_points', 0,
        'removed_title_awards', 0
      );
    end if;
    raise exception 'Character not found';
  end if;

  v_previous_level := v_char.level;

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'id', a.id,
               'source', a.source,
               'points', a.points,
               'title_id', a.title_id,
               'revoked', a.revoked_at is not null
             )
             order by a.created_at
           ),
           '[]'::jsonb
         ),
         coalesce(sum(a.points) filter (where a.revoked_at is null), 0)::integer,
         (count(*) filter (where a.source = 'title' and a.revoked_at is null))::integer
    into v_removed_awards, v_removed_points, v_removed_title_awards
    from public.point_awards a
    where a.event_id = p_event_id
      and a.character_id = v_char.id
      and a.source in ('attendance', 'title');

  v_had_join := v_participant.attendance_status = 'attended'
    or jsonb_array_length(v_removed_awards) > 0;

  if not v_had_join then
    return jsonb_build_object(
      'undone', false,
      'character', to_jsonb(v_char),
      'participant', to_jsonb(v_participant),
      'removed_points', 0,
      'removed_title_awards', 0
    );
  end if;

  delete from public.profile_titles
    where profile_id = p_profile_id
      and season_id = v_event.season_id
      and event_id = p_event_id;

  delete from public.point_awards
    where event_id = p_event_id
      and character_id = v_char.id
      and source in ('attendance', 'title');

  update public.event_participants
    set attendance_status = 'registered',
        title_id = null,
        updated_at = now()
    where event_id = p_event_id
      and profile_id = p_profile_id
    returning * into v_participant;

  v_char := private.recompute_character(v_char.id);

  perform private.audit(
    auth.uid(),
    'undo_join',
    'event',
    p_event_id,
    jsonb_build_object(
      'event_id', p_event_id,
      'profile_id', p_profile_id,
      'character_id', v_char.id,
      'previous_level', v_previous_level,
      'new_level', v_char.level,
      'removed_points', v_removed_points,
      'removed_title_awards', v_removed_title_awards,
      'removed_awards', v_removed_awards,
      'rsvp_status_kept', v_participant.rsvp_status
    )
  );

  return jsonb_build_object(
    'undone', true,
    'character', to_jsonb(v_char),
    'participant', to_jsonb(v_participant),
    'removed_points', v_removed_points,
    'removed_title_awards', v_removed_title_awards
  );
end;
$$;

revoke all on function public.undo_event_join(uuid, uuid) from public, anon;
grant execute on function public.undo_event_join(uuid, uuid) to authenticated;