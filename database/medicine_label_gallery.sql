-- MediGo medicine label gallery
-- Additive migration: existing medicines remain readable and existing front images are preserved.
alter table public.medicines
  add column if not exists front_image_url text,
  add column if not exists back_image_url text,
  add column if not exists front_image_source_url text,
  add column if not exists back_image_source_url text,
  add column if not exists composition text,
  add column if not exists excipients text,
  add column if not exists manufacturer text,
  add column if not exists label_source_url text;

-- Backfill the new front-image fields from the existing image fields.
update public.medicines
set front_image_url = coalesce(front_image_url, image_url),
    front_image_source_url = coalesce(front_image_source_url, image_source_url)
where front_image_url is null or front_image_source_url is null;

alter table public.medicines
  add constraint medicines_front_image_url_http_check
    check (front_image_url is null or front_image_url ~* '^https?://'),
  add constraint medicines_back_image_url_http_check
    check (back_image_url is null or back_image_url ~* '^https?://'),
  add constraint medicines_front_image_source_http_check
    check (front_image_source_url is null or front_image_source_url ~* '^https?://'),
  add constraint medicines_back_image_source_http_check
    check (back_image_source_url is null or back_image_source_url ~* '^https?://'),
  add constraint medicines_label_source_http_check
    check (label_source_url is null or label_source_url ~* '^https?://');

comment on column public.medicines.front_image_url is 'Front pack image URL; use only a manufacturer-matched image with permitted reuse.';
comment on column public.medicines.back_image_url is 'Back label image URL; must be readable and match the exact product, strength and pack.';
comment on column public.medicines.composition is 'Verbatim active ingredient composition and quantities from the matching pack or authoritative manufacturer label.';
comment on column public.medicines.excipients is 'Excipients / other ingredients only when stated by the authoritative label.';
comment on column public.medicines.label_source_url is 'Authoritative manufacturer or authorised product-label source used to check pack details.';
