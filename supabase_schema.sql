-- Equipment Booking System — initial schema
-- Run this once in Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

create table if not exists departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists equipment (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text default 'General',
  status text not null default 'AVAILABLE', -- AVAILABLE | BORROWED | MAINTENANCE | BROKEN
  image_url text,
  max_days integer not null default 7,
  created_at timestamptz not null default now()
);

create table if not exists requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  equipment_id uuid references equipment(id) on delete cascade,
  borrower_name text not null,
  borrower_email text,
  department text,
  borrow_date date not null,
  return_date date not null,
  status text not null default 'PENDING', -- PENDING | APPROVED | REJECTED | RETURNED
  created_at timestamptz not null default now()
);

create index if not exists requests_equipment_id_idx on requests(equipment_id);
create index if not exists requests_status_idx on requests(status);
create index if not exists requests_user_id_idx on requests(user_id);

-- NOTE: RLS is off by default here. Run supabase_rls.sql right after
-- this file to lock down writes (see that file for the full design
-- rationale) — don't leave this table set open to the internet.
