-- Pilot seed. Change organizer_email before running a real pilot.
-- The organizer is promoted on first magic-link sign-in for this address.

insert into public.community_settings (id, name, slug, adventure_mode_default, organizer_email)
values (true, 'Community Quest', 'community-quest', false, 'organizer@example.com');

insert into public.seasons (label, name, starts_at, ends_at, status)
values ('S1', 'Pilot Season', now() - interval '1 day', now() + interval '6 days', 'active');

update public.community_settings
  set current_season_id = (select id from public.seasons where label = 'S1' limit 1)
  where id = true;

insert into public.level_thresholds (level, min_points) values
  (1, 0), (2, 10), (3, 25), (4, 45), (5, 70), (6, 100), (7, 135), (8, 175);

insert into public.stage_thresholds (stage, min_level, min_stat, stat_count, sort_order) values
  ('novice', 1, null, 0, 1),
  ('apprentice', 3, null, 0, 2);

insert into public.event_types (code, name, primary_stat, secondary_stat, secondary_share) values
  ('sports', 'Sports', 'str', 'dex', 30),
  ('activity', 'Activity', 'dex', 'str', 30),
  ('board_game', 'Board game', 'cha', 'int', 30),
  ('bible_study', 'Bible study', 'int', 'cha', 30),
  ('volunteer', 'Volunteer', 'cha', 'int', 30),
  ('social', 'Social', 'cha', 'int', 30),
  ('challenge', 'Challenge', 'int', 'dex', 30);

insert into public.titles (code, name, kind, bonus_points, stat_mode, is_cosmetic) values
  ('volunteer', 'Volunteer', 'common', 15, 'role', false),
  ('judge', 'Judge', 'common', 25, 'role', false),
  ('organizer', 'Organizer', 'common', 25, 'role', false),
  ('mvp', 'MVP', 'common', 15, 'event', false),
  ('first_step', 'First Step', 'auto', 0, 'none', true),
  ('apprentice', 'Apprentice', 'auto', 0, 'none', true);

with s as (select id from public.seasons where label = 'S1' limit 1),
     et as (select id from public.event_types where code = 'social')
insert into public.events (season_id, event_type_id, title, description, location, starts_at, ends_at)
select s.id, et.id, 'Opening Social', 'Meet the group, make a name tag, and start your season.', 'Community hall',
       now() + interval '1 day', now() + interval '1 day 3 hours'
from s, et;

with s as (select id from public.seasons where label = 'S1' limit 1),
     et as (select id from public.event_types where code = 'volunteer')
insert into public.events (season_id, event_type_id, title, description, location, starts_at, ends_at)
select s.id, et.id, 'Service Saturday', 'A morning of practical help for the neighborhood.', 'Meet at the front gate',
       now() + interval '3 days', now() + interval '3 days 3 hours'
from s, et;

with s as (select id from public.seasons where label = 'S1' limit 1),
     et as (select id from public.event_types where code = 'board_game')
insert into public.events (season_id, event_type_id, title, description, location, starts_at, ends_at)
select s.id, et.id, 'Board Game Night', 'Cooperative games, snacks, and a table for newcomers.', 'Room 2',
       now() + interval '5 days', now() + interval '5 days 3 hours'
from s, et;
