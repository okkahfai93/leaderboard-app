-- `organizer_email` was the single-email predecessor to the admin role. The
-- authoritative setting is `community_settings.admin_emails`, which 01500
-- already backfilled from `organizer_email` when needed. Keep one last safety
-- backfill, then remove the legacy column so there is no organizer-named admin
-- setting left in the schema.

update public.community_settings cs
  set admin_emails = array[cs.organizer_email]
  where cs.id = true
    and coalesce(cardinality(cs.admin_emails), 0) = 0
    and cs.organizer_email is not null
    and btrim(cs.organizer_email) <> '';

alter table public.community_settings
  drop column if exists organizer_email;
