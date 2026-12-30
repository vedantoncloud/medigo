-- Secure pharmacy partner onboarding and independent licence review.
-- Approval is the only path that provisions a pharmacy role and verified pharmacy row.

alter table public.pharmacies add column if not exists phone text;

create table if not exists public.pharmacy_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  business_name text not null check (length(trim(business_name)) between 2 and 160),
  license_number text not null check (length(trim(license_number)) between 3 and 120),
  address text not null check (length(trim(address)) between 5 and 300),
  city text not null check (length(trim(city)) between 2 and 100),
  state text not null check (length(trim(state)) between 2 and 100),
  pincode text check (pincode is null or pincode ~ '^[0-9]{6}$'),
  contact_phone text not null check (contact_phone ~ '^[0-9+() -]{8,20}$'),
  license_file_path text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  review_reason text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_pharmacy_applications_one_pending
  on public.pharmacy_applications(applicant_id) where status='pending';
create index if not exists idx_pharmacy_applications_status_created
  on public.pharmacy_applications(status,created_at desc);
create unique index if not exists idx_pharmacy_applications_active_license
  on public.pharmacy_applications(lower(trim(license_number))) where status in ('pending','approved');
create unique index if not exists idx_pharmacy_private_unique_license
  on public.pharmacy_private(lower(trim(license_number)));
create index if not exists idx_pharmacy_applications_reviewed_by
  on public.pharmacy_applications(reviewed_by) where reviewed_by is not null;

alter table public.pharmacy_applications enable row level security;

drop policy if exists pharmacy_applications_read_participants on public.pharmacy_applications;
create policy pharmacy_applications_read_participants on public.pharmacy_applications
for select to authenticated
using (applicant_id=(select auth.uid()) or (select private.current_user_role())='admin');

drop policy if exists pharmacy_applications_customer_submit on public.pharmacy_applications;
create policy pharmacy_applications_customer_submit on public.pharmacy_applications
for insert to authenticated
with check (
  applicant_id=(select auth.uid())
  and (select private.current_user_role())='customer'
  and status='pending'
  and reviewed_by is null
  and reviewed_at is null
  and review_reason is null
  and split_part(license_file_path,'/',1)=(select auth.uid())::text
);

revoke all on table public.pharmacy_applications from anon,authenticated;
grant select,insert on table public.pharmacy_applications to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('pharmacy-licenses','pharmacy-licenses',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public=false,
  file_size_limit=10485760,
  allowed_mime_types=array['application/pdf','image/jpeg','image/png','image/webp'];

drop policy if exists pharmacy_license_upload_own on storage.objects;
create policy pharmacy_license_upload_own on storage.objects
for insert to authenticated
with check (
  bucket_id='pharmacy-licenses'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);

drop policy if exists pharmacy_license_read_own_or_admin on storage.objects;
create policy pharmacy_license_read_own_or_admin on storage.objects
for select to authenticated
using (
  bucket_id='pharmacy-licenses'
  and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or (select private.current_user_role())='admin'
  )
);

drop policy if exists pharmacy_license_delete_own on storage.objects;
create policy pharmacy_license_delete_own on storage.objects
for delete to authenticated
using (
  bucket_id='pharmacy-licenses'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);

create or replace function private.review_pharmacy_application(
  p_application_id uuid,
  p_decision text,
  p_rejection_reason text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_application public.pharmacy_applications%rowtype;
  v_contact_email text;
begin
  if auth.uid() is null or coalesce(private.current_user_role(),'') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'Invalid pharmacy application decision';
  end if;

  select * into v_application
    from public.pharmacy_applications
    where id=p_application_id
    for update;
  if not found then raise exception 'Pharmacy application not found'; end if;
  if v_application.status <> 'pending' then
    raise exception 'This pharmacy application has already been reviewed';
  end if;
  if p_decision='rejected' and coalesce(trim(p_rejection_reason),'')='' then
    raise exception 'A rejection reason is required';
  end if;

  if p_decision='approved' then
    if not exists (select 1 from storage.objects where bucket_id='pharmacy-licenses' and name=v_application.license_file_path) then
      raise exception 'The pharmacy licence document is missing';
    end if;
    select email into v_contact_email
      from public.profiles where id=v_application.applicant_id;

    update public.profiles
      set role='pharmacy',updated_at=now()
      where id=v_application.applicant_id;

    insert into public.pharmacies (
      id,name,address,city,state,pincode,phone,is_verified,is_open,is_24_7
    ) values (
      v_application.applicant_id,v_application.business_name,v_application.address,
      v_application.city,v_application.state,v_application.pincode,v_application.contact_phone,
      true,false,false
    )
    on conflict (id) do update set
      name=excluded.name,address=excluded.address,city=excluded.city,state=excluded.state,
      pincode=excluded.pincode,phone=excluded.phone,is_verified=true,is_open=false,updated_at=now();

    insert into public.pharmacy_private (
      pharmacy_id,license_number,contact_email,verified_at,verified_by
    ) values (
      v_application.applicant_id,v_application.license_number,v_contact_email,now(),auth.uid()
    )
    on conflict (pharmacy_id) do update set
      license_number=excluded.license_number,contact_email=excluded.contact_email,
      verified_at=now(),verified_by=auth.uid();

    update public.pharmacy_applications
      set status='approved',review_reason=null,reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
      where id=p_application_id;
  else
    update public.pharmacy_applications
      set status='rejected',review_reason=trim(p_rejection_reason),
          reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
      where id=p_application_id;
  end if;
end;
$function$;

revoke all on function private.review_pharmacy_application(uuid,text,text) from public,anon,authenticated;
grant execute on function private.review_pharmacy_application(uuid,text,text) to authenticated;

create or replace function public.review_pharmacy_application(
  p_application_id uuid,
  p_decision text,
  p_rejection_reason text default null
) returns void
language sql
security invoker
set search_path = ''
as $$
  select private.review_pharmacy_application($1,$2,$3)
$$;

revoke all on function public.review_pharmacy_application(uuid,text,text) from public,anon;
grant execute on function public.review_pharmacy_application(uuid,text,text) to authenticated;
