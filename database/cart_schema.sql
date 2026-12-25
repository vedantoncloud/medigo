-- Cart and Checkout Schema Enhancements

-- Cart table
create table carts (
  id uuid default uuid_generate_v4() primary key,
  customer_id uuid references profiles(id) on delete cascade unique,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

create table cart_items (
  id uuid default uuid_generate_v4() primary key,
  cart_id uuid references carts(id) on delete cascade,
  medicine_id uuid references medicines(id) on delete cascade,
  quantity integer not null default 1,
  unique (cart_id, medicine_id)
);

-- Prescription table
create table prescriptions (
  id uuid default uuid_generate_v4() primary key,
  order_id uuid references orders(id) on delete cascade,
  file_url text not null,
  status text check (status in ('pending', 'verified', 'rejected')) default 'pending',
  rejection_reason text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Policies
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table prescriptions enable row level security;

create policy "Customers can manage own cart" on carts for all using (auth.uid() = customer_id);
create policy "Customers can manage own cart items" on cart_items for all using (exists (select 1 from carts where id = cart_id and customer_id = auth.uid()));
create policy "Customers can upload prescriptions" on prescriptions for insert with check (exists (select 1 from orders where id = order_id and customer_id = auth.uid()));
create policy "Pharmacies can view assigned prescriptions" on prescriptions for select using (exists (select 1 from orders where id = order_id and pharmacy_id = auth.uid()));
