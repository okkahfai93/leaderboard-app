-- Off-site push notifications via OneSignal.
-- Keeps the in-app notifications table as the source of truth and adds
-- delivery state plus server-side generation/dispatch plumbing.

-- ---------------------------------------------------------------------------
-- Delivery state
-- ---------------------------------------------------------------------------

alter table public.notifications
  add column pushed_at timestamptz,
  add column push_attempts integer not null default 0,
  add column push_last_error text;

create index notifications_push_pending_idx
  on public.notifications (kind, created_at)
  where pushed_at is null;

-- ---------------------------------------------------------------------------
-- Push configuration
-- ---------------------------------------------------------------------------

create table private.push_kinds (
  kind public.notification_kind primary key
);

insert into private.push_kinds (kind) values
  ('event_reminder'),
  ('season_started'),
  ('season_ended')
on conflict do nothing;

create table private.push_config (
  id boolean primary key default true check (id),
  dispatch_url text,
  dispatch_token text,
  updated_at timestamptz not null default now()
);

insert into private.push_config default values on conflict do nothing;

revoke all on private.push_kinds from public, anon, authenticated;
revoke all on private.push_config from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Server-side time-based notification generation
-- ---------------------------------------------------------------------------

create or replace function private.insert_time_based_notifications(
  p_profile_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_active public.seasons;
  v_completed public.seasons;
  v_rank integer;
  v_points integer;
begin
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
      p_profile_id,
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
     where c.profile_id = p_profile_id
       and c.season_id = v_completed.id;

    if found then
      insert into public.notifications (
        profile_id, kind, season_id, dedupe_key, payload, expires_at
      )
      values (
        p_profile_id,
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
      p_profile_id,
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
      and e.created_by is distinct from p_profile_id
      and not exists (
        select 1
          from public.event_participants ep
         where ep.event_id = e.id
           and ep.profile_id = p_profile_id
      )
    order by e.starts_at
    limit 3
    on conflict (profile_id, dedupe_key) do nothing;
  end if;

  insert into public.notifications (
    profile_id, kind, season_id, dedupe_key, payload, expires_at
  )
  select
    p_profile_id,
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
  where ep.profile_id = p_profile_id
    and ep.rsvp_status = 'going'
    and ep.attendance_status = 'registered'
    and e.status = 'published'
    and e.starts_at > now()
    and e.starts_at <= now() + interval '24 hours'
  on conflict (profile_id, dedupe_key) do nothing;
end;
$$;

revoke all on function private.insert_time_based_notifications(uuid)
  from public, anon, authenticated;

-- Existing per-user sync now delegates the time-based rows to the shared helper.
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

  perform private.insert_time_based_notifications(auth.uid());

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

-- Generates time-based notifications for every affected member even when they
-- never open the app. Called by pg_cron, not by clients.
create or replace function public.generate_scheduled_notifications()
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_profile_id uuid;
  v_count integer := 0;
begin
  for v_profile_id in
    select distinct candidate
      from (
        select ep.profile_id as candidate
          from public.event_participants ep
          join public.events e on e.id = ep.event_id
         where ep.rsvp_status = 'going'
           and ep.attendance_status = 'registered'
           and e.status = 'published'
           and e.starts_at > now()
           and e.starts_at <= now() + interval '24 hours'
        union
        select c.profile_id
          from public.characters c
          join public.seasons s on s.id = c.season_id
         where s.status = 'active'
           and s.starts_at > now() - interval '7 days'
        union
        select c.profile_id
          from public.characters c
          join public.seasons s on s.id = c.season_id
         where s.status = 'completed'
           and s.ends_at > now() - interval '14 days'
      ) candidates
  loop
    perform private.insert_time_based_notifications(v_profile_id);
    v_count := v_count + 1;
  end loop;

  delete from public.notifications
   where (expires_at is not null and expires_at < now() - interval '30 days')
      or (read_at is not null and read_at < now() - interval '180 days');

  return v_count;
end;
$$;

revoke all on function public.generate_scheduled_notifications()
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Dispatch claim / result RPCs (service_role only)
-- ---------------------------------------------------------------------------

create or replace function public.claim_push_batch(p_limit integer default 200)
returns setof public.notifications
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 200), 500));
begin
  return query
  with claimed as (
    select n.id
      from public.notifications n
      join private.push_kinds k on k.kind = n.kind
     where n.pushed_at is null
       and n.push_attempts < 3
       and n.created_at > now() - interval '30 minutes'
       and (n.expires_at is null or n.expires_at > now())
     order by n.created_at
     limit v_limit
     for update of n skip locked
  ),
  updated as (
    update public.notifications n
       set push_attempts = n.push_attempts + 1
      from claimed c
     where n.id = c.id
    returning n.*
  )
  select * from updated;
end;
$$;

create or replace function public.mark_push_delivered(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_count integer;
begin
  update public.notifications
     set pushed_at = now(), push_last_error = null
   where id = any(p_ids) and pushed_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.mark_push_failed(p_ids uuid[], p_error text)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_count integer;
begin
  update public.notifications
     set push_last_error = left(coalesce(p_error, ''), 500)
   where id = any(p_ids) and pushed_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.claim_push_batch(integer) from public, anon, authenticated;
revoke all on function public.mark_push_delivered(uuid[]) from public, anon, authenticated;
revoke all on function public.mark_push_failed(uuid[], text) from public, anon, authenticated;

grant execute on function public.claim_push_batch(integer) to service_role;
grant execute on function public.mark_push_delivered(uuid[]) to service_role;
grant execute on function public.mark_push_failed(uuid[], text) to service_role;

-- ---------------------------------------------------------------------------
-- Scheduling
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from cron.job where jobname = 'push-generate-notifications') then
    perform cron.unschedule('push-generate-notifications');
  end if;

  perform cron.schedule(
    'push-generate-notifications',
    '*/5 * * * *',
    'select public.generate_scheduled_notifications();'
  );
end $$;

do $$
begin
  begin
    create extension if not exists pg_net;
  exception when others then
    raise notice 'pg_net is unavailable; push dispatch cron was not scheduled';
    return;
  end;

  if exists (select 1 from cron.job where jobname = 'push-dispatch') then
    perform cron.unschedule('push-dispatch');
  end if;

  perform cron.schedule(
    'push-dispatch',
    '* * * * *',
    $job$
    select net.http_post(
      url := c.dispatch_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-dispatch-token', c.dispatch_token
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 5000
    )
    from private.push_config c
    where c.dispatch_url is not null and c.dispatch_token is not null;
    $job$
  );
end $$;
