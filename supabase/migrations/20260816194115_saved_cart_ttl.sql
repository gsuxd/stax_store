-- ==============================================================================
-- MIGRATION: saved_cart TTL y cleanup
-- - P2-14: columna expires_at con default 7 días + índice para cleanup
-- ==============================================================================

begin;

alter table public.saved_cart
  add column if not exists expires_at timestamptz
    default (now() + interval '7 days') not null;

-- Backfill: a los registros ya existentes les ponemos expires_at = created_at + 7d
-- (asignar el default retroactivo es seguro porque la columna se acaba de crear).
update public.saved_cart
   set expires_at = created_at + interval '7 days'
 where expires_at is null
    or expires_at = (now() + interval '7 days');

create index if not exists saved_cart_expires_at_idx
  on public.saved_cart (expires_at);

-- Función invocable por cron para purgar carritos vencidos. El agendamiento
-- se hace desde el dashboard de Supabase (Scheduled Functions).
create or replace function public.purge_expired_saved_carts()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  delete from public.saved_cart
   where expires_at < now();

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.purge_expired_saved_carts() from public;

commit;
