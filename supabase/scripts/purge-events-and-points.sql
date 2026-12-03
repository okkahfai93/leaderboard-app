-- DESTRUCTIVE MAINTENANCE RUNBOOK — NOT A MIGRATION
--
-- Removes all seasonal competition data while preserving auth users and
-- profiles. Take a restorable backup first and run only against the intended
-- project as the database owner (postgres). Do not run this through anon,
-- authenticated, the Data API, an Edge Function, or a security-definer RPC.
-- Do not move this file into supabase/migrations/; it must never run on deploy,
-- `supabase db push`, or `supabase db reset`.
--
-- Rehearse locally or on staging by replacing the final `commit;` with
-- `rollback;`, then review the results before committing a real run.

begin;

-- Prevent ensure_active_season()/cron rollover from racing the purge.
lock table public.community_settings in share row exclusive mode;

-- Capture pre-purge counts for postflight assertions.
create temporary table _purge_before on commit drop as
select
  (select count(*) from auth.users) as auth_users,
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.community_settings) as community_settings,
  (select count(*) from public.app_feedback) as feedback,
  (select count(*) from public.event_types) as event_types,
  (select count(*) from public.titles
    where kind in ('common', 'auto')) as catalog_titles,
  (select count(*) from public.level_thresholds) as level_thresholds,
  (select count(*) from public.stage_thresholds) as stage_thresholds;

delete from public.profile_titles;
delete from public.point_awards;
delete from public.event_participants;
delete from public.titles where kind = 'event' or event_id is not null;
delete from public.events;
delete from public.event_series;
delete from public.characters;

update public.community_settings
  set current_season_id = null
  where id = true;

delete from public.seasons;

select private.ensure_active_season();

-- Postflight assertions; any failure rolls the whole transaction back.
do $$
declare
  v_before record;
  v_season public.seasons;
begin
  select * into v_before from _purge_before;

  if (select count(*) from auth.users) <> v_before.auth_users then
    raise exception 'auth.users count changed during purge';
  end if;
  if (select count(*) from public.profiles) <> v_before.profiles then
    raise exception 'profiles count changed during purge';
  end if;
  if (select count(*) from public.community_settings) <> v_before.community_settings then
    raise exception 'community_settings count changed during purge';
  end if;
  if (select count(*) from public.app_feedback) <> v_before.feedback then
    raise exception 'app_feedback count changed during purge';
  end if;
  if (select count(*) from public.event_types) <> v_before.event_types then
    raise exception 'event_types count changed during purge';
  end if;
  if (select count(*) from public.titles
        where kind in ('common', 'auto')) <> v_before.catalog_titles then
    raise exception 'common/auto title catalog changed during purge';
  end if;
  if (select count(*) from public.level_thresholds) <> v_before.level_thresholds
     or (select count(*) from public.stage_thresholds) <> v_before.stage_thresholds then
    raise exception 'progression thresholds changed during purge';
  end if;

  if exists (select 1 from public.point_awards)
     or exists (select 1 from public.event_participants)
     or exists (select 1 from public.profile_titles)
     or exists (select 1 from public.events)
     or exists (select 1 from public.event_series)
     or exists (select 1 from public.characters) then
    raise exception 'seasonal data remains after purge';
  end if;
  if exists (select 1 from public.titles where kind = 'event' or event_id is not null) then
    raise exception 'event-scoped titles remain after purge';
  end if;

  if (select count(*) from public.seasons) <> 1 then
    raise exception 'expected exactly one season after purge';
  end if;

  select * into v_season from public.seasons;
  if v_season.status <> 'active' or v_season.label <> 'S1' then
    raise exception 'fresh active S1 season was not created';
  end if;
  if not exists (
    select 1 from public.community_settings
    where id = true and current_season_id = v_season.id
  ) then
    raise exception 'community_settings does not point at the fresh season';
  end if;
end $$;

commit;
