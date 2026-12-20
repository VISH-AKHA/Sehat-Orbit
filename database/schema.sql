-- =========================================================
-- SEHAT ORBIT - PostgreSQL / Supabase Foundation Schema
-- =========================================================

create extension if not exists "uuid-ossp";

-- 1. User Profiles (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null default 'patient' check (role in ('patient', 'caregiver', 'admin')),
  area_type text not null default 'rural' check (area_type in ('rural', 'urban')),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'hinglish')),
  district text,
  state text,
  pincode text,
  lat double precision,
  lng double precision,
  income_bracket text,
  has_ayushman_card boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Healthcare Facilities
create table if not exists public.facilities (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  facility_type text not null check (
    facility_type in ('hospital', 'clinic', 'phc', 'chc', 'ayushman_arogya_mandir', 'diagnostic_centre', 'doctor')
  ),
  ownership text not null check (ownership in ('government', 'private', 'trust')),
  address text not null,
  district text not null,
  state text not null,
  pincode text,
  lat double precision not null,
  lng double precision not null,
  phone text,
  specialties text[] not null default '{}',
  services text[] not null default '{}',
  consultation_fee_inr integer,
  emergency_available boolean not null default false,
  ambulance_available boolean not null default false,
  ayushman_empanelled boolean not null default false,
  tier_level text not null default 'primary' check (tier_level in ('primary', 'secondary', 'tertiary')),
  rating numeric(2,1) default 4.0,
  is_verified boolean not null default false,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Procedure Costs (Illustrative / Demo Cost Ranges)
create table if not exists public.procedure_costs (
  id uuid primary key default uuid_generate_v4(),
  procedure_name text not null,
  specialty text not null,
  facility_category text not null check (facility_category in ('government', 'private')),
  city text not null,
  state text not null,
  min_cost_inr integer not null,
  max_cost_inr integer not null,
  source text not null,
  last_verified_date date,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Government Healthcare Schemes
create table if not exists public.government_schemes (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  name_hi text,
  short_code text not null unique,
  level text not null check (level in ('central', 'state')),
  state_applicability text[] not null default '{"All India"}',
  description text not null,
  description_hi text,
  benefits_summary text not null,
  coverage_amount_inr integer default 0,
  eligibility_rules jsonb not null default '{}'::jsonb,
  required_documents text[] not null default '{}',
  source_url text not null,
  application_url text not null,
  helpline text,
  last_verified_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Referrals (Rural-to-Urban Pathways)
create table if not exists public.referrals (
  id uuid primary key default uuid_generate_v4(),
  patient_id uuid references public.profiles(id) on delete cascade,
  source_facility_id uuid references public.facilities(id) on delete set null,
  target_facility_id uuid references public.facilities(id) on delete set null,
  condition_summary text not null,
  urgency text not null default 'routine' check (urgency in ('routine', 'urgent', 'emergency')),
  estimated_travel_km numeric(6,2),
  estimated_cost_inr integer,
  status text not null default 'recommended' check (status in ('recommended', 'initiated', 'completed')),
  created_at timestamptz not null default now()
);

-- 6. Care Plans & Reminders
create table if not exists public.care_plans (
  id uuid primary key default uuid_generate_v4(),
  patient_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  condition text,
  start_date date not null default current_date,
  end_date date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.reminders (
  id uuid primary key default uuid_generate_v4(),
  care_plan_id uuid references public.care_plans(id) on delete cascade,
  patient_id uuid references public.profiles(id) on delete cascade,
  reminder_type text not null check (reminder_type in ('medication', 'appointment', 'test', 'followup')),
  title text not null,
  due_at timestamptz not null,
  is_completed boolean not null default false,
  channel text not null default 'in_app' check (channel in ('in_app', 'sms_sim')),
  created_at timestamptz not null default now()
);

-- 7. AI Conversation Logs
create table if not exists public.ai_conversations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete set null,
  language text not null default 'en',
  messages jsonb not null default '[]'::jsonb,
  safety_flagged boolean not null default false,
  created_at timestamptz not null default now()
);
