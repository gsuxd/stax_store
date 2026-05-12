-- Add icon_class, show_in_navbar and navbar_index to category
begin;

alter table public.category
  add column if not exists icon_class text;

alter table public.category
  add column if not exists show_in_navbar boolean default false not null;

alter table public.category
  add column if not exists navbar_index integer default 0 not null;

commit;
