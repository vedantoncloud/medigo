-- Pharmacy specific tables
create table pharmacies (
  id uuid references profiles(id) on delete cascade primary key,
  name text not null,
  license_number text not null,
  address text not null,
  is_verified boolean default false,
  is_open boolean default true,
  is_24_7 boolean default false
);

alter table pharmacies enable row level security;

create policy "Pharmacies are viewable by everyone." on pharmacies for select using (true);
create policy "Pharmacies can update their own record." on pharmacies for update using (auth.uid() = id);

-- Add inventory table
create table pharmacy_inventory (
  pharmacy_id uuid references pharmacies(id) on delete cascade,
  medicine_id uuid references medicines(id) on delete cascade,
  stock_quantity integer not null default 0,
  is_available boolean default true,
  primary key (pharmacy_id, medicine_id)
);

alter table pharmacy_inventory enable row level security;

create policy "Pharmacy inventory viewable by everyone" on pharmacy_inventory for select using (true);
create policy "Pharmacy inventory manageable by owner" on pharmacy_inventory for all using (auth.uid() = pharmacy_id);
