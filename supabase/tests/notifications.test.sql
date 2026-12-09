-- Notification generation, read state, and RLS checks.
-- Runs inside a transaction and always rolls back.
begin;

do $$
declare
  v_member uuid := gen_random_uuid();
  v_other uuid := gen_random_uuid();
  v_season uuid;
  v_event uuid;
  v_event_type uuid;
  v_title uuid;
  v_char uuid;
  v_profile_title uuid;
  v_celebration uuid;
  v_notification uuid;
  v_count integer;
  v_unread bigint;
  v_total bigint;
begin
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'notify-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Notify Member"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_other, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'notify-other@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Other Member"}'::jsonb,
     now(), now(), '', '', '', '');

  update public.profiles set role = 'member' where id in (v_member, v_other);

  select id into v_season from public.seasons where status = 'active' limit 1;
  select id into v_event_type from public.event_types order by name limit 1;
  select id into v_title from public.titles order by created_at limit 1;
  if v_season is null or v_event_type is null or v_title is null then
    raise exception 'Seed season, event type, or title missing';
  end if;

  insert into public.events (season_id, event_type_id, title, starts_at, ends_at)
  values (
    v_season,
    v_event_type,
    'Notification Event',
    now() + interval '1 day',
    now() + interval '1 day 2 hours'
  )
  returning id into v_event;

  insert into public.characters (profile_id, season_id, level)
  values (v_member, v_season, 1)
  returning id into v_char;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'notify-member@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';

  -- Release notification is idempotent.
  perform public.sync_notifications('9.9.9');
  perform public.sync_notifications('9.9.9');
  select count(*) into v_count
    from public.notifications
   where profile_id = v_member and kind = 'release';
  if v_count <> 1 then
    raise exception 'Expected one release notification, got %', v_count;
  end if;

  select n.unread_count, n.total_count into v_unread, v_total
    from public.notifications_feed(50, 0, false) n
   limit 1;
  if coalesce(v_unread, 0) < 1 or coalesce(v_total, 0) < 1 then
    raise exception 'Feed counts were wrong: unread %, total %', v_unread, v_total;
  end if;

  select id into v_notification
    from public.notifications
   where profile_id = v_member and kind = 'release';

  perform public.mark_notifications_read(array[v_notification]);
  if (select read_at from public.notifications where id = v_notification) is null then
    raise exception 'Release notification was not marked read';
  end if;

  perform public.acknowledge_release_notification('9.9.9');
  if (select read_at from public.notifications where id = v_notification) is null then
    raise exception 'Release acknowledgement lost read state';
  end if;

  -- Another member cannot see or mark this notification.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_other, 'role', 'authenticated', 'email', 'notify-other@example.invalid')::text,
    true
  );
  if exists (select 1 from public.notifications where id = v_notification) then
    raise exception 'RLS leak: another member saw the notification';
  end if;
  if public.mark_notifications_read(array[v_notification]) <> 0 then
    raise exception 'Another member marked the notification read';
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'notify-member@example.invalid')::text,
    true
  );

  -- Title insert creates a notification; acknowledgement and deletion stay in sync.
  execute 'reset role';
  insert into public.profile_titles (profile_id, title_id, season_id, event_id)
  values (v_member, v_title, v_season, v_event)
  returning id into v_profile_title;
  execute 'set local role authenticated';

  select count(*) into v_count
    from public.notifications
   where profile_id = v_member
     and kind = 'title'
     and dedupe_key = 'title:' || v_profile_title::text;
  if v_count <> 1 then
    raise exception 'Title insert did not create a notification';
  end if;

  perform public.acknowledge_profile_titles(array[v_profile_title]);
  if (select read_at from public.notifications where dedupe_key = 'title:' || v_profile_title::text) is null then
    raise exception 'Title acknowledgement did not mark the notification read';
  end if;

  execute 'reset role';
  delete from public.profile_titles where id = v_profile_title;
  execute 'set local role authenticated';
  if exists (
    select 1 from public.notifications
     where profile_id = v_member and dedupe_key = 'title:' || v_profile_title::text
  ) then
    raise exception 'Deleted title left its notification behind';
  end if;

  -- Stage-up notification.
  execute 'reset role';
  insert into public.progression_celebrations (
    profile_id, character_id, season_id, from_stage, to_stage,
    from_stat_totals, to_stat_totals, source
  )
  values (
    v_member, v_char, v_season, 'novice', 'adept',
    '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb,
    '{"str":4,"dex":4,"int":3,"cha":3}'::jsonb,
    'test'
  )
  returning id into v_celebration;
  execute 'set local role authenticated';

  if not exists (
    select 1 from public.notifications
     where profile_id = v_member
       and kind = 'tier_up'
       and dedupe_key = 'tier:' || v_celebration::text
  ) then
    raise exception 'Stage-up did not create a notification';
  end if;

  perform public.acknowledge_progression_celebrations(array[v_celebration]);
  if (select read_at from public.notifications where dedupe_key = 'tier:' || v_celebration::text) is null then
    raise exception 'Stage acknowledgement did not mark the notification read';
  end if;

  -- Level increase creates exactly one notification; a decrease does not add one.
  execute 'reset role';
  update public.characters set level = 2 where id = v_char;
  update public.characters set level = 1 where id = v_char;
  execute 'set local role authenticated';

  select count(*) into v_count
    from public.notifications
   where profile_id = v_member and kind = 'level_up';
  if v_count <> 1 then
    raise exception 'Expected one level-up notification, got %', v_count;
  end if;

  raise notice 'Notification generation, read state, and RLS checks passed';
end;
$$;

rollback;
