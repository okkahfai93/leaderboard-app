-- All scoring writes go through these SECURITY DEFINER functions.
-- Clients cannot write point_awards, characters, profile_titles, or audit_logs.

create or replace function public.ensure_character(p_season_id uuid default null)
returns public.characters
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_season_id uuid := p_season_id;
  v_char public.characters;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if v_season_id is null then
    select current_season_id into v_season_id from public.community_settings limit 1;
  end if;

  if v_season_id is null then
    select id into v_season_id
      from public.seasons
      where status = 'active'
      order by starts_at desc
      limit 1;
  end if;

  if v_season_id is null then
    raise exception 'No active season';
  end if;

  v_char := private.ensure_character_for(auth.uid(), v_season_id);
  return v_char;
end;
$$;

create or replace function public.ensure_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_profile public.profiles;
  v_default boolean := true;
  v_organizer_email text;
  v_email text;
  v_display_name text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if found then
    return v_profile;
  end if;

  select adventure_mode_default, organizer_email
    into v_default, v_organizer_email
    from public.community_settings
    limit 1;

  v_email := coalesce(auth.jwt() ->> 'email', '');
  v_display_name := split_part(coalesce(nullif(v_email, ''), 'member'), '@', 1);

  insert into public.profiles (id, display_name, role, adventure_mode)
  values (
    auth.uid(),
    left(v_display_name, 60),
    case
      when v_organizer_email is not null and lower(v_email) = lower(v_organizer_email)
        then 'organizer'::public.app_role
      else 'member'::public.app_role
    end,
    coalesce(v_default, true)
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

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
  v_title public.titles;
  v_char public.characters;
  v_participant public.event_participants;
  v_event_profile jsonb;
  v_title_profile jsonb;
  v_base_delta jsonb;
  v_title_delta jsonb;
  v_base_award public.point_awards;
  v_title_award public.point_awards;
  v_total_points integer;
  v_previous_level integer;
  v_base_key text;
  v_title_key text;
  v_auto_count integer := 0;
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

  select * into v_profile from public.profiles where id = p_profile_id;
  if not found then
    raise exception 'Member not found';
  end if;

  if p_title_id is not null then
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
    if p_profile_id = auth.uid() and v_title.bonus_points > 0 then
      raise exception 'Organizers cannot assign a bonus title to themselves';
    end if;
  end if;

  v_total_points := 10 + coalesce(v_title.bonus_points, 0);
  if v_total_points > 40 then
    raise exception 'An event award cannot exceed 40 points';
  end if;

  insert into public.event_participants (
    event_id, profile_id, attendance_status, title_id
  )
  values (p_event_id, p_profile_id, 'attended', p_title_id)
  on conflict (event_id, profile_id) do update
    set attendance_status = 'attended',
        title_id = excluded.title_id,
        updated_at = now()
  returning * into v_participant;

  v_char := private.ensure_character_for(p_profile_id, v_event.season_id);
  v_previous_level := v_char.level;

  v_event_profile := private.resolve_stat_profile('event', v_event.event_type_id, null);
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

  if p_title_id is not null then
    v_title_profile := private.resolve_stat_profile(v_title.stat_mode, v_event.event_type_id, v_title.id);
    v_title_delta := private.compute_stat_delta(v_title.bonus_points, v_title_profile);
    v_title_key := format('event:%s:profile:%s:source:title', p_event_id, p_profile_id);

    insert into public.point_awards (
      season_id, character_id, event_id, title_id, source, points,
      stat_delta, stat_profile, dedupe_key, awarded_by
    )
    values (
      v_event.season_id, v_char.id, p_event_id, v_title.id, 'title', v_title.bonus_points,
      v_title_delta, v_title_profile, v_title_key, auth.uid()
    )
    on conflict (dedupe_key) do update
      set title_id = excluded.title_id,
          points = excluded.points,
          stat_delta = excluded.stat_delta,
          stat_profile = excluded.stat_profile,
          awarded_by = excluded.awarded_by,
          revoked_at = null,
          revoked_by = null,
          revoked_reason = null
    returning * into v_title_award;

    insert into public.profile_titles (
      profile_id, title_id, season_id, event_id, awarded_by
    )
    values (p_profile_id, v_title.id, v_event.season_id, p_event_id, auth.uid())
    on conflict do nothing;

    delete from public.profile_titles
      where profile_id = p_profile_id
        and season_id = v_event.season_id
        and event_id = p_event_id
        and title_id <> p_title_id;
  else
    update public.point_awards
      set revoked_at = now(),
          revoked_by = auth.uid(),
          revoked_reason = 'Title cleared during attendance update'
      where event_id = p_event_id
        and character_id = v_char.id
        and source = 'title'
        and revoked_at is null
      returning * into v_title_award;
  end if;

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
      'title_id', p_title_id,
      'idempotency_key', p_idempotency_key,
      'base_points', 10,
      'title_points', coalesce(v_title.bonus_points, 0),
      'total_points', v_total_points,
      'previous_level', v_previous_level,
      'new_level', v_char.level
    )
  );

  return jsonb_build_object(
    'character', to_jsonb(v_char),
    'participant', to_jsonb(v_participant),
    'base_award_id', v_base_award.id,
    'title_award_id', v_title_award.id,
    'auto_titles_added', v_auto_count,
    'level_up', v_char.level > v_previous_level
  );
end;
$$;

create or replace function public.mark_attendance(
  p_event_id uuid,
  p_profile_id uuid,
  p_status public.attendance_status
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
  if not private.is_staff() then
    raise exception 'Organizer access required';
  end if;

  if p_status not in ('registered', 'no_show') then
    raise exception 'Use award_attendance to record attended status';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  select * into v_season from public.seasons where id = v_event.season_id;
  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  if p_status = 'no_show' then
    if exists (
      select 1
      from public.point_awards a
      join public.characters c on c.id = a.character_id
      where a.event_id = p_event_id
        and c.profile_id = p_profile_id
        and a.source = 'attendance'
        and a.revoked_at is null
    ) then
      raise exception 'Revoke the attendance award before marking this member as a no-show';
    end if;
  end if;

  insert into public.event_participants (event_id, profile_id, attendance_status, title_id)
  values (p_event_id, p_profile_id, p_status, null)
  on conflict (event_id, profile_id) do update
    set attendance_status = excluded.attendance_status,
        title_id = case when excluded.attendance_status = 'no_show' then null else public.event_participants.title_id end,
        updated_at = now()
  returning * into v_participant;

  perform private.audit(
    auth.uid(),
    'mark_attendance',
    'event_participant',
    v_participant.id,
    jsonb_build_object('event_id', p_event_id, 'profile_id', p_profile_id, 'status', p_status)
  );

  return v_participant;
end;
$$;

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

create or replace function public.set_adventure_mode(p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
    set adventure_mode = coalesce(p_enabled, true)
    where id = auth.uid();

  return coalesce(p_enabled, true);
end;
$$;

create or replace function public.create_event_title(
  p_event_id uuid,
  p_name text,
  p_bonus_points integer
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

  if p_bonus_points is null or p_bonus_points < 0 or p_bonus_points > 30 then
    raise exception 'Custom title bonus must be between 0 and 30';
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
    code, name, kind, bonus_points, stat_mode, event_id, is_cosmetic, created_by
  )
  values (
    v_code,
    trim(p_name),
    'event',
    p_bonus_points,
    'event',
    p_event_id,
    p_bonus_points = 0,
    auth.uid()
  )
  returning * into v_title;

  perform private.audit(
    auth.uid(),
    'create_event_title',
    'title',
    v_title.id,
    jsonb_build_object('event_id', p_event_id, 'bonus_points', p_bonus_points, 'name', trim(p_name))
  );

  return v_title;
end;
$$;

revoke all on function public.ensure_profile() from public, anon;
revoke all on function public.ensure_character(uuid) from public, anon;
revoke all on function public.rsvp_event(uuid, public.rsvp_status) from public, anon;
revoke all on function public.award_attendance(uuid, uuid, uuid, text) from public, anon;
revoke all on function public.mark_attendance(uuid, uuid, public.attendance_status) from public, anon;
revoke all on function public.revoke_award(uuid, text) from public, anon;
revoke all on function public.close_season(uuid) from public, anon;
revoke all on function public.set_adventure_mode(boolean) from public, anon;
revoke all on function public.create_event_title(uuid, text, integer) from public, anon;

grant execute on function public.ensure_profile() to authenticated;
grant execute on function public.ensure_character(uuid) to authenticated;
grant execute on function public.rsvp_event(uuid, public.rsvp_status) to authenticated;
grant execute on function public.award_attendance(uuid, uuid, uuid, text) to authenticated;
grant execute on function public.mark_attendance(uuid, uuid, public.attendance_status) to authenticated;
grant execute on function public.revoke_award(uuid, text) to authenticated;
grant execute on function public.close_season(uuid) to authenticated;
grant execute on function public.set_adventure_mode(boolean) to authenticated;
grant execute on function public.create_event_title(uuid, text, integer) to authenticated;
