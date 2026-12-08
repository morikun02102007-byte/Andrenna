-- Andrenna — Supabase PostgreSQL Schema
-- Copy and paste this entire script into the Supabase SQL Editor and click Run.

-- Enable UUID generation extension if not already active
create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key,
  display_name text not null,
  handle text unique not null,
  bio text default '',
  comfort_tags text[] default '{}',
  completed_connections int default 0,
  created_at timestamptz default now()
);

-- 2. Ephemeral 12h Signals (Stories-inspired, without view counts or public likes)
create table if not exists public.signals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  symbol text default '✦',
  caption text not null,
  accent_tone text default '#FACC15',
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

-- 3. AI Intent Graph Intents
create table if not exists public.intents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  raw_input text not null,
  inferred_topic text,
  pace text default 'gentle',
  seeking text[] default '{}',
  offering text[] default '{}',
  comfort_tags text[] default '{}',
  implicit_need text,
  icebreaker text,
  status text default 'active',
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

-- 4. Intent Matches
create table if not exists public.intent_matches (
  id uuid primary key default gen_random_uuid(),
  intent_a_id uuid references public.intents(id) on delete cascade,
  intent_b_id uuid references public.intents(id) on delete cascade,
  user_a_id uuid references public.profiles(id) on delete cascade,
  user_b_id uuid references public.profiles(id) on delete cascade,
  match_score int not null,
  match_reason text not null,
  status text default 'suggested',
  created_at timestamptz default now()
);

-- 5. 1-on-1 Realtime Session Messages
create table if not exists public.session_messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references public.intent_matches(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  content text not null,
  created_at timestamptz default now()
);

-- Helpful indexes for calm queries
create index if not exists idx_signals_expires_at on public.signals (expires_at desc);
create index if not exists idx_intents_user_status on public.intents (user_id, status);
create index if not exists idx_matches_users on public.intent_matches (user_a_id, user_b_id);
create index if not exists idx_messages_match_created on public.session_messages (match_id, created_at asc);

-- Enable Row Level Security (RLS) on all tables
alter table public.profiles enable row level security;
alter table public.signals enable row level security;
alter table public.intents enable row level security;
alter table public.intent_matches enable row level security;
alter table public.session_messages enable row level security;

-- Permissive MVP RLS Policies
drop policy if exists "MVP full access profiles" on public.profiles;
create policy "MVP full access profiles" on public.profiles
  for all using (true) with check (true);

drop policy if exists "MVP full access signals" on public.signals;
create policy "MVP full access signals" on public.signals
  for all using (true) with check (true);

drop policy if exists "MVP full access intents" on public.intents;
create policy "MVP full access intents" on public.intents
  for all using (true) with check (true);

drop policy if exists "MVP full access intent_matches" on public.intent_matches;
create policy "MVP full access intent_matches" on public.intent_matches
  for all using (true) with check (true);

drop policy if exists "MVP full access session_messages" on public.session_messages;
create policy "MVP full access session_messages" on public.session_messages
  for all using (true) with check (true);

-- Ensure anon and authenticated roles can access public schema tables
grant usage on schema public to anon, authenticated;
grant all on table public.profiles to anon, authenticated;
grant all on table public.signals to anon, authenticated;
grant all on table public.intents to anon, authenticated;
grant all on table public.intent_matches to anon, authenticated;
grant all on table public.session_messages to anon, authenticated;

-- Enable Supabase Realtime on session_messages
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'session_messages'
  ) then
    alter publication supabase_realtime add table public.session_messages;
  end if;
end $$;

-- Immediately reload PostgREST schema cache
notify pgrst, 'reload schema';

