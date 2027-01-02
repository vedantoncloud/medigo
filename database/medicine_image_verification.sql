-- Explicit approval gates for medicine pack photography.
-- URLs and source references may be recorded before review, but are never rendered
-- until an authorized reviewer has verified the exact SKU and reuse permission.
alter table public.medicines
  add column if not exists front_image_verified boolean not null default false,
  add column if not exists back_image_verified boolean not null default false;

comment on column public.medicines.front_image_verified is
  'True only after exact SKU/pack match, image provenance, reuse rights and URL rendering have been reviewed.';
comment on column public.medicines.back_image_verified is
  'True only after the genuine readable back label for the same exact SKU and reuse rights have been reviewed.';

-- Never allow a verified flag without both the image and its source reference.
alter table public.medicines
  drop constraint if exists medicines_front_image_verified_requires_assets,
  add constraint medicines_front_image_verified_requires_assets
    check (not front_image_verified or (front_image_url is not null and front_image_source_url is not null)),
  drop constraint if exists medicines_back_image_verified_requires_assets,
  add constraint medicines_back_image_verified_requires_assets
    check (not back_image_verified or (back_image_url is not null and back_image_source_url is not null));
