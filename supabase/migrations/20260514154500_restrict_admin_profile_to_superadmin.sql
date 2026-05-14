begin;

alter table public.admin_profile enable row level security;

drop policy if exists "Admin profiles are viewable by owners and superadmins" on public.admin_profile;
drop policy if exists "Only superadmins can insert admin profiles" on public.admin_profile;
drop policy if exists "Only superadmins can update admin profiles" on public.admin_profile;
drop policy if exists "Only superadmins can delete admin profiles" on public.admin_profile;

create or replace function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.admin_profile
    where id = auth.uid()
      and role = 'superadmin'
  );
$$;

grant execute on function public.is_superadmin() to authenticated;

create policy "Admin profiles are viewable by owners and superadmins"
on public.admin_profile
for select
using (
  auth.uid() = id
  or public.is_superadmin()
);

create policy "Only superadmins can insert admin profiles"
on public.admin_profile
for insert
with check (
  public.is_superadmin()
  and role = 'admin'
);

create policy "Only superadmins can update admin profiles"
on public.admin_profile
for update
using (public.is_superadmin())
with check (
  public.is_superadmin()
  and role = 'admin'
);

create policy "Only superadmins can delete admin profiles"
on public.admin_profile
for delete
using (public.is_superadmin());

commit;