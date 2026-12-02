-- OAuth providers such as Google expose the member's name as `full_name`/`name`
-- in raw_user_meta_data, not `display_name`. Prefer those before falling back to
-- the email local part so OAuth members do not land on the leaderboard as their
-- email handle. The explicit display_name (guest join, magic link) still wins.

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
    coalesce(v_default, true)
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
  v_default boolean := true;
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
    coalesce(v_default, true)
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke all on function public.ensure_profile() from public, anon;
grant execute on function public.ensure_profile() to authenticated;
