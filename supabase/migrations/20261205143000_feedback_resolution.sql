-- Admin feedback resolution. Resolved entries move to the archive view; reopen
-- clears the fields so the entry returns to the open inbox. Both actions audit.

create or replace function public.admin_resolve_feedback(
  p_feedback_id uuid,
  p_note text default null
)
returns public.app_feedback
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_feedback public.app_feedback;
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;
  if v_note is not null and char_length(v_note) > 1000 then
    raise exception 'Resolution note must be 1000 characters or fewer';
  end if;

  update public.app_feedback
    set resolved_at = now(),
        resolved_by = auth.uid(),
        resolution_note = v_note
    where id = p_feedback_id
    returning * into v_feedback;
  if not found then
    raise exception 'Feedback not found';
  end if;

  perform private.audit(
    auth.uid(),
    'admin_resolve_feedback',
    'app_feedback',
    p_feedback_id,
    jsonb_build_object(
      'feedback_id', p_feedback_id,
      'profile_id', v_feedback.profile_id,
      'note', v_note
    )
  );

  return v_feedback;
end;
$$;

revoke all on function public.admin_resolve_feedback(uuid, text) from public, anon;
grant execute on function public.admin_resolve_feedback(uuid, text) to authenticated;

create or replace function public.admin_reopen_feedback(p_feedback_id uuid)
returns public.app_feedback
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_previous public.app_feedback;
  v_feedback public.app_feedback;
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;

  select * into v_previous
    from public.app_feedback
    where id = p_feedback_id
    for update;
  if not found then
    raise exception 'Feedback not found';
  end if;

  if v_previous.resolved_at is null then
    return v_previous;
  end if;

  update public.app_feedback
    set resolved_at = null,
        resolved_by = null,
        resolution_note = null
    where id = p_feedback_id
    returning * into v_feedback;

  perform private.audit(
    auth.uid(),
    'admin_reopen_feedback',
    'app_feedback',
    p_feedback_id,
    jsonb_build_object(
      'feedback_id', p_feedback_id,
      'profile_id', v_previous.profile_id,
      'previous_resolved_at', v_previous.resolved_at,
      'previous_resolved_by', v_previous.resolved_by,
      'previous_note', v_previous.resolution_note
    )
  );

  return v_feedback;
end;
$$;

revoke all on function public.admin_reopen_feedback(uuid) from public, anon;
grant execute on function public.admin_reopen_feedback(uuid) to authenticated;
