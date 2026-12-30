-- Ensure price verification audit identity cannot be spoofed independently.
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
     or new.price_verified_at is distinct from old.price_verified_at
     or new.price_verified_by is distinct from old.price_verified_by then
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

drop trigger if exists pharmacy_inventory_price_audit on public.pharmacy_inventory;
create trigger pharmacy_inventory_price_audit
before insert or update of price, mrp, price_source_url, price_verified_at, price_verified_by
on public.pharmacy_inventory
for each row execute function private.set_inventory_price_audit();

create index if not exists idx_pharmacy_inventory_price_verified_by
  on public.pharmacy_inventory(price_verified_by)
  where price_verified_by is not null;
