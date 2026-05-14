begin;

drop policy if exists "Customers can insert their own profile" on public.customer_profile;
create policy "Customers can insert their own profile"
on public.customer_profile
for insert
with check (auth.uid() = id);

commit;