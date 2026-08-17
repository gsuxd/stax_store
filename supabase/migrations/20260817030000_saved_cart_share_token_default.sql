-- ==============================================================================
-- MIGRATION: auto-generate saved_cart.share_token on insert
--
-- La migración 20260816193000_security_stock_hardening.sql convirtió
-- saved_cart.share_token en NOT NULL pero solo hizo backfill sobre filas
-- existentes. Cualquier INSERT nuevo (incluyendo el saveCart del storefront)
-- fallaba con "null value in column 'share_token' violates not-null constraint".
--
-- Este trigger BEFORE INSERT reproduce la lógica del backfill original
-- (replace(id::text, '-', '')) para que cualquier caller obtenga un token
-- compatible con los links ya compartidos, sin necesidad de enviarlo
-- explícitamente.
-- ==============================================================================

begin;

create or replace function public.saved_cart_set_share_token()
returns trigger
language plpgsql
as $$
begin
  if NEW.share_token is null then
    NEW.share_token := replace(NEW.id::text, '-', '');
  end if;
  return NEW;
end;
$$;

drop trigger if exists saved_cart_set_share_token on public.saved_cart;
create trigger saved_cart_set_share_token
  before insert on public.saved_cart
  for each row execute function public.saved_cart_set_share_token();

commit;
