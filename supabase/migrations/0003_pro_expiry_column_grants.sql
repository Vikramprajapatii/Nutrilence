-- Corrective grant fix for the Pro-expiry lockdown.
--
-- A table-level GRANT UPDATE covers every column and cannot be narrowed by a
-- column-level REVOKE, so the `revoke update (subscription_tier, pro_expires_at)`
-- in 0002 was a no-op. Re-grant UPDATE at the COLUMN level for every profile
-- column EXCEPT the two subscription columns, so 'authenticated' keeps normal
-- profile editing but can no longer write subscription_tier / pro_expires_at.
revoke update on public.profiles from authenticated;

do $$
declare
  v_cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into v_cols
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'profiles'
    and column_name not in ('subscription_tier', 'pro_expires_at');

  if v_cols is not null then
    execute format('grant update (%s) on public.profiles to authenticated', v_cols);
  end if;
end $$;
