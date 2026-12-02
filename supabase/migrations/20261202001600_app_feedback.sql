-- App-wide feedback. Members submit through an RPC; only admins can read the
-- inbox. The table has no Data API grants, so it is reachable only through the
-- SECURITY DEFINER functions below.

create table public.app_feedback (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  message text not null,
  page_path text,
  created_at timestamptz not null default now(),
  constraint app_feedback_message_length check (char_length(btrim(message)) between 1 and 2000),
  constraint app_feedback_page_path_length check (page_path is null or char_length(page_path) <= 300)
);

create index app_feedback_created_at_idx on public.app_feedback (created_at desc);
create index app_feedback_profile_id_idx on public.app_feedback (profile_id);

alter table public.app_feedback enable row level security;

revoke all on table public.app_feedback from public, anon, authenticated;

create or replace function public.submit_app_feedback(p_message text, p_page_path text default null)
returns public.app_feedback
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_message text := btrim(coalesce(p_message, ''));
  v_page_path text := nullif(btrim(coalesce(p_page_path, '')), '');
  v_feedback public.app_feedback;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if v_message = '' then
    raise exception 'Feedback message is required';
  end if;
  if char_length(v_message) > 2000 then
    raise exception 'Feedback message must be 2000 characters or fewer';
  end if;
  if v_page_path is not null and char_length(v_page_path) > 300 then
    raise exception 'Page path must be 300 characters or fewer';
  end if;

  perform public.ensure_profile();

  insert into public.app_feedback (profile_id, message, page_path)
  values (auth.uid(), v_message, v_page_path)
  returning * into v_feedback;

  return v_feedback;
end;
$$;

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
      u.email as submitter_email
    from public.app_feedback f
    join public.profiles p on p.id = f.profile_id
    left join auth.users u on u.id = f.profile_id
    order by f.created_at desc
    limit 200;
end;
$$;

revoke all on function public.submit_app_feedback(text, text) from public, anon;
revoke all on function public.admin_app_feedback() from public, anon;
grant execute on function public.submit_app_feedback(text, text) to authenticated;
grant execute on function public.admin_app_feedback() to authenticated;
