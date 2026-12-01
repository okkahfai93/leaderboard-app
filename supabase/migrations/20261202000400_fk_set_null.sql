-- Audit and authorship references must survive account deletion. Progression
-- rows are still removed through character/profile cascades; authorship becomes
-- anonymous instead of blocking a cleanup.

alter table public.seasons drop constraint if exists seasons_created_by_fkey;
alter table public.seasons
  add constraint seasons_created_by_fkey foreign key (created_by)
  references public.profiles (id) on delete set null;

alter table public.events drop constraint if exists events_created_by_fkey;
alter table public.events
  add constraint events_created_by_fkey foreign key (created_by)
  references public.profiles (id) on delete set null;

alter table public.titles drop constraint if exists titles_created_by_fkey;
alter table public.titles
  add constraint titles_created_by_fkey foreign key (created_by)
  references public.profiles (id) on delete set null;

alter table public.profile_titles drop constraint if exists profile_titles_awarded_by_fkey;
alter table public.profile_titles
  add constraint profile_titles_awarded_by_fkey foreign key (awarded_by)
  references public.profiles (id) on delete set null;

alter table public.point_awards drop constraint if exists point_awards_awarded_by_fkey;
alter table public.point_awards
  add constraint point_awards_awarded_by_fkey foreign key (awarded_by)
  references public.profiles (id) on delete set null;

alter table public.point_awards drop constraint if exists point_awards_revoked_by_fkey;
alter table public.point_awards
  add constraint point_awards_revoked_by_fkey foreign key (revoked_by)
  references public.profiles (id) on delete set null;

alter table public.audit_logs drop constraint if exists audit_logs_actor_id_fkey;
alter table public.audit_logs
  add constraint audit_logs_actor_id_fkey foreign key (actor_id)
  references public.profiles (id) on delete set null;
