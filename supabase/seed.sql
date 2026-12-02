-- Pilot seed. One implicit community and one auto-running 12-week season.
-- `organizer_email` is deprecated; `admin_emails` is the authoritative,
-- SQL-managed admin list. Seasons create and roll over automatically, so the
-- seed reuses the season created by `private.ensure_active_season()`.

insert into public.community_settings (
  id, name, slug, adventure_mode_default, organizer_email, admin_emails
) values (
  true, 'Community Quest', 'community-quest', false, 'organizer@example.com',
  array['organizer@example.com']
)
on conflict (id) do nothing;

update public.community_settings
  set admin_emails = array['organizer@example.com']
  where id = true
    and coalesce(cardinality(admin_emails), 0) = 0;

update public.community_settings
  set organizer_email = coalesce(organizer_email, 'organizer@example.com')
  where id = true;

-- Creates S1 on a fresh database and is a no-op when the cron job already did.
select private.ensure_active_season();

insert into public.level_thresholds (level, min_points) values
  (1, 0), (2, 10), (3, 20), (4, 35), (5, 50),
  (6, 65), (7, 80), (8, 95), (9, 110), (10, 120)
on conflict (level) do update
  set min_points = excluded.min_points;

insert into public.stage_thresholds (
  stage, min_level, min_stat, stat_count, sort_order, min_total_stat, min_events
) values
  ('novice', 1, null, 0, 1, null, 0),
  ('apprentice', 3, null, 0, 2, null, 0),
  ('adept', 5, null, 0, 3, 16, 0),
  ('veteran', 7, null, 0, 4, 24, 0),
  ('champion', 9, null, 0, 5, 31, 0),
  ('awakened', 10, null, 0, 6, 34, 12)
on conflict (stage) do update
  set min_level = excluded.min_level,
      min_stat = excluded.min_stat,
      stat_count = excluded.stat_count,
      sort_order = excluded.sort_order,
      min_total_stat = excluded.min_total_stat,
      min_events = excluded.min_events;

insert into public.event_types (code, name, primary_stat, secondary_stat, secondary_share) values
  ('sports', 'Sports', 'str', 'dex', 40),
  ('activity', 'Activity', 'dex', 'str', 40),
  ('board_game', 'Board game', 'cha', 'int', 40),
  ('bible_study', 'Bible study', 'int', 'cha', 40),
  ('volunteer', 'Volunteer', 'cha', 'int', 40),
  ('social', 'Social', 'cha', 'int', 40),
  ('challenge', 'Challenge', 'int', 'dex', 40);

insert into public.titles (code, name, kind, bonus_points, stat_mode, stat_code, is_cosmetic) values
  ('volunteer', 'Volunteer', 'common', 2, 'none', 'cha', false),
  ('judge', 'Judge', 'common', 3, 'none', 'int', false),
  ('organizer', 'Organizer', 'common', 3, 'none', 'int', false),
  ('mvp', 'MVP', 'common', 2, 'none', 'cha', false),
  ('first_step', 'First Step', 'auto', 0, 'none', null, true),
  ('apprentice', 'Apprentice', 'auto', 0, 'none', null, true);

with s as (
  select current_season_id as id from public.community_settings where id = true
),
et as (select id from public.event_types where code = 'social')
insert into public.events (season_id, event_type_id, title, description, location, starts_at, ends_at)
select s.id, et.id, 'Opening Social', 'Meet the community, make a name tag, and start your season.', 'Community hall',
       now() + interval '1 day', now() + interval '1 day 3 hours'
from s, et
where s.id is not null
  and not exists (
    select 1 from public.events e where e.season_id = s.id and e.title = 'Opening Social'
  );

with s as (
  select current_season_id as id from public.community_settings where id = true
),
et as (select id from public.event_types where code = 'volunteer')
insert into public.events (season_id, event_type_id, title, description, location, starts_at, ends_at)
select s.id, et.id, 'Service Saturday', 'A morning of practical help for the neighborhood.', 'Meet at the front gate',
       now() + interval '3 days', now() + interval '3 days 3 hours'
from s, et
where s.id is not null
  and not exists (
    select 1 from public.events e where e.season_id = s.id and e.title = 'Service Saturday'
  );

with s as (
  select current_season_id as id from public.community_settings where id = true
),
et as (select id from public.event_types where code = 'board_game')
insert into public.events (season_id, event_type_id, title, description, location, starts_at, ends_at)
select s.id, et.id, 'Board Game Night', 'Cooperative games, snacks, and a table for newcomers.', 'Room 2',
       now() + interval '5 days', now() + interval '5 days 3 hours'
from s, et
where s.id is not null
  and not exists (
    select 1 from public.events e where e.season_id = s.id and e.title = 'Board Game Night'
  );
