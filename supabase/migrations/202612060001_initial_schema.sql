-- Initial CapNest schema. FastAPI is the only app data client for now;
-- browser roles intentionally receive no direct table policies.

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('investor', 'founder', 'admin')),
  cnic text,
  kyc_status text not null default 'pending'
    check (kyc_status in ('pending', 'approved', 'rejected')),
  wallet_balance numeric(14, 2) not null default 0 check (wallet_balance >= 0),
  created_at timestamptz not null default now()
);

create table public.startups (
  id uuid primary key default gen_random_uuid(),
  founder_id uuid not null references public.users (id) on delete restrict,
  name text not null,
  tagline text not null,
  sector text not null,
  story text not null,
  funding_goal numeric(14, 2) not null check (funding_goal > 0),
  amount_raised numeric(14, 2) not null default 0 check (amount_raised >= 0),
  equity_offered numeric(7, 4) not null check (equity_offered > 0 and equity_offered <= 100),
  status text not null default 'pending'
    check (status in ('draft', 'pending', 'active', 'rejected', 'funded')),
  pitch_deck_url text,
  created_at timestamptz not null default now()
);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  title text not null,
  description text not null,
  fund_percentage numeric(7, 4) not null check (fund_percentage > 0 and fund_percentage <= 100),
  status text not null default 'pending'
    check (status in ('pending', 'submitted', 'approved', 'rejected')),
  order_index integer not null check (order_index >= 1),
  proof_url text,
  rejection_reason text,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (startup_id, order_index)
);

create table public.investments (
  id uuid primary key default gen_random_uuid(),
  investor_id uuid not null references public.users (id) on delete restrict,
  startup_id uuid not null references public.startups (id) on delete restrict,
  amount_pkr numeric(14, 2) not null check (amount_pkr > 0),
  equity_percent numeric(9, 4) not null check (equity_percent > 0),
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete restrict,
  type text not null,
  amount_pkr numeric(14, 2) not null check (amount_pkr > 0),
  reference text,
  created_at timestamptz not null default now()
);

create index startups_founder_id_idx on public.startups (founder_id);
create index startups_status_created_at_idx on public.startups (status, created_at desc);
create index milestones_startup_order_idx on public.milestones (startup_id, order_index);
create index investments_investor_created_at_idx on public.investments (investor_id, created_at desc);
create index investments_startup_id_idx on public.investments (startup_id);
create index transactions_user_created_at_idx on public.transactions (user_id, created_at desc);

alter table public.users enable row level security;
alter table public.startups enable row level security;
alter table public.milestones enable row level security;
alter table public.investments enable row level security;
alter table public.transactions enable row level security;
