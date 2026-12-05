-- Private feedback image bucket. Uploads are scoped to the caller's uid folder;
-- admins can read signed URLs for every object. No update/upsert policy.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'feedback-images',
  'feedback-images',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "feedback images upload by owner" on storage.objects;
create policy "feedback images upload by owner"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'feedback-images'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "feedback images read by owner or admin" on storage.objects;
create policy "feedback images read by owner or admin"
on storage.objects for select
to authenticated
using (
  bucket_id = 'feedback-images'
  and (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    or private.is_admin()
  )
);

drop policy if exists "feedback images delete by owner or admin" on storage.objects;
create policy "feedback images delete by owner or admin"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'feedback-images'
  and (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    or private.is_admin()
  )
);
