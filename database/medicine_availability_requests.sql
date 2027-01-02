-- Customer availability-interest requests. This records demand only; it does not send notifications or confirm stock.
create table if not exists public.availability_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  status text not null default 'open'
    check (status in ('open','fulfilled','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists availability_requests_one_open_per_customer_medicine
  on public.availability_requests(customer_id, medicine_id)
  where status = 'open';
create index if not exists availability_requests_admin_queue_idx
  on public.availability_requests(status, created_at desc);

alter table public.availability_requests enable row level security;
drop policy if exists availability_requests_customer_read_own on public.availability_requests;
create policy availability_requests_customer_read_own
  on public.availability_requests for select to authenticated
  using (customer_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin');
drop policy if exists availability_requests_customer_insert_own on public.availability_requests;
create policy availability_requests_customer_insert_own
  on public.availability_requests for insert to authenticated
  with check (
    customer_id = (select auth.uid()) and status = 'open'
    and exists (select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'customer')
    and exists (select 1 from public.medicines m
      where m.id = medicine_id and m.is_active = true)
  );
drop policy if exists availability_requests_customer_cancel_own on public.availability_requests;
create policy availability_requests_customer_cancel_own
  on public.availability_requests for delete to authenticated
  using (customer_id = (select auth.uid()) and status = 'open');
drop policy if exists availability_requests_admin_update on public.availability_requests;
create policy availability_requests_admin_update
  on public.availability_requests for update to authenticated
  using ((select private.current_user_role()) = 'admin')
  with check ((select private.current_user_role()) = 'admin');

grant select, insert, update, delete on public.availability_requests to authenticated;
revoke all on public.availability_requests from anon;
comment on table public.availability_requests is
  'Customer interest in an exact catalogue medicine becoming available. Does not imply live stock, notification delivery or order acceptance.';
