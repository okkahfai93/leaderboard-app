-- Deny by default. Public read surfaces are explicit; scoring tables accept no
-- client writes at all. Organizers manage configuration through RLS, and all
-- progression writes run through the SECURITY DEFINER RPCs.

alter table public.profiles enable row level security;
alter table public.seasons enable row level security;
alter table public.community_settings enable row level security;
alter table public.event_types enable row level security;
alter table public.events enable row level security;
alter table public.titles enable row level security;
alter table public.event_participants enable row level security;
alter table public.profile_titles enable row level security;
alter table public.characters enable row level security;
alter table public.point_awards enable row level security;
alter table public.level_thresholds enable row level security;
alter table public.stage_thresholds enable row level security;
alter table public.audit_logs enable row level security;

alter table public.seasons alter column created_by set default auth.uid();
alter table public.events alter column created_by set default auth.uid();

revoke all on all tables in schema public from anon, authenticated;

grant select (id, name, slug, adventure_mode_default, current_season_id)
  on public.community_settings to anon, authenticated;

grant select on public.profiles to authenticated;
grant select on public.seasons to authenticated;
grant select on public.event_types to authenticated;
grant select on public.events to authenticated;
grant select on public.titles to authenticated;
grant select on public.event_participants to authenticated;
grant select on public.profile_titles to authenticated;
grant select on public.characters to authenticated;
grant select on public.point_awards to authenticated;
grant select on public.level_thresholds to authenticated;
grant select on public.stage_thresholds to authenticated;
grant select on public.audit_logs to authenticated;

grant update (display_name, adventure_mode) on public.profiles to authenticated;

grant insert, update on public.seasons to authenticated;
grant insert, update on public.community_settings to authenticated;
grant insert, update on public.event_types to authenticated;
grant insert, update on public.events to authenticated;

revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.recompute_character(uuid) from public, anon, authenticated;
revoke all on function private.ensure_character_for(uuid, uuid) from public, anon, authenticated;
revoke all on function private.award_auto_titles(public.characters, uuid, uuid) from public, anon, authenticated;
revoke all on function private.audit(uuid, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function private.resolve_stat_profile(public.title_stat_mode, uuid, uuid) from public, anon, authenticated;
revoke all on function private.compute_stat_delta(numeric, jsonb) from public, anon, authenticated;
revoke all on function private.level_for_points(integer) from public, anon, authenticated;
revoke all on function private.stage_for(integer, jsonb) from public, anon, authenticated;

create policy "profiles readable by signed-in members"
  on public.profiles for select
  to authenticated
  using (true);

create policy "members update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "community settings readable"
  on public.community_settings for select
  to anon, authenticated
  using (true);

create policy "organizers update community settings"
  on public.community_settings for update
  to authenticated
  using (private.is_staff())
  with check (private.is_staff());

create policy "seasons readable"
  on public.seasons for select
  to authenticated
  using (true);

create policy "organizers create seasons"
  on public.seasons for insert
  to authenticated
  with check (private.is_staff());

create policy "organizers update seasons"
  on public.seasons for update
  to authenticated
  using (private.is_staff())
  with check (private.is_staff());

create policy "event types readable"
  on public.event_types for select
  to authenticated
  using (true);

create policy "organizers create event types"
  on public.event_types for insert
  to authenticated
  with check (private.is_staff());

create policy "organizers update event types"
  on public.event_types for update
  to authenticated
  using (private.is_staff())
  with check (private.is_staff());

create policy "events readable"
  on public.events for select
  to authenticated
  using (true);

create policy "organizers create events"
  on public.events for insert
  to authenticated
  with check (private.is_staff());

create policy "organizers update events"
  on public.events for update
  to authenticated
  using (private.is_staff())
  with check (private.is_staff());

create policy "titles readable"
  on public.titles for select
  to authenticated
  using (true);

create policy "members read their own rsvp or organizers read all"
  on public.event_participants for select
  to authenticated
  using (profile_id = auth.uid() or private.is_staff());

create policy "profile titles readable"
  on public.profile_titles for select
  to authenticated
  using (true);

create policy "characters readable"
  on public.characters for select
  to authenticated
  using (true);

create policy "members read their own awards or organizers read all"
  on public.point_awards for select
  to authenticated
  using (
    private.is_staff()
    or exists (
      select 1
      from public.characters c
      where c.id = public.point_awards.character_id
        and c.profile_id = auth.uid()
    )
  );

create policy "level thresholds readable"
  on public.level_thresholds for select
  to authenticated
  using (true);

create policy "stage thresholds readable"
  on public.stage_thresholds for select
  to authenticated
  using (true);

create policy "organizers read audit logs"
  on public.audit_logs for select
  to authenticated
  using (private.is_staff());
