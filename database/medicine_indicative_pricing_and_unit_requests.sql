-- MediGo indicative pack pricing and pharmacist-confirmed small-quantity requests.
-- This migration stores reference information only; it does not create live retail prices.

alter table public.medicines
  add column if not exists indicative_price_min numeric(10,2),
  add column if not exists indicative_price_max numeric(10,2),
  add column if not exists indicative_mrp numeric(10,2),
  add column if not exists price_basis_label text,
  add column if not exists indicative_price_source_url text,
  add column if not exists price_checked_at timestamptz,
  add column if not exists unit_request_allowed boolean not null default false,
  add column if not exists unit_label text,
  add column if not exists unit_request_max integer not null default 0,
  add column if not exists unit_request_note text;

alter table public.medicines
  drop constraint if exists medicines_indicative_price_range_valid,
  add constraint medicines_indicative_price_range_valid
    check (
      (indicative_price_min is null and indicative_price_max is null)
      or (indicative_price_min is not null and indicative_price_max is not null
          and indicative_price_min >= 0 and indicative_price_max >= indicative_price_min)
    ),
  drop constraint if exists medicines_indicative_price_source_required,
  add constraint medicines_indicative_price_source_required
    check (
      indicative_price_min is null
      or (indicative_price_source_url is not null and price_checked_at is not null and price_basis_label is not null)
    ),
  drop constraint if exists medicines_unit_request_policy_valid,
  add constraint medicines_unit_request_policy_valid
    check (
      (not unit_request_allowed and unit_request_max = 0)
      or (unit_request_allowed and not requires_prescription
          and unit_label is not null and unit_request_max between 1 and 3)
    );

comment on column public.medicines.indicative_price_min is
  'Lower end of a sourced indicative price range for the exact stated pack; not a live pharmacy quote.';
comment on column public.medicines.indicative_price_max is
  'Upper end of a sourced indicative price range for the exact stated pack; never substitutes for the printed batch MRP.';
comment on column public.medicines.unit_request_allowed is
  'Allows a customer to submit a small-quantity request only; a verified pharmacy must confirm legality, pack integrity and availability before dispensing.';
comment on column public.medicines.unit_request_max is
  'Maximum number of individual units a customer may request; capped at 3 and forbidden for prescription-required products.';
