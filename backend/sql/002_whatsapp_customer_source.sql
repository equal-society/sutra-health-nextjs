-- Track where the WhatsApp conversation started (landing page / referrer).
-- Safe to run multiple times.
alter table public.whatsapp_customers
  add column if not exists source_page_url text,
  add column if not exists source_referrer text;
