-- Closed events cannot accept new RSVPs.
create or replace function public.rsvp_event(
  p_event_id uuid,
  p_rsvp public.rsvp_status
)
returns public.event_participants
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_season public.seasons;
  v_participant public.event_participants;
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

  select * into v_season from public.seasons where id = v_event.season_id;
  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  insert into public.event_participants (event_id, profile_id, rsvp_status)
  values (p_event_id, auth.uid(), p_rsvp)
  on conflict (event_id, profile_id) do update
    set rsvp_status = excluded.rsvp_status
    where public.event_participants.attendance_status = 'registered'
  returning * into v_participant;

  if v_participant.id is null then
    raise exception 'Attendance has already been recorded for this event';
  end if;

  return v_participant;
end;
$$;
