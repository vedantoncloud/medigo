-- Transactional cross-tenant RLS test. Run as database owner.
-- Synthetic Auth users, pharmacy profiles and orders are rolled back.

begin;

insert into auth.users(id,email,encrypted_password,email_confirmed_at)
values
 ('00000000-0000-4000-8000-000000000121','medigo-rls-customer-1@example.invalid','test-only',now()),
 ('00000000-0000-4000-8000-000000000122','medigo-rls-customer-2@example.invalid','test-only',now()),
 ('00000000-0000-4000-8000-000000000123','medigo-rls-pharmacy-1@example.invalid','test-only',now()),
 ('00000000-0000-4000-8000-000000000124','medigo-rls-pharmacy-2@example.invalid','test-only',now());

update public.profiles set role='pharmacy'
where id in ('00000000-0000-4000-8000-000000000123','00000000-0000-4000-8000-000000000124');

insert into public.pharmacies(id,name,address,city,state,is_verified,is_open,is_24_7)
values
 ('00000000-0000-4000-8000-000000000123','RLS Pharmacy One','1 Test Road','City One','State',true,true,false),
 ('00000000-0000-4000-8000-000000000124','RLS Pharmacy Two','2 Test Road','City Two','State',true,true,false);

insert into public.pharmacy_private(pharmacy_id,license_number)
values
 ('00000000-0000-4000-8000-000000000123','RLS-PRIVATE-001'),
 ('00000000-0000-4000-8000-000000000124','RLS-PRIVATE-002');

insert into public.orders(customer_id,pharmacy_id,total_amount,status)
values
 ('00000000-0000-4000-8000-000000000121','00000000-0000-4000-8000-000000000123',25,'requested'),
 ('00000000-0000-4000-8000-000000000122','00000000-0000-4000-8000-000000000124',30,'requested'),
 ('00000000-0000-4000-8000-000000000121','00000000-0000-4000-8000-000000000124',40,'requested');

set local role authenticated;

do $test$
declare
  v_count integer;
begin
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000121',true);
  select count(*) into v_count from public.orders;
  if v_count <> 2 then raise exception 'Customer one should see exactly their two orders, saw %',v_count; end if;
  select count(*) into v_count from public.profiles;
  if v_count <> 1 then raise exception 'Customer one should see only their own profile, saw %',v_count; end if;
  select count(*) into v_count from public.pharmacy_private;
  if v_count <> 0 then raise exception 'Customer must not see private pharmacy licence data'; end if;

  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000122',true);
  select count(*) into v_count from public.orders;
  if v_count <> 1 then raise exception 'Customer two should see exactly their own order, saw %',v_count; end if;

  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000123',true);
  select count(*) into v_count from public.orders;
  if v_count <> 1 then raise exception 'Pharmacy one should see only its own order, saw %',v_count; end if;
  select count(*) into v_count from public.pharmacy_private;
  if v_count <> 1 then raise exception 'Pharmacy one should see only its own private licence record, saw %',v_count; end if;

  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000124',true);
  select count(*) into v_count from public.orders;
  if v_count <> 2 then raise exception 'Pharmacy two should see only its two assigned orders, saw %',v_count; end if;
  select count(*) into v_count from public.pharmacy_private;
  if v_count <> 1 then raise exception 'Pharmacy two should see only its own private licence record, saw %',v_count; end if;
end;
$test$;

reset role;
select 'PASS: customer, pharmacy and private licence records are isolated across four synthetic accounts' as rls_isolation_test_result;

rollback;
