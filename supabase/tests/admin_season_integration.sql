-- Admin role assignment, auto-season rollover, and admin-only season updates.
-- Runs inside a transaction that always rolls back.
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_organizer uuid := gen_random_uuid();
  v_guest uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_promoted uuid := gen_random_uuid();
  v_s1 uuid;
  v_s2 uuid;
  v_old_completed uuid;
  v_event uuid;
  v_char public.characters;
  v_snapshot jsonb;
  v_result jsonb;
  v_count integer;
begin
  -- SQL-managed admin list: matching sign-ups become admin, others organizer.
  update public.community_settings
    set admin_emails = array['admin-test@example.invalid'];

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'admin-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Admin"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_organizer, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'organizer-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Organizer"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_promoted, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'promoted-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Promoted"}'::jsonb,
     now(), now(), '', '', '', '');

  insert into auth.users (
    id, instance_id, aud, role, is_anonymous, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_guest, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true,
    '{"provider":"anonymous","providers":["anonymous"]}'::jsonb, '{"display_name":"Guest"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  if (select role from public.profiles where id = v_admin) <> 'admin' then
    raise exception 'Admin email did not become admin';
  end if;
  if (select role from public.profiles where id = v_organizer) <> 'organizer' then
    raise exception 'Non-admin email did not become organizer';
  end if;
  if (select role from public.profiles where id = v_guest) <> 'member' then
    raise exception 'Anonymous guest did not stay member';
  end if;

  -- Updating the authoritative list promotes and demotes existing profiles.
  update public.community_settings
    set admin_emails = array['admin-test@example.invalid', 'promoted-test@example.invalid'];
  if (select role from public.profiles where id = v_promoted) <> 'admin' then
    raise exception 'Adding an admin email did not promote the profile';
  end if;

  update public.community_settings
    set admin_emails = array['admin-test@example.invalid'];
  if (select role from public.profiles where id = v_promoted) <> 'organizer' then
    raise exception 'Removing an admin email did not demote the profile';
  end if;
  if (select role from public.profiles where id = v_admin) <> 'admin' then
    raise exception 'Still-listed admin was demoted';
  end if;
  if (select role from public.profiles where id = v_guest) <> 'member' then
    raise exception 'Guest was changed by the admin sync';
  end if;

  -- The cron job is scheduled by the migration.
  if not exists (
    select 1 from cron.job
    where jobname = 'auto-season-rollover'
      and schedule = '*/5 * * * *'
      and command = 'select private.ensure_active_season();'
  ) then
    raise exception 'auto-season-rollover cron job is missing or misconfigured';
  end if;

  -- Fresh database: create S1.
  delete from public.seasons;

  v_result := private.ensure_active_season();
  if not (v_result ->> 'created')::boolean then
    raise exception 'ensure_active_season did not create the first season';
  end if;

  select id into v_s1 from public.seasons where label = 'S1';
  if v_s1 is null or (v_result ->> 'season_id')::uuid <> v_s1 then
    raise exception 'ensure_active_season did not create S1';
  end if;
  if (select status from public.seasons where id = v_s1) <> 'active' then
    raise exception 'Created season is not active';
  end if;
  if (select current_season_id from public.community_settings where id = true) <> v_s1 then
    raise exception 'Created season was not set as current';
  end if;

  v_result := private.ensure_active_season();
  if (v_result ->> 'created')::boolean or (v_result ->> 'season_id')::uuid <> v_s1 then
    raise exception 'ensure_active_season was not idempotent';
  end if;

  -- An expired active season closes, retires characters, and rolls to S2.
  insert into public.events (
    season_id, primary_stat, secondary_stat, title, starts_at, ends_at
  )
  values (
    v_s1, 'cha', 'int', 'Rollover event',
    now() + interval '1 day', now() + interval '1 day 2 hours'
  )
  returning id into v_event;

  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role anon';
  v_result := public.public_event_preview(v_event);
  if (v_result ->> 'joinable')::boolean then
    raise exception 'Public preview marked a future event joinable';
  end if;
  if not (v_result ->> 'rsvp_open')::boolean then
    raise exception 'Public preview closed RSVP before the event started';
  end if;
  execute 'reset role';

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'member-rollover@example.invalid', crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Rollover Member"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  update public.profiles set role = 'member' where id = v_member;
  v_char := private.ensure_character_for(v_member, v_s1);

  update public.seasons
    set starts_at = now() - interval '2 days',
        ends_at = now() - interval '1 day'
    where id = v_s1;

  -- Writes are rejected as soon as the live window has ended, even before the
  -- cron job closes the season.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'member-rollover@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  begin
    perform public.join_event(v_event);
    raise exception 'Expected ended-season join rejection';
  exception when others then
    if sqlerrm = 'Expected ended-season join rejection' then raise; end if;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role anon';
  v_result := public.public_event_preview(v_event);
  if (v_result ->> 'joinable')::boolean then
    raise exception 'Public preview marked an ended season joinable';
  end if;
  execute 'reset role';

  v_result := private.ensure_active_season();
  if not (v_result ->> 'created')::boolean
    or (v_result ->> 'closed_season_id')::uuid <> v_s1
  then
    raise exception 'Expired season did not roll over: %', v_result;
  end if;

  select id into v_s2 from public.seasons where label = 'S2';
  if v_s2 is null or (v_result ->> 'season_id')::uuid <> v_s2 then
    raise exception 'Rollover did not create S2';
  end if;
  if (select status from public.seasons where id = v_s1) <> 'completed' then
    raise exception 'Expired season was not completed';
  end if;

  select * into v_char from public.characters where id = v_char.id;
  if v_char.status <> 'retired' or v_char.snapshot is null then
    raise exception 'Rollover did not retire the character with a snapshot';
  end if;
  v_snapshot := v_char.snapshot;

  v_result := private.close_season_internal(v_s1, null);
  if not (v_result ->> 'already_closed')::boolean then
    raise exception 'Re-closing a retired season was not idempotent';
  end if;
  select * into v_char from public.characters where id = v_char.id;
  if v_char.snapshot is distinct from v_snapshot then
    raise exception 'Retired snapshot changed on a repeated close';
  end if;

  v_result := private.ensure_active_season();
  if (v_result ->> 'created')::boolean or (v_result ->> 'season_id')::uuid <> v_s2 then
    raise exception 'Repeated rollover was not idempotent';
  end if;

  begin
    perform private.ensure_character_for(v_member, v_s1);
    raise exception 'Expected closed-season character rejection';
  exception when others then
    if sqlerrm = 'Expected closed-season character rejection' then raise; end if;
  end;

  -- A current pointer to a completed season reuses an existing active season.
  insert into public.seasons (label, name, starts_at, ends_at, status)
  values ('S0', 'Old season', now() - interval '30 days', now() - interval '20 days', 'completed')
  returning id into v_old_completed;

  update public.community_settings
    set current_season_id = v_old_completed
    where id = true;

  v_result := private.ensure_active_season();
  if (v_result ->> 'created')::boolean or (v_result ->> 'season_id')::uuid <> v_s2 then
    raise exception 'A completed current season did not reuse the active season';
  end if;
  if (select current_season_id from public.community_settings where id = true) <> v_s2 then
    raise exception 'Reused season was not set as current';
  end if;

  -- Organizers cannot update season fields; admins can.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_organizer, 'role', 'authenticated', 'email', 'organizer-test@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  update public.seasons set name = 'Organizer rename' where id = v_s2;
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'Organizer updated a season name';
  end if;
  execute 'reset role';

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'admin-test@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  update public.seasons set name = 'Admin rename' where id = v_s2;
  get diagnostics v_count = row_count;
  if v_count <> 1 then
    raise exception 'Admin could not update a season name';
  end if;

  begin
    update public.community_settings
      set admin_emails = array['intruder@example.invalid']
      where id = true;
    raise exception 'Expected admin_emails update rejection';
  exception when insufficient_privilege then
    null;
  end;
  execute 'reset role';

  raise notice 'Admin role and auto-season checks passed';
end;
$$;

rollback;
