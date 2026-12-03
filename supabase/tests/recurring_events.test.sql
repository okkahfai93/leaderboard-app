-- Recurring event series, scope edits, and future-only deletion.
-- Runs inside a transaction that always rolls back.
begin;

set local timezone = 'UTC';

do $$
declare
  v_org uuid := gen_random_uuid();
  v_member uuid := gen_random_uuid();
  v_season uuid;
  v_series public.event_series;
  v_new_series public.event_series;
  v_starts timestamptz[];
  v_new_starts timestamptz[];
  v_count integer;
  v_event_id uuid;
  v_second_event uuid;
  v_third_event uuid;
  v_past_event uuid;
  v_participant_count integer;
begin
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (v_org, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'recurring-org@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Recurring Organizer"}'::jsonb,
     now(), now(), '', '', '', ''),
    (v_member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'recurring-member@example.invalid', crypt('test-password', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Recurring Member"}'::jsonb,
     now(), now(), '', '', '', '');

  update public.profiles set role = 'organizer' where id = v_org;
  update public.profiles set role = 'member' where id = v_member;

  select current_season_id into v_season from public.community_settings;
  if v_season is null then
    raise exception 'Seed data missing';
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'recurring-org@example.invalid')::text,
    true
  );
  execute 'set local role authenticated';

  v_starts := array[
    date_trunc('day', now()) + interval '1 day 2 hours',
    date_trunc('day', now()) + interval '8 days 2 hours',
    date_trunc('day', now()) + interval '15 days 2 hours',
    date_trunc('day', now()) + interval '22 days 2 hours'
  ]::timestamptz[];

  v_series := public.create_event_series(
    v_season, 'cha', 'int', 'Recurring Test', 'A test series', 'Room 1',
    'Asia/Kuala_Lumpur', 'RRULE:FREQ=WEEKLY;COUNT=4', 60, v_starts
  );

  select count(*) into v_count from public.events where series_id = v_series.id;
  if v_count <> 4 then
    raise exception 'Expected 4 occurrences, got %', v_count;
  end if;
  if exists (
    select 1 from public.events
    where series_id = v_series.id
      and (primary_stat <> 'cha' or secondary_stat <> 'int')
  ) then
    raise exception 'Occurrences did not copy the series stats';
  end if;
  if v_series.series_group_id is null then
    raise exception 'Series did not receive a logical group id';
  end if;
  if exists (
    select 1 from public.events
    where series_id = v_series.id
      and series_group_id is distinct from v_series.series_group_id
  ) then
    raise exception 'Occurrences did not copy the series group id';
  end if;

  begin
    perform public.create_event_series(
      v_season, 'cha', 'int', 'Crosses Midnight', null, null,
      'Asia/Kuala_Lumpur', 'RRULE:FREQ=DAILY;COUNT=1', 120,
      array[date_trunc('day', now()) + interval '1 day 15 hours 30 minutes']::timestamptz[]
    );
    raise exception 'Cross-day occurrence was accepted';
  exception when others then
    if sqlerrm = 'Cross-day occurrence was accepted' then raise; end if;
    if sqlerrm not like '%same day%' then raise; end if;
  end;

  select id into v_event_id
    from public.events
    where series_id = v_series.id
    order by starts_at
    limit 1;
  select id into v_second_event
    from public.events
    where series_id = v_series.id
    order by starts_at
    offset 1 limit 1;
  select id into v_third_event
    from public.events
    where series_id = v_series.id
    order by starts_at
    offset 2 limit 1;

  if (select count(*) from public.events where series_id = v_series.id and series_starts_at = starts_at) <> 4 then
    raise exception 'Occurrences did not record their series start';
  end if;

  -- Non-staff cannot create a series.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_member, 'role', 'authenticated', 'email', 'recurring-member@example.invalid')::text,
    true
  );
  begin
    perform public.create_event_series(
      v_season, 'cha', 'int', 'Member Series', null, null,
      'Asia/Kuala_Lumpur', 'RRULE:FREQ=DAILY;COUNT=2', 60,
      array[date_trunc('day', now()) + interval '1 day 2 hours', date_trunc('day', now()) + interval '2 days 2 hours']::timestamptz[]
    );
    raise exception 'Member was allowed to create a series';
  exception when others then
    if sqlerrm not like '%Organizer access required%' then
      raise;
    end if;
  end;

  -- Non-staff cannot revise or delete series occurrences.
  begin
    perform public.revise_event_series(
      v_series.id, 'all', now(), 'cha', 'int', 'Member Edit', null, null,
      'Asia/Kuala_Lumpur', 'RRULE:FREQ=WEEKLY;COUNT=2', 60,
      array[date_trunc('day', now()) + interval '2 days 2 hours', date_trunc('day', now()) + interval '9 days 2 hours']::timestamptz[]
    );
    raise exception 'Member was allowed to revise a series';
  exception when others then
    if sqlerrm not like '%Organizer access required%' then
      raise;
    end if;
  end;

  begin
    perform public.delete_event_occurrences(v_event_id, 'this');
    raise exception 'Member was allowed to delete an occurrence';
  exception when others then
    if sqlerrm not like '%Organizer access required%' then
      raise;
    end if;
  end;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', v_org, 'role', 'authenticated', 'email', 'recurring-org@example.invalid')::text,
    true
  );

  -- Past events cannot be deleted.
  insert into public.events (season_id, primary_stat, secondary_stat, title, starts_at, ends_at)
  values (v_season, 'cha', 'int', 'Past Event', now() - interval '1 hour', now() + interval '1 hour')
  returning id into v_past_event;

  begin
    perform public.delete_event_occurrences(v_past_event, 'this');
    raise exception 'Past event was deleted';
  exception when others then
    if sqlerrm not like '%Past events cannot be deleted%' then
      raise;
    end if;
  end;

  -- Revising this-and-following keeps earlier occurrences on the old series.
  execute 'reset role';
  insert into public.event_participants (event_id, profile_id)
  values (v_third_event, v_member);
  execute 'set local role authenticated';

  v_new_starts := array[
    v_starts[3],
    v_starts[3] + interval '1 day'
  ]::timestamptz[];

  v_new_series := public.revise_event_series(
    v_series.id, 'following', v_starts[3], 'cha', 'int', 'Recurring Test Revised',
    'Revised description', 'Room 2', 'Asia/Kuala_Lumpur',
    'RRULE:FREQ=DAILY;COUNT=2', 90, v_new_starts
  );

  if (select count(*) from public.events where series_id = v_series.id) <> 2 then
    raise exception 'Earlier occurrences were not kept on the old series';
  end if;
  if (select count(*) from public.events where series_id = v_new_series.id) <> 2 then
    raise exception 'Future occurrences were not moved to the new series';
  end if;
  if v_new_series.series_group_id <> v_series.series_group_id then
    raise exception 'Following revision did not keep the logical series group';
  end if;
  if exists (
    select 1 from public.events
    where series_id in (v_series.id, v_new_series.id)
      and series_group_id is distinct from v_series.series_group_id
  ) then
    raise exception 'Following revision split the logical series group';
  end if;
  if exists (
    select 1 from public.events
    where series_id = v_series.id
      and title <> 'Recurring Test'
  ) then
    raise exception 'Past occurrences were changed by a following revision';
  end if;

  execute 'reset role';
  select count(*) into v_participant_count
    from public.event_participants
    where profile_id = v_member;
  if v_participant_count <> 1 then
    raise exception 'Participant row was not preserved during schedule remap';
  end if;
  execute 'set local role authenticated';

  -- Revising all future occurrences leaves past occurrences untouched.
  v_starts := array[
    date_trunc('day', now()) + interval '1 day 2 hours',
    date_trunc('day', now()) + interval '8 days 2 hours',
    date_trunc('day', now()) + interval '15 days 2 hours'
  ]::timestamptz[];
  v_series := public.create_event_series(
    v_season, 'cha', 'int', 'All Scope Test', null, null,
    'Asia/Kuala_Lumpur', 'RRULE:FREQ=WEEKLY;COUNT=3', 60, v_starts
  );

  select id into v_event_id
    from public.events
    where series_id = v_series.id
    order by starts_at
    limit 1;

  execute 'reset role';
  update public.events
    set starts_at = now() - interval '2 days',
        ends_at = now() - interval '2 days' + interval '1 hour',
        series_starts_at = now() - interval '2 days'
    where id = v_event_id;
  execute 'set local role authenticated';

  v_new_starts := array[
    date_trunc('day', now()) + interval '2 days 2 hours',
    date_trunc('day', now()) + interval '9 days 2 hours'
  ]::timestamptz[];

  perform public.revise_event_series(
    v_series.id, 'all', now(), 'cha', 'int', 'All Scope Updated', null, null,
    'Asia/Kuala_Lumpur', 'RRULE:FREQ=WEEKLY;COUNT=2', 60, v_new_starts
  );

  if (select count(*) from public.events where series_id = v_series.id) <> 3 then
    raise exception 'All-scope revision should keep the past event plus two future events';
  end if;
  if not exists (
    select 1 from public.events
    where id = v_event_id and starts_at < now()
  ) then
    raise exception 'All-scope revision changed a past event';
  end if;

  -- Deleting this-and-following removes only the selected future occurrences.
  v_starts := array[
    date_trunc('day', now()) + interval '1 day 2 hours',
    date_trunc('day', now()) + interval '8 days 2 hours',
    date_trunc('day', now()) + interval '15 days 2 hours',
    date_trunc('day', now()) + interval '22 days 2 hours'
  ]::timestamptz[];
  v_series := public.create_event_series(
    v_season, 'cha', 'int', 'Delete Scope Test', null, null,
    'Asia/Kuala_Lumpur', 'RRULE:FREQ=WEEKLY;COUNT=4', 60, v_starts
  );
  select id into v_second_event
    from public.events
    where series_id = v_series.id
    order by starts_at
    offset 1 limit 1;

  v_count := public.delete_event_occurrences(v_second_event, 'following');
  if v_count <> 3 then
    raise exception 'Expected 3 future occurrences deleted, got %', v_count;
  end if;
  if (select count(*) from public.events where series_id = v_series.id) <> 1 then
    raise exception 'Delete following removed the wrong occurrences';
  end if;

  -- Deleting all future occurrences keeps the past.
  v_starts := array[
    date_trunc('day', now()) + interval '1 day 2 hours',
    date_trunc('day', now()) + interval '8 days 2 hours',
    date_trunc('day', now()) + interval '15 days 2 hours'
  ]::timestamptz[];
  v_series := public.create_event_series(
    v_season, 'cha', 'int', 'Delete All Test', null, null,
    'Asia/Kuala_Lumpur', 'RRULE:FREQ=WEEKLY;COUNT=3', 60, v_starts
  );
  select id into v_event_id
    from public.events
    where series_id = v_series.id
    order by starts_at
    limit 1;

  execute 'reset role';
  update public.events
    set starts_at = now() - interval '2 days',
        ends_at = now() - interval '2 days' + interval '1 hour',
        series_starts_at = now() - interval '2 days'
    where id = v_event_id;
  execute 'set local role authenticated';

  v_count := public.delete_event_occurrences(v_event_id, 'all');
  if v_count <> 2 then
    raise exception 'Expected 2 future occurrences deleted, got %', v_count;
  end if;
  if (select count(*) from public.events where series_id = v_series.id) <> 1 then
    raise exception 'Delete all should keep the past occurrence';
  end if;

  -- Deleting the last future occurrence removes an otherwise empty series.
  v_starts := array[date_trunc('day', now()) + interval '1 day 2 hours']::timestamptz[];
  v_series := public.create_event_series(
    v_season, 'cha', 'int', 'Delete Last Test', null, null,
    'Asia/Kuala_Lumpur', 'RRULE:FREQ=DAILY;COUNT=1', 60, v_starts
  );
  select id into v_event_id from public.events where series_id = v_series.id;
  perform public.delete_event_occurrences(v_event_id, 'this');
  if exists (select 1 from public.event_series where id = v_series.id) then
    raise exception 'Empty series was not removed';
  end if;
end;
$$;

rollback;
