-- First-party pilot analytics.
--
-- Raw page/intent events live in public.analytics_events. Engaged facts
-- (joins, RSVPs, titles, level-ups, stage-ups) stay in their existing tables
-- and are derived by the admin insights RPC, not duplicated here.
--
-- Writes are only through security-definer functions; the table itself is
-- closed to anon/authenticated. Raw rows are pruned after 365 days by pg_cron.

create table public.analytics_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  profile_id uuid references public.profiles (id) on delete cascade,
  session_id uuid,
  event_name text not null,
  season_id uuid references public.seasons (id) on delete set null,
  event_id uuid references public.events (id) on delete set null,
  app_version text,
  source text not null check (source in ('client', 'server')),
  properties jsonb not null default '{}'::jsonb,
  constraint analytics_events_app_version_length
    check (app_version is null or char_length(app_version) <= 40)
);

comment on table public.analytics_events is
  'First-party pilot analytics. Written only by validated security-definer functions.';

create index analytics_events_profile_occurred_idx
  on public.analytics_events (profile_id, occurred_at);
create index analytics_events_season_occurred_idx
  on public.analytics_events (season_id, occurred_at);
create index analytics_events_name_occurred_idx
  on public.analytics_events (event_name, occurred_at);
create index analytics_events_event_idx
  on public.analytics_events (event_id)
  where event_id is not null;
-- BRIN keeps the daily retention delete from scanning the whole table; inserts
-- are append-only and time-ordered, which is the ideal case for BRIN.
create index analytics_events_occurred_brin
  on public.analytics_events using brin (occurred_at);

-- The admin aggregate filters notifications globally by time rather than by
-- profile, so the existing profile-scoped indexes cannot serve it.
create index if not exists notifications_created_idx
  on public.notifications (created_at);
create index if not exists notifications_read_idx
  on public.notifications (read_at)
  where read_at is not null;

alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from anon, authenticated;
grant select on public.analytics_events to service_role;

-- Catalog -------------------------------------------------------------------

create table private.analytics_event_catalog (
  event_name text primary key,
  source text not null check (source in ('client', 'server')),
  allowed_properties text[] not null default '{}',
  allowed_values jsonb not null default '{}'::jsonb,
  description text not null
);

comment on table private.analytics_event_catalog is
  'Allowlist for analytics event names, permitted property keys, and enum-like values.';

revoke all on private.analytics_event_catalog from public, anon, authenticated;

insert into private.analytics_event_catalog (
  event_name, source, allowed_properties, allowed_values, description
) values
  ('app_opened', 'client', array['mode', 'language'],
    '{"mode":["standard","adventure"],"language":["en","zh-CN"]}'::jsonb,
    'A member or guest opened the app for a session.'),
  ('leaderboard_viewed', 'client', array['mode'],
    '{"mode":["standard","adventure"]}'::jsonb,
    'The leaderboard was rendered, once per mode per session.'),
  ('event_viewed', 'client', array['surface', 'status'],
    '{"surface":["member_event","public_event"],"status":["published","completed"]}'::jsonb,
    'An event detail page was opened.'),
  ('share_started', 'client', array['target', 'channel'],
    '{"target":["event","community_join","feedback","other"],"channel":["native","copy","whatsapp","telegram","email"]}'::jsonb,
    'A share action was started.'),
  -- kind is validated against the notification_kind enum in the helper.
  ('notification_opened', 'client', array['kind'], '{}'::jsonb,
    'A notification was opened.'),
  -- version is validated as a short safe token in the helper.
  ('whats_new_viewed', 'client', array['version'], '{}'::jsonb,
    'The What''s New page was opened.'),
  ('retired_character_viewed', 'client', array['surface'],
    '{"surface":["own_profile","other_profile"]}'::jsonb,
    'A retired character card was opened.'),
  ('adventure_mode_toggled', 'server', array['enabled', 'previous_enabled'], '{}'::jsonb,
    'Adventure Mode changed for a member.'),
  -- Reserved for PR B; catalogued so validation and tests are stable.
  ('leaderboard_searched', 'client', array['query_length', 'result_count', 'mode'],
    '{"mode":["standard","adventure"]}'::jsonb,
    'Reserved for PR B leaderboard search.'),
  ('leaderboard_help_opened', 'client', array['topic', 'mode'],
    '{"topic":["points","ranks"],"mode":["standard","adventure"]}'::jsonb,
    'Reserved for PR B leaderboard help.');

-- Validation and write helpers ---------------------------------------------

create or replace function private.insert_analytics_event(
  p_profile_id uuid,
  p_session_id uuid,
  p_event_name text,
  p_season_id uuid,
  p_event_id uuid,
  p_app_version text,
  p_source text,
  p_properties jsonb
)
returns bigint
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_catalog private.analytics_event_catalog;
  v_properties jsonb := coalesce(p_properties, '{}'::jsonb);
  v_key text;
  v_value jsonb;
  v_season_id uuid;
  v_event_season_id uuid;
  v_app_version text;
  v_id bigint;
begin
  if p_profile_id is null
     or not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'Profile required';
  end if;

  select * into v_catalog
  from private.analytics_event_catalog
  where event_name = p_event_name;
  if not found then
    raise exception 'Unknown analytics event: %', p_event_name;
  end if;
  if v_catalog.source <> p_source then
    raise exception 'Invalid source for analytics event: %', p_event_name;
  end if;

  if v_properties is null or jsonb_typeof(v_properties) <> 'object' then
    raise exception 'Analytics properties must be a JSON object';
  end if;
  if octet_length(v_properties::text) > 1024 then
    raise exception 'Analytics properties are too large';
  end if;

  for v_key, v_value in select key, value from jsonb_each(v_properties) loop
    if not (v_key = any(v_catalog.allowed_properties)) then
      raise exception 'Property % is not allowed for %', v_key, p_event_name;
    end if;
    if jsonb_typeof(v_value) not in ('string', 'number', 'boolean') then
      raise exception 'Property % must be a string, number, or boolean', v_key;
    end if;
    if jsonb_typeof(v_value) = 'string' and char_length(v_value #>> '{}') > 80 then
      raise exception 'Property % is too long', v_key;
    end if;

    if v_catalog.allowed_values ? v_key then
      if jsonb_typeof(v_value) <> 'string'
         or not exists (
           select 1
           from jsonb_array_elements_text(v_catalog.allowed_values -> v_key) allowed(value)
           where allowed.value = v_value #>> '{}'
         ) then
        raise exception 'Property % has an invalid value', v_key;
      end if;
    end if;

    if p_event_name = 'notification_opened' and v_key = 'kind' then
      if jsonb_typeof(v_value) <> 'string'
         or not exists (
           select 1
           from unnest(enum_range(null::public.notification_kind)) notification_kind(value)
           where notification_kind.value::text = v_value #>> '{}'
         ) then
        raise exception 'Invalid notification kind';
      end if;
    end if;

    if p_event_name = 'whats_new_viewed' and v_key = 'version' then
      if jsonb_typeof(v_value) <> 'string'
         or (v_value #>> '{}') !~ '^[0-9A-Za-z][0-9A-Za-z._-]{0,39}$' then
        raise exception 'Invalid version';
      end if;
    end if;
  end loop;

  if p_event_id is not null then
    select season_id into v_event_season_id
    from public.events
    where id = p_event_id;
    if not found then
      raise exception 'Event not found';
    end if;
    v_season_id := v_event_season_id;
  else
    v_season_id := p_season_id;
    if v_season_id is null then
      select current_season_id into v_season_id
      from public.community_settings
      where id = true;
    end if;
    if v_season_id is null then
      select id into v_season_id
      from public.seasons
      where status = 'active'
      order by starts_at desc
      limit 1;
    end if;
  end if;

  v_app_version := nullif(left(btrim(coalesce(p_app_version, '')), 40), '');

  insert into public.analytics_events (
    profile_id, session_id, event_name, season_id, event_id,
    app_version, source, properties
  ) values (
    p_profile_id, p_session_id, p_event_name, v_season_id, p_event_id,
    v_app_version, p_source, v_properties
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function private.insert_analytics_event(
  uuid, uuid, text, uuid, uuid, text, text, jsonb
) from public, anon, authenticated;

create or replace function private.track_analytics_event(
  p_profile_id uuid,
  p_event_name text,
  p_season_id uuid,
  p_event_id uuid,
  p_app_version text,
  p_properties jsonb
)
returns void
language plpgsql
security definer
set search_path = public, private
as $$
begin
  perform private.insert_analytics_event(
    p_profile_id, null, p_event_name, p_season_id, p_event_id,
    p_app_version, 'server', p_properties
  );
exception when others then
  null;
end;
$$;

revoke all on function private.track_analytics_event(
  uuid, text, uuid, uuid, text, jsonb
) from public, anon, authenticated;

create or replace function public.track_event(
  p_event_name text,
  p_session_id uuid default null,
  p_event_id uuid default null,
  p_season_id uuid default null,
  p_app_version text default null,
  p_properties jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_profile_id uuid := auth.uid();
  v_session_id uuid := coalesce(p_session_id, gen_random_uuid());
  v_recent bigint;
begin
  if v_profile_id is null then
    return null;
  end if;
  if not exists (select 1 from public.profiles where id = v_profile_id) then
    return null;
  end if;

  select count(*) into v_recent
  from public.analytics_events
  where profile_id = v_profile_id
    and occurred_at > now() - interval '1 minute';

  if v_recent >= 120 then
    return null;
  end if;

  return private.insert_analytics_event(
    v_profile_id, v_session_id, p_event_name, p_season_id, p_event_id,
    p_app_version, 'client', p_properties
  );
end;
$$;

revoke all on function public.track_event(text, uuid, uuid, uuid, text, jsonb)
  from public, anon;
grant execute on function public.track_event(text, uuid, uuid, uuid, text, jsonb)
  to authenticated;

-- Mode toggle event ---------------------------------------------------------

create or replace function public.set_adventure_mode(p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_profile_id uuid := auth.uid();
  v_previous boolean;
  v_next boolean := coalesce(p_enabled, false);
  v_season_id uuid;
begin
  if v_profile_id is null then
    raise exception 'Authentication required';
  end if;

  select adventure_mode into v_previous
  from public.profiles
  where id = v_profile_id;

  update public.profiles
     set adventure_mode = v_next
   where id = v_profile_id;

  if v_previous is distinct from v_next then
    select current_season_id into v_season_id
    from public.community_settings
    where id = true;
    if v_season_id is null then
      select id into v_season_id
      from public.seasons
      where status = 'active'
      order by starts_at desc
      limit 1;
    end if;

    perform private.track_analytics_event(
      v_profile_id,
      'adventure_mode_toggled',
      v_season_id,
      null,
      null,
      jsonb_build_object(
        'enabled', v_next,
        'previous_enabled', coalesce(v_previous, false)
      )
    );
  end if;

  return v_next;
end;
$$;

revoke all on function public.set_adventure_mode(boolean) from public, anon;
grant execute on function public.set_adventure_mode(boolean) to authenticated;

-- Admin insights ------------------------------------------------------------

create or replace function public.admin_pilot_insights(p_season_id uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_season public.seasons;
  v_season_id uuid;
  v_tz text;
  v_start timestamptz;
  v_end timestamptz;
  v_profiles integer;
  v_participants integer;
  v_joins integer;
  v_events integer;
  v_completed integer;
  v_points bigint;
  v_participation_rate numeric;
  v_standard integer;
  v_adventure integer;
  v_toggled_to_adventure integer;
  v_toggled_to_standard integer;
  v_d7_eligible integer;
  v_d7_returned integer;
  v_d14_eligible integer;
  v_d14_returned integer;
  v_funnel_viewed integer;
  v_funnel_rsvp integer;
  v_funnel_joined integer;
  v_weekly jsonb;
  v_latest_weekly jsonb;
  v_cohorts jsonb;
  v_event_rows jsonb;
  v_shares jsonb;
  v_notif_delivered integer;
  v_notif_read integer;
  v_notif_clicked integer;
  v_notif_by_kind jsonb;
  v_titles_awarded integer;
  v_titles_read integer;
  v_level_ups integer;
  v_stage_ups integer;
  v_celebrations_acked integer;
  v_leaderboard_views integer;
  v_whats_new_views integer;
  v_whats_new_viewers integer;
  v_retired_views integer;
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;

  if p_season_id is not null then
    select id into v_season_id from public.seasons where id = p_season_id;
  end if;
  if v_season_id is null then
    select current_season_id into v_season_id
    from public.community_settings
    where id = true;
  end if;
  if v_season_id is null then
    select id into v_season_id
    from public.seasons
    where status = 'active'
    order by starts_at desc
    limit 1;
  end if;
  if v_season_id is null then
    select id into v_season_id
    from public.seasons
    order by starts_at desc
    limit 1;
  end if;

  if v_season_id is null then
    return jsonb_build_object(
      'generated_at', now(),
      'season', null,
      'totals', jsonb_build_object(
        'profiles', 0, 'participants', 0, 'participation_rate', 0,
        'joins', 0, 'events', 0, 'completed_events', 0, 'points', 0
      ),
      'weekly', '[]'::jsonb,
      'latest_weekly_active', null,
      'retention', jsonb_build_object(
        'd7', jsonb_build_object('eligible', 0, 'returned', 0, 'rate', 0),
        'd14', jsonb_build_object('eligible', 0, 'returned', 0, 'rate', 0),
        'cohorts', '[]'::jsonb
      ),
      'modes', jsonb_build_object(
        'standard', 0, 'adventure', 0,
        'toggled_to_adventure', 0, 'toggled_to_standard', 0
      ),
      'event_funnel', jsonb_build_object(
        'viewed', 0, 'rsvp', 0, 'joined', 0, 'completed_events', 0
      ),
      'event_rows', '[]'::jsonb,
      'shares', '[]'::jsonb,
      'notifications', jsonb_build_object(
        'delivered', 0, 'read', 0, 'clicked', 0, 'by_kind', '[]'::jsonb
      ),
      'progression', jsonb_build_object(
        'titles_awarded', 0, 'titles_read', 0, 'level_ups', 0,
        'stage_ups', 0, 'celebrations_acknowledged', 0
      ),
      'features', jsonb_build_object(
        'leaderboard_views', 0, 'whats_new_views', 0,
        'whats_new_viewers', 0, 'retired_card_views', 0
      )
    );
  end if;

  select * into v_season from public.seasons where id = v_season_id;
  v_start := v_season.starts_at;
  v_end := least(now(), v_season.ends_at);

  select coalesce(nullif(btrim(time_zone), ''), 'Asia/Kuala_Lumpur')
  into v_tz
  from public.community_settings
  where id = true;
  v_tz := coalesce(v_tz, 'Asia/Kuala_Lumpur');

  -- Totals ------------------------------------------------------------------
  select count(*) into v_profiles
  from public.profiles
  where created_at <= v_end;

  select count(distinct c.profile_id), count(*)
  into v_participants, v_joins
  from public.point_awards pa
  join public.characters c on c.id = pa.character_id
  where pa.season_id = v_season_id
    and pa.source = 'attendance'
    and pa.revoked_at is null;

  select count(*), count(*) filter (where status = 'completed')
  into v_events, v_completed
  from public.events
  where season_id = v_season_id;

  select coalesce(sum(points), 0) into v_points
  from public.point_awards
  where season_id = v_season_id and revoked_at is null;

  v_participation_rate := case
    when v_profiles > 0 then round((100.0 * v_participants) / v_profiles, 1)
    else 0
  end;

  -- Weekly activity ---------------------------------------------------------
  select coalesce(jsonb_agg(jsonb_build_object(
    'week_start', to_char(w.week_start, 'YYYY-MM-DD'),
    'active_members', coalesce(a.active_members, 0),
    'joined_members', coalesce(j.joined_members, 0),
    'app_opens', coalesce(o.app_opens, 0)
  ) order by w.week_start), '[]'::jsonb)
  into v_weekly
  from generate_series(
    date_trunc('week', v_start at time zone v_tz),
    date_trunc('week', v_end at time zone v_tz),
    interval '1 week'
  ) as w(week_start)
  left join (
    select week_start, count(distinct profile_id) as active_members
    from (
      select date_trunc('week', occurred_at at time zone v_tz) as week_start, profile_id
      from public.analytics_events
      where occurred_at >= v_start and occurred_at <= v_end
        and profile_id is not null
      union all
      select date_trunc('week', pa.created_at at time zone v_tz) as week_start, c.profile_id
      from public.point_awards pa
      join public.characters c on c.id = pa.character_id
      where pa.season_id = v_season_id
        and pa.source = 'attendance'
        and pa.revoked_at is null
        and pa.created_at >= v_start and pa.created_at <= v_end
      union all
      select date_trunc('week', n.read_at at time zone v_tz) as week_start, n.profile_id
      from public.notifications n
      where n.read_at is not null
        and n.read_at >= v_start and n.read_at <= v_end
    ) activity
    group by week_start
  ) a on a.week_start = w.week_start
  left join (
    select date_trunc('week', pa.created_at at time zone v_tz) as week_start,
           count(distinct c.profile_id) as joined_members
    from public.point_awards pa
    join public.characters c on c.id = pa.character_id
    where pa.season_id = v_season_id
      and pa.source = 'attendance'
      and pa.revoked_at is null
      and pa.created_at >= v_start and pa.created_at <= v_end
    group by 1
  ) j on j.week_start = w.week_start
  left join (
    select date_trunc('week', occurred_at at time zone v_tz) as week_start,
           count(*) as app_opens
    from public.analytics_events
    where event_name = 'app_opened'
      and occurred_at >= v_start and occurred_at <= v_end
    group by 1
  ) o on o.week_start = w.week_start;

  -- Latest complete ISO week; fall back to the current week-to-date and mark it
  -- partial when the season has not finished a week yet.
  select elem into v_latest_weekly
  from jsonb_array_elements(v_weekly) with ordinality as t(elem, ord)
  where (elem ->> 'week_start')::date + 7 <= (now() at time zone v_tz)::date
  order by ord desc
  limit 1;

  if v_latest_weekly is null then
    select elem into v_latest_weekly
    from jsonb_array_elements(v_weekly) with ordinality as t(elem, ord)
    order by ord desc
    limit 1;
    if v_latest_weekly is not null then
      v_latest_weekly := v_latest_weekly || jsonb_build_object('partial', true);
    end if;
  else
    v_latest_weekly := v_latest_weekly || jsonb_build_object('partial', false);
  end if;

  -- Retention ---------------------------------------------------------------
  -- One activity timeline feeds both D7/D14 and the cohort table. Activity
  -- before v_start cannot fall in a retention window because first_active is
  -- already bounded by the season; the lower bound keeps the scan season-sized.
  with retention_activity as (
    select ae.profile_id, ae.occurred_at as at
    from public.analytics_events ae
    where ae.profile_id is not null
      and ae.occurred_at >= v_start
      and ae.occurred_at <= now()
    union all
    select c.profile_id, pa.created_at
    from public.point_awards pa
    join public.characters c on c.id = pa.character_id
    where pa.revoked_at is null and pa.source = 'attendance'
      and pa.created_at >= v_start
      and pa.created_at <= now()
    union all
    select n.profile_id, n.read_at
    from public.notifications n
    where n.read_at is not null
      and n.read_at >= v_start
      and n.read_at <= now()
  ),
  first_activity as (
    select p.id as profile_id,
           p.created_at,
           least(p.created_at, min(a.at)) as first_active
    from public.profiles p
    left join retention_activity a on a.profile_id = p.id
    group by p.id, p.created_at
  ),
  scoped as (
    select profile_id, first_active
    from first_activity
    where first_active >= v_start and first_active <= v_end
  ),
  d7d14 as (
    select
      count(*) filter (where first_active <= now() - interval '14 days') as d7_eligible,
      count(*) filter (
        where first_active <= now() - interval '14 days'
          and exists (
            select 1 from retention_activity a
            where a.profile_id = scoped.profile_id
              and a.at >= scoped.first_active + interval '7 days'
              and a.at < scoped.first_active + interval '14 days'
          )
      ) as d7_returned,
      count(*) filter (where first_active <= now() - interval '21 days') as d14_eligible,
      count(*) filter (
        where first_active <= now() - interval '21 days'
          and exists (
            select 1 from retention_activity a
            where a.profile_id = scoped.profile_id
              and a.at >= scoped.first_active + interval '14 days'
              and a.at < scoped.first_active + interval '21 days'
          )
      ) as d14_returned
    from scoped
  ),
  cohorts as (
    select p.id as profile_id,
           date_trunc('week', p.created_at at time zone v_tz) as cohort_week,
           p.created_at
    from public.profiles p
    where p.created_at >= v_start and p.created_at <= v_end
  ),
  cohort_rows as (
    select cohorts.cohort_week,
           count(*) as cohort_size,
           count(*) filter (
             where exists (
               select 1 from retention_activity a
               where a.profile_id = cohorts.profile_id
                 and a.at >= cohorts.created_at + interval '7 days'
                 and a.at < cohorts.created_at + interval '14 days'
             )
           ) as week_1,
           count(*) filter (
             where exists (
               select 1 from retention_activity a
               where a.profile_id = cohorts.profile_id
                 and a.at >= cohorts.created_at + interval '14 days'
                 and a.at < cohorts.created_at + interval '21 days'
             )
           ) as week_2,
           count(*) filter (
             where exists (
               select 1 from retention_activity a
               where a.profile_id = cohorts.profile_id
                 and a.at >= cohorts.created_at + interval '28 days'
                 and a.at < cohorts.created_at + interval '35 days'
             )
           ) as week_4
    from cohorts
    group by cohorts.cohort_week
    having max(cohorts.created_at) + interval '35 days' <= now()
  ),
  cohort_json as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'cohort_week', to_char(cohort_rows.cohort_week, 'YYYY-MM-DD'),
      'cohort_size', cohort_rows.cohort_size,
      'week_1', cohort_rows.week_1,
      'week_2', cohort_rows.week_2,
      'week_4', cohort_rows.week_4
    ) order by cohort_rows.cohort_week), '[]'::jsonb) as value
    from cohort_rows
  )
  select d7d14.d7_eligible, d7d14.d7_returned, d7d14.d14_eligible,
         d7d14.d14_returned, cohort_json.value
  into v_d7_eligible, v_d7_returned, v_d14_eligible, v_d14_returned, v_cohorts
  from d7d14 cross join cohort_json;

  -- Modes -------------------------------------------------------------------
  select count(*) filter (where not adventure_mode),
         count(*) filter (where adventure_mode)
  into v_standard, v_adventure
  from public.profiles
  where created_at <= v_end;

  select count(*) filter (where properties ->> 'enabled' = 'true'),
         count(*) filter (where properties ->> 'enabled' = 'false')
  into v_toggled_to_adventure, v_toggled_to_standard
  from public.analytics_events
  where event_name = 'adventure_mode_toggled'
    and season_id = v_season_id
    and occurred_at >= v_start and occurred_at <= v_end;

  -- Event funnel ------------------------------------------------------------
  select count(distinct profile_id) into v_funnel_viewed
  from public.analytics_events
  where event_name = 'event_viewed'
    and season_id = v_season_id
    and occurred_at >= v_start and occurred_at <= v_end
    and profile_id is not null;

  select count(distinct ep.profile_id) into v_funnel_rsvp
  from public.event_participants ep
  join public.events e on e.id = ep.event_id
  where e.season_id = v_season_id
    and ep.rsvp_status = 'going';

  select count(distinct c.profile_id) into v_funnel_joined
  from public.point_awards pa
  join public.characters c on c.id = pa.character_id
  where pa.season_id = v_season_id
    and pa.source = 'attendance'
    and pa.revoked_at is null;

  select coalesce(jsonb_agg(jsonb_build_object(
    'event_id', e.id,
    'title', e.title,
    'starts_at', e.starts_at,
    'status', e.status,
    'viewed', (
      select count(distinct ae.profile_id)
      from public.analytics_events ae
      where ae.event_name = 'event_viewed'
        and ae.event_id = e.id
        and ae.profile_id is not null
    ),
    'rsvp', (
      select count(distinct ep.profile_id)
      from public.event_participants ep
      where ep.event_id = e.id and ep.rsvp_status = 'going'
    ),
    'joined', (
      select count(distinct c.profile_id)
      from public.point_awards pa
      join public.characters c on c.id = pa.character_id
      where pa.event_id = e.id
        and pa.source = 'attendance'
        and pa.revoked_at is null
    )
  ) order by e.starts_at), '[]'::jsonb)
  into v_event_rows
  from public.events e
  where e.season_id = v_season_id;

  -- Shares ------------------------------------------------------------------
  select coalesce(jsonb_agg(jsonb_build_object(
    'channel', channel,
    'count', share_count
  ) order by share_count desc), '[]'::jsonb)
  into v_shares
  from (
    select coalesce(properties ->> 'channel', 'unknown') as channel,
           count(*) as share_count
    from public.analytics_events
    where event_name = 'share_started'
      and season_id = v_season_id
      and occurred_at >= v_start and occurred_at <= v_end
    group by 1
  ) s;

  -- Notifications -----------------------------------------------------------
  select count(*), count(*) filter (where read_at is not null)
  into v_notif_delivered, v_notif_read
  from public.notifications
  where created_at >= v_start and created_at <= v_end;

  select count(*) into v_notif_clicked
  from public.analytics_events
  where event_name = 'notification_opened'
    and occurred_at >= v_start and occurred_at <= v_end;

  select coalesce(jsonb_agg(jsonb_build_object(
    'kind', kind,
    'delivered', delivered,
    'read', read_count,
    'clicked', clicked
  ) order by (delivered + clicked) desc), '[]'::jsonb)
  into v_notif_by_kind
  from (
    select kind,
           sum(delivered)::integer as delivered,
           sum(read_count)::integer as read_count,
           sum(clicked)::integer as clicked
    from (
      select kind::text as kind,
             count(*) as delivered,
             count(*) filter (where read_at is not null) as read_count,
             0 as clicked
      from public.notifications
      where created_at >= v_start and created_at <= v_end
      group by kind
      union all
      select properties ->> 'kind' as kind,
             0, 0, count(*)
      from public.analytics_events
      where event_name = 'notification_opened'
        and occurred_at >= v_start and occurred_at <= v_end
        and properties ->> 'kind' is not null
      group by 1
    ) x
    group by kind
  ) y;

  -- Progression -------------------------------------------------------------
  select count(*) into v_titles_awarded
  from public.profile_titles
  where season_id = v_season_id
    and awarded_at >= v_start and awarded_at <= v_end;

  select count(*) into v_titles_read
  from public.profile_titles
  where season_id = v_season_id and celebrated_at is not null;

  select count(*) into v_level_ups
  from public.notifications
  where kind = 'level_up'
    and created_at >= v_start and created_at <= v_end;

  select count(*) into v_stage_ups
  from public.progression_celebrations
  where season_id = v_season_id
    and created_at >= v_start and created_at <= v_end;

  select count(*) into v_celebrations_acked
  from public.progression_celebrations
  where season_id = v_season_id and celebrated_at is not null;

  -- Features ----------------------------------------------------------------
  select count(*) into v_leaderboard_views
  from public.analytics_events
  where event_name = 'leaderboard_viewed'
    and season_id = v_season_id
    and occurred_at >= v_start and occurred_at <= v_end;

  select count(*), count(distinct profile_id)
  into v_whats_new_views, v_whats_new_viewers
  from public.analytics_events
  where event_name = 'whats_new_viewed'
    and occurred_at >= v_start and occurred_at <= v_end;

  select count(*) into v_retired_views
  from public.analytics_events
  where event_name = 'retired_character_viewed'
    and occurred_at >= v_start and occurred_at <= v_end;

  return jsonb_build_object(
    'generated_at', now(),
    'season', jsonb_build_object(
      'id', v_season.id,
      'label', v_season.label,
      'name', v_season.name,
      'status', v_season.status,
      'starts_at', v_season.starts_at,
      'ends_at', v_season.ends_at
    ),
    'totals', jsonb_build_object(
      'profiles', v_profiles,
      'participants', v_participants,
      'participation_rate', v_participation_rate,
      'joins', v_joins,
      'events', v_events,
      'completed_events', v_completed,
      'points', v_points
    ),
    'weekly', v_weekly,
    'latest_weekly_active', v_latest_weekly,
    'retention', jsonb_build_object(
      'd7', jsonb_build_object(
        'eligible', v_d7_eligible,
        'returned', v_d7_returned,
        'rate', case when v_d7_eligible > 0
          then round((100.0 * v_d7_returned) / v_d7_eligible, 1) else 0 end
      ),
      'd14', jsonb_build_object(
        'eligible', v_d14_eligible,
        'returned', v_d14_returned,
        'rate', case when v_d14_eligible > 0
          then round((100.0 * v_d14_returned) / v_d14_eligible, 1) else 0 end
      ),
      'cohorts', v_cohorts
    ),
    'modes', jsonb_build_object(
      'standard', v_standard,
      'adventure', v_adventure,
      'toggled_to_adventure', v_toggled_to_adventure,
      'toggled_to_standard', v_toggled_to_standard
    ),
    'event_funnel', jsonb_build_object(
      'viewed', v_funnel_viewed,
      'rsvp', v_funnel_rsvp,
      'joined', v_funnel_joined,
      'completed_events', v_completed
    ),
    'event_rows', v_event_rows,
    'shares', v_shares,
    'notifications', jsonb_build_object(
      'delivered', v_notif_delivered,
      'read', v_notif_read,
      'clicked', v_notif_clicked,
      'by_kind', v_notif_by_kind
    ),
    'progression', jsonb_build_object(
      'titles_awarded', v_titles_awarded,
      'titles_read', v_titles_read,
      'level_ups', v_level_ups,
      'stage_ups', v_stage_ups,
      'celebrations_acknowledged', v_celebrations_acked
    ),
    'features', jsonb_build_object(
      'leaderboard_views', v_leaderboard_views,
      'whats_new_views', v_whats_new_views,
      'whats_new_viewers', v_whats_new_viewers,
      'retired_card_views', v_retired_views
    )
  );
end;
$$;

revoke all on function public.admin_pilot_insights(uuid) from public, anon;
grant execute on function public.admin_pilot_insights(uuid) to authenticated;

-- Retention -----------------------------------------------------------------

create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'analytics-retention') then
    perform cron.unschedule('analytics-retention');
  end if;
end;
$$;

select cron.schedule(
  'analytics-retention',
  '15 3 * * *',
  'delete from public.analytics_events where occurred_at < now() - interval ''365 days'';'
);
