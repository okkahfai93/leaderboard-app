-- Organizer event ownership, admin permanent deletion, and ownership RLS.
-- Runs inside a transaction that always rolls back.
begin;

set local timezone = 'UTC';

do $$
declare
  v_admin uuid := gen_random_uuid();
  v_org_a uuid := gen_random_uuid();
  v_org_b uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_season uuid;
  v_closed_season uuid;
  v_event uuid;
  v_series public.event_series;
  v_title uuid;
  v_profile_title uuid;
  v_auto_award uuid;
  v_char_id uuid;
  v_char public.characters;
  v_participant_count integer;
  v_award_count integer;
  v_result jsonb;
  v_group uuid;
  v_occurrence_count integer;
  v_starts timestamptz[];
  v_removed_event uuid;
begin
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'delete-admin@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Delete Admin"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_org_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'delete-org-a@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Organizer A"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_org_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'delete-org-b@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Organizer B"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'delete-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Delete Member"}'::jsonb,
     now(), now(), '', '', '', '');

  update public.profiles set role = 'admin' where id = v_admin;
  update public.profiles set role = 'organizer' where id in (v_org_a, v_org_b);
  update public.profiles set role = 'member' where id = v_member;

  select current_season_id into v_season from public.community_settings;
  if v_season is null then
    raise exception 'Seed data missing';
  end if;

  -- Organizer A creates an event; ownership is recorded automatically.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org_a, 'role', 'authenticated', 'email', 'delete-org-a@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';

  insert into public.events (season_id, primary_stat, secondary_stat, title, starts_at, ends_at)
  values (v_season, 'cha', 'int', 'Ownership Event', now() - interval '30 minutes', now() + interval '2 hours')
  returning id into v_event;

  if (select created_by from public.events where id = v_event) <> v_org_a then
    raise exception 'Event ownership was not recorded';
  end if;

  -- Member joins so the event has an attendance award to clean up later.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'delete-member@example.invalid')::text,
    true
  );
  perform public.join_event(v_event);

  select a.character_id into v_char_id
    from public.point_awards a
    join public.characters c on c.id = a.character_id
    where c.profile_id = v_member and a.event_id = v_event and a.source = 'attendance';

  select * into v_char from public.characters where id = v_char_id;
  if v_char.positive_points <> 10 then
    raise exception 'Join did not award 10 points, got %', v_char.positive_points;
  end if;
  if v_char.stat_totals <> '{"str":1,"dex":1,"int":2,"cha":2.5}'::jsonb then
    raise exception 'Join produced unexpected stats %', v_char.stat_totals;
  end if;

  -- Organizer A assigns a title and creates an event-scoped title.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org_a, 'role', 'authenticated', 'email', 'delete-org-a@example.invalid')::text,
    true
  );
  v_title := (public.create_event_title(v_event, 'Ownership Title', 2, 'str')).id;
  perform public.assign_event_title(v_event, v_member, v_title);

  select id into v_profile_title
    from public.profile_titles
    where profile_id = v_member and event_id = v_event and title_id = v_title;

  select * into v_char from public.characters where id = v_char_id;
  if v_char.positive_points <> 12 then
    raise exception 'Title assignment did not add points, got %', v_char.positive_points;
  end if;

  -- Organizer B is denied management RPCs on Organizer A's event.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org_b, 'role', 'authenticated', 'email', 'delete-org-b@example.invalid')::text,
    true
  );

  begin
    perform public.create_event_title(v_event, 'Intruder', 1, 'cha');
    raise exception 'Organizer B created a title on A''s event';
  exception when others then
    if sqlerrm = 'Organizer B created a title on A''s event' then raise; end if;
    if sqlerrm not like '%Organizer access required%' then raise; end if;
  end;

  begin
    perform public.assign_event_title(v_event, v_member, v_title);
    raise exception 'Organizer B assigned a title on A''s event';
  exception when others then
    if sqlerrm = 'Organizer B assigned a title on A''s event' then raise; end if;
    if sqlerrm not like '%Organizer access required%' then raise; end if;
  end;

  begin
    perform public.mark_attendance(v_event, v_member, 'no_show');
    raise exception 'Organizer B marked attendance on A''s event';
  exception when others then
    if sqlerrm = 'Organizer B marked attendance on A''s event' then raise; end if;
    if sqlerrm not like '%Organizer access required%' then raise; end if;
  end;

  begin
    perform public.award_attendance(v_event, v_member);
    raise exception 'Organizer B awarded attendance on A''s event';
  exception when others then
    if sqlerrm = 'Organizer B awarded attendance on A''s event' then raise; end if;
    if sqlerrm not like '%Organizer access required%' then raise; end if;
  end;

  begin
    perform public.undo_event_join(v_event, v_member);
    raise exception 'Organizer B undid a join on A''s event';
  exception when others then
    if sqlerrm = 'Organizer B undid a join on A''s event' then raise; end if;
    if sqlerrm not like '%Organizer access required%' then raise; end if;
  end;

  begin
    perform public.delete_event_occurrences(v_event, 'this');
    raise exception 'Organizer B deleted A''s event';
  exception when others then
    if sqlerrm = 'Organizer B deleted A''s event' then raise; end if;
    if sqlerrm not like '%Organizer access required%' then raise; end if;
  end;

  -- Organizer B cannot read A's attendees or awards (RLS).
  select count(*) into v_participant_count
    from public.event_participants where event_id = v_event;
  if v_participant_count <> 0 then
    raise exception 'RLS leaked % attendees of another organizer''s event', v_participant_count;
  end if;
  select count(*) into v_award_count
    from public.point_awards where event_id = v_event;
  if v_award_count <> 0 then
    raise exception 'RLS leaked % awards of another organizer''s event', v_award_count;
  end if;

  -- Organizer B cannot permanently delete either.
  begin
    perform public.delete_event_permanently(v_event);
    raise exception 'Organizer B permanently deleted A''s event';
  exception when others then
    if sqlerrm = 'Organizer B permanently deleted A''s event' then raise; end if;
    if sqlerrm not like '%Admin access required%' then raise; end if;
  end;

  -- Admin permanently deletes the event with full cleanup.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'delete-admin@example.invalid')::text,
    true
  );

  v_result := public.delete_event_permanently(v_event);
  if (v_result ->> 'deleted_events')::integer <> 1 then
    raise exception 'Permanent delete removed % events', v_result ->> 'deleted_events';
  end if;

  if exists (select 1 from public.events where id = v_event) then
    raise exception 'Event survived permanent delete';
  end if;
  if exists (select 1 from public.event_participants where event_id = v_event) then
    raise exception 'Participants survived permanent delete';
  end if;
  if exists (select 1 from public.point_awards where event_id = v_event) then
    raise exception 'Attendance/title awards survived permanent delete';
  end if;
  if exists (select 1 from public.titles where id = v_title) then
    raise exception 'Event-scoped title survived permanent delete';
  end if;
  if exists (select 1 from public.profile_titles where id = v_profile_title) then
    raise exception 'Profile title survived permanent delete';
  end if;

  -- The affected character was recomputed back to baseline.
  select * into v_char from public.characters where id = v_char_id;
  if v_char.positive_points <> 0 or v_char.level <> 1 then
    raise exception 'Character was not recomputed after permanent delete: % / L%',
      v_char.positive_points, v_char.level;
  end if;
  if v_char.stat_totals <> '{"str":1,"dex":1,"int":1,"cha":1}'::jsonb then
    raise exception 'Character stats were not reset after permanent delete: %', v_char.stat_totals;
  end if;

  if not exists (
    select 1 from public.audit_logs
    where action = 'delete_event_permanent'
      and entity_type = 'event'
      and entity_id = v_event
  ) then
    raise exception 'Permanent delete did not write an audit log';
  end if;

  -- Auto awards survive with their event link nulled, so cosmetic titles are kept.
  select id into v_auto_award
    from public.point_awards
    where character_id = v_char_id and source = 'auto'
    order by created_at
    limit 1;
  if v_auto_award is null then
    raise exception 'Auto award was removed by the permanent delete';
  end if;
  if (select event_id from public.point_awards where id = v_auto_award) is not null then
    raise exception 'Auto award kept a dangling event link';
  end if;

  -- Admin permanent delete is rejected on a completed season.
  execute 'reset role';
  insert into public.seasons (label, name, starts_at, ends_at, status)
  values ('SC', 'Closed season', now() - interval '40 days', now() - interval '30 days', 'completed')
  returning id into v_closed_season;
  execute 'set local role authenticated';

  insert into public.events (season_id, primary_stat, secondary_stat, title, starts_at, ends_at)
  values (v_closed_season, 'cha', 'int', 'Closed Season Event',
          now() - interval '35 days', now() - interval '35 days' + interval '2 hours')
  returning id into v_removed_event;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'delete-admin@example.invalid')::text,
    true
  );

  begin
    perform public.delete_event_permanently(v_removed_event);
    raise exception 'Permanent delete was allowed on a closed season';
  exception when others then
    if sqlerrm = 'Permanent delete was allowed on a closed season' then raise; end if;
    if sqlerrm not like '%This season is closed%' then raise; end if;
  end;

  -- Permanent delete of a series occurrence removes the whole group and series rows.
  execute 'reset role';
  v_starts := array[
    date_trunc('day', now()) + interval '1 day 2 hours',
    date_trunc('day', now()) + interval '8 days 2 hours',
    date_trunc('day', now()) + interval '15 days 2 hours'
  ]::timestamptz[];
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org_a, 'role', 'authenticated', 'email', 'delete-org-a@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_series := public.create_event_series(
    v_season, 'cha', 'int', 'Delete Series', null, null,
    'UTC', 'RRULE:FREQ=WEEKLY;COUNT=3', 60, v_starts
  );
  v_group := v_series.series_group_id;
  select id into v_occurrence_count
    from public.events
    where series_id = v_series.id
    order by starts_at
    limit 1;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_admin, 'role', 'authenticated', 'email', 'delete-admin@example.invalid')::text,
    true
  );
  v_result := public.delete_event_permanently(v_occurrence_count);
  if (v_result ->> 'deleted_events')::integer <> 3 then
    raise exception 'Series permanent delete removed % events, expected 3',
      v_result ->> 'deleted_events';
  end if;
  if exists (select 1 from public.events where series_group_id = v_group) then
    raise exception 'Series events survived permanent delete';
  end if;
  if exists (select 1 from public.event_series where series_group_id = v_group) then
    raise exception 'Series rows survived permanent delete';
  end if;

  raise notice 'Event ownership, RLS, and permanent delete checks passed';
end;
$$;

rollback;
