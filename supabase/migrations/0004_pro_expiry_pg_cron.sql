-- Scheduled Pro-expiry reconciliation.
--
-- Runtime gating (public.is_pro_active) already blocks Pro access the instant
-- pro_expires_at passes. This job keeps the stored subscription_tier consistent
-- within 15 minutes so a lapsed account reads 'free' everywhere.
create extension if not exists pg_cron;

select cron.schedule(
  'nutrilens-expire-pro',
  '*/15 * * * *',
  $job$
  update public.profiles
     set subscription_tier = 'free',
         updated_at = now()
   where subscription_tier = 'premium'
     and (pro_expires_at is null or pro_expires_at <= now());
  $job$
);
