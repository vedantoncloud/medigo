-- Pharmacy-specific price integrity and inventory reservation release.
-- All changes are additive; no existing customer/order rows are deleted.

alter table public.pharmacy_inventory
  add column if not exists price numeric(10,2),
  add column if not exists mrp numeric(10,2),
  add column if not exists price_verified_at timestamptz,
  add column if not exists price_verified_by uuid references auth.users(id) on delete set null,
  add column if not exists price_source_url text;

alter table public.orders
  add column if not exists inventory_released_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='pharmacy_inventory_price_nonnegative') then
    alter table public.pharmacy_inventory add constraint pharmacy_inventory_price_nonnegative check (price is null or price >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname='pharmacy_inventory_mrp_nonnegative') then
    alter table public.pharmacy_inventory add constraint pharmacy_inventory_mrp_nonnegative check (mrp is null or mrp >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname='pharmacy_inventory_price_not_above_mrp') then
    alter table public.pharmacy_inventory add constraint pharmacy_inventory_price_not_above_mrp check (mrp is null or price is null or price <= mrp);
  end if;
  if not exists (select 1 from pg_constraint where conname='pharmacy_inventory_price_source_http') then
    alter table public.pharmacy_inventory add constraint pharmacy_inventory_price_source_http check (price_source_url is null or price_source_url ~* '^https?://');
  end if;
end $$;

create index if not exists idx_inventory_price_verified
  on public.pharmacy_inventory(pharmacy_id, price_verified_at desc)
  where price is not null;

create or replace function private.set_inventory_price_audit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $trigger$
begin
  if tg_op = 'INSERT' then
    if new.price is null then
      new.price_verified_at := null;
      new.price_verified_by := null;
    else
      new.price_verified_at := now();
      new.price_verified_by := auth.uid();
    end if;
  elsif new.price is distinct from old.price
     or new.mrp is distinct from old.mrp
     or new.price_source_url is distinct from old.price_source_url
     or new.price_verified_at is distinct from old.price_verified_at then
    if new.price is null then
      new.price_verified_at := null;
      new.price_verified_by := null;
    else
      new.price_verified_at := now();
      new.price_verified_by := auth.uid();
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$trigger$;

revoke all on function private.set_inventory_price_audit() from public, anon, authenticated;
drop trigger if exists pharmacy_inventory_price_audit on public.pharmacy_inventory;
create trigger pharmacy_inventory_price_audit
before insert or update of price, mrp, price_source_url, price_verified_at
on public.pharmacy_inventory
for each row execute function private.set_inventory_price_audit();

create or replace function private.create_order(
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
  v_price_verified_at timestamptz;
  v_price_source_url text;
  v_price_verified_by uuid;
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

    select pi.price, pi.price_verified_at, pi.price_source_url, pi.price_verified_by, m.requires_prescription
      into v_price, v_price_verified_at, v_price_source_url, v_price_verified_by, v_requires_rx
      from public.pharmacy_inventory pi
      join public.medicines m on m.id = pi.medicine_id
      where pi.pharmacy_id = p_pharmacy_id
        and pi.medicine_id = v_item.medicine_id
        and pi.is_available = true
        and pi.stock_quantity >= v_item.quantity
        and m.is_active = true
      for update of pi;
    if not found then raise exception 'Insufficient or unavailable pharmacy stock'; end if;
    if v_price is null or v_price <= 0 then
      raise exception 'This pharmacy has not set a valid item price';
    end if;
    if v_price_verified_at is null or v_price_verified_by is null or v_price_verified_at < now() - interval '7 days' then
      raise exception 'This pharmacy price needs re-verification';
    end if;
    if v_price_source_url is null or v_price_source_url !~* '^https?://' then
      raise exception 'A verifiable price source is required';
    end if;

    update public.pharmacy_inventory
      set stock_quantity = stock_quantity - v_item.quantity, updated_at = now()
      where pharmacy_id = p_pharmacy_id and medicine_id = v_item.medicine_id;
    if not found then raise exception 'Unable to reserve pharmacy stock'; end if;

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
      (select pi.price from public.pharmacy_inventory pi
       where pi.pharmacy_id=p_pharmacy_id and pi.medicine_id=(e->>'medicine_id')::uuid)
    from jsonb_array_elements(p_items) e;

  insert into public.order_submissions (idempotency_key, customer_id, order_id, request_hash)
    values (p_idempotency_key, p_customer_id, v_order_id, v_hash);

  insert into public.order_events (order_id, status, actor_id, comment)
    values (v_order_id,
      case when v_any_rx then 'prescription_required' else 'requested' end,
      p_customer_id, 'Order submitted; pharmacy inventory reserved');

  return v_order_id;
end;
$$;

create or replace function private.review_prescription(
  p_prescription_id uuid,
  p_decision text,
  p_rejection_reason text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_pharmacy_id uuid;
  v_released_at timestamptz;
begin
  if auth.uid() is null or p_decision is null or p_decision not in ('verified','rejected') then
    raise exception 'Invalid prescription review request';
  end if;

  select p.order_id, o.pharmacy_id, o.inventory_released_at
    into v_order_id, v_pharmacy_id, v_released_at
    from public.prescriptions p
    join public.orders o on o.id = p.order_id
    where p.id = p_prescription_id
    for update of p, o;

  if not found then raise exception 'Prescription not found'; end if;
  if v_pharmacy_id is distinct from auth.uid() and coalesce(private.current_user_role(),'') <> 'admin' then
    raise exception 'Not authorized to review this prescription';
  end if;
  if v_pharmacy_id = auth.uid() and not exists (
    select 1 from public.pharmacies where id=v_pharmacy_id and is_verified=true
  ) then raise exception 'Pharmacy verification is required'; end if;
  if (select status from public.orders where id = v_order_id) <> 'prescription_required' then
    raise exception 'Order is not awaiting prescription review'; end if;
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
    if v_released_at is null then
      update public.pharmacy_inventory pi
        set stock_quantity = pi.stock_quantity + oi.quantity, updated_at = now()
        from public.order_items oi
        where oi.order_id = v_order_id
          and oi.medicine_id is not null
          and pi.pharmacy_id = v_pharmacy_id
          and pi.medicine_id = oi.medicine_id;
    end if;
    update public.orders
      set status = 'rejected', inventory_released_at = coalesce(inventory_released_at,now()), updated_at = now()
      where id = v_order_id and status = 'prescription_required';
    insert into public.order_events(order_id,status,actor_id,comment)
      values(v_order_id,'rejected',auth.uid(),'Prescription rejected; reserved stock released');
  end if;
end;
$$;

create or replace function private.update_order_status(
  p_order_id uuid,
  p_next_status text,
  p_comment text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_allowed boolean := false;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;

  if v_order.pharmacy_id is distinct from auth.uid() and coalesce(private.current_user_role(),'') <> 'admin' then
    raise exception 'Not authorized to update this order';
  end if;
  if v_order.pharmacy_id = auth.uid() and not exists (
    select 1 from public.pharmacies where id=v_order.pharmacy_id and is_verified=true
  ) then raise exception 'Pharmacy verification is required'; end if;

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

  if p_next_status in ('rejected','cancelled') and v_order.inventory_released_at is null then
    update public.pharmacy_inventory pi
      set stock_quantity = pi.stock_quantity + oi.quantity, updated_at = now()
      from public.order_items oi
      where oi.order_id = p_order_id
        and oi.medicine_id is not null
        and pi.pharmacy_id = v_order.pharmacy_id
        and pi.medicine_id = oi.medicine_id;
    update public.orders
      set status = p_next_status, inventory_released_at = now(), updated_at = now()
      where id = p_order_id;
  else
    update public.orders set status = p_next_status, updated_at = now()
      where id = p_order_id;
  end if;

  insert into public.order_events(order_id,status,actor_id,comment)
    values(p_order_id,p_next_status,auth.uid(),nullif(trim(coalesce(p_comment,'')),'')); 
end;
$$;
