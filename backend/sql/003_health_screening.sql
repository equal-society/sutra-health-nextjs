-- Health screening / assessment records
-- Run in Supabase SQL editor or via psql.

create extension if not exists pgcrypto;

-- Patients (one row per registered person; mobile can repeat across visits but we keep one patient per submission for simplicity)
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  patient_code text not null unique,
  full_name text not null,
  mobile_number text not null,
  age integer not null check (age >= 0 and age <= 120),
  gender text not null,
  location text,
  registration_source text not null default 'website' check (registration_source in ('home', 'chemist', 'clinic', 'website')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_patients_mobile_number on public.patients (mobile_number);
create index if not exists idx_patients_created_at on public.patients (created_at desc);
create index if not exists idx_patients_patient_code on public.patients (patient_code);

-- Health records (one per submission)
create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  systolic_bp integer,
  diastolic_bp integer,
  heart_rate integer,
  body_temperature numeric(4,1),
  weight_kg numeric(5,2),
  height_cm numeric(5,2),
  bmi numeric(5,2),
  blood_sugar text,
  existing_health_conditions text,
  current_symptoms text,
  additional_notes text,
  lifestyle_score integer check (lifestyle_score >= 0 and lifestyle_score <= 21),
  lifestyle_answers jsonb,
  report_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_health_records_patient_id on public.health_records (patient_id, created_at desc);
create index if not exists idx_health_records_created_at on public.health_records (created_at desc);

-- Patient consent (explicit)
create table if not exists public.health_consents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  health_record_id uuid references public.health_records(id) on delete cascade,
  consent_given boolean not null default false,
  consent_text text not null,
  consented_at timestamptz not null default now(),
  user_agent text
);

create index if not exists idx_health_consents_patient_id on public.health_consents (patient_id);

-- Audit logs (admin/staff actions)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);

-- Sequence-like helper for human-friendly patient codes.
create table if not exists public.patient_code_counters (
  id boolean primary key default true check (id = true),
  next_value integer not null default 1001
);
insert into public.patient_code_counters (id, next_value)
values (true, 1001)
on conflict (id) do nothing;

create or replace function public.next_patient_code()
returns text
language plpgsql
as $$
declare
  n integer;
begin
  update public.patient_code_counters
    set next_value = next_value + 1
    where id = true
    returning next_value - 1 into n;
  return 'HLT-' || lpad(n::text, 4, '0');
end;
$$;
