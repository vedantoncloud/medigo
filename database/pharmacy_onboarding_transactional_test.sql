-- Transactional pharmacy-onboarding test. Run as database owner.
-- Synthetic Auth users, licence object metadata and pharmacy records are rolled back.

begin;

do $test$
declare
  v_admin uuid := '00000000-0000-4000-8000-000000000111';
  v_applicant uuid := '00000000-0000-4000-8000-000000000112';
  v_application uuid;
  v_path text;
begin
  insert into auth.users(id,email,encrypted_password,email_confirmed_at)
  values
    (v_admin,'medigo-smoke-admin@example.invalid','test-only',now()),
    (v_applicant,'medigo-smoke-applicant@example.invalid','test-only',now());

  update public.profiles set role='admin' where id=v_admin;

  v_path := v_applicant::text||'/smoke-licence.pdf';
  insert into storage.objects(bucket_id,name,owner_id,metadata)
  values('pharmacy-licenses',v_path,v_applicant::text,jsonb_build_object('mimetype','application/pdf','size',1234));

  insert into public.pharmacy_applications(
    applicant_id,business_name,license_number,address,city,state,pincode,
    contact_phone,license_file_path,status
  ) values(
    v_applicant,'Transactional Smoke Pharmacy','SMOKE-LIC-001',
    '1 Test Street','Test City','Test State','123456',
    '+910000000000',v_path,'pending'
  ) returning id into v_application;

  perform set_config('request.jwt.claim.sub',v_admin::text,true);
  perform public.review_pharmacy_application(v_application,'approved',null);

  if (select role from public.profiles where id=v_applicant) <> 'pharmacy' then
    raise exception 'Approved applicant did not receive pharmacy role';
  end if;
  if not exists (select 1 from public.pharmacies where id=v_applicant and is_verified=true and is_open=false) then
    raise exception 'Approved application did not provision a verified, initially closed pharmacy';
  end if;
  if not exists (select 1 from public.pharmacy_private where pharmacy_id=v_applicant and license_number='SMOKE-LIC-001' and verified_by=v_admin) then
    raise exception 'Private pharmacy licence verification record was not created';
  end if;
  if (select status from public.pharmacy_applications where id=v_application) <> 'approved' then
    raise exception 'Application status did not change to approved';
  end if;

  perform set_config('request.jwt.claim.sub',v_applicant::text,true);
  perform public.set_pharmacy_open_status(true);
  if not exists (select 1 from public.pharmacies where id=v_applicant and is_open=true) then
    raise exception 'Verified pharmacy could not enable new orders';
  end if;
  perform public.set_pharmacy_open_status(false);
  if not exists (select 1 from public.pharmacies where id=v_applicant and is_open=false) then
    raise exception 'Verified pharmacy could not pause new orders';
  end if;
end;
$test$;

select 'PASS: admin-only pharmacy licence approval provisions role, verified pharmacy profile and private verification record' as onboarding_test_result;

rollback;
