-- End-to-end progression and RLS checks, run inside a transaction and rolled back.
begin;

do $$
declare
  v_org uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_member2 uuid := gen_random_uuid();
  v_season uuid;
  v_event uuid;
  v_volunteer uuid;
  v_result jsonb;
  v_char public.characters;
  v_event_award uuid;
  v_title_award uuid;
  v_custom public.titles;
  v_points integer;
  v_active integer;
  v_count integer;
  v_err text;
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
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Test Member Two"}'::jsonb,
     now(), now(), '', '', '', '');

  if (select count(*) from public.profiles where id in (v_org, v_member, v_member2)) <> 3 then
    raise exception 'Profile bootstrap trigger failed';
  end if;

  update public.profiles set role = 'organizer' where id = v_org;
  select id into v_season from public.seasons where status = 'active' limit 1;
  select id into v_event from public.events where season_id = v_season order by starts_at limit 1;
  select id into v_volunteer from public.titles where code = 'volunteer';

  if v_season is null or v_event is null or v_volunteer is null then
    raise exception 'Seed data missing';
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';

  v_result := public.award_attendance(v_event, v_member, v_volunteer, 'test-key-1');
  v_event_award := (v_result ->> 'base_award_id')::uuid;
  v_title_award := (v_result ->> 'title_award_id')::uuid;

  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 25 then
    raise exception 'Expected 25 points, got %', v_char.positive_points;
  end if;
  if v_char.level <> 3 or v_char.stage <> 'apprentice' then
    raise exception 'Expected Level 3 apprentice, got level % stage %', v_char.level, v_char.stage;
  end if;
  if (v_char.stat_totals ->> 'cha')::numeric <> 9.38 or (v_char.stat_totals ->> 'int')::numeric <> 6.88 then
    raise exception 'Unexpected stats %', v_char.stat_totals;
  end if;

  select count(*) into v_count
    from public.profile_titles pt
    join public.titles t on t.id = pt.title_id
    where pt.profile_id = v_member and t.code in ('first_step', 'apprentice');
  if v_count <> 2 then
    raise exception 'Expected two auto titles, got %', v_count;
  end if;

  perform public.award_attendance(v_event, v_member, v_volunteer, 'test-key-1');
  select count(*) into v_active
    from public.point_awards a
    join public.characters c on c.id = a.character_id
    where c.profile_id = v_member and a.revoked_at is null;
  if v_active <> 4 then
    raise exception 'Idempotency failed: expected 4 active awards, got %', v_active;
  end if;

  v_custom := public.create_event_title(v_event, 'Best newcomer', 30);
  perform public.award_attendance(v_event, v_member, v_custom.id, 'test-key-2');
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 40 then
    raise exception 'Expected cap value 40, got %', v_char.positive_points;
  end if;
  if (v_char.stat_totals ->> 'cha')::numeric <> 12.00 or (v_char.stat_totals ->> 'int')::numeric <> 8.00 then
    raise exception 'Custom title did not inherit event profile: %', v_char.stat_totals;
  end if;

  begin
    perform public.create_event_title(v_event, 'Too much', 31);
    raise exception 'Expected custom title cap rejection';
  exception when others then
    if sqlerrm = 'Expected custom title cap rejection' then raise; end if;
  end;

  begin
    perform public.award_attendance(v_event, v_org, v_volunteer, 'self-award');
    raise exception 'Expected self-award rejection';
  exception when others then
    if sqlerrm = 'Expected self-award rejection' then raise; end if;
  end;

  update public.profiles set adventure_mode = false where id = v_member;
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 40 then
    raise exception 'Adventure Mode toggle changed points';
  end if;
  update public.profiles set adventure_mode = true where id = v_member;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member2, 'role', 'authenticated', 'email', 'member2-test@example.invalid')::text,
    true
  );
  perform public.rsvp_event(v_event, 'going');
  if not exists (
    select 1 from public.event_participants
    where event_id = v_event and profile_id = v_member2 and rsvp_status = 'going'
  ) then
    raise exception 'RSVP was not saved';
  end if;

  select count(*) into v_count from public.point_awards;
  if v_count <> 0 then
    raise exception 'RLS leak: member2 saw % point awards', v_count;
  end if;

  select count(*) into v_count from public.audit_logs;
  if v_count <> 0 then
    raise exception 'RLS leak: member2 saw % audit logs', v_count;
  end if;

  begin
    insert into public.point_awards (season_id, character_id, source, points, dedupe_key)
    values (v_season, gen_random_uuid(), 'attendance', 10, 'client-write');
    raise exception 'Expected direct ledger write to fail';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.profiles set role = 'organizer' where id = v_member2;
    raise exception 'Expected role column update to fail';
  exception when insufficient_privilege then
    null;
  end;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'org-test@example.invalid')::text,
    true
  );

  perform public.revoke_award(v_event_award, 'Test correction');
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.positive_points <> 0 or v_char.level <> 1 or v_char.stage <> 'novice' then
    raise exception 'Revocation recompute failed: % points / level % / %', v_char.positive_points, v_char.level, v_char.stage;
  end if;
  if (v_char.stat_totals ->> 'cha')::numeric <> 5 or (v_char.stat_totals ->> 'int')::numeric <> 5 then
    raise exception 'Revocation did not reset stats to the baseline: %', v_char.stat_totals;
  end if;
  if not exists (
    select 1 from public.event_participants
    where event_id = v_event and profile_id = v_member and attendance_status = 'registered' and title_id is null
  ) then
    raise exception 'Revocation did not reset the participant row';
  end if;

  v_result := public.close_season(v_season);
  if (v_result ->> 'already_closed')::boolean then
    raise exception 'Season close reported already closed on first call';
  end if;
  select * into v_char from public.characters where profile_id = v_member and season_id = v_season;
  if v_char.status <> 'retired' or v_char.points_final <> 0 or v_char.snapshot is null then
    raise exception 'Season close did not write a retired snapshot';
  end if;
  if (select status from public.seasons where id = v_season) <> 'completed' then
    raise exception 'Season status was not completed';
  end if;

  v_result := public.close_season(v_season);
  if not (v_result ->> 'already_closed')::boolean then
    raise exception 'Season close was not idempotent';
  end if;

  raise notice 'Progression and RLS checks passed';
end;
$$;

rollback;
