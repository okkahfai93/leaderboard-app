-- One implicit community, auto-running 12-week seasons, and the admin role.

-- Community and admin data ---------------------------------------------------

alter table public.community_settings
  add column if not exists admin_emails text[] not null default '{}';

-- The community is a singleton. A fresh database gets the default row before
-- any trigger or cron job runs.
insert into public.community_settings (id, name, slug, adventure_mode_default)
values (true, 'Community Quest', 'community-quest', false)
on conflict (id) do nothing;

-- Existing deployments keep organizer_email for compatibility. The first admin
-- list is seeded from it when the list is empty; the SQL list is authoritative
-- from then on.
update public.community_settings
  set admin_emails = array[organizer_email]
  where id = true
    and coalesce(cardinality(admin_emails), 0) = 0
    and organizer_email is not null
    and btrim(organizer_email) <> '';

update public.profiles p
  set role = 'admin'
  from public.community_settings cs
  where cs.id = true
    and p.role <> 'admin'
    and exists (
      select 1
      from auth.users u
      where u.id = p.id
        and not coalesce(u.is_anonymous, false)
        and u.email is not null
        and exists (
          select 1
          from unnest(cs.admin_emails) as admin_email(value)
          where lower(value) = lower(u.email)
        )
    );

-- Role helpers ---------------------------------------------------------------

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select coalesce(private.current_role() = 'admin'::public.app_role, false);
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select coalesce(
    private.current_role() in ('organizer'::public.app_role, 'admin'::public.app_role),
    false
  );
$$;

create or replace function private.role_for_email(p_email text, p_is_anonymous boolean)
returns public.app_role
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_email text := nullif(btrim(lower(p_email)), '');
begin
  if coalesce(p_is_anonymous, false) then
    return 'member'::public.app_role;
  end if;

  if v_email is not null and exists (
    select 1
    from public.community_settings cs
    cross join lateral unnest(cs.admin_emails) as admin_email(value)
    where cs.id = true
      and lower(value) = v_email
  ) then
    return 'admin'::public.app_role;
  end if;

  return 'organizer'::public.app_role;
end;
$$;

-- Keep profile.role server-owned: the sign-up trigger and ensure_profile set
-- organizer/admin explicitly, and RLS never grants the role column to clients.
alter table public.profiles alter column role set default 'member';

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
    private.role_for_email(new.email, v_is_anonymous),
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

  select coalesce(is_anonymous, false), email
    into v_is_anonymous, v_email
    from auth.users
    where id = auth.uid();

  v_is_anonymous := coalesce(v_is_anonymous, false);
  v_email := coalesce(nullif(v_email, ''), auth.jwt() ->> 'email', '');

  select * into v_profile from public.profiles where id = auth.uid();
  if found then
    if v_profile.role = 'member'
      and v_profile.joined_as_guest
      and private.has_permanent_identity(auth.uid())
    then
      update public.profiles
        set role = private.role_for_email(v_email, false)
        where id = auth.uid()
        returning * into v_profile;
    end if;
    return v_profile;
  end if;

  select adventure_mode_default
    into v_default
    from public.community_settings
    limit 1;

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
    private.role_for_email(v_email, v_is_anonymous),
    coalesce(v_default, false),
    v_is_anonymous
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

-- The server-owned admin list promotes and demotes existing profiles. Members
-- and guests are left alone unless a non-anonymous email matches the list.
create or replace function private.sync_admin_roles()
returns void
language plpgsql
security definer
set search_path = public, private
as $$
begin
  update public.profiles p
    set role = 'admin'
    from public.community_settings cs
    where cs.id = true
      and p.role <> 'admin'
      and exists (
        select 1
        from auth.users u
        where u.id = p.id
          and not coalesce(u.is_anonymous, false)
          and u.email is not null
          and exists (
            select 1
            from unnest(cs.admin_emails) as admin_email(value)
            where lower(value) = lower(u.email)
          )
      );

  update public.profiles p
    set role = 'organizer'
    from public.community_settings cs
    where cs.id = true
      and p.role = 'admin'
      and exists (
        select 1
        from auth.users u
        where u.id = p.id
          and (
            coalesce(u.is_anonymous, false)
            or u.email is null
            or not exists (
              select 1
              from unnest(cs.admin_emails) as admin_email(value)
              where lower(value) = lower(u.email)
            )
          )
      );
end;
$$;

create or replace function private.on_admin_emails_changed()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  perform private.sync_admin_roles();
  return new;
end;
$$;

drop trigger if exists community_settings_sync_admin_roles on public.community_settings;
create trigger community_settings_sync_admin_roles
  after update of admin_emails on public.community_settings
  for each row execute function private.on_admin_emails_changed();

revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;
revoke all on function private.role_for_email(text, boolean) from public, anon, authenticated;
revoke all on function private.sync_admin_roles() from public, anon, authenticated;
revoke all on function private.on_admin_emails_changed() from public, anon, authenticated;

-- Season lifecycle -----------------------------------------------------------

create or replace function private.close_season_internal(p_season_id uuid, p_actor_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_season public.seasons;
  v_count integer := 0;
  v_character_id uuid;
  v_action text;
begin
  v_action := case
    when p_actor_id is null then 'auto_close_season'
    else 'close_season'
  end;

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
    p_actor_id,
    v_action,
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

create or replace function private.ensure_active_season()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_settings public.community_settings;
  v_season public.seasons;
  v_season_id uuid := null;
  v_new public.seasons;
  v_closed_id uuid := null;
  v_previous_id uuid := null;
  v_next_number integer;
  v_label text;
begin
  -- Serialize rollover with a row lock on the singleton community row.
  select * into v_settings from public.community_settings where id = true for update;
  if not found then
    insert into public.community_settings (id, name, slug, adventure_mode_default)
    values (true, 'Community Quest', 'community-quest', false)
    on conflict (id) do nothing;
    select * into v_settings from public.community_settings where id = true for update;
  end if;

  v_previous_id := v_settings.current_season_id;

  if v_previous_id is not null then
    select * into v_season from public.seasons where id = v_previous_id;
    if found and v_season.status = 'active' then
      v_season_id := v_season.id;
    end if;
  end if;

  if v_season_id is null then
    select * into v_season
      from public.seasons
      where status = 'active'
      order by starts_at desc
      limit 1;
    if found then
      v_season_id := v_season.id;
    end if;
  end if;

  if v_season_id is not null and v_season.ends_at > now() then
    if v_settings.current_season_id is distinct from v_season_id then
      update public.community_settings
        set current_season_id = v_season_id
        where id = true;
    end if;
    return jsonb_build_object(
      'season_id', v_season_id,
      'created', false,
      'closed_season_id', null
    );
  end if;

  if v_season_id is not null then
    v_closed_id := v_season_id;
    perform private.close_season_internal(v_season_id, null);
  end if;

  v_previous_id := coalesce(v_previous_id, v_closed_id);

  -- A concurrent rollover may already have produced an active season. The
  -- settings row lock normally prevents this, but reusing it keeps the call
  -- idempotent under any scheduling overlap.
  select * into v_season
    from public.seasons
    where status = 'active'
    order by starts_at desc
    limit 1;

  if found then
    update public.community_settings
      set current_season_id = v_season.id
      where id = true;
    return jsonb_build_object(
      'season_id', v_season.id,
      'created', false,
      'closed_season_id', v_closed_id
    );
  end if;

  select coalesce(
    max(nullif(regexp_replace(label, '\D', '', 'g'), '')::integer),
    0
  ) + 1
    into v_next_number
    from public.seasons;

  v_label := 'S' || v_next_number;

  insert into public.seasons (label, name, starts_at, ends_at, status, created_by)
  values (
    v_label,
    'Season ' || v_next_number,
    now(),
    now() + interval '12 weeks',
    'active',
    null
  )
  returning * into v_new;

  update public.community_settings
    set current_season_id = v_new.id
    where id = true;

  perform private.audit(
    null,
    'auto_rollover_season',
    'season',
    v_new.id,
    jsonb_build_object(
      'previous_season_id', v_previous_id,
      'closed_season_id', v_closed_id,
      'new_season_id', v_new.id
    )
  );

  return jsonb_build_object(
    'season_id', v_new.id,
    'created', true,
    'closed_season_id', v_closed_id
  );
end;
$$;

create or replace function public.close_season(p_season_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_result jsonb;
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;

  v_result := private.close_season_internal(p_season_id, auth.uid());
  perform private.ensure_active_season();
  return v_result;
end;
$$;

revoke all on function private.close_season_internal(uuid, uuid) from public, anon, authenticated;
revoke all on function private.ensure_active_season() from public, anon, authenticated;

-- Write paths take a share lock on the season row and re-check the live window.
create or replace function private.ensure_character_for(p_profile_id uuid, p_season_id uuid)
returns public.characters
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_season public.seasons;
  v_char public.characters;
begin
  select * into v_season from public.seasons where id = p_season_id for share;
  if not found then
    raise exception 'Season not found';
  end if;
  if v_season.status <> 'active' or v_season.ends_at <= now() then
    raise exception 'Season is not active';
  end if;

  select * into v_char
    from public.characters
    where profile_id = p_profile_id and season_id = p_season_id;
  if found then
    return v_char;
  end if;

  v_char := null;

  insert into public.characters (
    profile_id, season_id, status, positive_points, level, stat_totals,
    total_stat_points, stage, avatar_seed
  )
  values (
    p_profile_id,
    p_season_id,
    'active',
    0,
    1,
    '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb,
    4,
    'novice',
    substr(md5(p_profile_id::text || ':' || p_season_id::text), 1, 16)
  )
  on conflict (profile_id, season_id) do nothing
  returning * into v_char;

  if v_char.id is null then
    select * into v_char
      from public.characters
      where profile_id = p_profile_id and season_id = p_season_id;
  end if;

  return v_char;
end;
$$;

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
    'joinable', v_event.status = 'published'
      and v_season.status = 'active'
      and v_season.ends_at > now(),
    'viewer', v_viewer
  );
end;
$$;

-- RLS and grants -------------------------------------------------------------

revoke insert, update on public.community_settings from authenticated;
grant update (name, slug, adventure_mode_default)
  on public.community_settings to authenticated;

revoke insert, update on public.seasons from authenticated;
grant update (name, starts_at, ends_at) on public.seasons to authenticated;

drop policy if exists "organizers create seasons" on public.seasons;
drop policy if exists "organizers update seasons" on public.seasons;
create policy "admins update seasons"
  on public.seasons for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- Cron -----------------------------------------------------------------------

create extension if not exists pg_cron;

select cron.schedule(
  'auto-season-rollover',
  '*/5 * * * *',
  'select private.ensure_active_season();'
);
