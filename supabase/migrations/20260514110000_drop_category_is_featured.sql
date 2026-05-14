-- Remove the deprecated featured flag from categories.
begin;

alter table public.category
  drop column if exists is_featured;

commit;
