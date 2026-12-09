-- Push delivery state, server-side generation, and dispatch claim checks.
-- Runs inside a transaction and always rolls back.
begin;

do $$
declare
  v_member uuid := gen_random_uuid();
  v_other uuid := gen_random_uuid();
  v_season uuid;
  v_completed uuid;
  v_event_type uuid;
  v_event_due uuid;
  v_event_later uuid;
  v_count integer;
  v_claimed integer;
  v_id uuid;
  v_error text;
  v_pushed timestamptz;
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'notifications' and column_name = 'pushed_at'
  ) then
    raise exception 'notifications.pushed_at is missing';
  end if;

  if not exists (
    select 1 from pg_indexes
     where schemaname = 'public' and indexname = 'notifications_push_pending_idx'
  ) then
    raise exception 'notifications_push_pending_idx is missing';
  end if;

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'push-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Push Member"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_other, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'push-other@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Push Other"}'::jsonb,
     now(), now(), '', '', '', '');

  update public.profiles set role = 'member' where id in (v_member, v_other);

  select id into v_season from public.seasons where status = 'active' limit 1;
  select id into v_event_type from public.event_types order by name limit 1;
  if v_season is null or v_event_type is null then
    raise exception 'Seed season or event type missing';
  end if;

  -- Make the active season freshly started so season_started is in window.
  update public.seasons set starts_at = now() - interval '1 day' where id = v_season;

  insert into public.characters (profile_id, season_id, level)
  values (v_member, v_season, 1), (v_other, v_season, 1);

  insert into public.events (season_id, event_type_id, title, starts_at, ends_at)
  values (
    v_season, v_event_type, 'Push Due Event',
    now() + interval '12 hours', now() + interval '14 hours'
  )
  returning id into v_event_due;

  insert into public.events (season_id, event_type_id, title, starts_at, ends_at)
  values (
    v_season, v_event_type, 'Push Later Event',
    now() + interval '30 hours', now() + interval '32 hours'
  )
  returning id into v_event_later;

  insert into public.event_participants (event_id, profile_id, rsvp_status, attendance_status)
  values
    (v_event_due, v_member, 'going', 'registered'),
    (v_event_later, v_member, 'going', 'registered'),
    (v_event_due, v_other, 'not_going', 'registered');

  -- Server generation creates the in-window reminder and season start.
  perform public.generate_scheduled_notifications();

  select count(*) into v_count
    from public.notifications
   where profile_id = v_member
     and kind = 'event_reminder'
     and dedupe_key = 'event_reminder:' || v_event_due::text;
  if v_count <> 1 then
    raise exception 'Expected a due-event reminder, got %', v_count;
  end if;

  select count(*) into v_count
    from public.notifications
   where profile_id = v_member
     and kind = 'event_reminder'
     and dedupe_key = 'event_reminder:' || v_event_later::text;
  if v_count <> 0 then
    raise exception 'Reminder was created outside the 24h window';
  end if;

  select count(*) into v_count
    from public.notifications
   where profile_id = v_other
     and kind = 'event_reminder'
     and dedupe_key = 'event_reminder:' || v_event_due::text;
  if v_count <> 0 then
    raise exception 'Reminder was created for a not_going member';
  end if;

  select count(*) into v_count
    from public.notifications
   where profile_id = v_member and kind = 'season_started';
  if v_count <> 1 then
    raise exception 'Expected one season_started notification, got %', v_count;
  end if;

  -- Repeat generation is idempotent.
  perform public.generate_scheduled_notifications();
  select count(*) into v_count
    from public.notifications
   where profile_id = v_member
     and dedupe_key = 'event_reminder:' || v_event_due::text;
  if v_count <> 1 then
    raise exception 'Repeat generation duplicated the reminder';
  end if;

  -- Season ended generation.
  insert into public.seasons (label, name, starts_at, ends_at, status)
  values ('PUSH', 'Push Season', now() - interval '30 days', now() - interval '1 hour', 'completed')
  returning id into v_completed;

  insert into public.characters (
    profile_id, season_id, status, points_final, rank_final, retired_at
  ) values (v_member, v_completed, 'retired', 77, 3, now());

  perform public.generate_scheduled_notifications();
  select count(*) into v_count
    from public.notifications
   where profile_id = v_member and kind = 'season_ended' and season_id = v_completed;
  if v_count <> 1 then
    raise exception 'Expected one season_ended notification, got %', v_count;
  end if;

  perform public.generate_scheduled_notifications();
  select count(*) into v_count
    from public.notifications
   where profile_id = v_member and kind = 'season_ended' and season_id = v_completed;
  if v_count <> 1 then
    raise exception 'Repeat generation duplicated the season_ended notification';
  end if;

  -- RPC grants: clients cannot claim or mark; service_role can.
  if has_function_privilege('anon', 'public.claim_push_batch(integer)', 'execute') then
    raise exception 'anon can execute claim_push_batch';
  end if;
  if has_function_privilege('authenticated', 'public.claim_push_batch(integer)', 'execute') then
    raise exception 'authenticated can execute claim_push_batch';
  end if;
  if has_function_privilege('authenticated', 'public.mark_push_delivered(uuid[])', 'execute') then
    raise exception 'authenticated can execute mark_push_delivered';
  end if;
  if not has_function_privilege('service_role', 'public.claim_push_batch(integer)', 'execute') then
    raise exception 'service_role cannot execute claim_push_batch';
  end if;
  if not has_function_privilege('service_role', 'public.mark_push_failed(uuid[], text)', 'execute') then
    raise exception 'service_role cannot execute mark_push_failed';
  end if;

  -- Reset generated rows for the claim test.
  update public.notifications
     set pushed_at = null, push_attempts = 0, push_last_error = null
   where profile_id in (v_member, v_other);

  insert into public.notifications (profile_id, kind, dedupe_key, payload, created_at)
  values (v_member, 'level_up', 'push-test-level', '{}'::jsonb, now());

  insert into public.notifications (profile_id, kind, dedupe_key, payload, created_at, expires_at)
  values (
    v_member, 'event_reminder', 'push-test-old', '{}'::jsonb,
    now() - interval '2 hours', now() + interval '1 hour'
  );

  insert into public.notifications (profile_id, kind, dedupe_key, payload, created_at, expires_at)
  values (v_member, 'event_reminder', 'push-test-expired', '{}'::jsonb, now(), now() - interval '1 hour');

  insert into public.notifications (profile_id, kind, dedupe_key, payload, created_at, push_attempts)
  values (v_member, 'event_reminder', 'push-test-attempts', '{}'::jsonb, now(), 3);

  select count(*) into v_claimed from public.claim_push_batch(100);
  if v_claimed < 1 then
    raise exception 'Expected allowlisted rows to be claimed';
  end if;

  select count(*) into v_count
    from public.notifications
   where dedupe_key in ('push-test-level', 'push-test-old', 'push-test-expired', 'push-test-attempts')
     and push_attempts > 0;
  if v_count <> 0 then
    raise exception 'Ineligible rows were claimed: %', v_count;
  end if;

  select id into v_id from public.notifications where dedupe_key = 'push-test-old';
  perform public.mark_push_failed(array[v_id], 'boom');
  select push_last_error into v_error from public.notifications where id = v_id;
  if v_error <> 'boom' then
    raise exception 'Failure was not recorded, got %', v_error;
  end if;

  select id into v_id
    from public.notifications
   where dedupe_key = 'event_reminder:' || v_event_due::text;
  perform public.mark_push_delivered(array[v_id]);
  select pushed_at into v_pushed from public.notifications where id = v_id;
  if v_pushed is null then
    raise exception 'Delivery was not recorded';
  end if;
end $$;

rollback;
