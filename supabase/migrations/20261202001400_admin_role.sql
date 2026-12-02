-- The admin role sits above organizer. The value is added in its own migration
-- so later migrations can reference it in the same deployment.
alter type public.app_role add value if not exists 'admin';
