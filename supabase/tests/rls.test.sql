-- Static privilege and RLS posture tests. Run with `supabase test db` locally.
begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(43);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.point_awards'::regclass),
  'RLS is enabled on point_awards'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.characters'::regclass),
  'RLS is enabled on characters'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'RLS is enabled on profiles'
);
select ok(
  not has_table_privilege('authenticated', 'public.point_awards', 'INSERT'),
  'authenticated cannot insert ledger rows'
);
select ok(
  not has_table_privilege('authenticated', 'public.characters', 'UPDATE'),
  'authenticated cannot update cached characters'
);
select ok(
  not has_table_privilege('authenticated', 'public.profile_titles', 'INSERT'),
  'authenticated cannot insert title assignments'
);
select ok(
  not has_table_privilege('authenticated', 'public.audit_logs', 'INSERT'),
  'authenticated cannot write audit logs'
);
select ok(
  has_table_privilege('authenticated', 'public.profiles', 'SELECT'),
  'authenticated can read profiles for the leaderboard'
);
select ok(
  has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE'),
  'members can update their display name'
);
select ok(
  not has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE'),
  'members cannot update their role'
);
select ok(
  has_column_privilege('anon', 'public.community_settings', 'slug', 'SELECT'),
  'anon can read the join settings'
);
select ok(
  not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'community_settings'
      and column_name = 'organizer_email'
  ),
  'legacy organizer_email column is removed'
);
select ok(
  not has_column_privilege('anon', 'public.community_settings', 'admin_emails', 'SELECT'),
  'anon cannot read the admin email list'
);
select ok(
  not has_column_privilege('authenticated', 'public.community_settings', 'admin_emails', 'SELECT'),
  'authenticated cannot read the admin email list'
);
select ok(
  not has_column_privilege('authenticated', 'public.community_settings', 'admin_emails', 'UPDATE'),
  'authenticated cannot update the admin email list'
);
select ok(
  has_column_privilege('authenticated', 'public.community_settings', 'name', 'UPDATE'),
  'staff can update community identity columns'
);
select ok(
  not has_table_privilege('authenticated', 'public.community_settings', 'INSERT'),
  'authenticated cannot insert community settings'
);
select ok(
  has_column_privilege('authenticated', 'public.seasons', 'name', 'UPDATE'),
  'admins can update season name'
);
select ok(
  not has_column_privilege('authenticated', 'public.seasons', 'status', 'UPDATE'),
  'authenticated cannot update season status'
);
select ok(
  not has_table_privilege('authenticated', 'public.seasons', 'INSERT'),
  'authenticated cannot create seasons directly'
);
select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'point_awards'
      and policyname = 'members read their own awards or organizers read all'
  ),
  'point_awards has an ownership policy'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.app_feedback'::regclass),
  'RLS is enabled on app_feedback'
);
select ok(
  not has_table_privilege('anon', 'public.app_feedback', 'SELECT'),
  'anon cannot read app feedback directly'
);
select ok(
  not has_table_privilege('authenticated', 'public.app_feedback', 'SELECT'),
  'authenticated cannot read app feedback directly'
);
select ok(
  not has_table_privilege('authenticated', 'public.app_feedback', 'INSERT'),
  'authenticated cannot insert app feedback directly'
);
select ok(
  not has_function_privilege('anon', 'public.submit_app_feedback(text,text,text,text[])', 'EXECUTE'),
  'anon cannot execute submit_app_feedback'
);
select ok(
  has_function_privilege('authenticated', 'public.submit_app_feedback(text,text,text,text[])', 'EXECUTE'),
  'authenticated can execute submit_app_feedback'
);
select ok(
  not has_function_privilege('anon', 'public.admin_app_feedback(text,integer,integer)', 'EXECUTE'),
  'anon cannot execute admin_app_feedback'
);
select ok(
  has_function_privilege('authenticated', 'public.admin_app_feedback(text,integer,integer)', 'EXECUTE'),
  'authenticated can execute admin_app_feedback'
);
select ok(
  has_function_privilege('authenticated', 'public.admin_resolve_feedback(uuid,text)', 'EXECUTE'),
  'authenticated can execute admin_resolve_feedback'
);
select ok(
  has_function_privilege('authenticated', 'public.admin_reopen_feedback(uuid)', 'EXECUTE'),
  'authenticated can execute admin_reopen_feedback'
);
select ok(
  has_function_privilege('authenticated', 'public.admin_update_member_profile(uuid,text)', 'EXECUTE'),
  'authenticated can execute admin_update_member_profile'
);
select ok(
  not has_function_privilege('authenticated', 'public.admin_finalize_member_email(uuid,uuid,text,text)', 'EXECUTE'),
  'authenticated cannot execute admin_finalize_member_email'
);
select ok(
  not has_function_privilege('anon', 'public.undo_event_join(uuid,uuid)', 'EXECUTE'),
  'anon cannot execute undo_event_join'
);
select ok(
  has_function_privilege('authenticated', 'public.undo_event_join(uuid,uuid)', 'EXECUTE'),
  'authenticated can execute undo_event_join'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.notifications'::regclass),
  'RLS is enabled on notifications'
);
select ok(
  not has_table_privilege('authenticated', 'public.notifications', 'INSERT'),
  'authenticated cannot insert notifications'
);
select ok(
  not has_table_privilege('authenticated', 'public.notifications', 'UPDATE'),
  'authenticated cannot update notifications'
);
select ok(
  has_table_privilege('authenticated', 'public.notifications', 'SELECT'),
  'authenticated can read their notifications'
);
select ok(
  not has_function_privilege('anon', 'public.sync_notifications(text)', 'EXECUTE'),
  'anon cannot execute sync_notifications'
);
select ok(
  has_function_privilege('authenticated', 'public.sync_notifications(text)', 'EXECUTE'),
  'authenticated can execute sync_notifications'
);
select ok(
  not has_function_privilege('anon', 'public.notifications_feed(integer,integer,boolean)', 'EXECUTE'),
  'anon cannot execute notifications_feed'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.notifications_feed(integer,integer,boolean)',
    'EXECUTE'
  ),
  'authenticated can execute notifications_feed'
);

select * from finish();
rollback;
