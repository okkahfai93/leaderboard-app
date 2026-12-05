-- Admin-only user directory and 360 detail.
--
-- Email, auth provider, feedback and audit data are not a Data API surface.
-- Both functions run as the definer, check the admin role, and return only
-- through an authenticated RPC.

create index if not exists point_awards_character_created_idx
  on public.point_awards (character_id, created_at desc);

create index if not exists event_participants_profile_created_idx
  on public.event_participants (profile_id, created_at desc);

create index if not exists audit_logs_actor_created_idx
  on public.audit_logs (actor_id, created_at desc);

-- Directory -----------------------------------------------------------------

create or replace function public.admin_user_directory(
  p_search text default null,
  p_role public.app_role default null,
  p_identity text default 'all',
  p_sort text default 'name',
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  display_name text,
  role public.app_role,
  adventure_mode boolean,
  joined_as_guest boolean,
  profile_created_at timestamptz,
  account_created_at timestamptz,
  email text,
  email_confirmed_at timestamptz,
  is_anonymous boolean,
  providers text[],
  last_sign_in_at timestamptz,
  current_season_id uuid,
  current_season_label text,
  positive_points integer,
  level integer,
  stage text,
  season_rank integer,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_search text := nullif(btrim(p_search), '');
  v_identity text := coalesce(nullif(btrim(p_identity), ''), 'all');
  v_sort text := coalesce(nullif(btrim(p_sort), ''), 'name');
  v_limit integer := greatest(1, least(coalesce(p_limit, 25), 100));
  v_offset integer := greatest(0, coalesce(p_offset, 0));
begin
  if not private.is_admin() then
    raise exception 'Admin access required';
  end if;

  if v_identity not in ('all', 'guest', 'permanent') then
    raise exception 'Invalid identity filter';
  end if;
  if v_sort not in ('name', 'joined', 'points', 'last_seen') then
    raise exception 'Invalid sort';
  end if;

  return query
  with current_season as (
    select s.id, s.label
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
  ranked as (
    select
      c.profile_id,
      c.positive_points,
      c.level,
      c.stage,
      (row_number() over (
        order by c.positive_points desc, c.created_at asc, c.id asc
      ))::integer as season_rank
    from public.characters c
    where c.season_id = (select cs.id from current_season cs)
  ),
  user_providers as (
    select
      i.user_id,
      array_agg(distinct i.provider order by i.provider) as providers
    from auth.identities i
    group by i.user_id
  ),
  filtered as (
    select
      p.id,
      p.display_name,
      p.role,
      p.adventure_mode,
      p.joined_as_guest,
      p.created_at as profile_created_at,
      u.created_at as account_created_at,
      u.email::text as email,
      u.email_confirmed_at,
      coalesce(u.is_anonymous, false) as is_anonymous,
      coalesce(up.providers, array[]::text[]) as providers,
      u.last_sign_in_at,
      cs.id as current_season_id,
      cs.label as current_season_label,
      r.positive_points,
      r.level,
      r.stage,
      r.season_rank
    from public.profiles p
    left join auth.users u on u.id = p.id
    left join user_providers up on up.user_id = p.id
    left join current_season cs on true
    left join ranked r on r.profile_id = p.id
    where (p_role is null or p.role = p_role)
      and (
        v_identity = 'all'
        or (v_identity = 'guest' and coalesce(u.is_anonymous, false))
        or (v_identity = 'permanent' and not coalesce(u.is_anonymous, false))
      )
      and (
        v_search is null
        or p.display_name ilike '%' || v_search || '%'
        or coalesce(u.email::text, '') ilike '%' || v_search || '%'
      )
  ),
  counted as (
    select f.*, count(*) over() as total_count
    from filtered f
  )
  select
    counted.id,
    counted.display_name,
    counted.role,
    counted.adventure_mode,
    counted.joined_as_guest,
    counted.profile_created_at,
    counted.account_created_at,
    counted.email,
    counted.email_confirmed_at,
    counted.is_anonymous,
    counted.providers,
    counted.last_sign_in_at,
    counted.current_season_id,
    counted.current_season_label,
    counted.positive_points,
    counted.level,
    counted.stage,
    counted.season_rank,
    counted.total_count
  from counted
  order by
    case when v_sort = 'name' then lower(counted.display_name) end asc nulls last,
    case when v_sort = 'joined' then counted.profile_created_at end desc nulls last,
    case when v_sort = 'points' then counted.positive_points end desc nulls last,
    case when v_sort = 'last_seen' then counted.last_sign_in_at end desc nulls last,
    counted.id
  limit v_limit
  offset v_offset;
end;
$$;

revoke all on function public.admin_user_directory(
  text, public.app_role, text, text, integer, integer
) from public, anon;
grant execute on function public.admin_user_directory(
  text, public.app_role, text, text, integer, integer
) to authenticated;

-- 360 detail ----------------------------------------------------------------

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
            'created_at', f.created_at
          ) as row_data,
          f.created_at
        from public.app_feedback f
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
