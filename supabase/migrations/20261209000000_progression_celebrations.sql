-- Persist stage-up moments so members see the tier-up celebration once,
-- including awards received while they were offline.

create table public.progression_celebrations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  character_id uuid not null references public.characters (id) on delete cascade,
  season_id uuid not null references public.seasons (id) on delete cascade,
  from_stage text not null,
  to_stage text not null,
  from_stat_totals jsonb not null,
  to_stat_totals jsonb not null,
  avatar_seed text,
  source text not null,
  created_at timestamptz not null default now(),
  celebrated_at timestamptz
);

comment on table public.progression_celebrations is
  'Pending and acknowledged stage-up celebrations for members.';

create index progression_celebrations_pending_idx
  on public.progression_celebrations (profile_id, created_at)
  where celebrated_at is null;

alter table public.progression_celebrations enable row level security;

revoke all on public.progression_celebrations from anon, authenticated;
grant select on public.progression_celebrations to authenticated;

create policy "members read their own progression celebrations"
  on public.progression_celebrations for select
  to authenticated
  using (profile_id = auth.uid() or private.is_staff());

create or replace function private.stage_rank(p_stage text)
returns integer
language sql
stable
security definer
set search_path = public, private
as $$
  select coalesce(
    (select st.sort_order from public.stage_thresholds st where st.stage = p_stage),
    0
  );
$$;

revoke all on function private.stage_rank(text) from public, anon, authenticated;

create or replace function private.record_progression_celebration(
  p_before public.characters,
  p_after public.characters,
  p_source text
)
returns public.progression_celebrations
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_celebration public.progression_celebrations;
begin
  if p_before.id is null or p_after.id is null then
    return null;
  end if;

  if private.stage_rank(p_after.stage) <= private.stage_rank(p_before.stage) then
    return null;
  end if;

  insert into public.progression_celebrations (
    profile_id, character_id, season_id, from_stage, to_stage,
    from_stat_totals, to_stat_totals, avatar_seed, source
  )
  values (
    p_after.profile_id, p_after.id, p_after.season_id, p_before.stage, p_after.stage,
    p_before.stat_totals, p_after.stat_totals,
    coalesce(p_after.avatar_seed, p_before.avatar_seed), p_source
  )
  returning * into v_celebration;

  return v_celebration;
end;
$$;

revoke all on function private.record_progression_celebration(public.characters, public.characters, text)
  from public, anon, authenticated;

create or replace function public.acknowledge_progression_celebrations(
  p_ids uuid[]
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_updated integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_ids is null or cardinality(p_ids) = 0 then
    return 0;
  end if;

  update public.progression_celebrations
     set celebrated_at = now()
   where id = any(p_ids)
     and profile_id = auth.uid()
     and celebrated_at is null;

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

revoke all on function public.acknowledge_progression_celebrations(uuid[]) from public, anon;
grant execute on function public.acknowledge_progression_celebrations(uuid[]) to authenticated;

-- join_event: self joins award attendance and auto titles, then record any
-- stage increase from the final recompute.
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
  v_previous_char public.characters;
  v_celebration public.progression_celebrations;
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
      'character', to_jsonb(v_char),
      'progression_celebration', null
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
  v_previous_char := v_char;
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
      'character', to_jsonb(v_char),
      'progression_celebration', null
    );
  end if;

  v_char := private.recompute_character(v_char.id);
  v_auto_count := private.award_auto_titles(v_char, p_event_id, auth.uid());
  v_char := private.recompute_character(v_char.id);
  v_celebration := private.record_progression_celebration(
    v_previous_char, v_char, 'join_event'
  );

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
    'character', to_jsonb(v_char),
    'progression_celebration',
      case when v_celebration.id is null then null else to_jsonb(v_celebration) end
  );
end;
$$;

-- award_attendance: restoring a revoked participation can also raise stage.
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
  v_previous_char public.characters;
  v_celebration public.progression_celebrations;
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
  v_previous_char := v_char;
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
  v_celebration := private.record_progression_celebration(
    v_previous_char, v_char, 'award_attendance'
  );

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
    'level_up', v_char.level > v_previous_level,
    'progression_celebration',
      case when v_celebration.id is null then null else to_jsonb(v_celebration) end
  );
end;
$$;

-- assign_event_title: a title can be the award that crosses a stage threshold.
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
  v_previous_char public.characters;
  v_celebration public.progression_celebrations;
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

  v_previous_char := v_char;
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
  v_celebration := private.record_progression_celebration(
    v_previous_char, v_char, 'assign_event_title'
  );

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
    'level_up', v_char.level > v_previous_level,
    'progression_celebration',
      case when v_celebration.id is null then null else to_jsonb(v_celebration) end
  );
end;
$$;
