-- Admin member display-name edits and email-attach role reconciliation.
-- Runs inside a transaction that rolls back.
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_guest uuid := gen_random_uuid();
  v_profile public.profiles;
  v_result jsonb;
  v_count integer;
begin
  update public.community_settings
    set admin_emails = array['member-admin@example.invalid'];

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'member-admin@example.invalid', crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Member Admin"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  insert into auth.users (
    id, instance_id, aud, role, is_anonymous, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_guest, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true,
    '{"provider":"anonymous","providers":["anonymous"]}'::jsonb, '{"display_name":"Email Guest"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  -- Guests cannot edit another member.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_guest, 'role', 'authenticated')::text,
    true
  );
  execute 'set local role authenticated';
  begin
    perform public.admin_update_member_profile(v_guest, 'Guest Renamed');
    raise exception 'Expected guest member-edit rejection';
  exception when others then
    if sqlerrm = 'Expected guest member-edit rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;
  execute 'reset role';

  -- An admin can rename a member, and the change is audited.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'member-admin@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_profile := public.admin_update_member_profile(v_guest, '  Renamed Guest  ');
  if v_profile.display_name <> 'Renamed Guest' then
    raise exception 'Display name was not trimmed: %', v_profile.display_name;
  end if;

  begin
    perform public.admin_update_member_profile(v_guest, '');
    raise exception 'Expected empty display name rejection';
  exception when others then
    if sqlerrm = 'Expected empty display name rejection' then raise; end if;
    if sqlerrm <> 'Display name must be between 1 and 60 characters' then raise; end if;
  end;
  execute 'reset role';

  select count(*) into v_count
    from public.audit_logs
    where action = 'admin_update_member_profile'
      and entity_id = v_guest;
  if v_count < 1 then
    raise exception 'Display name change was not audited';
  end if;

  -- Simulate GoTrue attaching and confirming an email identity to the guest.
  update auth.users
    set email = 'guest@example.invalid',
        email_confirmed_at = now(),
        is_anonymous = false,
        raw_app_meta_data = '{"provider":"email","providers":["email"]}'::jsonb,
        updated_at = now()
    where id = v_guest;

  -- A non-admin actor cannot finalize the role change.
  begin
    perform public.admin_finalize_member_email(
      v_guest, v_guest, null, 'guest@example.invalid'
    );
    raise exception 'Expected non-admin finalize rejection';
  exception when others then
    if sqlerrm = 'Expected non-admin finalize rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;

  -- The admin finalizer promotes the new permanent member to organizer.
  v_result := public.admin_finalize_member_email(
    v_guest, v_admin, null, 'guest@example.invalid'
  );
  if v_result ->> 'role' <> 'organizer' then
    raise exception 'Guest email attach produced role %, expected organizer', v_result ->> 'role';
  end if;

  select count(*) into v_count
    from public.audit_logs
    where action = 'admin_attach_member_email'
      and entity_id = v_guest
      and metadata ->> 'new_email' = 'guest@example.invalid';
  if v_count < 1 then
    raise exception 'Email attach was not audited';
  end if;

  -- An emailed admin is promoted, then demoted when removed from admin_emails.
  update public.community_settings
    set admin_emails = array['member-admin@example.invalid', 'guest-admin@example.invalid'];
  update auth.users
    set email = 'guest-admin@example.invalid',
        email_confirmed_at = now(),
        updated_at = now()
    where id = v_guest;
  v_result := public.admin_finalize_member_email(
    v_guest, v_admin, 'guest@example.invalid', 'guest-admin@example.invalid'
  );
  if v_result ->> 'role' <> 'admin' then
    raise exception 'Admin-listed email produced role %, expected admin', v_result ->> 'role';
  end if;

  update public.community_settings
    set admin_emails = array['member-admin@example.invalid'];
  update auth.users
    set email = 'guest-again@example.invalid',
        email_confirmed_at = now(),
        updated_at = now()
    where id = v_guest;
  v_result := public.admin_finalize_member_email(
    v_guest, v_admin, 'guest-admin@example.invalid', 'guest-again@example.invalid'
  );
  if v_result ->> 'role' <> 'organizer' then
    raise exception 'Removed admin email produced role %, expected organizer', v_result ->> 'role';
  end if;

  -- The last admin cannot move to an email that is not in admin_emails.
  update auth.users
    set email = 'last-admin@example.invalid',
        email_confirmed_at = now(),
        updated_at = now()
    where id = v_admin;
  begin
    perform public.admin_finalize_member_email(
      v_admin, v_admin, 'member-admin@example.invalid', 'last-admin@example.invalid'
    );
    raise exception 'Expected last-admin protection';
  exception when others then
    if sqlerrm = 'Expected last-admin protection' then raise; end if;
    if sqlerrm <> 'Cannot remove the last admin' then raise; end if;
  end;
end;
$$;

rollback;
