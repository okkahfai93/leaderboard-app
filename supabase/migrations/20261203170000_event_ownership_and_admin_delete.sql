-- Organizer event ownership plus admin permanent event deletion.
--
-- Organizers may only manage events they created; admins may manage any event.
-- Admins can permanently delete an event (or an entire recurring group) with a
-- full cleanup of participants, event-scoped titles, profile titles and the
-- attendance/title ledger rows, followed by a character recompute.

-- Ownership helper ----------------------------------------------------------

create or replace function private.can_manage_event(p_event public.events)
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select private.is_admin()
      or (private.is_staff() and p_event.created_by = auth.uid());
$$;

revoke all on function private.can_manage_event(public.events)
  from public, anon, authenticated;

-- Admin permanent delete ----------------------------------------------------

create or replace function public.delete_event_permanently(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_season public.seasons;
  v_group uuid;
  v_targets uuid[];
  v_event_title_ids uuid[];
  v_char_ids uuid[];
  v_deleted_events integer := 0;
  v_deleted_awards integer := 0;
  v_deleted_titles integer := 0;
  v_deleted_participants integer := 0;
  v_deleted_profile_titles integer := 0;
  v_deleted_series integer := 0;
  v_snapshot jsonb;
  v_character record;
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;

  select * into v_event from public.events where id = p_event_id for update;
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

  v_group := v_event.series_group_id;

  if v_group is not null then
    select array_agg(id)
      into v_targets
      from public.events
      where series_group_id = v_group
        and season_id = v_event.season_id;
  else
    v_targets := array[p_event_id];
  end if;

  if v_targets is null or cardinality(v_targets) = 0 then
    v_targets := array[p_event_id];
  end if;

  select coalesce(array_agg(id), array[]::uuid[])
    into v_event_title_ids
    from public.titles
    where event_id = any(v_targets);

  v_deleted_titles := cardinality(v_event_title_ids);

  -- Collect affected characters before the ledger rows disappear.
  select coalesce(array_agg(distinct character_id), array[]::uuid[])
    into v_char_ids
    from public.point_awards
    where event_id = any(v_targets);

  select jsonb_build_object(
    'event_ids', to_jsonb(v_targets),
    'series_group_id', v_group,
    'season_id', v_event.season_id,
    'titles', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name))
      from public.titles t
      where t.id = any(v_event_title_ids)
    ), '[]'::jsonb),
    'participants', (
      select count(*) from public.event_participants where event_id = any(v_targets)
    ),
    'profile_titles', (
      select count(*)
      from public.profile_titles
      where event_id = any(v_targets)
         or title_id = any(v_event_title_ids)
    ),
    'awards', (
      select count(*)
      from public.point_awards
      where event_id = any(v_targets)
        and source in ('attendance', 'title')
    )
  ) into v_snapshot;

  delete from public.point_awards
    where event_id = any(v_targets)
      and source in ('attendance', 'title');
  get diagnostics v_deleted_awards = row_count;

  delete from public.profile_titles
    where event_id = any(v_targets)
       or title_id = any(v_event_title_ids);
  get diagnostics v_deleted_profile_titles = row_count;

  delete from public.event_participants
    where event_id = any(v_targets);
  get diagnostics v_deleted_participants = row_count;

  delete from public.events
    where id = any(v_targets);
  get diagnostics v_deleted_events = row_count;

  if v_group is not null then
    delete from public.event_series
      where series_group_id = v_group
        and season_id = v_event.season_id;
    get diagnostics v_deleted_series = row_count;
  end if;

  for v_character in
    select unnest(v_char_ids) as character_id
  loop
    perform private.recompute_character(v_character.character_id);
  end loop;

  perform private.audit(
    auth.uid(),
    'delete_event_permanent',
    'event',
    p_event_id,
    v_snapshot || jsonb_build_object(
      'deleted_events', v_deleted_events,
      'deleted_awards', v_deleted_awards,
      'deleted_titles', v_deleted_titles,
      'deleted_participants', v_deleted_participants,
      'deleted_profile_titles', v_deleted_profile_titles,
      'deleted_series', v_deleted_series,
      'recomputed_characters', cardinality(v_char_ids)
    )
  );

  return jsonb_build_object(
    'deleted_events', v_deleted_events,
    'deleted_awards', v_deleted_awards,
    'deleted_titles', v_deleted_titles,
    'deleted_profile_titles', v_deleted_profile_titles,
    'deleted_participants', v_deleted_participants,
    'deleted_series', v_deleted_series,
    'recomputed_characters', cardinality(v_char_ids),
    'series_group_id', v_group
  );
end;
$$;

revoke all on function public.delete_event_permanently(uuid) from public, anon;
grant execute on function public.delete_event_permanently(uuid) to authenticated;

-- Ownership guards in management RPCs ---------------------------------------

-- award_attendance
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
  if p_title_id is not null then
    raise exception 'Use assign_event_title to assign titles';
  end if;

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

  v_event_profile := private.event_stat_profile(v_event.primary_stat, v_event.secondary_stat);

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

-- mark_attendance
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
  if p_status not in ('registered', 'no_show') then
    raise exception 'Use award_attendance to record attended status';
  end if;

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

-- assign_event_title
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

  select * into v_participant
    from public.event_participants
    where event_id = p_event_id and profile_id = p_profile_id;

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

-- create_event_title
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
  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  if not private.can_manage_event(v_event) then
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

-- revoke_award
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
  v_event public.events;
  v_char public.characters;
begin
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'A reason of at least 3 characters is required';
  end if;

  select * into v_award from public.point_awards where id = p_award_id for update;
  if not found then
    raise exception 'Award not found';
  end if;

  if v_award.event_id is null then
    if not private.is_admin() then
      raise exception 'Organizer access required';
    end if;
  else
    select * into v_event from public.events where id = v_award.event_id;
    if not found or not private.can_manage_event(v_event) then
      raise exception 'Organizer access required';
    end if;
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

-- undo_event_join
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
  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  if not private.can_manage_event(v_event) then
    raise exception 'Organizer access required';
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

-- delete_event_occurrences
create or replace function public.delete_event_occurrences(
  p_event_id uuid,
  p_scope text
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_count integer := 0;
  v_cutoff timestamptz;
begin
  if p_scope not in ('this', 'following', 'all') then
    raise exception 'Invalid delete scope';
  end if;

  select * into v_event from public.events where id = p_event_id;
  if not found then
    raise exception 'Event not found';
  end if;

  if not private.can_manage_event(v_event) then
    raise exception 'Organizer access required';
  end if;

  if p_scope = 'this' or v_event.series_id is null then
    if v_event.starts_at <= now() then
      raise exception 'Past events cannot be deleted';
    end if;
    delete from public.events where id = v_event.id;
    get diagnostics v_count = row_count;

    if v_event.series_id is not null
       and not exists (select 1 from public.events where series_id = v_event.series_id) then
      delete from public.event_series where id = v_event.series_id;
    end if;

    return v_count;
  end if;

  if p_scope = 'following' then
    v_cutoff := greatest(coalesce(v_event.series_starts_at, v_event.starts_at), now());
  else
    v_cutoff := now();
  end if;

  delete from public.events
  where series_id = v_event.series_id
    and starts_at >= v_cutoff;
  get diagnostics v_count = row_count;

  if not exists (select 1 from public.events where series_id = v_event.series_id) then
    delete from public.event_series where id = v_event.series_id;
  end if;

  return v_count;
end;
$$;

-- revise_event_series
create or replace function public.revise_event_series(
  p_series_id uuid,
  p_mode text,
  p_cutoff timestamptz,
  p_primary_stat public.stat_code,
  p_secondary_stat public.stat_code,
  p_title text,
  p_description text,
  p_location text,
  p_time_zone text,
  p_rrule text,
  p_duration_minutes integer,
  p_occurrence_starts timestamptz[]
)
returns public.event_series
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_old_series public.event_series;
  v_target_series public.event_series;
  v_season public.seasons;
  v_cutoff timestamptz;
  v_existing_count integer;
begin
  if p_mode not in ('following', 'all') then
    raise exception 'Invalid recurrence edit scope';
  end if;
  if p_title is null or char_length(trim(p_title)) < 1 or char_length(trim(p_title)) > 100 then
    raise exception 'Event title must be between 1 and 100 characters';
  end if;
  if p_rrule is null or char_length(trim(p_rrule)) < 1 or char_length(p_rrule) > 1000 then
    raise exception 'Invalid recurrence rule';
  end if;
  if p_time_zone is null or char_length(trim(p_time_zone)) < 1 or char_length(p_time_zone) > 64 then
    raise exception 'Invalid time zone';
  end if;

  select * into v_old_series from public.event_series where id = p_series_id;
  if not found then
    raise exception 'Event series not found';
  end if;

  if not (private.is_admin() or (private.is_staff() and v_old_series.created_by = auth.uid())) then
    raise exception 'Organizer access required';
  end if;

  select * into v_season from public.seasons where id = v_old_series.season_id;
  if v_season.status <> 'active' then
    raise exception 'This season is closed';
  end if;

  v_cutoff := greatest(coalesce(p_cutoff, now()), now());

  perform private.validate_series_occurrences(
    v_season, p_occurrence_starts, p_duration_minutes, v_cutoff, p_time_zone
  );

  if p_mode = 'following' then
    insert into public.event_series (
      season_id, primary_stat, secondary_stat, title, description, location,
      first_starts_at, duration_minutes, time_zone, rrule, series_group_id, created_by
    ) values (
      v_old_series.season_id, p_primary_stat, p_secondary_stat, trim(p_title),
      nullif(trim(p_description), ''), nullif(trim(p_location), ''),
      p_occurrence_starts[1], p_duration_minutes, p_time_zone, p_rrule,
      v_old_series.series_group_id, auth.uid()
    ) returning * into v_target_series;
  else
    update public.event_series
    set primary_stat = p_primary_stat,
        secondary_stat = p_secondary_stat,
        title = trim(p_title),
        description = nullif(trim(p_description), ''),
        location = nullif(trim(p_location), ''),
        first_starts_at = p_occurrence_starts[1],
        duration_minutes = p_duration_minutes,
        time_zone = p_time_zone,
        rrule = p_rrule
    where id = p_series_id
    returning * into v_target_series;
  end if;

  drop table if exists pg_temp._recurring_event_remap;
  create temporary table _recurring_event_remap on commit drop as
  select id, row_number() over (order by starts_at, id) as rn
  from public.events
  where series_id = p_series_id
    and starts_at >= v_cutoff;

  select coalesce(max(rn), 0) into v_existing_count from _recurring_event_remap;

  update public.events e
  set series_id = null,
      series_starts_at = null
  from _recurring_event_remap r
  where e.id = r.id;

  with incoming as (
    select start_at, row_number() over (order by ord) as rn
    from unnest(p_occurrence_starts) with ordinality as t(start_at, ord)
  )
  update public.events e
  set series_id = v_target_series.id,
      series_starts_at = i.start_at,
      series_group_id = v_target_series.series_group_id,
      starts_at = i.start_at,
      ends_at = i.start_at + make_interval(mins => p_duration_minutes),
      primary_stat = p_primary_stat,
      secondary_stat = p_secondary_stat,
      title = trim(p_title),
      description = nullif(trim(p_description), ''),
      location = nullif(trim(p_location), '')
  from _recurring_event_remap r
  join incoming i on i.rn = r.rn
  where e.id = r.id;

  delete from public.events e
  using _recurring_event_remap r
  where e.id = r.id
    and r.rn > cardinality(p_occurrence_starts);

  with incoming as (
    select start_at, row_number() over (order by ord) as rn
    from unnest(p_occurrence_starts) with ordinality as t(start_at, ord)
  )
  insert into public.events (
    season_id, primary_stat, secondary_stat, title, description, location,
    starts_at, ends_at, status, series_id, series_starts_at, series_group_id, created_by
  )
  select
    v_target_series.season_id, p_primary_stat, p_secondary_stat, trim(p_title),
    nullif(trim(p_description), ''), nullif(trim(p_location), ''), i.start_at,
    i.start_at + make_interval(mins => p_duration_minutes),
    'published'::public.event_status, v_target_series.id, i.start_at,
    v_target_series.series_group_id, auth.uid()
  from incoming i
  where i.rn > v_existing_count
  order by i.rn;

  if p_mode = 'following'
     and not exists (select 1 from public.events where series_id = p_series_id) then
    delete from public.event_series where id = p_series_id;
  end if;

  return v_target_series;
end;
$$;

-- RLS tightening ------------------------------------------------------------

drop policy if exists "organizers create events" on public.events;
create policy "organizers create events"
  on public.events for insert
  to authenticated
  with check (private.is_staff() and (created_by = auth.uid() or private.is_admin()));

drop policy if exists "organizers update events" on public.events;
create policy "organizers update events"
  on public.events for update
  to authenticated
  using (private.is_admin() or (private.is_staff() and created_by = auth.uid()))
  with check (private.is_admin() or (private.is_staff() and created_by = auth.uid()));

drop policy if exists "organizers delete events" on public.events;
create policy "organizers delete events"
  on public.events for delete
  to authenticated
  using (private.is_admin() or (private.is_staff() and created_by = auth.uid()));

drop policy if exists "organizers create event series" on public.event_series;
create policy "organizers create event series"
  on public.event_series for insert
  to authenticated
  with check (private.is_staff() and (created_by = auth.uid() or private.is_admin()));

drop policy if exists "organizers update event series" on public.event_series;
create policy "organizers update event series"
  on public.event_series for update
  to authenticated
  using (private.is_admin() or (private.is_staff() and created_by = auth.uid()))
  with check (private.is_admin() or (private.is_staff() and created_by = auth.uid()));

drop policy if exists "organizers delete event series" on public.event_series;
create policy "organizers delete event series"
  on public.event_series for delete
  to authenticated
  using (private.is_admin() or (private.is_staff() and created_by = auth.uid()));

drop policy if exists "members read their own rsvp or organizers read all" on public.event_participants;
create policy "members read their own rsvp or organizers read all"
  on public.event_participants for select
  to authenticated
  using (
    profile_id = auth.uid()
    or private.is_admin()
    or (private.is_staff() and exists (
      select 1
      from public.events e
      where e.id = public.event_participants.event_id
        and e.created_by = auth.uid()
    ))
  );

drop policy if exists "members read their own awards or organizers read all" on public.point_awards;
create policy "members read their own awards or organizers read all"
  on public.point_awards for select
  to authenticated
  using (
    private.is_admin()
    or (private.is_staff() and exists (
      select 1
      from public.events e
      where e.id = public.point_awards.event_id
        and e.created_by = auth.uid()
    ))
    or exists (
      select 1
      from public.characters c
      where c.id = public.point_awards.character_id
        and c.profile_id = auth.uid()
    )
  );
