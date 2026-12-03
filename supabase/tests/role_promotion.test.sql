-- Permanent-identity promotion: existing and future email/Google accounts
-- become organizer; name-only guests stay member. Runs inside a transaction
-- that always rolls back.
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_email uuid := gen_random_uuid();
  v_unconfirmed uuid := gen_random_uuid();
  v_google uuid := gen_random_uuid();
  v_guest uuid := gen_random_uuid();
  v_role public.app_role;
begin
  update public.community_settings
    set admin_emails = array['promote-admin@example.invalid'];

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'promote-admin@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Promote Admin"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_email, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'promote-email@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Promote Email"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_google, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'promote-google@example.invalid', crypt('test-password', gen_salt('bf')), null,
     '{"provider":"google","providers":["google"]}'::jsonb, '{"display_name":"Promote Google"}'::jsonb,
     now(), now(), '', '', '', '');

  insert into auth.users (
    id, instance_id, aud, role, is_anonymous, email, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_unconfirmed, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false,
     'promote-unconfirmed@example.invalid',
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Promote Unconfirmed"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_guest, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true,
     null, '{"provider":"anonymous","providers":["anonymous"]}'::jsonb,
     '{"display_name":"Promote Guest"}'::jsonb, now(), now(), '', '', '', '');

  insert into auth.identities (
    provider_id, user_id, identity_data, provider, email, last_sign_in_at, created_at, updated_at
  ) values (
    'promote-google-sub', v_google,
    '{"sub":"promote-google-sub","email":"promote-google@example.invalid"}'::jsonb,
    'google', 'promote-google@example.invalid', now(), now(), now()
  );

  -- Simulate pre-migration members that the backfill must upgrade.
  update public.profiles
    set role = 'member'
    where id in (v_admin, v_email, v_unconfirmed, v_google);

  -- The migration backfill uses this helper for every member row.
  perform private.promote_member_with_permanent_identity(v_admin);
  perform private.promote_member_with_permanent_identity(v_email);
  perform private.promote_member_with_permanent_identity(v_unconfirmed);
  perform private.promote_member_with_permanent_identity(v_google);
  perform private.promote_member_with_permanent_identity(v_guest);

  if (select role from public.profiles where id = v_admin) <> 'admin' then
    raise exception 'Admin-listed permanent identity was not promoted to admin';
  end if;
  if (select role from public.profiles where id = v_email) <> 'organizer' then
    raise exception 'Confirmed email member was not promoted to organizer';
  end if;
  if (select role from public.profiles where id = v_unconfirmed) <> 'member' then
    raise exception 'Unconfirmed email member should not be promoted';
  end if;
  if (select role from public.profiles where id = v_google) <> 'organizer' then
    raise exception 'Google identity member was not promoted to organizer';
  end if;
  if (select role from public.profiles where id = v_guest) <> 'member' then
    raise exception 'Anonymous guest should not be promoted';
  end if;

  -- Reset to member and verify the runtime ensure_profile path does the same.
  update public.profiles
    set role = 'member'
    where id in (v_admin, v_email, v_unconfirmed, v_google);

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'promote-admin@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_role := (public.ensure_profile()).role;
  execute 'reset role';
  if v_role <> 'admin' then
    raise exception 'ensure_profile did not promote the admin-listed user: %', v_role;
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_email, 'role', 'authenticated', 'email', 'promote-email@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_role := (public.ensure_profile()).role;
  execute 'reset role';
  if v_role <> 'organizer' then
    raise exception 'ensure_profile did not promote the confirmed email user: %', v_role;
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_unconfirmed, 'role', 'authenticated', 'email', 'promote-unconfirmed@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_role := (public.ensure_profile()).role;
  execute 'reset role';
  if v_role <> 'member' then
    raise exception 'ensure_profile promoted an unconfirmed email user: %', v_role;
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_google, 'role', 'authenticated', 'email', 'promote-google@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_role := (public.ensure_profile()).role;
  execute 'reset role';
  if v_role <> 'organizer' then
    raise exception 'ensure_profile did not promote the Google identity user: %', v_role;
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_guest, 'role', 'authenticated')::text,
    true
  );
  execute 'set local role authenticated';
  v_role := (public.ensure_profile()).role;
  execute 'reset role';
  if v_role <> 'member' then
    raise exception 'ensure_profile promoted an anonymous guest: %', v_role;
  end if;

  raise notice 'Permanent identity role promotion checks passed';
end;
$$;

rollback;
