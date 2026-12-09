-- The admin Edge Functions read these tables directly with the service-role
-- client, so service_role needs table privileges in addition to bypassing RLS.
-- Earlier migrations granted reads to authenticated only, which made both admin
-- functions fail with a permission error that was reported as "Member not found".
-- Writes stay behind the service_role-only finalizer RPCs.
grant select on public.profiles to service_role;
grant select on public.community_settings to service_role;
grant select on public.app_feedback to service_role;
