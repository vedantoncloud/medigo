-- Public medicine pack imagery with admin-only writes.
-- The bucket is public because these are product assets, never prescriptions or patient files.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('medicine-pack-images','medicine-pack-images',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public=true,
  file_size_limit=8388608,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists medicine_pack_images_admin_insert on storage.objects;
create policy medicine_pack_images_admin_insert on storage.objects
for insert to authenticated
with check (
  bucket_id='medicine-pack-images'
  and (select private.current_user_role())='admin'
);

drop policy if exists medicine_pack_images_admin_update on storage.objects;
create policy medicine_pack_images_admin_update on storage.objects
for update to authenticated
using (
  bucket_id='medicine-pack-images'
  and (select private.current_user_role())='admin'
)
with check (
  bucket_id='medicine-pack-images'
  and (select private.current_user_role())='admin'
);

drop policy if exists medicine_pack_images_admin_delete on storage.objects;
create policy medicine_pack_images_admin_delete on storage.objects
for delete to authenticated
using (
  bucket_id='medicine-pack-images'
  and (select private.current_user_role())='admin'
);

comment on table storage.buckets is 'MediGo medicine-pack-images is a public read bucket for product imagery; writes are admin-only.';
