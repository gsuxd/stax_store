alter table public.promotion_banners
  add column if not exists chip_text text,
  add column if not exists chip_icon_class text,
  add column if not exists primary_button_text text,
  add column if not exists secondary_button_text text,
  add column if not exists secondary_button_url text;
