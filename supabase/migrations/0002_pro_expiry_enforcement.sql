-- Pro entitlement becomes time-bound on pro_expires_at.
-- Idempotent / safe to re-run.

-- 1) Authoritative runtime check -------------------------------------------
-- Pro is active ONLY when the plan is premium AND a future expiry exists.
create or replace function public.is_pro_active(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = p_uid
      and subscription_tier = 'premium'
      and pro_expires_at is not null
      and pro_expires_at > now()
  );
$$;

revoke all on function public.is_pro_active(uuid) from public;
grant execute on function public.is_pro_active(uuid) to authenticated;

-- 2) Scan-credit RPCs honour expiry ----------------------------------------
-- Same logic as before, but plan/limit are resolved through is_pro_active()
-- so an expired Pro user drops back to the 4/day Free cap immediately.
create or replace function public.get_scan_credits()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_date  date := (now() at time zone 'Asia/Kolkata')::date;
  v_plan  text;
  v_limit integer;
  v_used  integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_plan  := case when public.is_pro_active(v_uid) then 'premium' else 'free' end;
  v_limit := case when v_plan = 'premium' then 500 else 4 end;

  select scans_used into v_used
  from public.scan_usage
  where user_id = v_uid and usage_date = v_date;
  v_used := coalesce(v_used, 0);

  return jsonb_build_object(
    'plan', v_plan,
    'limit', v_limit,
    'used', v_used,
    'remaining', greatest(v_limit - v_used, 0),
    'usage_date', v_date
  );
end;
$$;

create or replace function public.consume_scan_credit()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_date  date := (now() at time zone 'Asia/Kolkata')::date;
  v_plan  text;
  v_limit integer;
  v_used  integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_plan  := case when public.is_pro_active(v_uid) then 'premium' else 'free' end;
  v_limit := case when v_plan = 'premium' then 500 else 4 end;

  -- Atomic reserve: the row-level lock plus the WHERE guard guarantee the cap
  -- can never be exceeded, even under concurrent calls.
  insert into public.scan_usage (user_id, usage_date, scans_used)
  values (v_uid, v_date, 1)
  on conflict (user_id, usage_date)
  do update set scans_used = public.scan_usage.scans_used + 1,
                updated_at = now()
  where public.scan_usage.scans_used < v_limit
  returning scans_used into v_used;

  if v_used is null then
    select scans_used into v_used
    from public.scan_usage
    where user_id = v_uid and usage_date = v_date;
    return jsonb_build_object(
      'allowed', false, 'plan', v_plan, 'limit', v_limit,
      'used', coalesce(v_used, 0), 'remaining', 0, 'usage_date', v_date
    );
  end if;

  return jsonb_build_object(
    'allowed', true, 'plan', v_plan, 'limit', v_limit,
    'used', v_used, 'remaining', greatest(v_limit - v_used, 0), 'usage_date', v_date
  );
end;
$$;

-- 3) Guard trigger: end-user API roles cannot touch subscription fields -----
-- Only the end-user roles ('authenticated' / 'anon') are constrained.
-- service_role (Payzapi webhook) and postgres (cron / migrations) are left
-- untouched, so legitimate server-side grants and reconciliation still work.
create or replace function public.guard_profile_subscription()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.subscription_tier := 'free';
      new.pro_expires_at := null;
    else
      new.subscription_tier := old.subscription_tier;
      new.pro_expires_at := old.pro_expires_at;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_subscription on public.profiles;
create trigger profiles_guard_subscription
  before insert or update on public.profiles
  for each row execute function public.guard_profile_subscription();

-- 4) Safe permission lockdown ----------------------------------------------
-- profiles: keep self read + normal profile editing; the two subscription
-- columns are removed from the updatable set.
revoke all on public.profiles from anon;
revoke all on public.profiles from authenticated;
grant select, insert, update on public.profiles to authenticated;
revoke update (subscription_tier, pro_expires_at) on public.profiles from authenticated;

-- payment_orders: owners may read their own rows only (writes via service role).
revoke all on public.payment_orders from anon;
revoke all on public.payment_orders from authenticated;
grant select on public.payment_orders to authenticated;

-- scan_usage: owners may read their own rows only (writes via SECURITY DEFINER RPCs).
revoke all on public.scan_usage from anon;
revoke all on public.scan_usage from authenticated;
grant select on public.scan_usage to authenticated;
