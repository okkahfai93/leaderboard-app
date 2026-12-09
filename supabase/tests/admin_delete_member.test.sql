-- Admin member deletion: actor/role guards, cascade cleanup, allow-list cleanup,
-- and audit metadata. Runs inside a transaction that rolls back.
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_admin2 uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_season uuid := gen_random_uuid();
  v_event_type uuid := gen_random_uuid();
  v_series uuid := gen_random_uuid();
  v_event uuid := gen_random_uuid();
  v_character uuid := gen_random_uuid();
  v_title uuid := gen_random_uuid();
  v_count integer;
  v_metadata jsonb;
begin
  update public.community_settings
    set admin_emails = array[
      'delete-admin@example.invalid',
      'delete-admin2@example.invalid',
      'delete-member@example.invalid'
    ];

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'delete-admin@example.invalid', crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Delete Admin"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_admin2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'delete-admin2@example.invalid', crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Delete Admin 2"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'delete-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Delete Member"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  -- The member email is deliberately in the stale allow-list. Reset the role
  -- so the delete path has to remove the entry while keeping both admins.
  update public.profiles set role = 'organizer' where id = v_member;
  update public.profiles set role = 'admin' where id in (v_admin, v_admin2);

  insert into public.seasons (id, label, name, starts_at, ends_at, status, created_by)
  values (
    v_season, 'DST', 'Deletion Season',
    now() - interval '30 days', now() - interval '1 day', 'completed', v_member
  );

  insert into public.event_types (id, code, name, primary_stat)
  values (v_event_type, 'deletion_test', 'Deletion Test', 'str');

  insert into public.event_series (
    id, season_id, event_type_id, title, first_starts_at, duration_minutes,
    time_zone, rrule, created_by
  ) values (
    v_series, v_season, v_event_type, 'Deletion Series',
    now() - interval '20 days', 60, 'UTC', 'FREQ=WEEKLY', v_member
  );

  insert into public.events (
    id, season_id, event_type_id, series_id, series_starts_at, title,
    starts_at, ends_at, created_by
  ) values (
    v_event, v_season, v_event_type, v_series, now() - interval '20 days',
    'Deletion Event', now() - interval '20 days',
    now() - interval '20 days' + interval '1 hour', v_member
  );

  insert into public.characters (id, profile_id, season_id, positive_points)
  values (v_character, v_member, v_season, 5);

  insert into public.point_awards (
    season_id, character_id, event_id, source, points, dedupe_key, awarded_by
  ) values (
    v_season, v_character, v_event, 'attendance', 5,
    'delete-test-award-' || v_member, v_admin
  );

  insert into public.event_participants (event_id, profile_id, attendance_status)
  values (v_event, v_member, 'attended');

  insert into public.titles (id, code, name, kind, created_by)
  values (
    v_title, 'deletion_test_title_' || v_member,
    'Deletion Test Title', 'common', v_member
  );

  insert into public.profile_titles (profile_id, title_id, season_id, event_id, awarded_by)
  values (v_member, v_title, v_season, v_event, v_admin);

  insert into public.app_feedback (profile_id, message, image_paths)
  values (v_member, 'delete me', array[v_member::text || '/test.png']);

  insert into public.progression_celebrations (
    profile_id, character_id, season_id, from_stage, to_stage,
    from_stat_totals, to_stat_totals, source
  ) values (
    v_member, v_character, v_season, 'novice', 'adept',
    '{"str":0,"dex":0,"int":0,"cha":0}'::jsonb,
    '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb,
    'test'
  );

  begin
    perform public.admin_delete_member(v_member, v_member);
    raise exception 'Expected non-admin delete rejection';
  exception when others then
    if sqlerrm = 'Expected non-admin delete rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;

  begin
    perform public.admin_delete_member(v_admin2, v_admin);
    raise exception 'Expected admin target rejection';
  exception when others then
    if sqlerrm = 'Expected admin target rejection' then raise; end if;
    if sqlerrm <> 'Admin accounts cannot be deleted here' then raise; end if;
  end;

  perform public.admin_delete_member(v_member, v_admin);

  if exists (select 1 from auth.users where id = v_member) then
    raise exception 'Auth user was not deleted';
  end if;
  if exists (select 1 from public.profiles where id = v_member) then
    raise exception 'Profile was not deleted';
  end if;
  if exists (select 1 from public.characters where id = v_character) then
    raise exception 'Character was not deleted';
  end if;
  if exists (select 1 from public.point_awards where character_id = v_character) then
    raise exception 'Point awards were not deleted';
  end if;
  if exists (select 1 from public.event_participants where profile_id = v_member) then
    raise exception 'Event participation was not deleted';
  end if;
  if exists (select 1 from public.profile_titles where profile_id = v_member) then
    raise exception 'Profile titles were not deleted';
  end if;
  if exists (select 1 from public.app_feedback where profile_id = v_member) then
    raise exception 'Feedback was not deleted';
  end if;
  if exists (select 1 from public.progression_celebrations where profile_id = v_member) then
    raise exception 'Progression celebrations were not deleted';
  end if;
  if exists (select 1 from public.notifications where profile_id = v_member) then
    raise exception 'Notifications were not deleted';
  end if;

  if exists (select 1 from public.seasons where id = v_season and created_by is not null) then
    raise exception 'Season authorship was not cleared';
  end if;
  if exists (select 1 from public.event_series where id = v_series and created_by is not null) then
    raise exception 'Series authorship was not cleared';
  end if;
  if exists (select 1 from public.events where id = v_event and created_by is not null) then
    raise exception 'Event authorship was not cleared';
  end if;
  if exists (select 1 from public.titles where id = v_title and created_by is not null) then
    raise exception 'Title authorship was not cleared';
  end if;

  if exists (
    select 1
    from public.community_settings cs,
         unnest(cs.admin_emails) as admin_email(value)
    where cs.id = true
      and lower(admin_email.value) = 'delete-member@example.invalid'
  ) then
    raise exception 'Member email remained in admin_emails';
  end if;
  if not exists (
    select 1
    from public.community_settings cs,
         unnest(cs.admin_emails) as admin_email(value)
    where cs.id = true
      and lower(admin_email.value) = 'delete-admin@example.invalid'
  ) then
    raise exception 'Admin email was removed from admin_emails';
  end if;

  select count(*) into v_count
    from public.audit_logs
    where action = 'admin_delete_member'
      and actor_id = v_admin
      and entity_id = v_member;
  if v_count <> 1 then
    raise exception 'Deletion audit row count was %, expected 1', v_count;
  end if;

  select metadata into v_metadata
    from public.audit_logs
    where action = 'admin_delete_member'
      and entity_id = v_member
    limit 1;
  if v_metadata ? 'email' or v_metadata ? 'display_name' then
    raise exception 'Deletion audit metadata contains personal data';
  end if;
  if v_metadata ->> 'role' <> 'organizer' then
    raise exception 'Deletion audit role was %, expected organizer', v_metadata ->> 'role';
  end if;

  if has_function_privilege('authenticated', 'public.admin_delete_member(uuid,uuid)', 'execute') then
    raise exception 'Authenticated role can execute admin_delete_member';
  end if;
  if has_function_privilege('anon', 'public.admin_delete_member(uuid,uuid)', 'execute') then
    raise exception 'Anon role can execute admin_delete_member';
  end if;
  if not has_function_privilege('service_role', 'public.admin_delete_member(uuid,uuid)', 'execute') then
    raise exception 'Service role cannot execute admin_delete_member';
  end if;
end;
$$;

rollback;
