-- Admin-only member deletion. The Edge Function removes the member's uploaded
-- feedback images first, then calls this service-role-only finalizer. Deleting
-- auth.users cascades the profile and all progression rows atomically with the
-- admin-email cleanup and audit entry. Community content authored by the member
-- is kept; the existing ON DELETE SET NULL constraints anonymise it.

create or replace function public.admin_delete_member(
  p_profile_id uuid,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_actor_role public.app_role;
  v_target public.profiles;
  v_email text;
  v_counts jsonb;
begin
  select role into v_actor_role
    from public.profiles
    where id = p_actor_id;
  if v_actor_role is distinct from 'admin'::public.app_role then
    raise exception 'Admin access required';
  end if;

  if p_profile_id = p_actor_id then
    raise exception 'Cannot delete your own account';
  end if;

  select * into v_target
    from public.profiles
    where id = p_profile_id
    for update;
  if not found then
    raise exception 'Member not found';
  end if;
  if v_target.role = 'admin'::public.app_role then
    raise exception 'Admin accounts cannot be deleted here';
  end if;

  select email into v_email
    from auth.users
    where id = p_profile_id;

  -- A non-admin can still have a stale allow-list entry, for example if the
  -- list changed after their last sign-in. Remove it so the email cannot grant
  -- admin access to a future account.
  if v_email is not null and exists (
    select 1
    from public.community_settings cs,
         unnest(cs.admin_emails) as admin_email(value)
    where cs.id = true
      and lower(btrim(admin_email.value)) = lower(btrim(v_email))
  ) then
    update public.community_settings cs
      set admin_emails = coalesce(
        (
          select array_agg(admin_email.value order by admin_email.ord)
          from unnest(cs.admin_emails) with ordinality as admin_email(value, ord)
          where lower(btrim(admin_email.value)) <> lower(btrim(v_email))
        ),
        '{}'
      )
      where cs.id = true;
  end if;

  select jsonb_build_object(
    'characters', (
      select count(*) from public.characters where profile_id = p_profile_id
    ),
    'point_awards', (
      select count(*)
      from public.point_awards pa
      join public.characters c on c.id = pa.character_id
      where c.profile_id = p_profile_id
    ),
    'event_participants', (
      select count(*) from public.event_participants where profile_id = p_profile_id
    ),
    'profile_titles', (
      select count(*) from public.profile_titles where profile_id = p_profile_id
    ),
    'app_feedback', (
      select count(*) from public.app_feedback where profile_id = p_profile_id
    ),
    'progression_celebrations', (
      select count(*)
      from public.progression_celebrations
      where profile_id = p_profile_id
    )
  ) into v_counts;

  perform private.audit(
    p_actor_id,
    'admin_delete_member',
    'profile',
    p_profile_id,
    jsonb_build_object(
      'profile_id', p_profile_id,
      'role', v_target.role,
      'deleted', v_counts
    )
  );

  delete from auth.users where id = p_profile_id;

  return jsonb_build_object(
    'profile_id', p_profile_id,
    'role', v_target.role,
    'deleted', v_counts
  );
end;
$$;

revoke all on function public.admin_delete_member(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.admin_delete_member(uuid, uuid)
  to service_role;
