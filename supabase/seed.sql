-- Pilot seed. One implicit community and one auto-running 12-week season.
-- `admin_emails` is the authoritative, SQL-managed admin list. Seasons create
-- and roll over automatically, so the seed reuses the season created by
-- `private.ensure_active_season()`.

insert into public.community_settings (
  id, name, slug, adventure_mode_default, admin_emails
) values (
  true, 'Community Quest', 'community-quest', false,
  array['admin@example.com']
)
on conflict (id) do nothing;

update public.community_settings
  set admin_emails = array['admin@example.com']
  where id = true
    and coalesce(cardinality(admin_emails), 0) = 0;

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

insert into public.titles (code, name, kind, bonus_points, stat_mode, stat_code, is_cosmetic) values
  ('helper', 'Helper', 'common', 1, 'all', null, false),
  ('host', 'Host', 'common', 2, 'none', 'cha', false),
  ('first_step', 'First Step', 'auto', 0, 'none', null, true),
  ('apprentice', 'Apprentice', 'auto', 0, 'none', null, true)
on conflict (code) do update
  set name = excluded.name,
      kind = excluded.kind,
      bonus_points = excluded.bonus_points,
      stat_mode = excluded.stat_mode,
      stat_code = excluded.stat_code,
      is_cosmetic = excluded.is_cosmetic,
      archived_at = null;

with s as (
  select current_season_id as id from public.community_settings where id = true
)
insert into public.events (
  season_id, primary_stat, secondary_stat, title, description, location, starts_at, ends_at
)
select s.id, 'cha', 'int', 'Opening Social', 'Meet the community, make a name tag, and start your season.', 'Community hall',
       now() + interval '1 day', now() + interval '1 day 3 hours'
from s
where s.id is not null
  and not exists (
    select 1 from public.events e where e.season_id = s.id and e.title = 'Opening Social'
  );

with s as (
  select current_season_id as id from public.community_settings where id = true
)
insert into public.events (
  season_id, primary_stat, secondary_stat, title, description, location, starts_at, ends_at
)
select s.id, 'cha', 'int', 'Service Saturday', 'A morning of practical help for the neighborhood.', 'Meet at the front gate',
       now() + interval '3 days', now() + interval '3 days 3 hours'
from s
where s.id is not null
  and not exists (
    select 1 from public.events e where e.season_id = s.id and e.title = 'Service Saturday'
  );

with s as (
  select current_season_id as id from public.community_settings where id = true
)
insert into public.events (
  season_id, primary_stat, secondary_stat, title, description, location, starts_at, ends_at
)
select s.id, 'cha', 'int', 'Board Game Night', 'Cooperative games, snacks, and a table for newcomers.', 'Room 2',
       now() + interval '5 days', now() + interval '5 days 3 hours'
from s
where s.id is not null
  and not exists (
    select 1 from public.events e where e.season_id = s.id and e.title = 'Board Game Night'
  );
