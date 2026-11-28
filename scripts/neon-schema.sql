-- PsychoTech Prep — Neon schema (accounts, entitlements, orgs, energy, progress sync)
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
  plan text not null check (plan in ('free', 'pass', 'plus', 'pro', 'org')),
  exam_id text,
  license_key text,
  valid_until timestamptz not null,
  billing_interval text check (billing_interval is null or billing_interval in ('month', 'year', 'once')),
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

create table if not exists public.energy_balances (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  balance integer not null default 8,
  full_sim_trial_used boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  seat_limit integer not null check (seat_limit > 0),
  valid_until timestamptz not null,
  invite_code text not null,
  owner_user_id uuid references public.profiles (id) on delete set null,
  provider text not null default 'lemonsqueezy',
  external_event_id text,
  created_at timestamptz not null default now(),
  unique (invite_code),
  unique (provider, external_event_id)
);

create table if not exists public.org_members (
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create index if not exists org_members_user_id_idx
  on public.org_members (user_id);

-- Idempotent upgrades for databases created with the older schema
do $$
begin
  alter table public.entitlements drop constraint if exists entitlements_plan_check;
  alter table public.entitlements
    add constraint entitlements_plan_check
    check (plan in ('free', 'pass', 'plus', 'pro', 'org'));
exception when others then
  null;
end $$;

alter table public.entitlements
  add column if not exists billing_interval text;

-- Lifetime / permanent purchases use a far-future valid_until; billing_interval = 'lifetime'.
do $$
begin
  alter table public.entitlements drop constraint if exists entitlements_billing_interval_check;
  alter table public.entitlements
    add constraint entitlements_billing_interval_check
    check (billing_interval is null or billing_interval in ('month', 'year', 'once', 'lifetime'));
exception when others then
  null;
end $$;

-- Per-user analytics snapshot (denormalized from progress for fast dashboards).
create table if not exists public.user_analytics (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  exam_id text,
  total_answers integer not null default 0,
  correct_answers integer not null default 0,
  simulations integer not null default 0,
  estimated_score numeric,
  weak_sections jsonb not null default '[]'::jsonb,
  difficulty_breakdown jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists user_analytics_exam_id_idx on public.user_analytics (exam_id);
