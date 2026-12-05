-- Public feedback fields, private image paths, and admin resolution metadata.
-- Feedback stays reachable only through the SECURITY DEFINER functions below;
-- the table itself has no Data API grants.

alter table public.app_feedback
  add column contact_email text,
  add column image_paths text[] not null default '{}',
  add column resolved_at timestamptz,
  add column resolved_by uuid references public.profiles (id) on delete set null,
  add column resolution_note text;

alter table public.app_feedback
  add constraint app_feedback_contact_email_length
    check (contact_email is null or char_length(contact_email) <= 254),
  add constraint app_feedback_image_paths_limit
    check (cardinality(image_paths) <= 3),
  add constraint app_feedback_resolution_note_length
    check (resolution_note is null or char_length(resolution_note) <= 1000);

create index app_feedback_open_created_at_idx
  on public.app_feedback (created_at desc)
  where resolved_at is null;

create index app_feedback_resolved_at_idx
  on public.app_feedback (resolved_at desc)
  where resolved_at is not null;

-- Replace the two-argument submission function. The old signature is dropped
-- first so a stale overload cannot accept unvalidated image paths.
drop function if exists public.submit_app_feedback(text, text);

create or replace function public.submit_app_feedback(
  p_message text,
  p_page_path text default null,
  p_contact_email text default null,
  p_image_paths text[] default '{}'::text[]
)
returns public.app_feedback
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_message text := btrim(coalesce(p_message, ''));
  v_page_path text := nullif(btrim(coalesce(p_page_path, '')), '');
  v_contact_email text := nullif(lower(btrim(coalesce(p_contact_email, ''))), '');
  v_image_paths text[] := coalesce(p_image_paths, '{}'::text[]);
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
  if v_contact_email is not null then
    if char_length(v_contact_email) > 254 then
      raise exception 'Contact email must be 254 characters or fewer';
    end if;
    if v_contact_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
      raise exception 'Contact email is invalid';
    end if;
  end if;
  if coalesce(cardinality(v_image_paths), 0) > 3 then
    raise exception 'At most 3 feedback images are allowed';
  end if;
  if exists (
    select 1
    from unnest(v_image_paths) as path
    where path is null or btrim(path) = ''
  ) then
    raise exception 'Feedback image paths cannot be empty';
  end if;
  if exists (
    select 1
    from unnest(v_image_paths) as path
    where char_length(path) > 300
  ) then
    raise exception 'Feedback image paths must be 300 characters or fewer';
  end if;
  if exists (
    select 1
    from unnest(v_image_paths) as path
    where path not like auth.uid()::text || '/%'
  ) then
    raise exception 'Feedback image paths must belong to the caller';
  end if;

  perform public.ensure_profile();

  insert into public.app_feedback (
    profile_id, message, page_path, contact_email, image_paths
  )
  values (auth.uid(), v_message, v_page_path, v_contact_email, v_image_paths)
  returning * into v_feedback;

  return v_feedback;
end;
$$;

revoke all on function public.submit_app_feedback(text, text, text, text[]) from public, anon;
grant execute on function public.submit_app_feedback(text, text, text, text[]) to authenticated;

-- Replace the zero-argument inbox function so it can filter archived entries
-- and expose resolution metadata. Drop first because the return type changed.
drop function if exists public.admin_app_feedback();

create or replace function public.admin_app_feedback(p_view text default 'open')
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
  submitter_email text
)
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_view text := coalesce(nullif(btrim(p_view), ''), 'open');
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
      u.email::text as submitter_email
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
    limit 200;
end;
$$;

revoke all on function public.admin_app_feedback(text) from public, anon;
grant execute on function public.admin_app_feedback(text) to authenticated;

-- Add resolution and image fields to the admin 360 feedback section.
create or replace function public.admin_user_detail(p_profile_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_result jsonb;
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;

  select jsonb_build_object(
    'profile', to_jsonb(p),
    'identity', jsonb_build_object(
      'email', u.email::text,
      'email_confirmed_at', u.email_confirmed_at,
      'is_anonymous', coalesce(u.is_anonymous, false),
      'providers', coalesce((
        select jsonb_agg(distinct i.provider order by i.provider)
        from auth.identities i
        where i.user_id = p.id
      ), '[]'::jsonb),
      'last_sign_in_at', u.last_sign_in_at,
      'account_created_at', u.created_at
    ),
    'current_season', coalesce(
      (
        select jsonb_build_object(
          'season', to_jsonb(s),
          'character', (
            select to_jsonb(c)
            from public.characters c
            where c.profile_id = p.id
              and c.season_id = s.id
            limit 1
          ),
          'rank', (
            select r.season_rank
            from (
              select
                c2.profile_id,
                (row_number() over (
                  order by c2.positive_points desc, c2.created_at asc, c2.id asc
                ))::integer as season_rank
              from public.characters c2
              where c2.season_id = s.id
            ) r
            where r.profile_id = p.id
            limit 1
          ),
          'attended_events', (
            select count(*)::integer
            from public.point_awards a
            join public.characters c3 on c3.id = a.character_id
            where c3.profile_id = p.id
              and c3.season_id = s.id
              and a.source = 'attendance'
              and a.revoked_at is null
          )
        )
        from public.seasons s
        where s.id = (
          select coalesce(
            (
              select cs.current_season_id
              from public.community_settings cs
              where cs.id = true
            ),
            (
              select s2.id
              from public.seasons s2
              where s2.status = 'active'
              order by s2.starts_at desc
              limit 1
            )
          )
        )
        limit 1
      ),
      jsonb_build_object(
        'season', null,
        'character', null,
        'rank', null,
        'attended_events', 0
      )
    ),
    'season_history', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'season_id', s.id,
          'season_label', s.label,
          'season_name', s.name,
          'season_status', s.status,
          'starts_at', s.starts_at,
          'ends_at', s.ends_at,
          'character_id', c.id,
          'status', c.status,
          'positive_points', c.positive_points,
          'points_final', c.points_final,
          'level', c.level,
          'stage', c.stage,
          'rank_final', c.rank_final,
          'total_stat_points', c.total_stat_points,
          'stat_totals', c.stat_totals,
          'retired_at', c.retired_at,
          'snapshot', c.snapshot
        )
        order by s.starts_at desc
      )
      from public.characters c
      join public.seasons s on s.id = c.season_id
      where c.profile_id = p.id
    ), '[]'::jsonb),
    'titles', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'profile_title_id', pt.id,
          'title_id', t.id,
          'code', t.code,
          'name', t.name,
          'kind', t.kind,
          'bonus_points', t.bonus_points,
          'stat_mode', t.stat_mode,
          'stat_code', t.stat_code,
          'event_id', pt.event_id,
          'event_title', e.title,
          'season_id', pt.season_id,
          'season_label', s.label,
          'awarded_at', pt.awarded_at,
          'awarded_by', pt.awarded_by,
          'awarded_by_name', ab.display_name
        )
        order by pt.awarded_at desc
      )
      from public.profile_titles pt
      join public.titles t on t.id = pt.title_id
      join public.seasons s on s.id = pt.season_id
      left join public.events e on e.id = pt.event_id
      left join public.profiles ab on ab.id = pt.awarded_by
      where pt.profile_id = p.id
    ), '[]'::jsonb),
    'event_history', coalesce((
      select jsonb_agg(row_data order by starts_at desc)
      from (
        select
          jsonb_build_object(
            'event_id', e.id,
            'event_title', e.title,
            'season_id', e.season_id,
            'season_label', s.label,
            'starts_at', e.starts_at,
            'ends_at', e.ends_at,
            'status', e.status,
            'rsvp_status', ep.rsvp_status,
            'attendance_status', ep.attendance_status,
            'joined_at', ep.created_at
          ) as row_data,
          e.starts_at
        from public.event_participants ep
        join public.events e on e.id = ep.event_id
        join public.seasons s on s.id = e.season_id
        where ep.profile_id = p.id
        order by e.starts_at desc
        limit 100
      ) recent_events
    ), '[]'::jsonb),
    'awards', coalesce((
      select jsonb_agg(row_data order by created_at desc)
      from (
        select
          jsonb_build_object(
            'award_id', a.id,
            'source', a.source,
            'points', a.points,
            'created_at', a.created_at,
            'revoked_at', a.revoked_at,
            'revoked_reason', a.revoked_reason,
            'event_id', a.event_id,
            'event_title', e.title,
            'title_id', a.title_id,
            'title_name', t.name,
            'character_id', a.character_id,
            'season_id', a.season_id,
            'awarded_by', a.awarded_by,
            'awarded_by_name', ab.display_name
          ) as row_data,
          a.created_at
        from public.point_awards a
        join public.characters c on c.id = a.character_id
        left join public.events e on e.id = a.event_id
        left join public.titles t on t.id = a.title_id
        left join public.profiles ab on ab.id = a.awarded_by
        where c.profile_id = p.id
        order by a.created_at desc
        limit 100
      ) recent_awards
    ), '[]'::jsonb),
    'feedback', coalesce((
      select jsonb_agg(row_data order by created_at desc)
      from (
        select
          jsonb_build_object(
            'id', f.id,
            'message', f.message,
            'page_path', f.page_path,
            'contact_email', f.contact_email,
            'image_paths', f.image_paths,
            'created_at', f.created_at,
            'resolved_at', f.resolved_at,
            'resolved_by', f.resolved_by,
            'resolver_name', resolver.display_name,
            'resolution_note', f.resolution_note
          ) as row_data,
          f.created_at
        from public.app_feedback f
        left join public.profiles resolver on resolver.id = f.resolved_by
        where f.profile_id = p.id
        order by f.created_at desc
        limit 50
      ) recent_feedback
    ), '[]'::jsonb),
    'recent_audit', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', l.id,
          'action', l.action,
          'entity_type', l.entity_type,
          'entity_id', l.entity_id,
          'metadata', l.metadata,
          'created_at', l.created_at,
          'actor_id', l.actor_id,
          'actor_name', actor.display_name
        )
        order by l.created_at desc
      )
      from (
        select *
        from public.audit_logs l
        where l.actor_id = p.id
          or (l.entity_type = 'profile' and l.entity_id = p.id)
          or l.metadata ->> 'profile_id' = p.id::text
        order by l.created_at desc
        limit 25
      ) l
      left join public.profiles actor on actor.id = l.actor_id
    ), '[]'::jsonb)
  ) into v_result
  from public.profiles p
  left join auth.users u on u.id = p.id
  where p.id = p_profile_id;

  return v_result;
end;
$$;

revoke all on function public.admin_user_detail(uuid) from public, anon;
grant execute on function public.admin_user_detail(uuid) to authenticated;
