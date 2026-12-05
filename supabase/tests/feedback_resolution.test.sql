-- Feedback resolution and archive views. Runs inside a transaction that rolls back.
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_first public.app_feedback;
  v_second public.app_feedback;
  v_result public.app_feedback;
  v_count integer;
  v_audit_count integer;
begin
  update public.community_settings
    set admin_emails = array['resolution-admin@example.invalid'];

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'resolution-admin@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Resolution Admin"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'resolution-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Resolution Member"}'::jsonb,
     now(), now(), '', '', '', '');

  update public.profiles set role = 'member' where id = v_member;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'resolution-member@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_first := public.submit_app_feedback('First resolvable item', '/events');
  v_second := public.submit_app_feedback('Second open item', '/events');
  execute 'reset role';

  -- Members cannot resolve or reopen.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'resolution-member@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  begin
    perform public.admin_resolve_feedback(v_first.id, 'member should not resolve');
    raise exception 'Expected member resolve rejection';
  exception when others then
    if sqlerrm = 'Expected member resolve rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;
  begin
    perform public.admin_reopen_feedback(v_first.id);
    raise exception 'Expected member reopen rejection';
  exception when others then
    if sqlerrm = 'Expected member reopen rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;
  execute 'reset role';

  -- The admin resolves one item with a trimmed note.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'resolution-admin@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_result := public.admin_resolve_feedback(v_first.id, '  Fixed the page  ');
  if v_result.resolved_at is null then
    raise exception 'Resolved feedback has no timestamp';
  end if;
  if v_result.resolved_by <> v_admin then
    raise exception 'Resolved feedback has the wrong resolver';
  end if;
  if v_result.resolution_note <> 'Fixed the page' then
    raise exception 'Resolution note was not trimmed: %', v_result.resolution_note;
  end if;

  select count(*) into v_count from public.admin_app_feedback('open');
  if v_count <> 1 then
    raise exception 'Open view saw % rows, expected 1', v_count;
  end if;
  select count(*) into v_count from public.admin_app_feedback('archive');
  if v_count <> 1 then
    raise exception 'Archive view saw % rows, expected 1', v_count;
  end if;

  begin
    perform public.admin_resolve_feedback(v_second.id, repeat('x', 1001));
    raise exception 'Expected long resolution note rejection';
  exception when others then
    if sqlerrm = 'Expected long resolution note rejection' then raise; end if;
    if sqlerrm <> 'Resolution note must be 1000 characters or fewer' then raise; end if;
  end;

  -- Reopening clears the resolution fields and returns the item to open.
  v_result := public.admin_reopen_feedback(v_first.id);
  if v_result.resolved_at is not null
    or v_result.resolved_by is not null
    or v_result.resolution_note is not null
  then
    raise exception 'Reopened feedback still has resolution fields';
  end if;

  select count(*) into v_count from public.admin_app_feedback('open');
  if v_count <> 2 then
    raise exception 'Open view saw % rows after reopen, expected 2', v_count;
  end if;
  select count(*) into v_count from public.admin_app_feedback('archive');
  if v_count <> 0 then
    raise exception 'Archive view saw % rows after reopen, expected 0', v_count;
  end if;
  execute 'reset role';

  select count(*) into v_audit_count
    from public.audit_logs
    where entity_id = v_first.id
      and action in ('admin_resolve_feedback', 'admin_reopen_feedback');
  if v_audit_count < 2 then
    raise exception 'Resolution actions were not audited: % rows', v_audit_count;
  end if;

  begin
    perform public.admin_resolve_feedback(gen_random_uuid(), 'missing');
    raise exception 'Expected unknown feedback rejection';
  exception when others then
    if sqlerrm = 'Expected unknown feedback rejection' then raise; end if;
    if sqlerrm <> 'Feedback not found' then raise; end if;
  end;
end;
$$;

rollback;
