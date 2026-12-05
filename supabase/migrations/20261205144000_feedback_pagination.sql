-- Paginate the admin feedback inbox and support the archive view's
-- resolution ordering. The function now accepts an offset and a clamped
-- limit, and reports the full filtered count alongside each row.

create index if not exists app_feedback_resolved_at_idx
  on public.app_feedback (resolved_at desc)
  where resolved_at is not null;

-- The return type changed (total_count), so the function must be recreated.
drop function if exists public.admin_app_feedback(text);

create or replace function public.admin_app_feedback(
  p_view text default 'open',
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  profile_id uuid,
  message text,
  page_path text,
  contact_email text,
  image_paths text[],
  created_at timestamptz,
  resolved_at timestamptz,
  resolved_by uuid,
  resolver_name text,
  resolution_note text,
  submitter_name text,
  submitter_email text,
  total_count integer
)
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_view text := coalesce(nullif(btrim(p_view), ''), 'open');
  v_limit integer := greatest(1, least(coalesce(p_limit, 25), 100));
  v_offset integer := greatest(0, coalesce(p_offset, 0));
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;
  if v_view not in ('open', 'archive') then
    raise exception 'Invalid feedback view';
  end if;

  return query
    select
      f.id,
      f.profile_id,
      f.message,
      f.page_path,
      f.contact_email,
      f.image_paths,
      f.created_at,
      f.resolved_at,
      f.resolved_by,
      resolver.display_name as resolver_name,
      f.resolution_note,
      p.display_name as submitter_name,
      u.email::text as submitter_email,
      (count(*) over())::integer as total_count
    from public.app_feedback f
    join public.profiles p on p.id = f.profile_id
    left join auth.users u on u.id = f.profile_id
    left join public.profiles resolver on resolver.id = f.resolved_by
    where (v_view = 'open' and f.resolved_at is null)
       or (v_view = 'archive' and f.resolved_at is not null)
    order by
      case when v_view = 'open' then f.created_at end desc,
      case when v_view = 'archive' then f.resolved_at end desc,
      f.created_at desc
    limit v_limit
    offset v_offset;
end;
$$;

revoke all on function public.admin_app_feedback(text, integer, integer) from public, anon;
grant execute on function public.admin_app_feedback(text, integer, integer) to authenticated;
