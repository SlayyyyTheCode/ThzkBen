-- Run this in Supabase → SQL Editor → New query → Run.
-- Creates the two tables the app needs. RLS is ON with no public policies,
-- so only the server (service-role key) can read/write them.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  name_key   text not null unique,
  pin_hash   text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.places (
  id         uuid primary key default gen_random_uuid(),
  cat        text not null check (cat in ('eat','stay','see','shop','other')),
  name       text not null,
  lat        double precision not null,
  lng        double precision not null,
  created_by text,
  created_at timestamptz not null default now()
);

alter table public.users  enable row level security;
alter table public.places enable row level security;
-- No policies added on purpose: the service-role key used by the API bypasses RLS,
-- and the anon/public key can see nothing.
