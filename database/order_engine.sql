-- Order Events / History
create table order_events (
  id uuid default uuid_generate_v4() primary key,
  order_id uuid references orders(id) on delete cascade,
  status text not null,
  actor_id uuid references profiles(id),
  comment text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

alter table order_events enable row level security;
create policy "Users can view order events for their orders" on order_events for select using (exists (select 1 from orders where id = order_id and (customer_id = auth.uid() or pharmacy_id = auth.uid())));

-- Create order transaction function
create or replace function create_order(
  p_customer_id uuid,
  p_pharmacy_id uuid,
  p_total_amount decimal,
  p_items jsonb
) returns uuid as $$
declare
  v_order_id uuid;
  item jsonb;
begin
  -- 1. Create order
  insert into orders (customer_id, pharmacy_id, total_amount, status)
  values (p_customer_id, p_pharmacy_id, p_total_amount, 'requested')
  returning id into v_order_id;

  -- 2. Create items
  for item in select * from jsonb_array_elements(p_items)
  loop
    insert into order_items (order_id, medicine_id, quantity, price)
    values (v_order_id, (item->>'medicine_id')::uuid, (item->>'quantity')::int, (item->>'price')::decimal);

    -- 3. Atomically decrement stock
    update pharmacy_inventory
    set stock_quantity = stock_quantity - (item->>'quantity')::int
    where pharmacy_id = p_pharmacy_id
    and medicine_id = (item->>'medicine_id')::uuid
    and stock_quantity >= (item->>'quantity')::int;

    if not found then
      raise exception 'Insufficient stock for medicine %', (item->>'medicine_id');
    end if;
  end loop;

  -- 4. Initial event
  insert into order_events (order_id, status, actor_id, comment)
  values (v_order_id, 'requested', p_customer_id, 'Order placed by customer');

  return v_order_id;
end;
$$ language plpgsql security definer;
