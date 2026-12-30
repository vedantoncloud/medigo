-- MediGo database hardening: keep privileged functions out of the exposed API schema.
-- Public RPC wrappers are SECURITY INVOKER and call tightly-scoped private SECURITY DEFINER functions.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Move the role lookup helper out of the exposed public schema. Existing RLS policy
-- dependencies follow the function OID when its schema changes.
alter function public.current_user_role() set schema private;
revoke all on function private.current_user_role() from public, anon;
grant execute on function private.current_user_role() to authenticated;

-- Trigger-only function: Auth's trigger can still invoke it, but API roles cannot.
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Move privileged operations into the non-exposed schema.
alter function public.create_order(uuid, uuid, jsonb, uuid) set schema private;
alter function public.review_prescription(uuid, text, text) set schema private;
alter function public.update_order_status(uuid, text, text) set schema private;

revoke all on function private.create_order(uuid, uuid, jsonb, uuid) from public, anon, authenticated;
revoke all on function private.review_prescription(uuid, text, text) from public, anon, authenticated;
revoke all on function private.update_order_status(uuid, text, text) from public, anon, authenticated;
grant execute on function private.create_order(uuid, uuid, jsonb, uuid) to authenticated;
grant execute on function private.review_prescription(uuid, text, text) to authenticated;
grant execute on function private.update_order_status(uuid, text, text) to authenticated;

-- Preserve the PostgREST RPC contract without exposing SECURITY DEFINER endpoints.
create or replace function public.current_user_role()
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select private.current_user_role()
$$;

create or replace function public.create_order(
  p_customer_id uuid,
  p_pharmacy_id uuid,
  p_items jsonb,
  p_idempotency_key uuid
) returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_order($1, $2, $3, $4)
$$;

create or replace function public.review_prescription(
  p_prescription_id uuid,
  p_decision text,
  p_rejection_reason text default null
) returns void
language sql
security invoker
set search_path = ''
as $$
  select private.review_prescription($1, $2, $3)
$$;

create or replace function public.update_order_status(
  p_order_id uuid,
  p_next_status text,
  p_comment text default null
) returns void
language sql
security invoker
set search_path = ''
as $$
  select private.update_order_status($1, $2, $3)
$$;

revoke all on function public.current_user_role() from public, anon;
revoke all on function public.create_order(uuid, uuid, jsonb, uuid) from public, anon;
revoke all on function public.review_prescription(uuid, text, text) from public, anon;
revoke all on function public.update_order_status(uuid, text, text) from public, anon;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.create_order(uuid, uuid, jsonb, uuid) to authenticated;
grant execute on function public.review_prescription(uuid, text, text) to authenticated;
grant execute on function public.update_order_status(uuid, text, text) to authenticated;

-- Index foreign-key columns used in joins and delete/update checks.
create index if not exists idx_cart_items_medicine_id on public.cart_items(medicine_id);
create index if not exists idx_order_events_actor_id on public.order_events(actor_id);
create index if not exists idx_order_items_medicine_id on public.order_items(medicine_id);
create index if not exists idx_order_submissions_customer_id on public.order_submissions(customer_id);
create index if not exists idx_pharmacy_private_verified_by on public.pharmacy_private(verified_by);
create index if not exists idx_prescriptions_reviewer_id on public.prescriptions(reviewer_id);

-- Keep auth helper calls stable per statement in RLS expressions where safe.
-- The role helper is now private; existing policy dependencies point to that moved function.
