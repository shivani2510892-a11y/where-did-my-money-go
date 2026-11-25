-- Money Manager schema: per-user budgets and transactions, locked down with RLS.
-- Run in Supabase Dashboard → SQL Editor (safe to re-run).

-- ---------------------------------------------------------------------------
-- budgets: one row per category allocation for a user.
-- The app's total budget is the sum of `allocated` across a user's rows.
-- ---------------------------------------------------------------------------
create table if not exists public.budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_key text not null check (char_length(category_key) between 1 and 64),
  name         text not null check (char_length(name) between 1 and 64),
  emoji        text,
  color        text,
  allocated    numeric(12, 2) not null default 0 check (allocated >= 0),
  priority     text not null default 'MEDIUM' check (priority in ('HIGH', 'MEDIUM', 'LOW')),
  period       text not null default 'monthly' check (period in ('weekly', 'monthly')),
  is_custom    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, category_key)
);

-- ---------------------------------------------------------------------------
-- transactions: individual expenses.
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_key text not null check (char_length(category_key) between 1 and 64),
  amount       numeric(12, 2) not null check (amount > 0),
  description  text check (char_length(description) <= 500),
  occurred_on  date not null default current_date,
  created_at   timestamptz not null default now()
);

create index if not exists transactions_user_date_idx on public.transactions (user_id, occurred_on desc);

-- Keep budgets.updated_at current.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists budgets_set_updated_at on public.budgets;
create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-Level Security: authenticated users can only touch their own rows.
-- Anonymous (signed-out) clients get no access at all.
-- ---------------------------------------------------------------------------
alter table public.budgets      enable row level security;
alter table public.transactions enable row level security;

revoke all on public.budgets, public.transactions from anon;
grant select, insert, update, delete on public.budgets, public.transactions to authenticated;

-- budgets policies
drop policy if exists "budgets_select_own" on public.budgets;
drop policy if exists "budgets_insert_own" on public.budgets;
drop policy if exists "budgets_update_own" on public.budgets;
drop policy if exists "budgets_delete_own" on public.budgets;

create policy "budgets_select_own" on public.budgets
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "budgets_insert_own" on public.budgets
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "budgets_update_own" on public.budgets
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);  -- blocks reassigning a row to another user

create policy "budgets_delete_own" on public.budgets
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- transactions policies
drop policy if exists "transactions_select_own" on public.transactions;
drop policy if exists "transactions_insert_own" on public.transactions;
drop policy if exists "transactions_update_own" on public.transactions;
drop policy if exists "transactions_delete_own" on public.transactions;

create policy "transactions_select_own" on public.transactions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "transactions_insert_own" on public.transactions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "transactions_update_own" on public.transactions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "transactions_delete_own" on public.transactions
  for delete to authenticated
  using ((select auth.uid()) = user_id);
