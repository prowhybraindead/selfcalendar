-- Phase 1 core schema for Self Calendar
-- Security model: all data access goes through backend service role + personal access token checks.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  currency text not null,
  amount numeric(12,2) not null check (amount > 0),
  start_date timestamptz not null,
  cycle_value integer not null check (cycle_value > 0),
  cycle_type text not null check (cycle_type in ('day', 'month', 'year')),
  payment_method text,
  description text,
  reminder_offsets jsonb default '[]'::jsonb,
  next_renew_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  event_date timestamptz not null,
  event_time time,
  category text,
  description text,
  reminder_offsets jsonb default '[]'::jsonb,
  is_subscription_event boolean not null default false,
  subscription_id uuid references public.subscriptions(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action_type text not null,
  entity_type text not null,
  entity_id uuid,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  default_currency text not null default 'VND',
  enabled_currencies jsonb not null default '["VND", "USD", "EUR"]'::jsonb,
  notification_preferences jsonb default '{}'::jsonb,
  appearance jsonb default '{}'::jsonb,
  personal_access_token_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user_next_renew
  on public.subscriptions (user_id, next_renew_date);

create index if not exists idx_subscriptions_user_created
  on public.subscriptions (user_id, created_at desc);

create index if not exists idx_timeline_events_user_date
  on public.timeline_events (user_id, event_date);

create index if not exists idx_activity_log_user_created
  on public.activity_log (user_id, created_at desc);

create index if not exists idx_user_settings_user
  on public.user_settings (user_id);

create trigger trg_subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

create trigger trg_timeline_events_set_updated_at
before update on public.timeline_events
for each row execute function public.set_updated_at();

create trigger trg_user_settings_set_updated_at
before update on public.user_settings
for each row execute function public.set_updated_at();

alter table public.subscriptions enable row level security;
alter table public.timeline_events enable row level security;
alter table public.activity_log enable row level security;
alter table public.user_settings enable row level security;

-- Service role only: frontend cannot directly access table data.
create policy "subscriptions_service_role_only"
on public.subscriptions
for all
using ((auth.jwt() ->> 'role') = 'service_role')
with check ((auth.jwt() ->> 'role') = 'service_role');

create policy "timeline_events_service_role_only"
on public.timeline_events
for all
using ((auth.jwt() ->> 'role') = 'service_role')
with check ((auth.jwt() ->> 'role') = 'service_role');

create policy "activity_log_service_role_only"
on public.activity_log
for all
using ((auth.jwt() ->> 'role') = 'service_role')
with check ((auth.jwt() ->> 'role') = 'service_role');

create policy "user_settings_service_role_only"
on public.user_settings
for all
using ((auth.jwt() ->> 'role') = 'service_role')
with check ((auth.jwt() ->> 'role') = 'service_role');
