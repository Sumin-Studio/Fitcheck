create extension if not exists pgcrypto;

create table if not exists public.fitcheck_profiles (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default timezone('utc', now()),
  look_reference_count integer not null default 0 check (look_reference_count >= 0),
  fit_reference_count integer not null default 0 check (fit_reference_count >= 0),
  look_benchmark_profile text,
  fit_benchmark_profile text,
  model text not null,
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.fitcheck_analyses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default timezone('utc', now()),
  looks_score smallint not null check (looks_score between 0 and 99),
  fit_score smallint not null check (fit_score between 0 and 99),
  environment_score smallint not null check (environment_score between 0 and 99),
  overall_score smallint not null check (overall_score between 0 and 99),
  overall_rank text not null,
  overall_summary text not null,
  spoken_summary text,
  look_benchmark_profile text,
  categories jsonb not null,
  weather jsonb,
  fit_benchmark_profile text,
  model text not null,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists fitcheck_profiles_created_at_idx
  on public.fitcheck_profiles (created_at desc);

create index if not exists fitcheck_analyses_created_at_idx
  on public.fitcheck_analyses (created_at desc);

alter table public.fitcheck_profiles enable row level security;
alter table public.fitcheck_analyses enable row level security;
