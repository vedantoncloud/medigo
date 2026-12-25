-- Schema for MediGo Application

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text,
  phone text,
  role text check (role in ('customer', 'pharmacy', 'admin')) default 'customer',
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Medicines table
create table medicines (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  brand text,
  generic_name text,
  strength text,
  dosage_form text,
  description text,
  requires_prescription boolean default false,
  price decimal(10, 2) not null,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Orders table
create table orders (
  id uuid default uuid_generate_v4() primary key,
  customer_id uuid references profiles(id) on delete set null,
  pharmacy_id uuid references profiles(id) on delete set null,
  status text check (status in ('requested', 'pharmacy_accepted', 'prescription_verified', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled')) default 'requested',
  total_amount decimal(10, 2) not null,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Order Items table
create table order_items (
  id uuid default uuid_generate_v4() primary key,
  order_id uuid references orders(id) on delete cascade,
  medicine_id uuid references medicines(id) on delete set null,
  quantity integer not null,
  price decimal(10, 2) not null
);

-- Enable Row Level Security
alter table profiles enable row level security;
alter table medicines enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

-- Simple policies (to be refined)
create policy "Public profiles are viewable by everyone." on profiles for select using (true);
create policy "Users can update their own profile." on profiles for update using (auth.uid() = id);
create policy "Medicines are viewable by everyone." on medicines for select using (true);
