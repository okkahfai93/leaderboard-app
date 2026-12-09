-- Analytics event validation, RLS, mode toggles, retention shape, and the
-- admin insights aggregate. Runs in a transaction and always rolls back.
begin;

do $$
declare
  v_member uuid := gen_random_uuid();
  v_guest uuid := gen_random_uuid();
  v_other uuid := gen_random_uuid();
  v_admin uuid := gen_random_uuid();
  v_rate uuid := gen_random_uuid();
  v_season uuid;
  v_completed_season uuid;
  v_event uuid;
  v_completed_event uuid;
  v_title uuid;
  v_char_member uuid;
  v_char_other uuid;
  v_id bigint;
  v_count bigint;
  v_before bigint;
  v_names text[];
  v_expected text[] := array[
    'adventure_mode_toggled',
    'app_opened',
    'event_viewed',
    'leaderboard_help_opened',
    'leaderboard_searched',
    'leaderboard_viewed',
    'notification_opened',
    'retired_character_viewed',
    'share_started',
    'whats_new_viewed'
  ];
  v_result jsonb;
  v_rejected boolean;
  v_bulk jsonb;
  v_before_mode boolean;
  i integer;
begin
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'analytics-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Analytics Member"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_other, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'analytics-other@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Analytics Other"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'analytics-admin@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Analytics Admin"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_rate, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'analytics-rate@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Analytics Rate"}'::jsonb,
     now(), now(), '', '', '', '');

  -- Anonymous guest (still the authenticated Postgres role in Supabase).
  insert into auth.users (
    id, instance_id, aud, role, is_anonymous, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_guest, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true,
    '{"provider":"anonymous","providers":["anonymous"]}'::jsonb,
    '{"display_name":"Analytics Guest"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  update public.profiles set role = 'admin' where id = v_admin;

  select id into v_season from public.seasons where status = 'active' limit 1;
  select id into v_title from public.titles order by created_at limit 1;
  if v_season is null or v_title is null then
    raise exception 'Seed season or title missing';
  end if;

  insert into public.seasons (label, name, starts_at, ends_at, status)
  values (
    'T9', 'Analytics Completed Season',
    now() - interval '30 days', now() - interval '16 days', 'completed'
  )
  returning id into v_completed_season;

  insert into public.events (
    season_id, title, starts_at, ends_at, status
  ) values (
    v_completed_season, 'Past Analytics Event',
    now() - interval '20 days', now() - interval '20 days' + interval '2 hours',
    'completed'
  )
  returning id into v_completed_event;

  insert into public.events (
    season_id, title, starts_at, ends_at
  ) values (
    v_season, 'Current Analytics Event',
    now() + interval '1 day', now() + interval '1 day 2 hours'
  )
  returning id into v_event;

  -- Catalog contains exactly the emitted + reserved names.
  select array_agg(event_name order by event_name collate "C") into v_names
  from private.analytics_event_catalog;
  if v_names is distinct from v_expected then
    raise exception 'Catalog mismatch: %', v_names;
  end if;

  -- Member insert ------------------------------------------------------------
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'analytics-member@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';

  v_id := public.track_event(
    'app_opened', null, null, null, '9.9.9',
    '{"mode":"standard","language":"en"}'::jsonb
  );
  if v_id is null then
    raise exception 'Member app_opened was not inserted';
  end if;

  execute 'reset role';
  select count(*) into v_count
  from public.analytics_events
  where id = v_id
    and profile_id = v_member
    and season_id = v_season
    and source = 'client'
    and app_version = '9.9.9'
    and session_id is not null
    and properties ->> 'mode' = 'standard';
  if v_count <> 1 then
    raise exception 'Member app_opened row was wrong';
  end if;

  -- Guest insert -------------------------------------------------------------
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_guest, 'role', 'authenticated', 'is_anonymous', true)::text,
    true
  );
  execute 'set local role authenticated';

  v_id := public.track_event('app_opened', null, null, null, null, '{"mode":"adventure","language":"en"}'::jsonb);
  if v_id is null then
    raise exception 'Guest app_opened was not inserted';
  end if;

  execute 'reset role';
  select count(*) into v_count
  from public.analytics_events
  where id = v_id and profile_id = v_guest;
  if v_count <> 1 then
    raise exception 'Guest app_opened row was wrong';
  end if;

  -- Anonymous role cannot execute the RPC ------------------------------------
  execute 'set local role anon';
  v_rejected := false;
  begin
    perform public.track_event('app_opened');
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  execute 'reset role';
  if not v_rejected then
    raise exception 'Anonymous role could execute track_event';
  end if;

  -- Authenticated cannot select the table directly ---------------------------
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated')::text,
    true
  );
  execute 'set local role authenticated';
  v_rejected := false;
  begin
    perform 1 from public.analytics_events limit 1;
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'Authenticated role could select analytics_events';
  end if;

  -- Unknown event ------------------------------------------------------------
  v_rejected := false;
  begin
    perform public.track_event('not_a_real_event');
  exception when others then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'Unknown event was accepted';
  end if;

  -- Disallowed property ------------------------------------------------------
  v_rejected := false;
  begin
    perform public.track_event('app_opened', null, null, null, null, '{"nope":"x"}'::jsonb);
  exception when others then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'Disallowed property was accepted';
  end if;

  -- Disallowed property value ------------------------------------------------
  v_rejected := false;
  begin
    perform public.track_event('app_opened', null, null, null, null, '{"mode":"free text"}'::jsonb);
  exception when others then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'Disallowed property value was accepted';
  end if;

  -- Nested property ----------------------------------------------------------
  v_rejected := false;
  begin
    perform public.track_event('app_opened', null, null, null, null, '{"mode":{"x":1}}'::jsonb);
  exception when others then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'Nested property was accepted';
  end if;

  -- Overlong string ----------------------------------------------------------
  v_rejected := false;
  begin
    perform public.track_event(
      'app_opened', null, null, null, null,
      jsonb_build_object('mode', repeat('x', 81))
    );
  exception when others then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'Overlong string was accepted';
  end if;

  -- Oversized payload --------------------------------------------------------
  execute 'reset role';
  insert into private.analytics_event_catalog (event_name, source, allowed_properties, description)
  values (
    'test_bulk', 'client',
    array['k1','k2','k3','k4','k5','k6','k7','k8','k9','k10',
          'k11','k12','k13','k14','k15','k16','k17','k18','k19','k20'],
    'Test-only bulk payload event'
  );
  execute 'set local role authenticated';

  select jsonb_object_agg('k' || g.i, repeat('a', 80)) into v_bulk
  from generate_series(1, 20) as g(i);

  v_rejected := false;
  begin
    perform public.track_event('test_bulk', null, null, null, null, v_bulk);
  exception when others then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'Oversized payload was accepted';
  end if;

  execute 'reset role';
  delete from private.analytics_event_catalog where event_name = 'test_bulk';

  -- Event id derives the season (not the requested season) -------------------
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated')::text,
    true
  );
  execute 'set local role authenticated';

  v_id := public.track_event(
    'event_viewed', null, v_completed_event, v_season, null,
    '{"surface":"member_event","status":"completed"}'::jsonb
  );
  execute 'reset role';
  select count(*) into v_count
  from public.analytics_events
  where id = v_id
    and event_id = v_completed_event
    and season_id = v_completed_season;
  if v_count <> 1 then
    raise exception 'event_id season derivation was wrong';
  end if;

  -- Rate limit: at most 120 inserts per profile per minute -------------------
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_rate, 'role', 'authenticated')::text,
    true
  );
  execute 'set local role authenticated';
  for i in 1..121 loop
    perform public.track_event('app_opened', null, null, null, null, '{"mode":"standard","language":"en"}'::jsonb);
  end loop;
  execute 'reset role';
  select count(*) into v_count from public.analytics_events where profile_id = v_rate;
  if v_count <> 120 then
    raise exception 'Rate limit expected 120 rows, got %', v_count;
  end if;

  -- Mode toggle writes exactly one event per real change --------------------
  execute 'reset role';
  select count(*) into v_before
  from public.analytics_events
  where profile_id = v_member and event_name = 'adventure_mode_toggled';
  select adventure_mode into v_before_mode
  from public.profiles
  where id = v_member;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated')::text,
    true
  );
  execute 'set local role authenticated';

  perform public.set_adventure_mode(not v_before_mode);
  perform public.set_adventure_mode(not v_before_mode);
  perform public.set_adventure_mode(v_before_mode);

  execute 'reset role';
  select count(*) into v_count
  from public.analytics_events
  where profile_id = v_member and event_name = 'adventure_mode_toggled';
  if v_count <> v_before + 2 then
    raise exception 'Mode toggle wrote % events, expected %', v_count, v_before + 2;
  end if;

  -- Seed metrics for the insights aggregate ---------------------------------
  execute 'reset role';
  insert into public.characters (profile_id, season_id, level)
  values (v_member, v_season, 1) returning id into v_char_member;
  insert into public.characters (profile_id, season_id, level)
  values (v_other, v_season, 1) returning id into v_char_other;

  insert into public.point_awards (season_id, character_id, event_id, source, points, dedupe_key)
  values (v_season, v_char_member, v_event, 'attendance', 10, 'analytics-join-member'),
         (v_season, v_char_other, v_event, 'attendance', 10, 'analytics-join-other');

  insert into public.event_participants (event_id, profile_id, rsvp_status)
  values (v_event, v_member, 'going'), (v_event, v_other, 'going')
  on conflict (event_id, profile_id) do update set rsvp_status = excluded.rsvp_status;

  insert into public.notifications (profile_id, kind, dedupe_key, read_at)
  values (v_member, 'release', 'analytics-release', now());

  insert into public.progression_celebrations (
    profile_id, character_id, season_id, from_stage, to_stage,
    from_stat_totals, to_stat_totals, source, celebrated_at
  ) values (
    v_member, v_char_member, v_season, 'novice', 'adept',
    '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb,
    '{"str":4,"dex":4,"int":3,"cha":3}'::jsonb,
    'test', now()
  );

  insert into public.profile_titles (profile_id, title_id, season_id, event_id, celebrated_at)
  values (v_member, v_title, v_season, v_event, now());

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated')::text,
    true
  );
  execute 'set local role authenticated';

  perform public.track_event(
    'event_viewed', null, v_event, null, null,
    '{"surface":"member_event","status":"published"}'::jsonb
  );
  perform public.track_event(
    'share_started', null, null, null, null,
    '{"target":"event","channel":"copy"}'::jsonb
  );
  perform public.track_event('leaderboard_viewed', null, null, null, null, '{"mode":"standard"}'::jsonb);
  perform public.track_event('whats_new_viewed', null, null, null, '9.9.9', '{"version":"9.9.9"}'::jsonb);
  perform public.track_event('retired_character_viewed', null, null, v_season, null, '{"surface":"own_profile"}'::jsonb);
  perform public.track_event('notification_opened', null, null, null, null, '{"kind":"release"}'::jsonb);

  perform set_config('request.jwt.claims', json_build_object('sub', v_other, 'role', 'authenticated')::text, true);
  perform public.track_event(
    'event_viewed', null, v_event, null, null,
    '{"surface":"member_event","status":"published"}'::jsonb
  );

  -- Non-admin cannot read insights -----------------------------------------
  execute 'set local role authenticated';
  v_rejected := false;
  begin
    perform public.admin_pilot_insights(v_season);
  exception when others then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'Member could call admin_pilot_insights';
  end if;

  -- Admin can read insights -------------------------------------------------
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'analytics-admin@example.invalid')::text,
    true
  );
  v_result := public.admin_pilot_insights(v_season);
  execute 'reset role';

  if v_result is null then
    raise exception 'Admin insights returned null';
  end if;
  if v_result -> 'season' ->> 'id' is distinct from v_season::text then
    raise exception 'Insights season mismatch: %', v_result -> 'season';
  end if;
  if (v_result -> 'totals' ->> 'participants')::integer <> 2 then
    raise exception 'Expected 2 participants, got %', v_result -> 'totals' ->> 'participants';
  end if;
  if (v_result -> 'totals' ->> 'joins')::integer <> 2 then
    raise exception 'Expected 2 joins, got %', v_result -> 'totals' ->> 'joins';
  end if;
  if (v_result -> 'event_funnel' ->> 'viewed')::integer < 2 then
    raise exception 'Expected at least 2 viewed, got %', v_result -> 'event_funnel' ->> 'viewed';
  end if;
  if (v_result -> 'event_funnel' ->> 'rsvp')::integer <> 2 then
    raise exception 'Expected 2 RSVPs, got %', v_result -> 'event_funnel' ->> 'rsvp';
  end if;
  if (v_result -> 'event_funnel' ->> 'joined')::integer <> 2 then
    raise exception 'Expected 2 joined, got %', v_result -> 'event_funnel' ->> 'joined';
  end if;
  if jsonb_array_length(v_result -> 'weekly') < 1 then
    raise exception 'Expected at least one weekly bucket';
  end if;
  if (v_result -> 'notifications' ->> 'delivered')::integer < 2 then
    raise exception 'Expected at least 2 delivered notifications';
  end if;
  if (v_result -> 'notifications' ->> 'read')::integer < 1 then
    raise exception 'Expected at least 1 read notification';
  end if;
  if (v_result -> 'notifications' ->> 'clicked')::integer < 1 then
    raise exception 'Expected at least 1 notification click';
  end if;
  if (v_result -> 'modes' ->> 'toggled_to_adventure')::integer < 1 then
    raise exception 'Expected at least 1 mode toggle to adventure';
  end if;
  if (v_result -> 'progression' ->> 'stage_ups')::integer < 1 then
    raise exception 'Expected at least 1 stage-up';
  end if;
  if (v_result -> 'features' ->> 'leaderboard_views')::integer < 1 then
    raise exception 'Expected at least 1 leaderboard view';
  end if;

  -- Profile deletion cascades analytics rows --------------------------------
  execute 'reset role';
  select count(*) into v_before from public.analytics_events where profile_id = v_other;
  delete from public.profiles where id = v_other;
  select count(*) into v_count from public.analytics_events where profile_id = v_other;
  if v_before = 0 or v_count <> 0 then
    raise exception 'Profile delete did not cascade analytics rows (before %, after %)', v_before, v_count;
  end if;

  raise notice 'Analytics validation, RLS, mode toggle, and insights checks passed';
end;
$$;

rollback;
