-- Admin member editing. Display names are updated through an admin-checked RPC.
-- Email changes must use the Supabase Admin API because the SPA only has the
-- anon key; the Edge Function calls admin_finalize_member_email after GoTrue
-- attaches the confirmed email identity.

create or replace function public.admin_update_member_profile(
  p_profile_id uuid,
  p_display_name text
)
returns public.profiles
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_name text := btrim(coalesce(p_display_name, ''));
  v_profile public.profiles;
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 60 then
    raise exception 'Display name must be between 1 and 60 characters';
  end if;

  update public.profiles
    set display_name = v_name
    where id = p_profile_id
    returning * into v_profile;
  if not found then
    raise exception 'Profile not found';
  end if;

  perform private.audit(
    auth.uid(),
    'admin_update_member_profile',
    'profile',
    p_profile_id,
    jsonb_build_object('display_name', v_name)
  );

  return v_profile;
end;
$$;

revoke all on function public.admin_update_member_profile(uuid, text) from public, anon;
grant execute on function public.admin_update_member_profile(uuid, text) to authenticated;

-- Service-role-only finalizer. The Edge Function has already verified the
-- admin caller, but this re-checks the actor before changing role state.
create or replace function public.admin_finalize_member_email(
  p_profile_id uuid,
  p_actor_id uuid,
  p_old_email text,
  p_new_email text
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_actor_role public.app_role;
  v_profile public.profiles;
begin
  select role into v_actor_role
    from public.profiles
    where id = p_actor_id;
  if v_actor_role is distinct from 'admin'::public.app_role then
    raise exception 'Admin access required';
  end if;

  select * into v_profile
    from public.profiles
    where id = p_profile_id;
  if not found then
    raise exception 'Profile not found';
  end if;

  if v_profile.role = 'admin'
    and not exists (
      select 1
      from public.community_settings cs,
           unnest(cs.admin_emails) as admin_email(value)
      where cs.id = true
        and lower(admin_email.value) = lower(p_new_email)
    )
    and (select count(*) from public.profiles where role = 'admin') <= 1
  then
    raise exception 'Cannot remove the last admin';
  end if;

  perform private.promote_member_with_permanent_identity(p_profile_id);
  perform private.sync_admin_roles();

  select * into v_profile
    from public.profiles
    where id = p_profile_id;

  perform private.audit(
    p_actor_id,
    'admin_attach_member_email',
    'profile',
    p_profile_id,
    jsonb_build_object(
      'profile_id', p_profile_id,
      'old_email', p_old_email,
      'new_email', p_new_email
    )
  );

  return to_jsonb(v_profile);
end;
$$;

revoke all on function public.admin_finalize_member_email(uuid, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_finalize_member_email(uuid, uuid, text, text)
  to service_role;
