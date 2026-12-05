-- Admin user directory and 360 detail: authorization, filtering, pagination,
-- and returned sections. Runs inside a transaction that always rolls back.
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_organizer uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_guest uuid := gen_random_uuid();
  v_google uuid := gen_random_uuid();
  v_season uuid;
  v_event uuid;
  v_member_char uuid;
  v_title uuid;
  v_count integer;
  v_row record;
  v_detail jsonb;
begin
  update public.community_settings
    set admin_emails = array['directory-admin@example.invalid'];

  -- Start from a clean season so points and ranks are deterministic.
  delete from public.seasons;
  update public.community_settings set current_season_id = null where id = true;
  perform private.ensure_active_season();
  select current_season_id into v_season
    from public.community_settings
    where id = true;

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'directory-admin@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Directory Admin"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_organizer, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'directory-organizer@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Directory Organizer"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'directory-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Directory Member"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_google, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'directory-google@example.invalid', crypt('test-password', gen_salt('bf')), null,
     '{"provider":"google","providers":["google"]}'::jsonb, '{"display_name":"Directory Google"}'::jsonb,
     now(), now(), '', '', '', '');

  insert into auth.users (
    id, instance_id, aud, role, is_anonymous, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_guest, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true,
    '{"provider":"anonymous","providers":["anonymous"]}'::jsonb, '{"display_name":"Directory Guest"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (
    provider_id, user_id, identity_data, provider, email, last_sign_in_at, created_at, updated_at
  ) values (
    'directory-google-sub', v_google,
    '{"sub":"directory-google-sub","email":"directory-google@example.invalid"}'::jsonb,
    'google', 'directory-google@example.invalid', now(), now(), now()
  );

  update public.profiles set role = 'member' where id = v_member;
  update auth.users set last_sign_in_at = now() - interval '2 days' where id = v_member;

  if (select role from public.profiles where id = v_admin) <> 'admin' then
    raise exception 'Admin-listed sign-up did not become admin';
  end if;

  insert into public.characters (
    profile_id, season_id, positive_points, level, stat_totals, total_stat_points, stage, avatar_seed
  ) values
    (v_admin, v_season, 30, 3, '{"str":2,"dex":1,"int":1,"cha":1}'::jsonb, 5, 'apprentice', 'directory-admin'),
    (v_member, v_season, 20, 2, '{"str":1,"dex":2,"int":1,"cha":1}'::jsonb, 5, 'novice', 'directory-member'),
    (v_guest, v_season, 10, 1, '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb, 4, 'novice', 'directory-guest');

  select id into v_member_char
    from public.characters
    where profile_id = v_member and season_id = v_season;

  insert into public.events (
    season_id, primary_stat, secondary_stat, title, starts_at, ends_at, status
  ) values (
    v_season, 'cha', 'int', 'Directory Test Event',
    now() - interval '1 day', now() - interval '1 day' + interval '2 hours', 'completed'
  ) returning id into v_event;

  insert into public.event_participants (event_id, profile_id, rsvp_status, attendance_status)
  values (v_event, v_member, 'going', 'attended');

  insert into public.titles (code, name, kind, bonus_points, stat_mode, stat_code)
  values ('directory_test_title', 'Directory Test Title', 'common', 1, 'all', null)
  returning id into v_title;

  insert into public.profile_titles (profile_id, title_id, season_id, event_id, awarded_by)
  values (v_member, v_title, v_season, v_event, v_admin);

  insert into public.point_awards (
    season_id, character_id, event_id, title_id, source, points,
    stat_delta, stat_profile, dedupe_key, awarded_by
  ) values
    (v_season, v_member_char, v_event, null, 'attendance', 10,
     '{"cha":2.5}'::jsonb, '{"primary":"cha","secondary":"int","secondary_share":30}'::jsonb,
     'directory:attendance:member', v_admin),
    (v_season, v_member_char, v_event, v_title, 'title', 1,
     '{"cha":0.25}'::jsonb, '{"mode":"all"}'::jsonb,
     'directory:title:member', v_admin);

  insert into public.app_feedback (profile_id, message, page_path)
  values (v_member, 'Directory test feedback', '/organizer/admin/users');

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    v_admin, 'directory_test_action', 'profile', v_member,
    jsonb_build_object('profile_id', v_member)
  );

  -- An organizer cannot call either RPC.
  perform set_config(
    'request.jwt.claims',
    json_build_object(
      'sub', v_organizer, 'role', 'authenticated', 'email', 'directory-organizer@example.invalid'
    )::text,
    true
  );
  execute 'set local role authenticated';
  begin
    perform public.admin_user_directory();
    raise exception 'Expected organizer directory rejection';
  exception when others then
    if sqlerrm = 'Expected organizer directory rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;
  begin
    perform public.admin_user_detail(v_member);
    raise exception 'Expected organizer detail rejection';
  exception when others then
    if sqlerrm = 'Expected organizer detail rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;
  execute 'reset role';

  -- Anonymous visitors cannot execute either RPC.
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role anon';
  begin
    perform public.admin_user_directory();
    raise exception 'Expected anon directory rejection';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.admin_user_detail(v_member);
    raise exception 'Expected anon detail rejection';
  exception when insufficient_privilege then
    null;
  end;
  execute 'reset role';

  -- Admin sees the full directory.
  perform set_config(
    'request.jwt.claims',
    json_build_object(
      'sub', v_admin, 'role', 'authenticated', 'email', 'directory-admin@example.invalid'
    )::text,
    true
  );
  execute 'set local role authenticated';

  select count(*) into v_count
    from public.admin_user_directory(p_search => 'Directory', p_limit => 25);
  if v_count <> 5 then
    raise exception 'Directory search returned % rows, expected 5', v_count;
  end if;

  select * into v_row
    from public.admin_user_directory(p_search => 'Directory', p_role => 'admin')
    limit 1;
  if v_row.id <> v_admin
    or v_row.role <> 'admin'
    or v_row.email <> 'directory-admin@example.invalid'
    or v_row.total_count <> 1
  then
    raise exception 'Admin role filter returned unexpected row: %', row_to_json(v_row);
  end if;

  select count(*) into v_count
    from public.admin_user_directory(p_search => 'Directory', p_identity => 'guest');
  if v_count <> 1 then
    raise exception 'Guest identity filter returned % rows, expected 1', v_count;
  end if;

  select count(*) into v_count
    from public.admin_user_directory(p_search => 'directory-member@example.invalid');
  if v_count <> 1 then
    raise exception 'Email search returned % rows, expected 1', v_count;
  end if;

  select * into v_row
    from public.admin_user_directory(p_search => 'Directory', p_sort => 'points', p_limit => 1, p_offset => 0);
  if v_row.id <> v_admin or v_row.positive_points <> 30 or v_row.season_rank <> 1 then
    raise exception 'Points/page 1 returned unexpected row: %', row_to_json(v_row);
  end if;

  select * into v_row
    from public.admin_user_directory(p_search => 'Directory', p_sort => 'points', p_limit => 1, p_offset => 1);
  if v_row.id <> v_member or v_row.positive_points <> 20 or v_row.season_rank <> 2 then
    raise exception 'Points/page 2 returned unexpected row: %', row_to_json(v_row);
  end if;

  select * into v_row
    from public.admin_user_directory(p_search => 'Directory', p_identity => 'guest');
  if v_row.email is not null then
    raise exception 'Guest email was not null';
  end if;
  if not v_row.is_anonymous then
    raise exception 'Guest was not marked anonymous';
  end if;

  select * into v_row
    from public.admin_user_directory(p_search => 'directory-google@example.invalid');
  if not ('google' = any(v_row.providers)) then
    raise exception 'Google provider was not returned: %', v_row.providers;
  end if;

  -- The 360 detail includes every read-only section.
  v_detail := public.admin_user_detail(v_member);
  if v_detail is null then
    raise exception 'Member detail returned null';
  end if;
  if (v_detail -> 'profile' ->> 'id')::uuid <> v_member then
    raise exception 'Detail returned the wrong profile';
  end if;
  if v_detail -> 'identity' ->> 'email' <> 'directory-member@example.invalid' then
    raise exception 'Detail email mismatch';
  end if;
  if jsonb_array_length(v_detail -> 'season_history') <> 1 then
    raise exception 'Season history missing';
  end if;
  if jsonb_array_length(v_detail -> 'titles') <> 1 then
    raise exception 'Titles missing';
  end if;
  if jsonb_array_length(v_detail -> 'event_history') <> 1 then
    raise exception 'Event history missing';
  end if;
  if jsonb_array_length(v_detail -> 'awards') <> 2 then
    raise exception 'Awards missing: %', jsonb_array_length(v_detail -> 'awards');
  end if;
  if jsonb_array_length(v_detail -> 'feedback') <> 1 then
    raise exception 'Feedback missing';
  end if;
  if jsonb_array_length(v_detail -> 'recent_audit') < 1 then
    raise exception 'Audit history missing';
  end if;
  if (v_detail -> 'current_season' ->> 'rank')::integer <> 2 then
    raise exception 'Current-season rank mismatch: %', v_detail -> 'current_season' ->> 'rank';
  end if;
  if (v_detail -> 'current_season' ->> 'attended_events')::integer <> 1 then
    raise exception 'Attended events mismatch';
  end if;

  if public.admin_user_detail(gen_random_uuid()) is not null then
    raise exception 'Unknown profile detail was not null';
  end if;

  execute 'reset role';

  raise notice 'Admin user directory checks passed';
end;
$$;

rollback;
