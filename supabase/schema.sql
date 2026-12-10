-- shoot ur shot · database schema
-- Paste this whole file into Supabase → SQL Editor → New query → Run. Safe to re-run.
-- RLS is ON for every table with NO public policies: only server code (service role key) can read/write.

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  manage_token text unique not null,
  sender_email text,
  config jsonb not null,
  song_kind text check (song_kind in ('link', 'upload')),
  song_url text,
  song_path text,
  status text not null default 'waiting' check (status in ('waiting', 'yes', 'no', 'removed')),
  open_count int not null default 0,
  first_opened_at timestamptz,
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  email_sent_at timestamptz,
  email_status text check (email_status in ('sent', 'failed'))
);

-- added after launch: when the "they answered" email went to the sender
alter table public.invites add column if not exists email_sent_at timestamptz;
alter table public.invites add column if not exists email_status text check (email_status in ('sent', 'failed'));

create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid unique not null references public.invites(id) on delete cascade,
  answer text not null check (answer in ('yes', 'no')),
  activity text,
  day text,
  time text,
  reason_chip text,
  reason_text text,
  dodged_no int not null default 0,
  seconds_to_answer int,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid references public.invites(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

-- one row per invite-creation attempt, keyed by a salted hash of the IP (never the raw IP)
create table if not exists public.rate_limits (
  id bigint generated always as identity primary key,
  key text not null,
  action text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_limits_lookup on public.rate_limits (action, key, created_at desc);

alter table public.invites enable row level security;
alter table public.responses enable row level security;
alter table public.reports enable row level security;
alter table public.rate_limits enable row level security;

-- let the server-side key (service_role) use the tables; the public stays locked out
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
