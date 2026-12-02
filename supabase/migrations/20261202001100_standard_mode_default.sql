-- Make Standard Mode the default for new members and the community default.
-- Existing profiles keep their current adventure_mode value; only defaults and
-- the fallbacks used when creating profiles change. Do not rewrite existing rows.

alter table public.profiles alter column adventure_mode set default false;
alter table public.community_settings alter column adventure_mode_default set default false;

update public.community_settings
  set adventure_mode_default = false
  where id = true;

-- Keep the OAuth display-name fallbacks from 20261202001000_oauth_display_name.sql
-- while switching the fallback display mode to Standard.

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_default boolean := false;
  v_organizer_email text;
  v_display_name text;
begin
  select adventure_mode_default, organizer_email
    into v_default, v_organizer_email
    from public.community_settings
    limit 1;

  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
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
    coalesce(v_default, false)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function public.ensure_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_profile public.profiles;
  v_default boolean := false;
  v_organizer_email text;
  v_email text;
  v_display_name text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if found then
    return v_profile;
  end if;

  select adventure_mode_default, organizer_email
    into v_default, v_organizer_email
    from public.community_settings
    limit 1;

  v_email := coalesce(auth.jwt() ->> 'email', '');
  v_display_name := coalesce(
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'display_name'), ''),
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'full_name'), ''),
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'name'), ''),
    split_part(coalesce(nullif(v_email, ''), 'member'), '@', 1)
  );

  insert into public.profiles (id, display_name, role, adventure_mode)
  values (
    auth.uid(),
    left(v_display_name, 60),
    case
      when v_organizer_email is not null and lower(v_email) = lower(v_organizer_email)
        then 'organizer'::public.app_role
      else 'member'::public.app_role
    end,
    coalesce(v_default, false)
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

create or replace function public.set_adventure_mode(p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
    set adventure_mode = coalesce(p_enabled, false)
    where id = auth.uid();

  return coalesce(p_enabled, false);
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function public.ensure_profile() from public, anon;
grant execute on function public.ensure_profile() to authenticated;
revoke all on function public.set_adventure_mode(boolean) from public, anon;
grant execute on function public.set_adventure_mode(boolean) to authenticated;

-- Attended events are needed on the simplified Standard profile, but point_awards
-- is only readable by staff or the award owner. Expose the aggregate count so a
-- member can see another member's attendance without exposing the award ledger.
create or replace function public.character_attended_events(
  p_character_id uuid,
  p_season_id uuid
)
returns integer
language sql
stable
security definer
set search_path = public, private
as $$
  select count(*)::integer
  from public.point_awards
  where character_id = p_character_id
    and season_id = p_season_id
    and source = 'attendance'
    and revoked_at is null;
$$;

revoke all on function public.character_attended_events(uuid, uuid) from public, anon;
grant execute on function public.character_attended_events(uuid, uuid) to authenticated;
