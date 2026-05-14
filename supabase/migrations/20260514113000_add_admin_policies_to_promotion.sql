-- Allow admin users to manage promotions without requiring the service role key.
begin;

drop policy if exists "Admins can manage promotions" on public.promotion;
create policy "Admins can manage promotions"
on public.promotion
for all
using (exists (select 1 from public.admin_profile where id = auth.uid()))
with check (exists (select 1 from public.admin_profile where id = auth.uid()));

commit;