-- End-to-end participation, title, progression, and RLS checks.
-- Runs inside a transaction and always rolls back.
begin;

do $$
declare
  v_org uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_member2 uuid := gen_random_uuid();
  v_member3 uuid := gen_random_uuid();
  v_member4 uuid := gen_random_uuid();
  v_member5 uuid := gen_random_uuid();
  v_member6 uuid := gen_random_uuid();
  v_viewer uuid := gen_random_uuid();
  v_guest uuid := gen_random_uuid();
  v_season uuid;
  v_event uuid;
  v_completed_event uuid;
  v_future_event uuid;
  v_helper uuid;
  v_host uuid;
  v_extra uuid;
  v_result jsonb;
  v_char public.characters;
  v_event_award uuid;
  v_host_award uuid;
  v_member_title uuid;
  v_org_title uuid;
  v_ack integer;
  v_points integer;
  v_active integer;
  v_count integer;
  v_curve_events uuid[];
  v_curve uuid;
  v_ids uuid[];
  i integer;
begin
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_org, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'org-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Test Organizer"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'member-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Test Member"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'member2-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Twelve Events"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'member3-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Eleven Events"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member4, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'member4-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Five Events"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member5, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'member5-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Eight Events"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member6, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'member6-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Inconsistent Participant"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_viewer, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'viewer-test@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"RLS Viewer"}'::jsonb,
     now(), now(), '', '', '', '');

  insert into auth.users (
    id, instance_id, aud, role, is_anonymous, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    v_guest, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true,
    '{"provider":"anonymous","providers":["anonymous"]}'::jsonb, '{"display_name":"Guest"}'::jsonb,
    now(), now(), '', '', '', ''
  );

  if (select count(*) from public.profiles where id in (v_org, v_member, v_member2, v_member3, v_member4, v_member5, v_member6, v_viewer, v_guest)) <> 9 then
    raise exception 'Profile bootstrap trigger failed';
  end if;

  if (select role from public.profiles where id = v_org) <> 'organizer' then
    raise exception 'Non-anonymous sign-up did not become organizer';
  end if;
  if (select role from public.profiles where id = v_guest) <> 'member'
    or (select joined_as_guest from public.profiles where id = v_guest) <> true
  then
    raise exception 'Anonymous guest was not created as a member';
  end if;

  -- Test users are organizers by default now; explicitly demote the members.
  update public.profiles
    set role = 'member'
    where id in (v_member, v_member2, v_member3, v_member4, v_member5, v_member6, v_viewer);

  select id into v_season from public.seasons where status = 'active' limit 1;
  select id into v_event from public.events where season_id = v_season order by starts_at limit 1;
  update public.events
    set starts_at = now() - interval '30 minutes',
        ends_at = now() + interval '2 hours',
        created_by = v_org
    where id = v_event;
  select id into v_helper from public.titles where code = 'helper';
  select id into v_host from public.titles where code = 'host';

  if v_season is null or v_event is null or v_helper is null or v_host is null then
    raise exception 'Seed data missing';
  end if;

  -- Per-event stat profiles: General, primary-only, and 60/40 primary+secondary.
  if private.compute_stat_delta(10, private.event_stat_profile(null, null))
       <> '{"str":0.63,"dex":0.63,"int":0.63,"cha":0.63}'::jsonb then
    raise exception 'General event stat profile is wrong';
  end if;
  if private.compute_stat_delta(10, private.event_stat_profile('str', null))
       <> '{"str":2.5}'::jsonb then
    raise exception 'Primary-only event stat profile is wrong';
  end if;
  if private.compute_stat_delta(10, private.event_stat_profile('cha', 'int'))
       <> '{"cha":1.5,"int":1}'::jsonb then
    raise exception 'Primary+secondary event stat profile is wrong';
  end if;

  begin
    insert into public.events (
      season_id, primary_stat, secondary_stat, title, starts_at, ends_at
    )
    values (
      v_season, null, 'int', 'Invalid stats',
      now() + interval '1 day', now() + interval '1 day 2 hours'
    );
    raise exception 'Secondary stat without primary was accepted';
  exception when check_violation then
    null;
  end;

  -- Twelve extra events for the level/stage curve checks.
  for i in 1..12 loop
    insert into public.events (
      season_id, primary_stat, secondary_stat, title, starts_at, ends_at
    )
    values (
      v_season, 'cha', 'int', 'Curve ' || i,
      now() - interval '14 days' + (i || ' hours')::interval,
      now() - interval '14 days' + (i || ' hours')::interval + interval '3 hours'
    );
  end loop;

  select array_agg(id order by starts_at) into v_curve_events
    from public.events
    where season_id = v_season and title like 'Curve %';

  insert into public.events (
    season_id, primary_stat, secondary_stat, title, starts_at, ends_at, status
  )
  values (
    v_season, 'cha', 'int', 'Already completed',
    now() - interval '2 days', now() - interval '2 days' + interval '3 hours', 'completed'
  )
  returning id into v_completed_event;

  -- Member joins the event: 10 points, attended + going, idempotent.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'member-test@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';

  v_result := public.join_event(v_event);
  if (v_result ->> 'already_joined')::boolean then
    raise exception 'First join reported already joined';
  end if;
  if (v_result ->> 'points')::integer <> 10 then
    raise exception 'Join did not award 10 points';
  end if;
  if not exists (
    select 1 from public.event_participants
    where event_id = v_event and profile_id = v_member
      and attendance_status = 'attended' and rsvp_status = 'going'
  ) then
    raise exception 'Join did not set attended/going';
  end if;

  v_result := public.join_event(v_event);
  if not (v_result ->> 'already_joined')::boolean then
    raise exception 'Second join was not idempotent';
  end if;
  select count(*) into v_count
    from public.point_awards a
    join public.characters c on c.id = a.character_id
    where c.profile_id = v_member and a.event_id = v_event and a.source = 'attendance';
  if v_count <> 1 then
    raise exception 'Join created % attendance awards', v_count;
  end if;

  begin
    perform public.join_event(v_completed_event);
    raise exception 'Expected completed-event join rejection';
  exception when others then
    if sqlerrm = 'Expected completed-event join rejection' then raise; end if;
  end;

  insert into public.events (
    season_id, primary_stat, secondary_stat, title, starts_at, ends_at
  )
  values (
    v_season, 'cha', 'int', 'Future event',
    now() + interval '1 day', now() + interval '1 day 2 hours'
  )
  returning id into v_future_event;

  begin
    perform public.join_event(v_future_event);
    raise exception 'Expected not-started join rejection';
  exception when others then
    if sqlerrm = 'Expected not-started join rejection' then raise; end if;
    if sqlerrm not like '%not started%' then raise; end if;
  end;

  -- Auto titles stay 0 points and add no stats.
  select count(*) into v_count
    from public.point_awards a
    join public.characters c on c.id = a.character_id
    where c.profile_id = v_member and a.source = 'auto';
  if v_count <> 1 then
    raise exception 'Expected one auto title, got %', v_count;
  end if;
  if exists (
    select 1 from public.point_awards a
    join public.characters c on c.id = a.character_id
    where c.profile_id = v_member and a.source = 'auto'
      and (a.points <> 0 or a.stat_delta <> '{}'::jsonb)
  ) then
    raise exception 'Auto title carried points or stats';
  end if;

  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 10 or v_char.level <> 2 then
    raise exception 'Expected 10 points / L2, got % / L%', v_char.positive_points, v_char.level;
  end if;
  if (v_char.stat_totals ->> 'cha')::numeric <> 2.5 or (v_char.stat_totals ->> 'int')::numeric <> 2 then
    raise exception 'Unexpected base stats %', v_char.stat_totals;
  end if;

  -- Title assignment is staff-only and title-scoped.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );

  select (public.create_event_title(v_event, 'Extra', 1, 'cha')).id into v_extra;

  begin
    perform public.assign_event_title(v_event, v_org, v_helper);
    raise exception 'Expected unjoined self-assignment rejection';
  exception when others then
    if sqlerrm = 'Expected unjoined self-assignment rejection' then raise; end if;
  end;

  perform public.join_event(v_event);
  perform public.assign_event_title(v_event, v_org, v_helper);
  if not exists (
    select 1 from public.profile_titles
     where profile_id = v_org and title_id = v_helper and event_id = v_event
  ) then
    raise exception 'Organizer self-assignment did not create a title';
  end if;

  begin
    perform public.award_attendance(v_event, v_member2);
    raise exception 'Expected manual base-award rejection';
  exception when others then
    if sqlerrm = 'Expected manual base-award rejection' then raise; end if;
  end;

  -- RSVP-only members cannot receive titles.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_viewer, 'role', 'authenticated', 'email', 'viewer-test@example.invalid')::text,
    true
  );
  perform public.rsvp_event(v_event, 'going');
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );

  begin
    perform public.assign_event_title(v_event, v_viewer, v_helper);
    raise exception 'Expected RSVP-only title rejection';
  exception when others then
    if sqlerrm = 'Expected RSVP-only title rejection' then raise; end if;
  end;

  if (select attendance_status from public.event_participants where event_id = v_event and profile_id = v_viewer) <> 'registered'
    or (select rsvp_status from public.event_participants where event_id = v_event and profile_id = v_viewer) <> 'going'
  then
    raise exception 'RSVP-only participant state was changed';
  end if;
  if exists (
    select 1 from public.profile_titles
     where profile_id = v_viewer and event_id = v_event
  ) then
    raise exception 'RSVP-only member received a title';
  end if;

  -- A legacy/inconsistent registered row with an active award is still blocked.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member6, 'role', 'authenticated', 'email', 'member6-test@example.invalid')::text,
    true
  );
  perform public.join_event(v_event);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );
  perform public.mark_attendance(v_event, v_member6, 'registered');

  if not exists (
    select 1
      from public.point_awards a
      join public.characters c on c.id = a.character_id
     where c.profile_id = v_member6
       and a.event_id = v_event
       and a.source = 'attendance'
       and a.revoked_at is null
  ) then
    raise exception 'Expected an active attendance award for the inconsistent row test';
  end if;

  begin
    perform public.assign_event_title(v_event, v_member6, v_helper);
    raise exception 'Expected inconsistent-row title rejection';
  exception when others then
    if sqlerrm = 'Expected inconsistent-row title rejection' then raise; end if;
    if position('Only joined members' in sqlerrm) = 0 then
      raise exception 'Unexpected inconsistent-row error: %', sqlerrm;
    end if;
  end;

  -- A member with no participation at all is still rejected.
  begin
    perform public.assign_event_title(v_event, v_member2, v_helper);
    raise exception 'Expected missing participation rejection';
  exception when others then
    if sqlerrm = 'Expected missing participation rejection' then raise; end if;
  end;

  v_result := public.assign_event_title(v_event, v_member, v_helper);
  v_result := public.assign_event_title(v_event, v_member, v_host);

  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 13 then
    raise exception 'Expected 13 points after two titles, got %', v_char.positive_points;
  end if;
  if (v_char.stat_totals ->> 'cha')::numeric <> 3.06
    or (v_char.stat_totals ->> 'int')::numeric <> 2.06
    or (v_char.stat_totals ->> 'str')::numeric <> 1.06
    or (v_char.stat_totals ->> 'dex')::numeric <> 1.06
  then
    raise exception 'All-stat and CHA title deltas were wrong: %', v_char.stat_totals;
  end if;

  -- Title celebrations acknowledge only the signed-in member's own rows.
  select pt.id into v_member_title
    from public.profile_titles pt
   where pt.profile_id = v_member and pt.title_id = v_helper and pt.event_id = v_event;
  select pt.id into v_org_title
    from public.profile_titles pt
   where pt.profile_id = v_org and pt.title_id = v_helper and pt.event_id = v_event;

  if v_member_title is null or v_org_title is null then
    raise exception 'Expected title rows for the celebration test';
  end if;
  if (select celebrated_at from public.profile_titles where id = v_member_title) is not null then
    raise exception 'New title started already celebrated';
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'member-test@example.invalid')::text,
    true
  );
  v_ack := public.acknowledge_profile_titles(array[v_member_title, v_org_title]);
  if v_ack <> 1 then
    raise exception 'Expected one acknowledged title, got %', v_ack;
  end if;
  if (select celebrated_at from public.profile_titles where id = v_member_title) is null then
    raise exception 'Own title was not acknowledged';
  end if;
  if (select celebrated_at from public.profile_titles where id = v_org_title) is not null then
    raise exception 'Another member''s title was acknowledged';
  end if;
  v_ack := public.acknowledge_profile_titles(array[v_member_title]);
  if v_ack <> 0 then
    raise exception 'Repeated acknowledgement updated % rows', v_ack;
  end if;
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );

  begin
    perform public.assign_event_title(v_event, v_member, v_extra);
    raise exception 'Expected third-title rejection';
  exception when others then
    if sqlerrm = 'Expected third-title rejection' then raise; end if;
  end;

  -- Title removal and base revocation recompute from the ledger.
  select a.id into v_host_award
    from public.point_awards a
    join public.characters c on c.id = a.character_id
    where c.profile_id = v_member and a.event_id = v_event
      and a.title_id = v_host and a.revoked_at is null;

  perform public.revoke_award(v_host_award, 'Test title correction');
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 11 then
    raise exception 'Title revocation left % points', v_char.positive_points;
  end if;
  if (v_char.stat_totals ->> 'cha')::numeric <> 2.56 then
    raise exception 'Title revocation left % CHA', v_char.stat_totals ->> 'cha';
  end if;

  select a.id into v_event_award
    from public.point_awards a
    join public.characters c on c.id = a.character_id
    where c.profile_id = v_member and a.event_id = v_event
      and a.source = 'attendance' and a.revoked_at is null;

  perform public.revoke_award(v_event_award, 'Test participation correction');
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 0 or v_char.level <> 1 then
    raise exception 'Base revocation did not reset points/level';
  end if;
  if (v_char.stat_totals ->> 'cha')::numeric <> 1 or (v_char.stat_totals ->> 'int')::numeric <> 1 then
    raise exception 'Base revocation did not reset stats to baseline 1: %', v_char.stat_totals;
  end if;
  if not exists (
    select 1 from public.event_participants
    where event_id = v_event and profile_id = v_member
      and attendance_status = 'registered' and title_id is null
  ) then
    raise exception 'Revocation did not reset the participant row';
  end if;

  -- Joining again after revocation must not revive the award.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'member-test@example.invalid')::text,
    true
  );
  v_result := public.join_event(v_event);
  if not (v_result ->> 'already_joined')::boolean or not (v_result ->> 'revoked')::boolean then
    raise exception 'Re-join revived a revoked participation award';
  end if;
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 0 then
    raise exception 'Re-join awarded points after revocation';
  end if;

  -- Staff restore is base only; titles are not restored.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );
  perform public.award_attendance(v_event, v_member);
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 10 then
    raise exception 'Restore should award base 10 only, got %', v_char.positive_points;
  end if;

  begin
    perform public.award_attendance(v_event, v_member, v_helper, 'legacy-title');
    raise exception 'Expected legacy title path rejection';
  exception when others then
    if sqlerrm = 'Expected legacy title path rejection' then raise; end if;
  end;

  -- Undo join is a clean rewind: remove base and title awards, keep the RSVP,
  -- and allow the member to join again.
  v_result := public.assign_event_title(v_event, v_member, v_helper);

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'member-test@example.invalid')::text,
    true
  );
  begin
    perform public.undo_event_join(v_event, v_member);
    raise exception 'Expected non-staff undo rejection';
  exception when others then
    if sqlerrm = 'Expected non-staff undo rejection' then raise; end if;
  end;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );
  v_result := public.undo_event_join(v_event, v_member);
  if not (v_result ->> 'undone')::boolean then
    raise exception 'Undo join did not report success';
  end if;
  if (v_result ->> 'removed_points')::integer <> 11
    or (v_result ->> 'removed_title_awards')::integer <> 1
  then
    raise exception 'Undo join removed unexpected points/titles: %', v_result;
  end if;

  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 0 or v_char.level <> 1 then
    raise exception 'Undo join did not reset points/level';
  end if;
  if (v_char.stat_totals ->> 'cha')::numeric <> 1 or (v_char.stat_totals ->> 'int')::numeric <> 1 then
    raise exception 'Undo join did not reset stats to baseline: %', v_char.stat_totals;
  end if;
  if not exists (
    select 1 from public.event_participants
    where event_id = v_event and profile_id = v_member
      and attendance_status = 'registered' and title_id is null
      and rsvp_status = 'going'
  ) then
    raise exception 'Undo join did not keep the RSVP and reset the participant row';
  end if;
  if exists (
    select 1 from public.point_awards a
    where a.event_id = v_event and a.character_id = v_char.id
      and a.source in ('attendance', 'title')
  ) then
    raise exception 'Undo join left attendance/title award rows';
  end if;
  if exists (
    select 1 from public.profile_titles
    where profile_id = v_member and season_id = v_season and event_id = v_event
  ) then
    raise exception 'Undo join left event profile titles';
  end if;
  if not exists (
    select 1 from public.point_awards a
    where a.character_id = v_char.id and a.source = 'auto'
  ) then
    raise exception 'Undo join removed auto cosmetic titles';
  end if;

  v_result := public.undo_event_join(v_event, v_member);
  if (v_result ->> 'undone')::boolean then
    raise exception 'Second undo join was not a safe no-op';
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'member-test@example.invalid')::text,
    true
  );
  v_result := public.join_event(v_event);
  if (v_result ->> 'already_joined')::boolean then
    raise exception 'Undo join blocked a fresh join';
  end if;
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 10 then
    raise exception 'Re-join after undo should award 10 points, got %', v_char.positive_points;
  end if;

  -- Progression read matches cached values and ledger sums.
  v_result := public.character_progression(v_char.id);
  if (v_result #>> '{points,total}')::integer <> v_char.positive_points then
    raise exception 'character_progression points do not match cache';
  end if;
  if (v_result #>> '{stats,displayed,cha}')::numeric <> (v_char.stat_totals ->> 'cha')::numeric then
    raise exception 'character_progression stats do not match cache';
  end if;
  if (v_result #>> '{constants,base_points}')::integer <> 10
    or (v_result #>> '{constants,baseline_stat}')::integer <> 1
  then
    raise exception 'character_progression constants were wrong';
  end if;

  -- Level and stage curve: 12 events -> L10 Awakened; 11 -> L9 Champion;
  -- 8 -> L7 Champion; 5 -> L5 Adept.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member2, 'role', 'authenticated', 'email', 'member2-test@example.invalid')::text,
    true
  );
  for i in 1..12 loop
    v_result := public.join_event(v_curve_events[i]);
  end loop;
  select * into v_char from public.characters where profile_id = v_member2 and season_id = v_season;
  if v_char.positive_points <> 120 or v_char.level <> 10 then
    raise exception '12 events should be 120 points / L10, got % / L%', v_char.positive_points, v_char.level;
  end if;
  if v_char.total_stat_points <> 34 or v_char.stage <> 'awakened' then
    raise exception '12 events should be 34 total stats / Awakened, got % / %', v_char.total_stat_points, v_char.stage;
  end if;
  if v_result #>> '{progression_celebration,from_stage}' is distinct from 'champion'
     or v_result #>> '{progression_celebration,to_stage}' is distinct from 'awakened' then
    raise exception '12th join did not report the Champion -> Awakened celebration';
  end if;
  select count(*) into v_count
    from public.progression_celebrations
    where profile_id = v_member2 and celebrated_at is null;
  if v_count <> 3 then
    raise exception '12 events should persist 3 stage-up celebrations, got %', v_count;
  end if;
  select array_agg(id) into v_ids
    from public.progression_celebrations
    where profile_id = v_member2 and celebrated_at is null;
  v_ack := public.acknowledge_progression_celebrations(v_ids);
  if v_ack <> 3 then
    raise exception 'Expected to acknowledge 3 progression celebrations, got %', v_ack;
  end if;
  select count(*) into v_count
    from public.progression_celebrations
    where profile_id = v_member2 and celebrated_at is null;
  if v_count <> 0 then
    raise exception 'Progression celebrations were not acknowledged';
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member3, 'role', 'authenticated', 'email', 'member3-test@example.invalid')::text,
    true
  );
  for i in 1..11 loop
    perform public.join_event(v_curve_events[i]);
  end loop;
  select * into v_char from public.characters where profile_id = v_member3 and season_id = v_season;
  if v_char.positive_points <> 110 or v_char.level <> 9 then
    raise exception '11 events should be 110 points / L9, got % / L%', v_char.positive_points, v_char.level;
  end if;
  if v_char.total_stat_points <> 31.5 or v_char.stage <> 'champion' then
    raise exception '11 events should be 31.5 total stats / Champion, got % / %', v_char.total_stat_points, v_char.stage;
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member4, 'role', 'authenticated', 'email', 'member4-test@example.invalid')::text,
    true
  );
  for i in 1..5 loop
    perform public.join_event(v_curve_events[i]);
  end loop;
  select * into v_char from public.characters where profile_id = v_member4 and season_id = v_season;
  if v_char.positive_points <> 50 or v_char.level <> 5 then
    raise exception '5 events should be 50 points / L5, got % / L%', v_char.positive_points, v_char.level;
  end if;
  if v_char.total_stat_points <> 16.5 or v_char.stage <> 'adept' then
    raise exception '5 events should be 16.5 total stats / Adept, got % / %', v_char.total_stat_points, v_char.stage;
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member5, 'role', 'authenticated', 'email', 'member5-test@example.invalid')::text,
    true
  );
  for i in 1..8 loop
    perform public.join_event(v_curve_events[i]);
  end loop;
  select * into v_char from public.characters where profile_id = v_member5 and season_id = v_season;
  if v_char.positive_points <> 80 or v_char.level <> 7 then
    raise exception '8 events should be 80 points / L7, got % / L%', v_char.positive_points, v_char.level;
  end if;
  if v_char.total_stat_points <> 24 or v_char.stage <> 'champion' then
    raise exception '8 events should be 24 total stats / Champion, got % / %', v_char.total_stat_points, v_char.stage;
  end if;

  -- RLS: a member with no awards sees none and cannot write scoring tables.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_viewer, 'role', 'authenticated', 'email', 'viewer-test@example.invalid')::text,
    true
  );
  select count(*) into v_count from public.point_awards;
  if v_count <> 0 then
    raise exception 'RLS leak: viewer saw % point awards', v_count;
  end if;
  select count(*) into v_count from public.audit_logs;
  if v_count <> 0 then
    raise exception 'RLS leak: viewer saw % audit logs', v_count;
  end if;
  select count(*) into v_count from public.progression_celebrations;
  if v_count <> 0 then
    raise exception 'RLS leak: viewer saw % progression celebrations', v_count;
  end if;

  begin
    insert into public.point_awards (season_id, character_id, source, points, dedupe_key)
    values (v_season, gen_random_uuid(), 'attendance', 10, 'client-write');
    raise exception 'Expected direct ledger write to fail';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.profiles set role = 'organizer' where id = v_viewer;
    raise exception 'Expected role column update to fail';
  exception when insufficient_privilege then
    null;
  end;

  -- Guest promotion happens when a permanent identity exists.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_guest, 'role', 'authenticated', 'email', 'guest-test@example.invalid')::text,
    true
  );
  if (public.ensure_profile()).role <> 'member' then
    raise exception 'Guest was promoted before confirming an identity';
  end if;

  execute 'reset role';
  update auth.users
    set email = 'guest-test@example.invalid',
        email_confirmed_at = now(),
        is_anonymous = false
    where id = v_guest;
  execute 'set local role authenticated';
  if (public.ensure_profile()).role <> 'organizer' then
    raise exception 'Confirmed guest was not promoted to organizer';
  end if;

  -- Public preview works for anon and exposes no member identity.
  perform set_config('request.jwt.claims', '{}', true);
  execute 'reset role';
  execute 'set local role anon';
  v_result := public.public_event_preview(v_event);
  if v_result ->> 'title' is null then
    raise exception 'Public preview is missing the event title';
  end if;
  if v_result::text like '%display_name%' or v_result::text like '%@%' then
    raise exception 'Public preview leaked member identity: %', v_result;
  end if;
  execute 'reset role';

  -- Close season as the admin. The SQL-managed list promotes the existing
  -- organizer profile through the community_settings trigger.
  update public.community_settings
    set admin_emails = array['org-test@example.invalid'];
  if (select role from public.profiles where id = v_org) <> 'admin' then
    raise exception 'Admin email list did not promote the existing organizer';
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';
  v_result := public.close_season(v_season);
  if (v_result ->> 'already_closed')::boolean then
    raise exception 'Season close reported already closed on first call';
  end if;
  select * into v_char from public.characters where profile_id = v_member2 and season_id = v_season;
  if v_char.status <> 'retired' or v_char.snapshot is null then
    raise exception 'Season close did not write a retired snapshot';
  end if;
  v_result := public.close_season(v_season);
  if not (v_result ->> 'already_closed')::boolean then
    raise exception 'Season close was not idempotent';
  end if;

  begin
    perform public.undo_event_join(v_event, v_member);
    raise exception 'Expected closed-season undo rejection';
  exception when others then
    if sqlerrm = 'Expected closed-season undo rejection' then raise; end if;
  end;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member2, 'role', 'authenticated', 'email', 'member2-test@example.invalid')::text,
    true
  );
  begin
    perform public.join_event(v_curve_events[12]);
    raise exception 'Expected closed-season join rejection';
  exception when others then
    if sqlerrm = 'Expected closed-season join rejection' then raise; end if;
  end;

  raise notice 'Progression, participation, and RLS checks passed';
end;
$$;

rollback;
