-- Permanent identities (confirmed email or a linked OAuth provider such as
-- Google) make an account an organizer. This applies to existing members, not
-- just guests who joined by name. Anonymous guests stay members until they
-- confirm an email or link an OAuth identity. The server-owned admin list still
-- wins over the default organizer role.
--
-- Temporary policy: this automatic promotion is expected to be replaced by
-- manual promotion or an application/approval flow in a future release.

create or replace function private.promote_member_with_permanent_identity(p_user_id uuid)
returns public.app_role
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_role public.app_role;
  v_email text;
begin
  select role into v_role from public.profiles where id = p_user_id;
  if v_role is distinct from 'member'::public.app_role
    or not private.has_permanent_identity(p_user_id)
  then
    return v_role;
  end if;

  select email into v_email from auth.users where id = p_user_id;

  update public.profiles
    set role = private.role_for_email(v_email, false)
    where id = p_user_id
    returning role into v_role;

  return v_role;
end;
$$;

revoke all on function private.promote_member_with_permanent_identity(uuid)
  from public, anon, authenticated;

-- Promote existing members who already have a permanent identity.
select private.promote_member_with_permanent_identity(p.id)
from public.profiles p
where p.role = 'member';

create or replace function public.ensure_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_profile public.profiles;
  v_default boolean := false;
  v_email text;
  v_display_name text;
  v_is_anonymous boolean := false;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select coalesce(is_anonymous, false), email
    into v_is_anonymous, v_email
    from auth.users
    where id = auth.uid();

  v_is_anonymous := coalesce(v_is_anonymous, false);
  v_email := coalesce(nullif(v_email, ''), auth.jwt() ->> 'email', '');

  select * into v_profile from public.profiles where id = auth.uid();
  if found then
    -- Temporary automatic promotion. Replace with manual promotion or an
    -- application/approval flow when that ships.
    if v_profile.role = 'member' then
      v_profile.role := private.promote_member_with_permanent_identity(auth.uid());
      if v_profile.role <> 'member' then
        select * into v_profile from public.profiles where id = auth.uid();
      end if;
    end if;
    return v_profile;
  end if;

  select adventure_mode_default
    into v_default
    from public.community_settings
    limit 1;

  v_display_name := coalesce(
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'display_name'), ''),
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'full_name'), ''),
    nullif(trim(auth.jwt() -> 'user_metadata' ->> 'name'), ''),
    split_part(coalesce(nullif(v_email, ''), 'member'), '@', 1)
  );

  insert into public.profiles (id, display_name, role, adventure_mode, joined_as_guest)
  values (
    auth.uid(),
    left(v_display_name, 60),
    private.role_for_email(v_email, v_is_anonymous),
    coalesce(v_default, false),
    v_is_anonymous
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke all on function public.ensure_profile() from public, anon;
grant execute on function public.ensure_profile() to authenticated;
