-- Manual account deletion request queue.
--
-- Deletion is MANUAL ONLY. This table simply records a user's request; the
-- owner is notified by email (Edge Function `account-deletion-request`) and
-- reviews / deletes the account by hand. Nothing here — or anywhere in the
-- app — ever deletes a user automatically.
--
-- Idempotent so it is safe to re-run.

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  reason text not null,
  feedback text,
  status text not null default 'pending',
  requested_at timestamptz not null default now(),
  -- Notification bookkeeping: did the owner email actually go out?
  notified_at timestamptz,
  notification_error text,
  constraint account_deletion_requests_reason_check check (
    reason in (
      'I no longer need NutriLens.',
      'I am switching to another service.',
      'I am facing technical issues.',
      'Privacy concerns.',
      'Other.'
    )
  ),
  constraint account_deletion_requests_status_check check (
    status in ('pending', 'reviewed', 'deleted', 'rejected')
  )
);

create index if not exists account_deletion_requests_user_id_idx
  on public.account_deletion_requests (user_id);

-- At most ONE active (pending) request per user. Finished rows keep their
-- status and are unconstrained, so a user can only re-request after the owner
-- has moved the previous request out of 'pending'.
create unique index if not exists account_deletion_requests_one_pending_idx
  on public.account_deletion_requests (user_id)
  where status = 'pending';

-- ── Row Level Security ──────────────────────────────────────────────────────
alter table public.account_deletion_requests enable row level security;

-- Users may read ONLY their own requests.
drop policy if exists "users read own deletion requests" on public.account_deletion_requests;
create policy "users read own deletion requests" on public.account_deletion_requests
  for select to authenticated
  using (auth.uid() = user_id);

-- Users may insert a request ONLY for themselves. The trigger below also
-- overwrites user_id/email/full_name, so a spoofed request body cannot succeed.
drop policy if exists "users insert own deletion requests" on public.account_deletion_requests;
create policy "users insert own deletion requests" on public.account_deletion_requests
  for insert to authenticated
  with check (auth.uid() = user_id);

-- Intentionally NO update / delete policies: end users can never change a
-- request's status nor remove it. Only the service-role (server) can.

grant select, insert on public.account_deletion_requests to authenticated;
-- Supabase grants ALL privileges to anon/authenticated on new public tables by
-- default, so explicitly strip everything else: users must never be able to
-- change a request's status or delete a request. RLS enforces this too, but
-- the privilege-level revoke is defence in depth.
revoke update, delete, truncate, references, trigger
  on public.account_deletion_requests from anon, authenticated;

-- ── Server-side identity derivation ─────────────────────────────────────────
-- The client is never trusted with identity. When the insert comes from an
-- end user (verified JWT -> auth.uid() is set), we overwrite user_id with that
-- id and look up the email / name from auth.users / profiles. Status and
-- notification bookkeeping are always forced server-side. Service-role
-- inserts (auth.uid() is null) are left untouched so the Edge Function can
-- perform administrative writes.
--
-- Note: this function is SECURITY DEFINER (it must read auth.users, which the
-- authenticated role cannot). Inside a SECURITY DEFINER function `current_user`
-- is the owner, so we must detect the caller through auth.uid() — which comes
-- from the JWT claims set by PostgREST and cannot be forged by the client.
create or replace function public.enforce_deletion_request_identity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is not null then
    new.user_id := v_uid;
    select u.email into new.email from auth.users u where u.id = v_uid;
    select p.display_name into new.full_name from public.profiles p where p.id = v_uid;
  end if;

  -- Clients can never dictate status or notification bookkeeping.
  new.status := 'pending';
  new.notified_at := null;
  new.notification_error := null;
  new.requested_at := now();

  return new;
end;
$$;

drop trigger if exists account_deletion_requests_identity on public.account_deletion_requests;
create trigger account_deletion_requests_identity
  before insert on public.account_deletion_requests
  for each row execute function public.enforce_deletion_request_identity();
