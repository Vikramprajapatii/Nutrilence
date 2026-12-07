-- Manual (admin / dashboard) plan assignment must also start the 30-day window.
--
-- Before this migration only the payment webhook set pro_expires_at. If an admin
-- flipped subscription_tier = 'premium' by hand in the Supabase dashboard,
-- pro_expires_at stayed null, so is_pro_active() returned false and the user got
-- NO Pro access despite showing "premium". This extends the existing guard
-- trigger so every non-client role keeps the plan and its validity in sync,
-- while the client-role lockdown is unchanged. Idempotent / safe to re-run.

create or replace function public.guard_profile_subscription()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- 1) End-user API roles can never touch subscription fields.
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.subscription_tier := 'free';
      new.pro_expires_at := null;
    else
      new.subscription_tier := old.subscription_tier;
      new.pro_expires_at := old.pro_expires_at;
    end if;
    return new;
  end if;

  -- 2) Server / admin roles (dashboard = postgres, webhook = service_role,
  --    cron = postgres): keep the 30-day validity in sync with the plan so an
  --    assigned plan always maps to real, enforceable access.
  if new.subscription_tier is distinct from 'premium' then
    -- Free carries no expiry.
    new.pro_expires_at := null;
  elsif new.pro_expires_at is null or new.pro_expires_at <= now() then
    -- Pro activated / assigned without a live expiry -> start a fresh 30 days.
    -- An explicit FUTURE expiry is preserved, so webhook renewals that pass an
    -- extended date are left untouched.
    new.pro_expires_at := now() + interval '30 days';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_subscription on public.profiles;
create trigger profiles_guard_subscription
  before insert or update on public.profiles
  for each row execute function public.guard_profile_subscription();
