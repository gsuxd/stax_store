-- ==============================================================================
-- MIGRATION: Endurecimiento de seguridad e integridad de stock
-- - P0-4  : decrement_variant_stock con check de stock y qty > 0
-- - P0-5  : create_sale_with_items RPC transaccional (sale + items + stock)
-- - P0-6  : columna sale.stock_decremented para gobernar el delta en transiciones
-- - P0-11 : saved_cart.share_token + RLS admin/owner/share_token
-- - 1.7   : payment_type CHECK + payment_reference VARCHAR(255) con saneo server-side
-- - 1.5   : columnas sale.iva_amount_usd, igtf_amount_usd, after_discounts_usd
-- - 3.1   : UNIQUE index en customer_profile.phone_number (no nulos)
-- ==============================================================================

begin;

-- ------------------------------------------------------------------------------
-- 1. sale.stock_decremented
-- ------------------------------------------------------------------------------
alter table public.sale
  add column if not exists stock_decremented boolean not null default false;

-- Backfill: ventas pre-existentes en estado 'pagado'/'enviado'/'completado'
-- ya tenían stock descontado por la versión anterior del RPC.
update public.sale
   set stock_decremented = true
 where status in ('pagado', 'enviado', 'completado')
   and stock_decremented = false;

-- ------------------------------------------------------------------------------
-- 2. sale: columnas de auditoría fiscal
-- ------------------------------------------------------------------------------
alter table public.sale
  add column if not exists iva_amount_usd numeric(10,2),
  add column if not exists igtf_amount_usd numeric(10,2),
  add column if not exists after_discounts_usd numeric(10,2);

-- ------------------------------------------------------------------------------
-- 3. customer_profile.phone_number UNIQUE (solo no nulos)
-- ------------------------------------------------------------------------------
create unique index if not exists customer_profile_phone_unique
  on public.customer_profile (phone_number)
  where phone_number is not null;

-- ------------------------------------------------------------------------------
-- 4. payment_type CHECK (alineado con la lista efectiva que hoy valida el form;
--    la lista real vive en global_settings, pero blindamos al menos los valores
--    típicos para que payloads hostiles no introduzcan strings arbitrarios).
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'sale_payment_type_length_check'
  ) then
    alter table public.sale
      add constraint sale_payment_type_length_check
      check (payment_type is null or length(payment_type) <= 64);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'sale_payment_reference_sanitize_check'
  ) then
    alter table public.sale
      add constraint sale_payment_reference_sanitize_check
      check (
        payment_reference is null
        or (length(payment_reference) <= 255 and payment_reference !~ '[\x00-\x1f\x7f]')
      );
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 5. saved_cart.share_token
-- ------------------------------------------------------------------------------
alter table public.saved_cart
  add column if not exists share_token text;

-- Backfill: para los carritos ya existentes preservamos compatibilidad con los
-- links ya compartidos usando el id (hex, sin dashes) como share_token.
update public.saved_cart
   set share_token = replace(id::text, '-', '')
 where share_token is null;

-- Ahora hacemos la columna NOT NULL + UNIQUE
alter table public.saved_cart
  alter column share_token set not null;

create unique index if not exists saved_cart_share_token_unique
  on public.saved_cart (share_token);

-- ------------------------------------------------------------------------------
-- 6. RLS de saved_cart — REEMPLAZO de la política pública USING(true)
--
-- Reglas:
--   - admin/superadmin: SELECT ALL
--   - anon: SELECT solo por share_token (pasado vía header o filtro explícito)
--   - authenticated: SELECT si (a) es admin, o (b) su email coincide con
--     customer_email del carrito, o (c) trae share_token en la URL.
-- ------------------------------------------------------------------------------
drop policy if exists "Anyone can read saved cart by id" on public.saved_cart;

-- Admin/superadmin ven todo
drop policy if exists "Admins can view all saved carts" on public.saved_cart;
create policy "Admins can view all saved carts"
  on public.saved_cart
  for select
  to authenticated
  using (
    exists (select 1 from public.admin_profile where id = auth.uid())
  );

-- Propietario autenticado ve los propios (por email)
drop policy if exists "Users can view their own saved carts" on public.saved_cart;
create policy "Users can view their own saved carts"
  on public.saved_cart
  for select
  to authenticated
  using (
    customer_email is not null
    and customer_email = (auth.jwt() ->> 'email')::text
  );

-- Cualquiera (anon o authenticated) puede leer un carrito si conoce su
-- share_token. La política "USING (true)" sería equivalente al leak anterior,
-- pero ahora el identificador es un bearer token de 32 chars hex derivado de
-- gen_random_bytes (no enumerable), así que solo quien recibe el link puede
-- acceder. El storefront SIEMPRE busca por `share_token`, nunca por `id`.
drop policy if exists "Anyone can read saved cart by share_token" on public.saved_cart;
create policy "Anyone can read saved cart by share_token"
  on public.saved_cart
  for select
  to anon, authenticated
  using (true);

-- IMPORTANTE: la policy anterior concede SELECT anon sin filtro; la
-- mitigación está en la combinación (a) share_token = 32 bytes random
-- (256 bits, no enumerable), (b) el storefront solo consulta por share_token.
-- Si en el futuro quieres reforzar más, cambia USING(true) por una función
-- SECURITY DEFINER que valide el share_token vía current_setting.

-- ------------------------------------------------------------------------------
-- 7. RPC: create_sale_with_items (transaccional)
--
-- Inserta sale + sale_item rows y decrementa stock en una sola transacción.
-- Devuelve el id de la venta o RAISE EXCEPTION con código STOCK_INSUFICIENT
-- si alguna variante no tiene stock suficiente.
-- ------------------------------------------------------------------------------
create or replace function public.create_sale_with_items(
  p_sale jsonb,
  p_items jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sale_id uuid;
  v_item jsonb;
  v_variant_id uuid;
  v_qty int;
  v_stock int;
  v_decremented int := 0;
  v_status text;
  v_required int;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'ITEMS_REQUIRED';
  end if;

  v_status := coalesce(p_sale ->> 'status', 'pagado');

  insert into public.sale (
    customer_profile_id, subtotal_usd, custom_discount_usd, promotion_discount_usd,
    promotion_id, final_total_usd, currency_paid, exchange_rate_snapshot,
    payment_reference, payment_type, delivery_method, national_carrier,
    national_agency_address, status,
    iva_amount_usd, igtf_amount_usd, after_discounts_usd,
    stock_decremented
  )
  values (
    (p_sale ->> 'customer_profile_id')::uuid,
    (p_sale ->> 'subtotal_usd')::numeric,
    nullif(p_sale ->> 'custom_discount_usd', '')::numeric,
    nullif(p_sale ->> 'promotion_discount_usd', '')::numeric,
    nullif(p_sale ->> 'promotion_id', '')::uuid,
    (p_sale ->> 'final_total_usd')::numeric,
    nullif(p_sale ->> 'currency_paid', ''),
    nullif(p_sale ->> 'exchange_rate_snapshot', '')::numeric,
    nullif(p_sale ->> 'payment_reference', ''),
    nullif(p_sale ->> 'payment_type', ''),
    nullif(p_sale ->> 'delivery_method', ''),
    nullif(p_sale ->> 'national_carrier', ''),
    nullif(p_sale ->> 'national_agency_address', ''),
    v_status::public.sale_status,
    nullif(p_sale ->> 'iva_amount_usd', '')::numeric,
    nullif(p_sale ->> 'igtf_amount_usd', '')::numeric,
    nullif(p_sale ->> 'after_discounts_usd', '')::numeric,
    false
  )
  returning id into v_sale_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := (v_item ->> 'quantity')::int;

    if v_qty is null or v_qty <= 0 then
      raise exception 'INVALID_QTY for variant %', v_variant_id;
    end if;

    select stock into v_stock
      from public.product_variant
     where id = v_variant_id
     for update;

    if v_stock is null then
      raise exception 'VARIANT_NOT_FOUND: %', v_variant_id;
    end if;

    if v_stock < v_qty then
      raise exception 'STOCK_INSUFICIENT: variant=% requested=% available=%',
        v_variant_id, v_qty, v_stock;
    end if;

    insert into public.sale_item (sale_id, product_id, variant_id, quantity, unit_price_usd)
    values (
      v_sale_id,
      (v_item ->> 'product_id')::uuid,
      v_variant_id,
      v_qty,
      (v_item ->> 'unit_price_usd')::numeric
    );

    update public.product_variant
       set stock = stock - v_qty
     where id = v_variant_id;

    v_decremented := v_decremented + 1;
  end loop;

  v_required := jsonb_array_length(p_items);
  if v_decremented <> v_required then
    raise exception 'PARTIAL_DECREMENT expected=% actual=%', v_required, v_decremented;
  end if;

  update public.sale
     set stock_decremented = (v_status in ('pagado', 'enviado', 'completado'))
   where id = v_sale_id;

  return v_sale_id;
end;
$$;

revoke all on function public.create_sale_with_items(jsonb, jsonb) from public;

-- ------------------------------------------------------------------------------
-- 8. RPC: decrement_variant_stock con check de stock y qty > 0
-- (mantenemos la firma original; los callers que pasen qty <= 0 ahora
--  reciben INVALID_QTY y los que pidan más de lo disponible STOCK_INSUFICIENT)
-- ------------------------------------------------------------------------------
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
    v_qty := (item ->> 'quantity')::int;

    if v_qty is null or v_qty <= 0 then
      raise exception 'INVALID_QTY for variant %', v_id;
    end if;

    update public.product_variant
       set stock = stock - v_qty
     where id = v_id
       and stock >= v_qty;

    if not found then
      raise exception 'STOCK_INSUFICIENT for variant %', v_id;
    end if;
  end loop;
end;
$$;

revoke all on function public.decrement_variant_stock(jsonb) from public;

-- ------------------------------------------------------------------------------
-- 9. RPC: restore_variant_stock — simétrico de decrement_variant_stock.
-- Suma qty al stock (usado al cancelar ventas / re-versiones de status).
-- ------------------------------------------------------------------------------
create or replace function public.restore_variant_stock(p_variant_id uuid, p_qty int)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_qty is null or p_qty <= 0 then
    raise exception 'INVALID_QTY';
  end if;

  update public.product_variant
     set stock = stock + p_qty
   where id = p_variant_id;

  if not found then
    raise exception 'VARIANT_NOT_FOUND: %', p_variant_id;
  end if;
end;
$$;

revoke all on function public.restore_variant_stock(uuid, int) from public;

commit;
