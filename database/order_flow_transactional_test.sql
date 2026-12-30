-- Transactional end-to-end database test. Run as database owner.
-- All synthetic auth users, pharmacy records, orders and stock changes are rolled back.

begin;

do $test$
declare
  v_customer uuid := '00000000-0000-4000-8000-000000000101';
  v_pharmacy uuid := '00000000-0000-4000-8000-000000000102';
  v_otc_medicine uuid := '00000000-0000-4000-8000-000000000201';
  v_rx_medicine uuid := '00000000-0000-4000-8000-000000000202';
  v_otc_order uuid;
  v_otc_retry uuid;
  v_rx_order uuid;
  v_prescription uuid;
  v_stock integer;
  v_price_verifier uuid;
begin
  insert into auth.users(id,email,encrypted_password,email_confirmed_at)
  values
    (v_customer,'medigo-smoke-customer@example.invalid','test-only',now()),
    (v_pharmacy,'medigo-smoke-pharmacy@example.invalid','test-only',now());

  update public.profiles set role='pharmacy' where id=v_pharmacy;

  insert into public.pharmacies(id,name,address,city,state,is_verified,is_open,is_24_7)
  values(v_pharmacy,'Transactional Test Pharmacy','Test address','Test city','Test state',true,true,false);

  insert into public.medicines(id,name,brand,strength,category,description,requires_prescription,is_active)
  values
    (v_otc_medicine,'Smoke Test OTC','Test brand','500 mg','Everyday care','Synthetic test product only.',false,true),
    (v_rx_medicine,'Smoke Test Rx','Test brand','250 mg','Prescription','Synthetic test product only.',true,true);

  perform set_config('request.jwt.claim.sub',v_pharmacy::text,true);

  insert into public.pharmacy_inventory(
    pharmacy_id,medicine_id,stock_quantity,is_available,price,mrp,price_source_url
  ) values
    (v_pharmacy,v_otc_medicine,10,true,12.50,15.00,'https://example.invalid/otc-price'),
    (v_pharmacy,v_rx_medicine,5,true,25.00,30.00,'https://example.invalid/rx-price');

  select price_verified_by into v_price_verifier
    from public.pharmacy_inventory
    where pharmacy_id=v_pharmacy and medicine_id=v_otc_medicine;
  if v_price_verifier is distinct from v_pharmacy then
    raise exception 'Price audit trigger did not stamp the authenticated pharmacy';
  end if;

  perform set_config('request.jwt.claim.sub',v_customer::text,true);
  v_otc_order := public.create_order(
    v_customer,v_pharmacy,
    jsonb_build_array(jsonb_build_object('medicine_id',v_otc_medicine,'quantity',2)),
    '00000000-0000-4000-8000-000000000301',null
  );
  v_otc_retry := public.create_order(
    v_customer,v_pharmacy,
    jsonb_build_array(jsonb_build_object('medicine_id',v_otc_medicine,'quantity',2)),
    '00000000-0000-4000-8000-000000000301',null
  );
  if v_otc_order is distinct from v_otc_retry then
    raise exception 'Idempotent retry did not return the original order';
  end if;

  select stock_quantity into v_stock from public.pharmacy_inventory
    where pharmacy_id=v_pharmacy and medicine_id=v_otc_medicine;
  if v_stock <> 8 then raise exception 'OTC inventory was not reserved exactly once'; end if;

  perform set_config('request.jwt.claim.sub',v_pharmacy::text,true);
  perform public.update_order_status(v_otc_order,'rejected','Transactional stock-release test');
  select stock_quantity into v_stock from public.pharmacy_inventory
    where pharmacy_id=v_pharmacy and medicine_id=v_otc_medicine;
  if v_stock <> 10 then raise exception 'Rejected order did not release reserved stock'; end if;

  perform set_config('request.jwt.claim.sub',v_customer::text,true);
  insert into storage.objects(bucket_id,name,owner_id,metadata)
    values('prescriptions',v_customer::text||'/smoke-test.pdf',v_customer::text,
      jsonb_build_object('mimetype','application/pdf','size',1234));
  v_rx_order := public.create_order(
    v_customer,v_pharmacy,
    jsonb_build_array(jsonb_build_object('medicine_id',v_rx_medicine,'quantity',1)),
    '00000000-0000-4000-8000-000000000302',
    v_customer::text||'/smoke-test.pdf'
  );
  if (select status from public.orders where id=v_rx_order) <> 'prescription_required' then
    raise exception 'Prescription-only medicine did not require prescription review';
  end if;
  select id into v_prescription from public.prescriptions where order_id=v_rx_order;

  perform set_config('request.jwt.claim.sub',v_pharmacy::text,true);
  perform public.review_prescription(v_prescription,'rejected','Transactional prescription rejection test');
  select stock_quantity into v_stock from public.pharmacy_inventory
    where pharmacy_id=v_pharmacy and medicine_id=v_rx_medicine;
  if v_stock <> 5 then raise exception 'Rejected prescription did not release reserved stock'; end if;
  if (select status from public.orders where id=v_rx_order) <> 'rejected' then
    raise exception 'Rejected prescription did not transition the order to rejected';
  end if;
end;
$test$;

select 'PASS: price audit, pharmacy price checks, idempotent order creation, OTC stock reservation/release and prescription rejection stock release' as order_flow_test_result;

rollback;
