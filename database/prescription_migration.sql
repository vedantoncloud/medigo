-- Prescription table updates
alter table prescriptions add column if not exists reviewer_id uuid references profiles(id);
alter table prescriptions add column if not exists reviewed_at timestamp with time zone;

-- Policy refinements
drop policy if exists "Customers can upload prescriptions" on prescriptions;
create policy "Customers can upload prescriptions" on prescriptions for insert with check (
  exists (select 1 from orders where id = order_id and customer_id = auth.uid())
);

drop policy if exists "Customers can view their prescriptions" on prescriptions;
create policy "Customers can view their prescriptions" on prescriptions for select using (
  exists (select 1 from orders where id = order_id and customer_id = auth.uid())
);

-- Pharmacy can update prescription (verify/reject)
create policy "Pharmacies can update assigned prescriptions" on prescriptions for update using (
  exists (select 1 from orders where id = order_id and pharmacy_id = auth.uid())
);
