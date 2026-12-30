-- Require a private uploaded prescription as part of an RX order transaction.
-- This prevents prescription-required orders from being created without a reviewable file.

drop function if exists public.create_order(uuid,uuid,jsonb,uuid);
drop function if exists private.create_order(uuid,uuid,jsonb,uuid);

create function private.create_order(
  p_customer_id uuid,
  p_pharmacy_id uuid,
  p_items jsonb,
  p_idempotency_key uuid,
  p_prescription_file_path text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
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

  v_hash := md5(jsonb_build_object(
    'pharmacy_id',p_pharmacy_id,'items',p_items,'prescription_file_path',p_prescription_file_path
  )::text);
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

  if v_any_rx then
    if coalesce(trim(p_prescription_file_path),'')='' or split_part(p_prescription_file_path,'/',1)<>p_customer_id::text then
      raise exception 'A private prescription upload is required for this order';
    end if;
    if not exists (
      select 1 from storage.objects so
      where so.bucket_id='prescriptions'
        and so.name=p_prescription_file_path
        and so.owner_id=p_customer_id::text
    ) then raise exception 'The uploaded prescription file was not found'; end if;
  elsif p_prescription_file_path is not null then
    raise exception 'A prescription file was supplied for an order that does not require one';
  end if;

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

  if v_any_rx then
    insert into public.prescriptions(order_id,file_path,status)
      values(v_order_id,p_prescription_file_path,'pending');
  end if;

  insert into public.order_submissions (idempotency_key, customer_id, order_id, request_hash)
    values (p_idempotency_key, p_customer_id, v_order_id, v_hash);

  insert into public.order_events (order_id, status, actor_id, comment)
    values (v_order_id,
      case when v_any_rx then 'prescription_required' else 'requested' end,
      p_customer_id,
      case when v_any_rx then 'Order submitted with private prescription; inventory reserved'
           else 'Order submitted; pharmacy inventory reserved' end);

  return v_order_id;
end;
$function$;

revoke all on function private.create_order(uuid,uuid,jsonb,uuid,text) from public,anon,authenticated;
grant execute on function private.create_order(uuid,uuid,jsonb,uuid,text) to authenticated;

create or replace function public.create_order(
  p_customer_id uuid,
  p_pharmacy_id uuid,
  p_items jsonb,
  p_idempotency_key uuid,
  p_prescription_file_path text default null
) returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_order($1,$2,$3,$4,$5)
$$;

revoke all on function public.create_order(uuid,uuid,jsonb,uuid,text) from public,anon;
grant execute on function public.create_order(uuid,uuid,jsonb,uuid,text) to authenticated;
