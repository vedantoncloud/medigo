-- MediGo production foundation. Safe to apply to an empty project; no existing user data is deleted.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','pharmacy','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, coalesce(new.email,''), coalesce(new.raw_user_meta_data->>'full_name',''), 'customer')
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_medigo on auth.users;
create trigger on_auth_user_created_medigo
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid()
$$;

create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text,
  generic_name text,
  strength text,
  dosage_form text,
  pack_size text,
  category text not null default 'Everyday care',
  description text,
  requires_prescription boolean not null default false,
  price numeric(10,2),
  mrp numeric(10,2),
  image_url text,
  product_source_url text,
  price_source_url text,
  image_source_url text,
  price_verified_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint medicines_price_nonnegative check (price is null or price >= 0),
  constraint medicines_mrp_nonnegative check (mrp is null or mrp >= 0)
);

create table if not exists public.pharmacies (
  id uuid primary key references public.profiles(id) on delete cascade,
  name text not null,
  address text not null,
  city text not null,
  state text not null default 'Maharashtra',
  pincode text,
  latitude double precision,
  longitude double precision,
  is_verified boolean not null default false,
  is_open boolean not null default false,
  is_24_7 boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pharmacy_private (
  pharmacy_id uuid primary key references public.pharmacies(id) on delete cascade,
  license_number text not null,
  contact_email text,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.pharmacy_inventory (
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_available boolean not null default true,
  price numeric(10,2) check (price is null or price >= 0),
  mrp numeric(10,2) check (mrp is null or mrp >= 0),
  price_verified_at timestamptz,
  price_verified_by uuid references auth.users(id) on delete set null,
  price_source_url text check (price_source_url is null or price_source_url ~* '^https?://'),
  updated_at timestamptz not null default now(),
  check (mrp is null or price is null or price <= mrp),
  primary key (pharmacy_id, medicine_id)
);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete restrict,
  quantity integer not null default 1 check (quantity between 1 and 50),
  created_at timestamptz not null default now(),
  unique (cart_id, medicine_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  pharmacy_id uuid not null references public.pharmacies(id),
  status text not null default 'requested'
    check (status in ('prescription_required','requested','pharmacy_accepted','prescription_verified','preparing','ready_for_pickup','out_for_delivery','delivered','cancelled','rejected')),
  total_amount numeric(10,2) not null check (total_amount >= 0),
  idempotency_key uuid,
  inventory_released_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  medicine_id uuid references public.medicines(id) on delete set null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  actor_id uuid references public.profiles(id),
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_submissions (
  idempotency_key uuid primary key,
  customer_id uuid not null references public.profiles(id),
  order_id uuid not null unique references public.orders(id),
  request_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  file_path text not null,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  rejection_reason text,
  reviewer_id uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_medicines_active_category on public.medicines(is_active, category);
create index if not exists idx_inventory_medicine_available on public.pharmacy_inventory(medicine_id, is_available);
create index if not exists idx_orders_customer_created on public.orders(customer_id, created_at desc);
create index if not exists idx_orders_pharmacy_status on public.orders(pharmacy_id, status, created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_events_order_created on public.order_events(order_id, created_at);
create index if not exists idx_prescriptions_order on public.prescriptions(order_id);

alter table public.profiles enable row level security;
alter table public.medicines enable row level security;
alter table public.pharmacies enable row level security;
alter table public.pharmacy_private enable row level security;
alter table public.pharmacy_inventory enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.order_submissions enable row level security;
alter table public.prescriptions enable row level security;

drop policy if exists profiles_select_self_or_admin on public.profiles;
create policy profiles_select_self_or_admin on public.profiles
for select to authenticated using (id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists medicines_read_active on public.medicines;
create policy medicines_read_active on public.medicines
for select to anon, authenticated using (is_active = true);

drop policy if exists medicines_admin_manage on public.medicines;
create policy medicines_admin_manage on public.medicines
for all to authenticated using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

drop policy if exists pharmacies_read_verified_or_owner on public.pharmacies;
create policy pharmacies_read_verified_or_owner on public.pharmacies
for select to authenticated using (is_verified = true or id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists pharmacy_private_owner_admin on public.pharmacy_private;
create policy pharmacy_private_owner_admin on public.pharmacy_private
for all to authenticated using (pharmacy_id = auth.uid() or public.current_user_role() = 'admin')
with check (pharmacy_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists inventory_read_available on public.pharmacy_inventory;
create policy inventory_read_available on public.pharmacy_inventory
for select to authenticated using (
  is_available = true and exists (
    select 1 from public.pharmacies p where p.id = pharmacy_id and p.is_verified = true
  )
);

drop policy if exists inventory_owner_admin_manage on public.pharmacy_inventory;
create policy inventory_owner_admin_manage on public.pharmacy_inventory
for all to authenticated using (pharmacy_id = auth.uid() or public.current_user_role() = 'admin')
with check (pharmacy_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists carts_owner_all on public.carts;
create policy carts_owner_all on public.carts
for all to authenticated using (customer_id = auth.uid()) with check (customer_id = auth.uid());

drop policy if exists cart_items_owner_all on public.cart_items;
create policy cart_items_owner_all on public.cart_items
for all to authenticated using (
  exists (select 1 from public.carts c where c.id = cart_id and c.customer_id = auth.uid())
) with check (
  exists (select 1 from public.carts c where c.id = cart_id and c.customer_id = auth.uid())
);

drop policy if exists orders_read_participants on public.orders;
create policy orders_read_participants on public.orders
for select to authenticated using (
  customer_id = auth.uid() or pharmacy_id = auth.uid() or public.current_user_role() = 'admin'
);

drop policy if exists order_items_read_participants on public.order_items;
create policy order_items_read_participants on public.order_items
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and
    (o.customer_id = auth.uid() or o.pharmacy_id = auth.uid() or public.current_user_role() = 'admin'))
);

drop policy if exists order_events_read_participants on public.order_events;
create policy order_events_read_participants on public.order_events
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and
    (o.customer_id = auth.uid() or o.pharmacy_id = auth.uid() or public.current_user_role() = 'admin'))
);

drop policy if exists prescriptions_read_participants on public.prescriptions;
create policy prescriptions_read_participants on public.prescriptions
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and
    (o.customer_id = auth.uid() or o.pharmacy_id = auth.uid() or public.current_user_role() = 'admin'))
);

drop policy if exists prescriptions_customer_upload on public.prescriptions;
create policy prescriptions_customer_upload on public.prescriptions
for insert to authenticated with check (
  status = 'pending' and exists (
    select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()
      and o.status = 'prescription_required'
  )
);

drop policy if exists prescriptions_pharmacy_review on public.prescriptions;
create policy prescriptions_pharmacy_review on public.prescriptions
for update to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and
    (o.pharmacy_id = auth.uid() or public.current_user_role() = 'admin'))
) with check (
  exists (select 1 from public.orders o where o.id = order_id and
    (o.pharmacy_id = auth.uid() or public.current_user_role() = 'admin'))
);

-- order_submissions is intentionally inaccessible to browser roles.
revoke all on public.order_submissions from anon, authenticated;
revoke all on public.orders, public.order_items, public.order_events from anon, authenticated;
revoke all on public.pharmacy_private from anon, authenticated;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, updated_at) on public.profiles to authenticated;
grant select on public.medicines to anon, authenticated;
grant insert, update, delete on public.medicines to authenticated;
grant select on public.pharmacies to authenticated;
grant select, insert, update, delete on public.pharmacy_private to authenticated;
grant select, insert, update, delete on public.pharmacy_inventory to authenticated;
grant select, insert, update, delete on public.carts, public.cart_items to authenticated;
grant select on public.orders, public.order_items, public.order_events, public.prescriptions to authenticated;
grant insert on public.prescriptions to authenticated;
grant update (status, rejection_reason, reviewer_id, reviewed_at) on public.prescriptions to authenticated;
grant usage on schema public to anon, authenticated;

create or replace function public.create_order(
  p_customer_id uuid,
  p_pharmacy_id uuid,
  p_items jsonb,
  p_idempotency_key uuid
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_item record;
  v_price numeric(10,2);
  v_requires_rx boolean;
  v_total numeric(10,2) := 0;
  v_any_rx boolean := false;
  v_hash text;
  v_existing_hash text;
  v_existing_customer uuid;
begin
  if auth.uid() is null or auth.uid() is distinct from p_customer_id then
    raise exception 'Unauthorized';
  end if;
  if p_idempotency_key is null then raise exception 'Idempotency key is required'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then
    raise exception 'Order must contain between 1 and 20 items';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    group by (e->>'medicine_id') having count(*) > 1
  ) then raise exception 'Duplicate medicine lines are not allowed'; end if;

  v_hash := md5(jsonb_build_object('pharmacy_id',p_pharmacy_id,'items',p_items)::text);
  perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key::text, 0));

  select order_id, request_hash, customer_id
    into v_order_id, v_existing_hash, v_existing_customer
    from public.order_submissions where idempotency_key = p_idempotency_key;
  if found then
    if v_existing_customer <> p_customer_id or v_existing_hash <> v_hash then
      raise exception 'Idempotency key was already used with a different request';
    end if;
    return v_order_id;
  end if;

  if not exists (
    select 1 from public.pharmacies p
    where p.id = p_pharmacy_id and p.is_verified = true and p.is_open = true
  ) then raise exception 'Pharmacy is unavailable or not verified'; end if;

  for v_item in
    select (e->>'medicine_id')::uuid as medicine_id, (e->>'quantity')::integer as quantity
    from jsonb_array_elements(p_items) e
    order by (e->>'medicine_id')::uuid
  loop
    if v_item.quantity is null or v_item.quantity < 1 or v_item.quantity > 50 then
      raise exception 'Invalid item quantity';
    end if;

    select m.price, m.requires_prescription
      into v_price, v_requires_rx
      from public.medicines m
      where m.id = v_item.medicine_id and m.is_active = true
      for share;
    if not found then raise exception 'Medicine is unavailable'; end if;
    if v_price is null or v_price <= 0 then raise exception 'Medicine price has not been verified'; end if;

    update public.pharmacy_inventory
      set stock_quantity = stock_quantity - v_item.quantity, updated_at = now()
      where pharmacy_id = p_pharmacy_id and medicine_id = v_item.medicine_id
        and is_available = true and stock_quantity >= v_item.quantity;
    if not found then raise exception 'Insufficient or unavailable stock'; end if;

    v_total := v_total + (v_price * v_item.quantity);
    v_any_rx := v_any_rx or v_requires_rx;
  end loop;

  insert into public.orders (customer_id, pharmacy_id, total_amount, status, idempotency_key)
    values (p_customer_id, p_pharmacy_id, v_total,
      case when v_any_rx then 'prescription_required' else 'requested' end,
      p_idempotency_key)
    returning id into v_order_id;

  insert into public.order_items (order_id, medicine_id, quantity, unit_price)
    select v_order_id, (e->>'medicine_id')::uuid, (e->>'quantity')::integer,
      (select price from public.medicines where id = (e->>'medicine_id')::uuid)
    from jsonb_array_elements(p_items) e;

  insert into public.order_submissions (idempotency_key, customer_id, order_id, request_hash)
    values (p_idempotency_key, p_customer_id, v_order_id, v_hash);

  insert into public.order_events (order_id, status, actor_id, comment)
    values (v_order_id,
      case when v_any_rx then 'prescription_required' else 'requested' end,
      p_customer_id, 'Order submitted');

  return v_order_id;
end;
$$;

revoke all on function public.create_order(uuid, uuid, jsonb, uuid) from public, anon;
grant execute on function public.create_order(uuid, uuid, jsonb, uuid) to authenticated;


create or replace function public.review_prescription(
  p_prescription_id uuid,
  p_decision text,
  p_rejection_reason text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_order_id uuid;
  v_pharmacy_id uuid;
begin
  if auth.uid() is null or p_decision is null or p_decision not in ('verified','rejected') then
    raise exception 'Invalid prescription review request';
  end if;

  select p.order_id, o.pharmacy_id
    into v_order_id, v_pharmacy_id
    from public.prescriptions p
    join public.orders o on o.id = p.order_id
    where p.id = p_prescription_id
    for update of p, o;

  if not found then raise exception 'Prescription not found'; end if;
  if v_pharmacy_id is distinct from auth.uid() and coalesce(public.current_user_role(),'') <> 'admin' then
    raise exception 'Not authorized to review this prescription';
  end if;
  if (select status from public.orders where id = v_order_id) <> 'prescription_required' then
    raise exception 'Order is not awaiting prescription review';
  end if;
  if p_decision = 'rejected' and coalesce(trim(p_rejection_reason),'') = '' then
    raise exception 'A rejection reason is required';
  end if;

  update public.prescriptions
    set status = p_decision,
        rejection_reason = case when p_decision = 'rejected' then trim(p_rejection_reason) else null end,
        reviewer_id = auth.uid(),
        reviewed_at = now()
    where id = p_prescription_id;

  if p_decision = 'verified' then
    update public.orders set status = 'prescription_verified', updated_at = now()
      where id = v_order_id and status = 'prescription_required';
    insert into public.order_events(order_id,status,actor_id,comment)
      values(v_order_id,'prescription_verified',auth.uid(),'Prescription verified by pharmacy');
  else
    update public.orders set status = 'rejected', updated_at = now()
      where id = v_order_id and status = 'prescription_required';
    insert into public.order_events(order_id,status,actor_id,comment)
      values(v_order_id,'rejected',auth.uid(),'Prescription rejected by pharmacy');
  end if;
end;
$fn$;

create or replace function public.update_order_status(
  p_order_id uuid,
  p_next_status text,
  p_comment text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_order public.orders%rowtype;
  v_allowed boolean := false;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;

  if v_order.pharmacy_id is distinct from auth.uid() and coalesce(public.current_user_role(),'') <> 'admin' then
    raise exception 'Not authorized to update this order';
  end if;

  if v_order.status = 'requested' then
    v_allowed := p_next_status in ('pharmacy_accepted','rejected','cancelled');
  elsif v_order.status = 'prescription_verified' then
    v_allowed := p_next_status in ('pharmacy_accepted','cancelled');
  elsif v_order.status = 'pharmacy_accepted' then
    v_allowed := p_next_status in ('preparing','cancelled');
  elsif v_order.status = 'preparing' then
    v_allowed := p_next_status in ('ready_for_pickup','cancelled');
  elsif v_order.status = 'ready_for_pickup' then
    v_allowed := p_next_status in ('out_for_delivery','delivered','cancelled');
  elsif v_order.status = 'out_for_delivery' then
    v_allowed := p_next_status = 'delivered';
  end if;

  if not v_allowed then raise exception 'Invalid order status transition'; end if;

  update public.orders set status = p_next_status, updated_at = now()
    where id = p_order_id;
  insert into public.order_events(order_id,status,actor_id,comment)
    values(p_order_id,p_next_status,auth.uid(),nullif(trim(coalesce(p_comment,'')),''));
end;
$fn$;

revoke all on function public.review_prescription(uuid,text,text) from public, anon;
revoke all on function public.update_order_status(uuid,text,text) from public, anon;
grant execute on function public.review_prescription(uuid,text,text) to authenticated;
grant execute on function public.update_order_status(uuid,text,text) to authenticated;
revoke update on public.prescriptions from authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prescriptions','prescriptions',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists medigo_prescription_upload on storage.objects;
create policy medigo_prescription_upload on storage.objects
for insert to authenticated with check (
  bucket_id = 'prescriptions'
  and array_length(storage.foldername(name),1) >= 1
  and exists (
    select 1 from public.orders o
    where o.id::text = (storage.foldername(name))[1]
      and o.customer_id = auth.uid()
      and o.status = 'prescription_required'
  )
);

drop policy if exists medigo_prescription_read on storage.objects;
create policy medigo_prescription_read on storage.objects
for select to authenticated using (
  bucket_id = 'prescriptions'
  and exists (
    select 1 from public.orders o
    where o.id::text = (storage.foldername(name))[1]
      and (o.customer_id = auth.uid() or o.pharmacy_id = auth.uid() or public.current_user_role() = 'admin')
  )
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='orders') then
      execute 'alter publication supabase_realtime add table public.orders';
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='order_events') then
      execute 'alter publication supabase_realtime add table public.order_events';
    end if;
  end if;
end;
$$;
