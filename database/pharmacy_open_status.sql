-- Verified pharmacy self-service open/closed control.
create or replace function private.set_pharmacy_open_status(p_is_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or coalesce(private.current_user_role(),'') <> 'pharmacy' then
    raise exception 'Verified pharmacy access required';
  end if;
  update public.pharmacies
    set is_open=p_is_open,updated_at=now()
    where id=auth.uid() and is_verified=true;
  if not found then raise exception 'A verified pharmacy profile is required'; end if;
end;
$function$;

revoke all on function private.set_pharmacy_open_status(boolean) from public,anon,authenticated;
grant execute on function private.set_pharmacy_open_status(boolean) to authenticated;

create or replace function public.set_pharmacy_open_status(p_is_open boolean)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_pharmacy_open_status($1)
$$;

revoke all on function public.set_pharmacy_open_status(boolean) from public,anon;
grant execute on function public.set_pharmacy_open_status(boolean) to authenticated;
