-- MediGo RLS performance and least-privilege grants.
-- No user data is modified or deleted.

-- Reduce per-row auth helper evaluation and make the policy matrix explicit.
drop policy if exists profiles_select_self_or_admin on public.profiles;
create policy profiles_select_self_or_admin on public.profiles
for select to authenticated
using (id = (select auth.uid()) or (select private.current_user_role()) = 'admin');

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists medicines_read_active on public.medicines;
drop policy if exists medicines_admin_manage on public.medicines;
create policy medicines_read_active_anon on public.medicines
for select to anon using (is_active = true);
create policy medicines_read_active_authenticated on public.medicines
for select to authenticated
using (is_active = true or (select private.current_user_role()) = 'admin');
create policy medicines_admin_insert on public.medicines
for insert to authenticated with check ((select private.current_user_role()) = 'admin');
create policy medicines_admin_update on public.medicines
for update to authenticated
using ((select private.current_user_role()) = 'admin')
with check ((select private.current_user_role()) = 'admin');
create policy medicines_admin_delete on public.medicines
for delete to authenticated using ((select private.current_user_role()) = 'admin');

drop policy if exists pharmacies_read_verified_or_owner on public.pharmacies;
create policy pharmacies_read_verified_or_owner on public.pharmacies
for select to authenticated
using (is_verified = true or id = (select auth.uid()) or (select private.current_user_role()) = 'admin');

drop policy if exists pharmacy_private_owner_admin on public.pharmacy_private;
create policy pharmacy_private_owner_admin on public.pharmacy_private
for all to authenticated
using (pharmacy_id = (select auth.uid()) or (select private.current_user_role()) = 'admin')
with check (pharmacy_id = (select auth.uid()) or (select private.current_user_role()) = 'admin');

drop policy if exists inventory_read_available on public.pharmacy_inventory;
drop policy if exists inventory_owner_admin_manage on public.pharmacy_inventory;
create policy inventory_read_visible on public.pharmacy_inventory
for select to authenticated
using (
  (is_available = true and exists (
    select 1 from public.pharmacies p
    where p.id = pharmacy_id and p.is_verified = true
  ))
  or pharmacy_id = (select auth.uid())
  or (select private.current_user_role()) = 'admin'
);
create policy inventory_owner_admin_insert on public.pharmacy_inventory
for insert to authenticated
with check (pharmacy_id = (select auth.uid()) or (select private.current_user_role()) = 'admin');
create policy inventory_owner_admin_update on public.pharmacy_inventory
for update to authenticated
using (pharmacy_id = (select auth.uid()) or (select private.current_user_role()) = 'admin')
with check (pharmacy_id = (select auth.uid()) or (select private.current_user_role()) = 'admin');
create policy inventory_owner_admin_delete on public.pharmacy_inventory
for delete to authenticated
using (pharmacy_id = (select auth.uid()) or (select private.current_user_role()) = 'admin');

drop policy if exists carts_owner_all on public.carts;
create policy carts_owner_all on public.carts
for all to authenticated
using (customer_id = (select auth.uid()))
with check (customer_id = (select auth.uid()));

drop policy if exists cart_items_owner_all on public.cart_items;
create policy cart_items_owner_all on public.cart_items
for all to authenticated
using (exists (
  select 1 from public.carts c
  where c.id = cart_id and c.customer_id = (select auth.uid())
))
with check (exists (
  select 1 from public.carts c
  where c.id = cart_id and c.customer_id = (select auth.uid())
));

drop policy if exists orders_read_participants on public.orders;
create policy orders_read_participants on public.orders
for select to authenticated
using (
  customer_id = (select auth.uid())
  or pharmacy_id = (select auth.uid())
  or (select private.current_user_role()) = 'admin'
);

drop policy if exists order_items_read_participants on public.order_items;
create policy order_items_read_participants on public.order_items
for select to authenticated
using (exists (
  select 1 from public.orders o
  where o.id = order_id and (
    o.customer_id = (select auth.uid())
    or o.pharmacy_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
));

drop policy if exists order_events_read_participants on public.order_events;
create policy order_events_read_participants on public.order_events
for select to authenticated
using (exists (
  select 1 from public.orders o
  where o.id = order_id and (
    o.customer_id = (select auth.uid())
    or o.pharmacy_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
));

drop policy if exists prescriptions_read_participants on public.prescriptions;
create policy prescriptions_read_participants on public.prescriptions
for select to authenticated
using (exists (
  select 1 from public.orders o
  where o.id = order_id and (
    o.customer_id = (select auth.uid())
    or o.pharmacy_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
));

drop policy if exists prescriptions_customer_upload on public.prescriptions;
create policy prescriptions_customer_upload on public.prescriptions
for insert to authenticated
with check (
  status = 'pending' and exists (
    select 1 from public.orders o
    where o.id = order_id
      and o.customer_id = (select auth.uid())
      and o.status = 'prescription_required'
  )
);

drop policy if exists prescriptions_pharmacy_review on public.prescriptions;
create policy prescriptions_pharmacy_review on public.prescriptions
for update to authenticated
using (exists (
  select 1 from public.orders o
  where o.id = order_id and (
    o.pharmacy_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
))
with check (exists (
  select 1 from public.orders o
  where o.id = order_id and (
    o.pharmacy_id = (select auth.uid())
    or (select private.current_user_role()) = 'admin'
  )
));

-- Replace inherited broad default grants with the minimum table operations used by each role.
revoke all on table public.profiles, public.medicines, public.pharmacies,
  public.pharmacy_private, public.pharmacy_inventory, public.carts,
  public.cart_items, public.orders, public.order_items, public.order_events,
  public.order_submissions, public.prescriptions
from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (full_name, phone, updated_at) on table public.profiles to authenticated;

grant select on table public.medicines to anon, authenticated;
grant insert, update, delete on table public.medicines to authenticated;

grant select on table public.pharmacies to authenticated;
grant select, insert, update, delete on table public.pharmacy_private to authenticated;
grant select, insert, update, delete on table public.pharmacy_inventory to authenticated;
grant select, insert, update, delete on table public.carts to authenticated;
grant select, insert, update, delete on table public.cart_items to authenticated;
grant select on table public.orders, public.order_items, public.order_events to authenticated;
grant select, insert on table public.prescriptions to authenticated;

revoke update, delete on table public.prescriptions from authenticated;
revoke all on table public.order_submissions from anon, authenticated;
