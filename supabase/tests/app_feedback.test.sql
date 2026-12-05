-- App feedback: member submission and admin-only inbox. Runs inside a
-- transaction that always rolls back.
begin;

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_organizer uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_guest uuid := gen_random_uuid();
  v_feedback public.app_feedback;
  v_admin_row record;
  v_count integer;
  v_total integer;
begin
  update public.community_settings
    set admin_emails = array['feedback-admin@example.invalid'];

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'feedback-admin@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Feedback Admin"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_organizer, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'feedback-organizer@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Feedback Organizer"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'feedback-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Feedback Member"}'::jsonb,
     now(), now(), '', '', '', '');

  insert into auth.users (
    id, instance_id, aud, role, is_anonymous, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_guest, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true,
    '{"provider":"anonymous","providers":["anonymous"]}'::jsonb, '{"display_name":"Feedback Guest"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  update public.profiles set role = 'member' where id = v_member;

  -- A signed-in member can submit; the row belongs to auth.uid().
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'feedback-member@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_feedback := public.submit_app_feedback('  The events page is great.  ', '/events');
  if v_feedback.profile_id <> v_member then
    raise exception 'Submitted feedback was not owned by the caller';
  end if;
  if v_feedback.message <> 'The events page is great.' then
    raise exception 'Feedback message was not trimmed: %', v_feedback.message;
  end if;
  if v_feedback.page_path <> '/events' then
    raise exception 'Feedback page path was not stored';
  end if;
  if v_feedback.created_at is null then
    raise exception 'Feedback timestamp was not set';
  end if;

  begin
    perform public.submit_app_feedback('   ', '/events');
    raise exception 'Expected empty feedback rejection';
  exception when others then
    if sqlerrm = 'Expected empty feedback rejection' then raise; end if;
  end;

  begin
    perform public.submit_app_feedback(repeat('x', 2001), '/events');
    raise exception 'Expected over-length feedback rejection';
  exception when others then
    if sqlerrm = 'Expected over-length feedback rejection' then raise; end if;
  end;

  -- A member can attach a contact email and image paths owned by that member.
  v_feedback := public.submit_app_feedback(
    'Screenshot attached',
    '/events',
    'Member@Example.invalid',
    array[v_member::text || '/shot-1.png', v_member::text || '/shot-2.jpg']
  );
  if v_feedback.contact_email <> 'member@example.invalid' then
    raise exception 'Contact email was not normalized: %', v_feedback.contact_email;
  end if;
  if v_feedback.image_paths <> array[v_member::text || '/shot-1.png', v_member::text || '/shot-2.jpg'] then
    raise exception 'Feedback image paths were not stored';
  end if;

  begin
    perform public.submit_app_feedback('Bad contact', null, 'not-an-email', array[]::text[]);
    raise exception 'Expected invalid contact email rejection';
  exception when others then
    if sqlerrm = 'Expected invalid contact email rejection' then raise; end if;
    if sqlerrm <> 'Contact email is invalid' then raise; end if;
  end;

  begin
    perform public.submit_app_feedback(
      'Other member image',
      null,
      null,
      array[v_organizer::text || '/not-mine.png']
    );
    raise exception 'Expected foreign image path rejection';
  exception when others then
    if sqlerrm = 'Expected foreign image path rejection' then raise; end if;
    if sqlerrm <> 'Feedback image paths must belong to the caller' then raise; end if;
  end;

  begin
    perform public.submit_app_feedback(
      'Too many images',
      null,
      null,
      array[
        v_member::text || '/1.png',
        v_member::text || '/2.png',
        v_member::text || '/3.png',
        v_member::text || '/4.png'
      ]
    );
    raise exception 'Expected image count rejection';
  exception when others then
    if sqlerrm = 'Expected image count rejection' then raise; end if;
    if sqlerrm <> 'At most 3 feedback images are allowed' then raise; end if;
  end;

  begin
    perform public.admin_app_feedback('open');
    raise exception 'Expected member admin-list rejection';
  exception when others then
    if sqlerrm = 'Expected member admin-list rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;
  execute 'reset role';

  -- A name-only anonymous guest can submit.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_guest, 'role', 'authenticated')::text,
    true
  );
  execute 'set local role authenticated';
  v_feedback := public.submit_app_feedback('Guest feedback', null);
  if v_feedback.profile_id <> v_guest then
    raise exception 'Guest feedback was not owned by the guest';
  end if;
  if v_feedback.page_path is not null then
    raise exception 'Null page path was not preserved';
  end if;
  execute 'reset role';

  -- An organizer cannot read the inbox.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_organizer, 'role', 'authenticated', 'email', 'feedback-organizer@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  begin
    perform public.admin_app_feedback('open');
    raise exception 'Expected organizer admin-list rejection';
  exception when others then
    if sqlerrm = 'Expected organizer admin-list rejection' then raise; end if;
    if sqlerrm <> 'Admin access required' then raise; end if;
  end;
  execute 'reset role';

  -- An admin can list submissions with submitter, page, and timestamp.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'feedback-admin@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';

  select count(*) into v_count from public.admin_app_feedback('open');
  if v_count <> 3 then
    raise exception 'Admin saw % feedback rows, expected 3', v_count;
  end if;

  select count(*) into v_count from public.admin_app_feedback('archive');
  if v_count <> 0 then
    raise exception 'Admin archive saw % feedback rows, expected 0', v_count;
  end if;

  -- Pagination slices rows while total_count reports the full view.
  select count(*), max(total_count) into v_count, v_total
    from public.admin_app_feedback('open', 2, 0);
  if v_count <> 2 or v_total <> 3 then
    raise exception 'First page saw % rows with total %, expected 2 and 3', v_count, v_total;
  end if;

  select count(*) into v_count from public.admin_app_feedback('open', 2, 2);
  if v_count <> 1 then
    raise exception 'Second page saw % rows, expected 1', v_count;
  end if;

  select count(*) into v_count from public.admin_app_feedback('open', 2, 10);
  if v_count <> 0 then
    raise exception 'Out-of-range page saw % rows, expected 0', v_count;
  end if;

  select count(*) into v_count from public.admin_app_feedback('open', 0, 0);
  if v_count <> 1 then
    raise exception 'Zero limit saw % rows, expected clamp to 1', v_count;
  end if;

  begin
    perform public.admin_app_feedback('bogus');
    raise exception 'Expected invalid feedback view rejection';
  exception when others then
    if sqlerrm = 'Expected invalid feedback view rejection' then raise; end if;
    if sqlerrm <> 'Invalid feedback view' then raise; end if;
  end;

  select * into v_admin_row
    from public.admin_app_feedback('open') f
    where f.message = 'The events page is great.'
    limit 1;
  if v_admin_row.submitter_name <> 'Feedback Member'
    or v_admin_row.message <> 'The events page is great.'
    or v_admin_row.page_path <> '/events'
    or v_admin_row.profile_id <> v_member
    or v_admin_row.created_at is null
  then
    raise exception 'Admin feedback row is missing expected data: %', row_to_json(v_admin_row);
  end if;

  select * into v_admin_row
    from public.admin_app_feedback('open') f
    where f.message = 'Screenshot attached'
    limit 1;
  if v_admin_row.contact_email <> 'member@example.invalid'
    or v_admin_row.image_paths <> array[v_member::text || '/shot-1.png', v_member::text || '/shot-2.jpg']
  then
    raise exception 'Admin feedback row is missing contact/image data: %', row_to_json(v_admin_row);
  end if;

  select * into v_admin_row
    from public.admin_app_feedback('open') f
    where f.submitter_name = 'Feedback Guest'
    limit 1;
  if v_admin_row.submitter_email is not null then
    raise exception 'Guest feedback unexpectedly exposed an email';
  end if;

  -- The table itself is not a Data API surface.
  begin
    perform count(*) from public.app_feedback;
    raise exception 'Expected app_feedback select rejection';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.app_feedback (profile_id, message) values (v_member, 'Direct insert');
    raise exception 'Expected app_feedback insert rejection';
  exception when insufficient_privilege then
    null;
  end;
  execute 'reset role';

  -- Anonymous visitors cannot execute the submission RPC.
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role anon';
  begin
    perform public.submit_app_feedback('Anonymous write', null);
    raise exception 'Expected anon submission rejection';
  exception when insufficient_privilege then
    null;
  end;
  execute 'reset role';

  raise notice 'App feedback checks passed';
end;
$$;

rollback;
