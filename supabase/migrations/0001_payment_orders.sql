-- Payzapi Pro payments: order ledger + Pro expiry column on the existing profiles table.
-- Idempotent so it is safe to re-run.

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  order_id text unique not null,
  client_order_id text,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric not null,
  status text not null default 'pending',
  utr text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists payment_orders_user_id_idx on public.payment_orders (user_id);

-- RLS stays ON. Writes happen only via the service role inside Edge Functions.
alter table public.payment_orders enable row level security;

drop policy if exists "users read own orders" on public.payment_orders;
create policy "users read own orders" on public.payment_orders
  for select using (auth.uid() = user_id);

grant select on public.payment_orders to authenticated;

-- Subscription expiry for the existing subscription_tier column.
alter table public.profiles add column if not exists pro_expires_at timestamptz;
