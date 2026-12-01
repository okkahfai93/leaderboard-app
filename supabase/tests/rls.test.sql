-- Static privilege and RLS posture tests. Run with `supabase test db` locally.
begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(13);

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
  not has_column_privilege('anon', 'public.community_settings', 'organizer_email', 'SELECT'),
  'anon cannot read the organizer email'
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

select * from finish();
rollback;
