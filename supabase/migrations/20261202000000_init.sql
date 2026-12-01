-- Community Quest MVP: schema, indexes, and bootstrap triggers.
-- All competitive data is derived from the award ledger; clients never write it directly.

create extension if not exists pgcrypto;

create schema if not exists private;

create type public.app_role as enum ('member', 'organizer');
create type public.season_status as enum ('active', 'completed');
create type public.event_status as enum ('published', 'completed');
create type public.rsvp_status as enum ('going', 'not_going');
create type public.attendance_status as enum ('registered', 'attended', 'no_show');
create type public.title_kind as enum ('common', 'event', 'auto');
create type public.title_stat_mode as enum ('role', 'event', 'none');
create type public.character_status as enum ('active', 'retired');
create type public.award_source as enum ('attendance', 'title', 'auto');
create type public.stat_code as enum ('str', 'dex', 'int', 'cha');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role public.app_role not null default 'member',
  adventure_mode boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (char_length(display_name) between 0 and 60)
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.season_status not null default 'active',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seasons_dates_valid check (ends_at > starts_at),
  constraint seasons_label_length check (char_length(label) between 1 and 12),
  constraint seasons_name_length check (char_length(name) between 1 and 80)
);

create unique index seasons_one_active_idx on public.seasons (status) where status = 'active';

create table public.community_settings (
  id boolean primary key default true,
  name text not null,
  slug text not null unique,
  adventure_mode_default boolean not null default true,
  current_season_id uuid references public.seasons (id) on delete set null,
  organizer_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint community_settings_single_row check (id),
  constraint community_settings_name_length check (char_length(name) between 1 and 80),
  constraint community_settings_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create table public.event_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  primary_stat public.stat_code not null,
  secondary_stat public.stat_code,
  secondary_share integer not null default 30,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_types_secondary_differs check (secondary_stat is null or secondary_stat <> primary_stat),
  constraint event_types_secondary_share_range check (secondary_share between 0 and 100),
  constraint event_types_code_format check (code ~ '^[a-z0-9_]+$')
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  event_type_id uuid not null references public.event_types (id),
  title text not null,
  description text,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.event_status not null default 'published',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_dates_valid check (ends_at > starts_at),
  constraint events_title_length check (char_length(title) between 1 and 100)
);

create table public.titles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  kind public.title_kind not null,
  bonus_points integer not null default 0,
  stat_mode public.title_stat_mode not null default 'none',
  event_id uuid references public.events (id) on delete cascade,
  is_cosmetic boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint titles_bonus_range check (bonus_points between 0 and 30),
  constraint titles_event_scope check (
    (kind = 'event' and event_id is not null) or (kind <> 'event' and event_id is null)
  ),
  constraint titles_name_length check (char_length(name) between 1 and 60)
);

create table public.event_participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  rsvp_status public.rsvp_status,
  attendance_status public.attendance_status not null default 'registered',
  title_id uuid references public.titles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, profile_id)
);

create table public.profile_titles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title_id uuid not null references public.titles (id),
  season_id uuid not null references public.seasons (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  awarded_at timestamptz not null default now(),
  awarded_by uuid references public.profiles (id) on delete set null
);

create unique index profile_titles_unique_scope_idx
  on public.profile_titles (profile_id, title_id, season_id, coalesce(event_id, '00000000-0000-0000-0000-000000000000'::uuid));

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  season_id uuid not null references public.seasons (id) on delete cascade,
  status public.character_status not null default 'active',
  positive_points integer not null default 0,
  level integer not null default 1,
  stat_totals jsonb not null default '{"str":0,"dex":0,"int":0,"cha":0}'::jsonb,
  total_stat_points numeric(10, 2) not null default 0,
  stage text not null default 'novice',
  avatar_seed text,
  points_final integer,
  rank_final integer,
  snapshot jsonb,
  retired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, season_id),
  constraint characters_positive_points_nonnegative check (positive_points >= 0),
  constraint characters_level_positive check (level >= 1),
  constraint characters_total_stat_points_nonnegative check (total_stat_points >= 0),
  constraint characters_retired_at_set check (status = 'active' or retired_at is not null)
);

create unique index characters_one_active_per_profile_idx
  on public.characters (profile_id) where status = 'active';

create table public.point_awards (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  character_id uuid not null references public.characters (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  title_id uuid references public.titles (id) on delete set null,
  source public.award_source not null,
  points integer not null default 0,
  stat_delta jsonb not null default '{}'::jsonb,
  stat_profile jsonb not null default '{}'::jsonb,
  conversion_rate numeric(4, 2) not null default 0.25,
  dedupe_key text not null unique,
  awarded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references public.profiles (id) on delete set null,
  revoked_reason text,
  constraint point_awards_points_nonnegative check (points >= 0),
  constraint point_awards_conversion_positive check (conversion_rate > 0 and conversion_rate <= 1)
);

create table public.level_thresholds (
  level integer primary key,
  min_points integer not null,
  constraint level_thresholds_min_points_nonnegative check (min_points >= 0)
);

create table public.stage_thresholds (
  stage text primary key,
  min_level integer not null default 1,
  min_stat numeric(10, 2),
  stat_count integer not null default 0,
  sort_order integer not null default 0,
  constraint stage_thresholds_level_positive check (min_level >= 1),
  constraint stage_thresholds_stat_count_nonnegative check (stat_count >= 0)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index point_awards_season_character_active_idx
  on public.point_awards (season_id, character_id) where revoked_at is null;
create index characters_season_points_idx
  on public.characters (season_id, positive_points desc);
create index event_participants_event_attendance_idx
  on public.event_participants (event_id, attendance_status);
create index events_season_starts_idx
  on public.events (season_id, starts_at);
create index point_awards_event_idx on public.point_awards (event_id, character_id);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger seasons_touch_updated_at before update on public.seasons
  for each row execute function private.touch_updated_at();
create trigger community_settings_touch_updated_at before update on public.community_settings
  for each row execute function private.touch_updated_at();
create trigger event_types_touch_updated_at before update on public.event_types
  for each row execute function private.touch_updated_at();
create trigger events_touch_updated_at before update on public.events
  for each row execute function private.touch_updated_at();
create trigger titles_touch_updated_at before update on public.titles
  for each row execute function private.touch_updated_at();
create trigger event_participants_touch_updated_at before update on public.event_participants
  for each row execute function private.touch_updated_at();
create trigger characters_touch_updated_at before update on public.characters
  for each row execute function private.touch_updated_at();

-- Bootstrap a profile for every auth user. The configured organizer_email is
-- promoted on first sign-in; email ownership is proven by the magic link.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_default boolean := true;
  v_organizer_email text;
  v_display_name text;
begin
  select adventure_mode_default, organizer_email
    into v_default, v_organizer_email
    from public.community_settings
    limit 1;

  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'member'), '@', 1)
  );

  insert into public.profiles (id, display_name, role, adventure_mode)
  values (
    new.id,
    left(v_display_name, 60),
    case
      when v_organizer_email is not null and lower(new.email) = lower(v_organizer_email)
        then 'organizer'::public.app_role
      else 'member'::public.app_role
    end,
    coalesce(v_default, true)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- RLS helper functions. Security definer avoids recursive evaluation of the
-- profiles policies inside other policies.
create or replace function private.current_role()
returns public.app_role
language sql
stable
security definer
set search_path = public, private
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select coalesce(private.current_role() = 'organizer'::public.app_role, false);
$$;

create or replace function private.is_organizer()
returns boolean
language sql
stable
security definer
set search_path = public, private
as $$
  select private.is_staff();
$$;

grant usage on schema private to authenticated, anon;
grant execute on function private.current_role() to authenticated, anon;
grant execute on function private.is_staff() to authenticated, anon;
grant execute on function private.is_organizer() to authenticated, anon;
