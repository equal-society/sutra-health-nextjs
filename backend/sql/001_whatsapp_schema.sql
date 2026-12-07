-- WhatsApp integration schema (Supabase / PostgreSQL)
-- Run in Supabase SQL editor or via psql.

create extension if not exists pgcrypto;

-- 1) Customers (one row per WhatsApp phone number)
create table if not exists public.whatsapp_customers (
  id uuid primary key default gen_random_uuid(),
  phone_number text not null unique,
  first_message_at timestamptz not null,
  last_message_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_whatsapp_customers_last_message_at
  on public.whatsapp_customers (last_message_at desc);

-- 2) Messages
create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.whatsapp_customers(id) on delete cascade,
  whatsapp_message_id text not null unique,
  message_text text,
  message_type text not null default 'unknown',
  message_timestamp timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_whatsapp_messages_customer_id
  on public.whatsapp_messages (customer_id, message_timestamp desc);

-- 3) WhatsApp button click tracking (for dashboard totals / analytics)
create table if not exists public.whatsapp_clicks (
  id uuid primary key default gen_random_uuid(),
  page_url text,
  referrer text,
  user_agent text,
  clicked_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_whatsapp_clicks_clicked_at
  on public.whatsapp_clicks (clicked_at desc);
