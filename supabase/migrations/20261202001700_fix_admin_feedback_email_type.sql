-- auth.users.email is character varying(255), but admin_app_feedback()
-- declares submitter_email as text. Cast it so the function result type
-- matches its RETURNS TABLE definition (Postgres error 42804).

create or replace function public.admin_app_feedback()
returns table (
  id uuid,
  message text,
  page_path text,
  created_at timestamptz,
  submitter_name text,
  submitter_email text
)
language plpgsql
stable
security definer
set search_path = public, private
as $$
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;

  return query
    select
      f.id,
      f.message,
      f.page_path,
      f.created_at,
      p.display_name as submitter_name,
      u.email::text as submitter_email
    from public.app_feedback f
    join public.profiles p on p.id = f.profile_id
    left join auth.users u on u.id = f.profile_id
    order by f.created_at desc
    limit 200;
end;
$$;

revoke all on function public.admin_app_feedback() from public, anon;
grant execute on function public.admin_app_feedback() to authenticated;
