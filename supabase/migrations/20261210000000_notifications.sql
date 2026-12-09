-- Per-member in-app notifications with cross-device read state.
-- Notifications are written only by security-definer triggers and RPCs.

create type public.notification_kind as enum (
  'release',
  'tier_up',
  'title',
  'level_up',
  'event_reminder',
  'event_published',
  'season_started',
  'season_ended'
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  season_id uuid references public.seasons (id) on delete cascade,
  dedupe_key text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (profile_id, dedupe_key)
);

comment on table public.notifications is
  'Per-member in-app notifications. Clients read their own rows and acknowledge through RPCs.';

create index notifications_profile_created_idx
  on public.notifications (profile_id, created_at desc);

create index notifications_profile_unread_idx
  on public.notifications (profile_id, created_at desc)
  where read_at is null;

create index notifications_profile_expires_idx
  on public.notifications (profile_id, expires_at)
  where expires_at is not null;

create index notifications_dedupe_idx
  on public.notifications (dedupe_key);

alter table public.notifications enable row level security;

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;

create policy "members read their own notifications"
  on public.notifications for select
  to authenticated
  using (profile_id = auth.uid() or private.is_staff());

-- ---------------------------------------------------------------------------
-- Achievement notifications
-- ---------------------------------------------------------------------------

create or replace function private.notify_profile_title()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_title public.titles;
  v_event_title text;
begin
  select * into v_title from public.titles where id = new.title_id;
  if v_title.id is null then
    return new;
  end if;

  if new.event_id is not null then
    select e.title into v_event_title
      from public.events e
     where e.id = new.event_id;
  end if;

  insert into public.notifications (
    profile_id, kind, season_id, dedupe_key, payload, created_at
  )
  values (
    new.profile_id,
    'title',
    new.season_id,
    'title:' || new.id::text,
    jsonb_build_object(
      'profile_title_id', new.id,
      'title_id', v_title.id,
      'title_code', v_title.code,
      'title_name', v_title.name,
      'title_kind', v_title.kind,
      'event_id', new.event_id,
      'event_title', v_event_title,
      'points', v_title.bonus_points
    ),
    new.awarded_at
  )
  on conflict (profile_id, dedupe_key) do nothing;

  return new;
end;
$$;

revoke all on function private.notify_profile_title() from public, anon, authenticated;

create trigger profile_titles_notify
  after insert on public.profile_titles
  for each row execute function private.notify_profile_title();

create or replace function private.remove_profile_title_notification()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  delete from public.notifications
   where profile_id = old.profile_id
     and dedupe_key = 'title:' || old.id::text;
  return old;
end;
$$;

revoke all on function private.remove_profile_title_notification() from public, anon, authenticated;

create trigger profile_titles_notify_delete
  after delete on public.profile_titles
  for each row execute function private.remove_profile_title_notification();

create or replace function private.notify_progression_celebration()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  insert into public.notifications (
    profile_id, kind, season_id, dedupe_key, payload, created_at
  )
  values (
    new.profile_id,
    'tier_up',
    new.season_id,
    'tier:' || new.id::text,
    jsonb_build_object(
      'celebration_id', new.id,
      'from_stage', new.from_stage,
      'to_stage', new.to_stage
    ),
    new.created_at
  )
  on conflict (profile_id, dedupe_key) do nothing;

  return new;
end;
$$;

revoke all on function private.notify_progression_celebration() from public, anon, authenticated;

create trigger progression_celebrations_notify
  after insert on public.progression_celebrations
  for each row execute function private.notify_progression_celebration();

create or replace function private.notify_character_level_up()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if new.level <= old.level then
    return new;
  end if;

  insert into public.notifications (
    profile_id, kind, season_id, dedupe_key, payload, created_at
  )
  values (
    new.profile_id,
    'level_up',
    new.season_id,
    'level:' || new.id::text || ':' || new.level::text,
    jsonb_build_object(
      'character_id', new.id,
      'level', new.level
    ),
    now()
  )
  on conflict (profile_id, dedupe_key) do nothing;

  return new;
end;
$$;

revoke all on function private.notify_character_level_up() from public, anon, authenticated;

create trigger characters_notify_level_up
  after update of level on public.characters
  for each row execute function private.notify_character_level_up();

create or replace function private.remove_event_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  delete from public.notifications
   where dedupe_key in (
     'event_published:' || old.id::text,
     'event_reminder:' || old.id::text
   );
  return old;
end;
$$;

revoke all on function private.remove_event_notifications() from public, anon, authenticated;

create trigger events_notify_delete
  after delete on public.events
  for each row execute function private.remove_event_notifications();

-- ---------------------------------------------------------------------------
-- Sync time-based notifications
-- ---------------------------------------------------------------------------

create or replace function public.sync_notifications(
  p_release_version text default null
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_profile public.profiles;
  v_active public.seasons;
  v_completed public.seasons;
  v_rank integer;
  v_points integer;
  v_version text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if not found then
    return 0;
  end if;

  v_version := left(btrim(coalesce(p_release_version, '')), 40);
  if v_version <> '' then
    insert into public.notifications (profile_id, kind, dedupe_key, payload)
    values (
      auth.uid(),
      'release',
      'release:' || v_version,
      jsonb_build_object('version', v_version)
    )
    on conflict (profile_id, dedupe_key) do nothing;
  end if;

  select * into v_active
    from public.seasons
   where status = 'active'
   order by starts_at desc
   limit 1;

  if v_active.id is not null and v_active.starts_at > now() - interval '7 days' then
    insert into public.notifications (
      profile_id, kind, season_id, dedupe_key, payload, expires_at
    )
    values (
      auth.uid(),
      'season_started',
      v_active.id,
      'season_started:' || v_active.id::text,
      jsonb_build_object(
        'season_id', v_active.id,
        'season_label', v_active.label,
        'season_name', v_active.name
      ),
      v_active.starts_at + interval '14 days'
    )
    on conflict (profile_id, dedupe_key) do nothing;
  end if;

  select * into v_completed
    from public.seasons
   where status = 'completed'
   order by ends_at desc
   limit 1;

  if v_completed.id is not null and v_completed.ends_at > now() - interval '14 days' then
    select c.rank_final, c.points_final
      into v_rank, v_points
      from public.characters c
     where c.profile_id = auth.uid()
       and c.season_id = v_completed.id;

    if found then
      insert into public.notifications (
        profile_id, kind, season_id, dedupe_key, payload, expires_at
      )
      values (
        auth.uid(),
        'season_ended',
        v_completed.id,
        'season_ended:' || v_completed.id::text,
        jsonb_build_object(
          'season_id', v_completed.id,
          'season_label', v_completed.label,
          'season_name', v_completed.name,
          'rank_final', v_rank,
          'points_final', v_points
        ),
        v_completed.ends_at + interval '14 days'
      )
      on conflict (profile_id, dedupe_key) do nothing;
    end if;
  end if;

  if v_active.id is not null then
    insert into public.notifications (
      profile_id, kind, season_id, dedupe_key, payload, expires_at
    )
    select
      auth.uid(),
      'event_published',
      e.season_id,
      'event_published:' || e.id::text,
      jsonb_build_object(
        'event_id', e.id,
        'event_title', e.title,
        'starts_at', e.starts_at,
        'ends_at', e.ends_at
      ),
      e.created_at + interval '30 days'
    from public.events e
    where e.season_id = v_active.id
      and e.status = 'published'
      and e.starts_at > now()
      and e.created_at > now() - interval '14 days'
      and e.created_by is distinct from auth.uid()
      and not exists (
        select 1
          from public.event_participants ep
         where ep.event_id = e.id
           and ep.profile_id = auth.uid()
      )
    order by e.starts_at
    limit 3
    on conflict (profile_id, dedupe_key) do nothing;
  end if;

  insert into public.notifications (
    profile_id, kind, season_id, dedupe_key, payload, expires_at
  )
  select
    auth.uid(),
    'event_reminder',
    e.season_id,
    'event_reminder:' || e.id::text,
    jsonb_build_object(
      'event_id', e.id,
      'event_title', e.title,
      'starts_at', e.starts_at,
      'ends_at', e.ends_at
    ),
    e.ends_at + interval '1 day'
  from public.event_participants ep
  join public.events e on e.id = ep.event_id
  where ep.profile_id = auth.uid()
    and ep.rsvp_status = 'going'
    and ep.attendance_status = 'registered'
    and e.status = 'published'
    and e.starts_at > now()
    and e.starts_at <= now() + interval '24 hours'
  on conflict (profile_id, dedupe_key) do nothing;

  delete from public.notifications
   where profile_id = auth.uid()
     and (
       (expires_at is not null and expires_at < now() - interval '30 days')
       or (read_at is not null and read_at < now() - interval '180 days')
     );

  return 0;
end;
$$;

revoke all on function public.sync_notifications(text) from public, anon;
grant execute on function public.sync_notifications(text) to authenticated;

create or replace function public.acknowledge_release_notification(
  p_release_version text
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_version text := left(btrim(coalesce(p_release_version, '')), 40);
  v_updated integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if v_version = '' then
    return 0;
  end if;

  insert into public.notifications as n (
    profile_id, kind, dedupe_key, payload, read_at
  )
  values (
    auth.uid(),
    'release',
    'release:' || v_version,
    jsonb_build_object('version', v_version),
    now()
  )
  on conflict (profile_id, dedupe_key) do update
    set read_at = coalesce(n.read_at, now());

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

revoke all on function public.acknowledge_release_notification(text) from public, anon;
grant execute on function public.acknowledge_release_notification(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Feed and read state
-- ---------------------------------------------------------------------------

create or replace function public.notifications_feed(
  p_limit integer default 50,
  p_offset integer default 0,
  p_unread_only boolean default false
)
returns table (
  id uuid,
  kind public.notification_kind,
  season_id uuid,
  dedupe_key text,
  payload jsonb,
  read_at timestamptz,
  created_at timestamptz,
  expires_at timestamptz,
  unread_count bigint,
  total_count bigint
)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 50), 100));
  v_offset integer := greatest(0, coalesce(p_offset, 0));
  v_unread_only boolean := coalesce(p_unread_only, false);
  v_unread bigint;
  v_total bigint;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select count(*) into v_unread
    from public.notifications n
   where n.profile_id = auth.uid()
     and n.read_at is null
     and (n.expires_at is null or n.expires_at > now());

  select count(*) into v_total
    from public.notifications n
   where n.profile_id = auth.uid()
     and (n.expires_at is null or n.expires_at > now())
     and (not v_unread_only or n.read_at is null);

  return query
  select
    n.id,
    n.kind,
    n.season_id,
    n.dedupe_key,
    n.payload,
    n.read_at,
    n.created_at,
    n.expires_at,
    v_unread,
    v_total
  from public.notifications n
  where n.profile_id = auth.uid()
    and (n.expires_at is null or n.expires_at > now())
    and (not v_unread_only or n.read_at is null)
  order by n.created_at desc, n.id desc
  limit v_limit
  offset v_offset;
end;
$$;

revoke all on function public.notifications_feed(integer, integer, boolean) from public, anon;
grant execute on function public.notifications_feed(integer, integer, boolean) to authenticated;

create or replace function public.mark_notifications_read(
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

  update public.notifications
     set read_at = now()
   where profile_id = auth.uid()
     and id = any(p_ids)
     and read_at is null;

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

revoke all on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

create or replace function public.mark_all_notifications_read()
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

  update public.notifications
     set read_at = now()
   where profile_id = auth.uid()
     and read_at is null
     and (expires_at is null or expires_at > now());

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

revoke all on function public.mark_all_notifications_read() from public, anon;
grant execute on function public.mark_all_notifications_read() to authenticated;

-- ---------------------------------------------------------------------------
-- Keep celebration acknowledgements in sync with the inbox
-- ---------------------------------------------------------------------------

create or replace function public.acknowledge_profile_titles(
  p_profile_title_ids uuid[]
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

  if p_profile_title_ids is null or cardinality(p_profile_title_ids) = 0 then
    return 0;
  end if;

  update public.profile_titles
     set celebrated_at = now()
   where id = any(p_profile_title_ids)
     and profile_id = auth.uid()
     and celebrated_at is null;

  get diagnostics v_updated = row_count;

  update public.notifications n
     set read_at = now()
   where n.profile_id = auth.uid()
     and n.read_at is null
     and n.dedupe_key in (
       select 'title:' || t.id::text
         from unnest(p_profile_title_ids) as t(id)
     );

  return v_updated;
end;
$$;

revoke all on function public.acknowledge_profile_titles(uuid[]) from public, anon;
grant execute on function public.acknowledge_profile_titles(uuid[]) to authenticated;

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

  update public.notifications n
     set read_at = now()
   where n.profile_id = auth.uid()
     and n.read_at is null
     and n.dedupe_key in (
       select 'tier:' || t.id::text
         from unnest(p_ids) as t(id)
     );

  return v_updated;
end;
$$;

revoke all on function public.acknowledge_progression_celebrations(uuid[]) from public, anon;
grant execute on function public.acknowledge_progression_celebrations(uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Backfill pending celebrations only; do not replay historical achievements.
-- ---------------------------------------------------------------------------

insert into public.notifications (
  profile_id, kind, season_id, dedupe_key, payload, created_at
)
select
  pt.profile_id,
  'title',
  pt.season_id,
  'title:' || pt.id::text,
  jsonb_build_object(
    'profile_title_id', pt.id,
    'title_id', t.id,
    'title_code', t.code,
    'title_name', t.name,
    'title_kind', t.kind,
    'event_id', pt.event_id,
    'event_title', e.title,
    'points', t.bonus_points
  ),
  pt.awarded_at
from public.profile_titles pt
join public.titles t on t.id = pt.title_id
left join public.events e on e.id = pt.event_id
where pt.celebrated_at is null
on conflict (profile_id, dedupe_key) do nothing;

insert into public.notifications (
  profile_id, kind, season_id, dedupe_key, payload, created_at
)
select
  pc.profile_id,
  'tier_up',
  pc.season_id,
  'tier:' || pc.id::text,
  jsonb_build_object(
    'celebration_id', pc.id,
    'from_stage', pc.from_stage,
    'to_stage', pc.to_stage
  ),
  pc.created_at
from public.progression_celebrations pc
where pc.celebrated_at is null
on conflict (profile_id, dedupe_key) do nothing;
