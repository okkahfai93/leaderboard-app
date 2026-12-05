-- Track which awarded titles have already been celebrated so members see a
-- congratulations card once, across sessions and devices.

alter table public.profile_titles
  add column if not exists celebrated_at timestamptz;

comment on column public.profile_titles.celebrated_at is
  'When the member was shown the title celebration; null means pending.';

-- Existing titles predate celebrations; do not replay them for everyone.
update public.profile_titles
   set celebrated_at = awarded_at
 where celebrated_at is null;

create index if not exists profile_titles_pending_celebration_idx
  on public.profile_titles (profile_id, awarded_at)
  where celebrated_at is null;

create or replace function public.acknowledge_profile_titles(
  p_profile_title_ids uuid[]
)
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_updated integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_profile_title_ids is null or cardinality(p_profile_title_ids) = 0 then
    return 0;
  end if;

  update public.profile_titles
     set celebrated_at = now()
   where id = any(p_profile_title_ids)
     and profile_id = auth.uid()
     and celebrated_at is null;

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

revoke all on function public.acknowledge_profile_titles(uuid[]) from public, anon;
grant execute on function public.acknowledge_profile_titles(uuid[]) to authenticated;
