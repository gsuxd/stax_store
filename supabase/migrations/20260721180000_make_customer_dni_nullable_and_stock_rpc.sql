begin;

-- El formulario de venta no captura DNI; permitimos null para poder crear
-- customer_profile desde ventas walk-in.
alter table public.customer_profile
    alter column dni drop not null;

-- ============================================================================
-- Decremento atómico de stock en product_variant en una sola llamada RPC.
-- Antes createSale hacía N round-trips (Promise.all de UPDATEs) en el server
-- action, lo que se sentía lento con varios items.
-- ============================================================================
create or replace function public.decrement_variant_stock(items jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  v_id uuid;
  v_qty int;
begin
  if items is null or jsonb_typeof(items) <> 'array' then
    raise exception 'decrement_variant_stock esperaba un array jsonb';
  end if;

  for item in select * from jsonb_array_elements(items)
  loop
    v_id := (item ->> 'variant_id')::uuid;
    v_qty := greatest(0, (item ->> 'quantity')::int);

    update public.product_variant
       set stock = greatest(stock - v_qty, 0)
     where id = v_id;
  end loop;
end;
$$;

-- Solo service role lo invoca; igual dejamos explícito.
revoke all on function public.decrement_variant_stock(jsonb) from public;

commit;
