-- PsychoTech Prep — Neon schema (accounts, entitlements, progress sync)
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text not null,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_email_lower_idx
  on public.profiles (lower(email));

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan text not null check (plan in ('free', 'pass')),
  exam_id text,
  license_key text,
  valid_until timestamptz not null,
  provider text not null default 'lemonsqueezy',
  external_event_id text,
  created_at timestamptz not null default now(),
  unique (provider, external_event_id)
);

create index if not exists entitlements_user_id_idx
  on public.entitlements (user_id);

create table if not exists public.progress_blobs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  external_event_id text not null,
  event_name text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (provider, external_event_id)
);
