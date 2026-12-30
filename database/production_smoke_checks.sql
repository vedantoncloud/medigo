-- Run as the database owner in Supabase SQL Editor after applying production migrations.
-- This verifies schema-level safeguards; owner/non-owner row tests still require two real test accounts.

do $$
begin
  if exists (
    select 1 from pg_tables t
    join pg_class c on c.relname=t.tablename
    join pg_namespace n on n.oid=c.relnamespace and n.nspname=t.schemaname
    where t.schemaname='public' and not c.relrowsecurity
  ) then raise exception 'RLS is disabled on a public table'; end if;

  if has_table_privilege('anon','public.carts','SELECT')
     or has_table_privilege('anon','public.cart_items','SELECT')
     or has_table_privilege('anon','public.orders','SELECT')
     or has_table_privilege('anon','public.pharmacy_private','SELECT')
     or has_table_privilege('anon','public.prescriptions','SELECT')
  then raise exception 'Anonymous access remains on a protected table'; end if;

  if not has_table_privilege('anon','public.medicines','SELECT')
  then raise exception 'Public active catalogue read is not granted'; end if;

  if has_column_privilege('authenticated','public.profiles','role','UPDATE')
  then raise exception 'Authenticated users can update their own role'; end if;

  if has_function_privilege('anon','public.create_order(uuid,uuid,jsonb,uuid)','EXECUTE')
     or has_function_privilege('anon','public.review_prescription(uuid,text,text)','EXECUTE')
     or has_function_privilege('anon','public.update_order_status(uuid,text,text)','EXECUTE')
     or has_function_privilege('anon','public.handle_new_user()','EXECUTE')
  then raise exception 'Anonymous execution is granted to a protected function'; end if;

  if has_schema_privilege('anon','private','USAGE')
  then raise exception 'Private schema is visible to anon'; end if;

  if exists (select 1 from storage.buckets where id='prescriptions' and public=true)
  then raise exception 'Prescription bucket must remain private'; end if;
end $$;

-- Authenticated non-owner smoke check: should return zero rows without policy recursion.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select
  (select count(*) from public.profiles) as visible_profiles,
  (select count(*) from public.carts) as visible_carts,
  (select count(*) from public.orders) as visible_orders,
  (select count(*) from public.prescriptions) as visible_prescriptions;
rollback;
