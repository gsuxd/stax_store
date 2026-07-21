begin;

drop policy if exists "Admins can view all customer profiles" on public.customer_profile;
create policy "Admins can view all customer profiles"
on public.customer_profile
for select
using (exists (select 1 from admin_profile where id = auth.uid()));

commit;
