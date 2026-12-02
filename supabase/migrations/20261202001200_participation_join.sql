-- Joining an event is the point-earning action. Organizers correct mistakes and
-- optionally assign titles. Internal attendance_* names stay for compatibility.

-- General events have no type. Event lists must keep typeless events.
alter table public.events alter column event_type_id drop not null;

-- Non-anonymous accounts are organizers by default. Name-only guests are members
-- and are promoted once a permanent identity exists.
alter table public.profiles alter column role set default 'organizer';
alter table public.profiles add column if not exists joined_as_guest boolean not null default false;

update public.profiles p
  set joined_as_guest = true
  from auth.users u
  where u.id = p.id
    and (
      coalesce(u.is_anonymous, false)
      or exists (
        select 1 from auth.identities i
        where i.user_id = u.id and i.provider = 'anonymous'
      )
    );

create or replace function private.has_permanent_identity(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select exists (
    select 1 from auth.users u
    where u.id = p_user_id and u.email_confirmed_at is not null
  )
  or exists (
    select 1 from auth.identities i
    where i.user_id = p_user_id
      and i.provider not in ('anonymous', 'email')
  );
$$;

revoke all on function private.has_permanent_identity(uuid) from public, anon, authenticated;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_default boolean := false;
  v_display_name text;
  v_is_anonymous boolean := coalesce(new.is_anonymous, false);
begin
  select adventure_mode_default
    into v_default
    from public.community_settings
    limit 1;

  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'member'), '@', 1)
  );

  insert into public.profiles (id, display_name, role, adventure_mode, joined_as_guest)
  values (
    new.id,
    left(v_display_name, 60),
    case
      when v_is_anonymous then 'member'::public.app_role
      else 'organizer'::public.app_role
    end,
    coalesce(v_default, false),
    v_is_anonymous
  )
  on conflict (id) do nothing;

  return new;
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
  v_default boolean := false;
  v_email text;
  v_display_name text;
  v_is_anonymous boolean := false;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select coalesce(is_anonymous, false)
    into v_is_anonymous
    from auth.users
    where id = auth.uid();

  select * into v_profile from public.profiles where id = auth.uid();
  if found then
    if v_profile.role = 'member'
      and v_profile.joined_as_guest
      and private.has_permanent_identity(auth.uid())
    then
      update public.profiles
        set role = 'organizer'
        where id = auth.uid()
        returning * into v_profile;
    end if;
    return v_profile;
  end if;

  select adventure_mode_default
    into v_default
    from public.community_settings
    limit 1;

  v_email := coalesce(auth.jwt() ->> 'email', '');
  v_display_name := coalesce(
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'display_name'), ''),
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'full_name'), ''),
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'name'), ''),
    split_part(coalesce(nullif(v_email, ''), 'member'), '@', 1)
  );

  insert into public.profiles (id, display_name, role, adventure_mode, joined_as_guest)
  values (
    auth.uid(),
    left(v_display_name, 60),
    case
      when v_is_anonymous then 'member'::public.app_role
      else 'organizer'::public.app_role
    end,
    coalesce(v_default, false),
    v_is_anonymous
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

-- General events (no type) split stat growth equally between all four stats.
create or replace function private.compute_stat_delta(p_points numeric, p_profile jsonb)
returns jsonb
language plpgsql
immutable
as $$
declare
  v_primary text;
  v_secondary text;
  v_share numeric;
  v_primary_delta numeric;
  v_secondary_delta numeric;
  v_even_delta numeric;
  v_result jsonb := '{}'::jsonb;
  v_stat text;
begin
  if p_profile is null or p_profile = '{}'::jsonb then
    return '{}'::jsonb;
  end if;

  if p_profile ->> 'mode' = 'all' then
    v_even_delta := round(coalesce(p_points, 0) * 0.25 / 4, 2);
    if v_even_delta = 0 then
      return '{}'::jsonb;
    end if;
    foreach v_stat in array array['str', 'dex', 'int', 'cha']
    loop
      v_result := jsonb_set(v_result, array[v_stat], to_jsonb(v_even_delta), true);
    end loop;
    return v_result;
  end if;

  v_primary := p_profile ->> 'primary';
  if v_primary is null or v_primary = '' then
    return '{}'::jsonb;
  end if;

  v_secondary := nullif(p_profile ->> 'secondary', '');
  if v_secondary is not null and v_secondary = v_primary then
    v_secondary := null;
  end if;

  if v_secondary is null then
    v_share := 0;
  else
    v_share := greatest(0, least(100, coalesce((p_profile ->> 'secondary_share')::numeric, 40)));
  end if;

  v_primary_delta := round(coalesce(p_points, 0) * 0.25 * ((100 - v_share) / 100), 2);
  if v_primary_delta <> 0 then
    v_result := jsonb_set(v_result, array[v_primary], to_jsonb(v_primary_delta), true);
  end if;

  if v_secondary is not null then
    v_secondary_delta := round(coalesce(p_points, 0) * 0.25 * (v_share / 100), 2);
    if v_secondary_delta <> 0 then
      v_result := jsonb_set(v_result, array[v_secondary], to_jsonb(v_secondary_delta), true);
    end if;
  end if;

  return v_result;
end;
$$;

-- Joining posts the base 10 points immediately and idempotently. A revoked
-- participation award is never revived by joining; it must be restored.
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

  select * into v_season from public.seasons where id = v_event.season_id;
  if v_season.status <> 'active' then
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

  if v_event.event_type_id is null then
    v_event_profile := '{"mode":"all"}'::jsonb;
  else
    v_event_profile := private.resolve_stat_profile('event', v_event.event_type_id, null);
    if v_event_profile = '{}'::jsonb then
      v_event_profile := '{"mode":"all"}'::jsonb;
    end if;
  end if;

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

-- Public event landing. Exposes safe event details and counts only, never
-- attendee names, emails, or award ids.
create or replace function public.public_event_preview(p_event_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_event public.events;
  v_type public.event_types;
  v_season public.seasons;
  v_settings public.community_settings;
  v_participant public.event_participants;
  v_award public.point_awards;
  v_going integer := 0;
  v_joined integer := 0;
  v_viewer jsonb := null;
begin
  select * into v_event from public.events where id = p_event_id;
  if not found then
    return null;
  end if;

  select * into v_type from public.event_types where id = v_event.event_type_id;
  select * into v_season from public.seasons where id = v_event.season_id;
  select * into v_settings from public.community_settings limit 1;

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
    'event_type', case
      when v_type.id is null then null
      else jsonb_build_object(
        'id', v_type.id,
        'name', v_type.name,
        'primary_stat', v_type.primary_stat,
        'secondary_stat', v_type.secondary_stat,
        'secondary_share', v_type.secondary_share
      )
    end,
    'season_status', v_season.status,
    'community', jsonb_build_object('name', v_settings.name, 'slug', v_settings.slug),
    'going_count', v_going,
    'joined_count', v_joined,
    'joinable', v_event.status = 'published' and v_season.status = 'active',
    'viewer', v_viewer
  );
end;
$$;

revoke all on function public.join_event(uuid) from public, anon;
grant execute on function public.join_event(uuid) to authenticated;

revoke all on function public.public_event_preview(uuid) from public;
grant execute on function public.public_event_preview(uuid) to anon, authenticated;
