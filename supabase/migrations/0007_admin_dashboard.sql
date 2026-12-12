-- Super Admin Dashboard — server-side authorization + cross-user read RPCs.
--
-- There is exactly ONE Super Admin, designated by email below. Authorization is
-- verified inside SECURITY DEFINER functions against Supabase Auth (auth.users),
-- never in the browser and never from an editable profile/role column. The
-- Service Role Key is never exposed to the frontend.
--
-- RLS is left completely untouched (no policy, table or column changes). These
-- functions deliberately run as their owner so they can read cross-user rows,
-- but each one first calls public.assert_admin(), which raises unless the caller
-- is the designated administrator. Access is granted to `authenticated` only.
--
-- Designated Super Admin (the ONLY authorized account):
--   vikramkumar73726@gmail.com

-- ─────────────────────────────────────────────────────────────────────────────
-- Admin identity + guard
-- ─────────────────────────────────────────────────────────────────────────────

-- DB-verified admin identity: resolves the caller (default auth.uid()) against
-- Supabase Auth. auth.jwt() is never trusted on its own; the row must exist.
create or replace function public.is_admin(p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = p_uid
      and lower(u.email) = 'vikramkumar73726@gmail.com'
  );
$$;

revoke all on function public.is_admin(uuid) from public;
grant execute on function public.is_admin(uuid) to authenticated;

-- Internal guard used by every admin read function. Not callable by clients.
create or replace function public.assert_admin()
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Access denied: administrator privileges required'
      using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.assert_admin() from public;

-- Identity probe for the UI (shows/hides admin entry points). The returned
-- flag is only a convenience — every data RPC re-checks independently.
create or replace function public.admin_me()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  select u.email into v_email from auth.users u where u.id = auth.uid();
  return jsonb_build_object(
    'is_admin', public.is_admin(),
    'email', v_email
  );
end;
$$;

revoke all on function public.admin_me() from public;
grant execute on function public.admin_me() to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Overview: statistics + charts + recent activity (all from live data)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_total_users bigint;
  v_free bigint;
  v_pro bigint;
  v_total_analyses bigint;
  v_scans_today bigint;
  v_total_payments bigint;
  v_paid_payments bigint;
  v_paid_amount numeric;
  v_total_deletions bigint;
  v_reg_chart jsonb;
  v_analysis_chart jsonb;
  v_recent_users jsonb;
  v_recent_payments jsonb;
  v_recent_deletions jsonb;
begin
  perform public.assert_admin();

  select count(*) into v_total_users from auth.users;

  select
    count(*) filter (where not public.is_pro_active(p.id)),
    count(*) filter (where public.is_pro_active(p.id))
  into v_free, v_pro
  from public.profiles p;

  select count(*) into v_total_analyses from public.food_analyses;

  select coalesce(sum(su.scans_used), 0) into v_scans_today
  from public.scan_usage su
  where su.usage_date = v_today;

  select
    count(*),
    count(*) filter (where po.status = 'paid'),
    coalesce(sum(po.amount) filter (where po.status = 'paid'), 0)
  into v_total_payments, v_paid_payments, v_paid_amount
  from public.payment_orders po;

  select count(*) into v_total_deletions from public.account_deletion_requests;

  -- New registrations, last 30 days (auth.users is the source of truth).
  select coalesce(jsonb_agg(jsonb_build_object('date', t.d, 'count', t.c) order by t.d), '[]'::jsonb)
  into v_reg_chart
  from (
    select gs::date as d, count(u.id) as c
    from generate_series(v_today - interval '29 day', v_today, interval '1 day') gs
    left join auth.users u on u.created_at::date = gs::date
    group by gs
  ) t;

  -- Food-analysis activity, last 14 days.
  select coalesce(jsonb_agg(jsonb_build_object('date', t.d, 'count', t.c) order by t.d), '[]'::jsonb)
  into v_analysis_chart
  from (
    select gs::date as d, count(a.id) as c
    from generate_series(v_today - interval '13 day', v_today, interval '1 day') gs
    left join public.food_analyses a on a.analyzed_at::date = gs::date
    group by gs
  ) t;

  select coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb)
  into v_recent_users
  from (
    select u.id, u.email, p.display_name, u.created_at as registered_at,
           case when public.is_pro_active(p.id) then 'pro' else 'free' end as plan
    from auth.users u
    left join public.profiles p on p.id = u.id
    order by u.created_at desc
    limit 5
  ) x;

  select coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb)
  into v_recent_payments
  from (
    select po.order_id, po.amount, po.status, po.created_at, po.paid_at, u.email
    from public.payment_orders po
    left join auth.users u on u.id = po.user_id
    order by po.created_at desc
    limit 5
  ) x;

  select coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb)
  into v_recent_deletions
  from (
    select r.id, r.email, r.full_name, r.reason, r.status, r.requested_at,
           (r.notification_error is not null) as has_notification_error
    from public.account_deletion_requests r
    order by r.requested_at desc
    limit 5
  ) x;

  return jsonb_build_object(
    'stats', jsonb_build_object(
      'total_users', v_total_users,
      'free_users', v_free,
      'pro_users', v_pro,
      'total_analyses', v_total_analyses,
      'scans_today', v_scans_today,
      'total_payments', v_total_payments,
      'paid_payments', v_paid_payments,
      'paid_amount', v_paid_amount,
      'total_deletion_requests', v_total_deletions
    ),
    'registration_chart', v_reg_chart,
    'analysis_chart', v_analysis_chart,
    'recent_users', v_recent_users,
    'recent_payments', v_recent_payments,
    'recent_deletions', v_recent_deletions
  );
end;
$$;

revoke all on function public.admin_overview() from public;
grant execute on function public.admin_overview() to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Users
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_users(
  p_search text default null,
  p_plan text default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_items jsonb;
begin
  perform public.assert_admin();

  with base as (
    select u.id, u.email, u.created_at as registered_at,
           p.display_name, p.avatar_url, p.subscription_tier, p.pro_expires_at,
           p.gender, p.age, p.height_cm, p.current_weight_kg, p.target_weight_kg,
           p.goal_type, p.activity_level, p.onboarding_completed,
           public.is_pro_active(p.id) as is_pro
    from auth.users u
    left join public.profiles p on p.id = u.id
    where (p_search is null or btrim(p_search) = ''
            or u.email ilike '%' || p_search || '%'
            or coalesce(p.display_name, '') ilike '%' || p_search || '%')
      and (p_plan is null or p_plan = '' or p_plan = 'all'
            or (p_plan = 'pro' and public.is_pro_active(p.id))
            or (p_plan = 'free' and not public.is_pro_active(p.id)))
  )
  select count(*) into v_total from base;

  with base as (
    select u.id, u.email, u.created_at as registered_at,
           p.display_name, p.avatar_url, p.subscription_tier, p.pro_expires_at,
           p.gender, p.age, p.height_cm, p.current_weight_kg, p.target_weight_kg,
           p.goal_type, p.activity_level, p.onboarding_completed,
           public.is_pro_active(p.id) as is_pro
    from auth.users u
    left join public.profiles p on p.id = u.id
    where (p_search is null or btrim(p_search) = ''
            or u.email ilike '%' || p_search || '%'
            or coalesce(p.display_name, '') ilike '%' || p_search || '%')
      and (p_plan is null or p_plan = '' or p_plan = 'all'
            or (p_plan = 'pro' and public.is_pro_active(p.id))
            or (p_plan = 'free' and not public.is_pro_active(p.id)))
  )
  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_items
  from (
    select * from base
    order by registered_at desc
    limit greatest(p_limit, 0) offset greatest(p_offset, 0)
  ) b;

  return jsonb_build_object('items', v_items, 'total', v_total);
end;
$$;

revoke all on function public.admin_users(text, text, integer, integer) from public;
grant execute on function public.admin_users(text, text, integer, integer) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Food analyses
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_food_analyses(
  p_search text default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_items jsonb;
begin
  perform public.assert_admin();

  with base as (
    select a.id, a.user_id, u.email, p.display_name, a.food_name,
           a.total_calories, a.protein_g, a.carbs_g, a.fat_g,
           a.image_url, a.confidence_score, a.analyzed_at
    from public.food_analyses a
    left join auth.users u on u.id = a.user_id
    left join public.profiles p on p.id = a.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(a.food_name, '') ilike '%' || p_search || '%'
            or coalesce(u.email, '') ilike '%' || p_search || '%')
  )
  select count(*) into v_total from base;

  with base as (
    select a.id, a.user_id, u.email, p.display_name, a.food_name,
           a.total_calories, a.protein_g, a.carbs_g, a.fat_g,
           a.image_url, a.confidence_score, a.analyzed_at
    from public.food_analyses a
    left join auth.users u on u.id = a.user_id
    left join public.profiles p on p.id = a.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(a.food_name, '') ilike '%' || p_search || '%'
            or coalesce(u.email, '') ilike '%' || p_search || '%')
  )
  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_items
  from (
    select * from base
    order by analyzed_at desc
    limit greatest(p_limit, 0) offset greatest(p_offset, 0)
  ) b;

  return jsonb_build_object('items', v_items, 'total', v_total);
end;
$$;

revoke all on function public.admin_food_analyses(text, integer, integer) from public;
grant execute on function public.admin_food_analyses(text, integer, integer) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Food diary
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_diary(
  p_search text default null,
  p_date_from date default null,
  p_date_to date default null,
  p_user_id uuid default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_items jsonb;
begin
  perform public.assert_admin();

  with base as (
    select d.id, d.user_id, u.email, p.display_name, d.date, d.category,
           d.food_name, d.portion_size, d.calories, d.protein_g, d.carbs_g,
           d.fat_g, d.image_url, d.logged_at
    from public.diary_entries d
    left join auth.users u on u.id = d.user_id
    left join public.profiles p on p.id = d.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(d.food_name, '') ilike '%' || p_search || '%'
            or coalesce(u.email, '') ilike '%' || p_search || '%')
      and (p_date_from is null or d.date >= p_date_from)
      and (p_date_to is null or d.date <= p_date_to)
      and (p_user_id is null or d.user_id = p_user_id)
  )
  select count(*) into v_total from base;

  with base as (
    select d.id, d.user_id, u.email, p.display_name, d.date, d.category,
           d.food_name, d.portion_size, d.calories, d.protein_g, d.carbs_g,
           d.fat_g, d.image_url, d.logged_at
    from public.diary_entries d
    left join auth.users u on u.id = d.user_id
    left join public.profiles p on p.id = d.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(d.food_name, '') ilike '%' || p_search || '%'
            or coalesce(u.email, '') ilike '%' || p_search || '%')
      and (p_date_from is null or d.date >= p_date_from)
      and (p_date_to is null or d.date <= p_date_to)
      and (p_user_id is null or d.user_id = p_user_id)
  )
  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_items
  from (
    select * from base
    order by date desc, logged_at desc
    limit greatest(p_limit, 0) offset greatest(p_offset, 0)
  ) b;

  return jsonb_build_object('items', v_items, 'total', v_total);
end;
$$;

revoke all on function public.admin_diary(text, date, date, uuid, integer, integer) from public;
grant execute on function public.admin_diary(text, date, date, uuid, integer, integer) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Water logs
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_water(
  p_search text default null,
  p_date_from date default null,
  p_date_to date default null,
  p_user_id uuid default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_items jsonb;
  v_summary jsonb;
begin
  perform public.assert_admin();

  with base as (
    select w.id, w.user_id, u.email, p.display_name, w.date, w.amount_ml, w.logged_at
    from public.water_logs w
    left join auth.users u on u.id = w.user_id
    left join public.profiles p on p.id = w.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(u.email, '') ilike '%' || p_search || '%'
            or coalesce(p.display_name, '') ilike '%' || p_search || '%')
      and (p_date_from is null or w.date >= p_date_from)
      and (p_date_to is null or w.date <= p_date_to)
      and (p_user_id is null or w.user_id = p_user_id)
  )
  select count(*) into v_total from base;

  with base as (
    select w.id, w.user_id, u.email, p.display_name, w.date, w.amount_ml, w.logged_at
    from public.water_logs w
    left join auth.users u on u.id = w.user_id
    left join public.profiles p on p.id = w.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(u.email, '') ilike '%' || p_search || '%'
            or coalesce(p.display_name, '') ilike '%' || p_search || '%')
      and (p_date_from is null or w.date >= p_date_from)
      and (p_date_to is null or w.date <= p_date_to)
      and (p_user_id is null or w.user_id = p_user_id)
  )
  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_items
  from (
    select * from base
    order by date desc, logged_at desc
    limit greatest(p_limit, 0) offset greatest(p_offset, 0)
  ) b;

  select jsonb_build_object(
    'total_ml', coalesce(sum(w.amount_ml), 0),
    'entries', count(*),
    'distinct_days', count(distinct w.date)
  )
  into v_summary
  from public.water_logs w
  where (p_date_from is null or w.date >= p_date_from)
    and (p_date_to is null or w.date <= p_date_to)
    and (p_user_id is null or w.user_id = p_user_id);

  return jsonb_build_object('items', v_items, 'total', v_total, 'summary', v_summary);
end;
$$;

revoke all on function public.admin_water(text, date, date, uuid, integer, integer) from public;
grant execute on function public.admin_water(text, date, date, uuid, integer, integer) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Weight tracking
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_weight(
  p_search text default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_items jsonb;
  v_trend jsonb;
begin
  perform public.assert_admin();

  with base as (
    select w.id, w.user_id, u.email, p.display_name, w.date, w.weight_kg, w.notes
    from public.weight_entries w
    left join auth.users u on u.id = w.user_id
    left join public.profiles p on p.id = w.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(u.email, '') ilike '%' || p_search || '%'
            or coalesce(p.display_name, '') ilike '%' || p_search || '%')
  )
  select count(*) into v_total from base;

  with base as (
    select w.id, w.user_id, u.email, p.display_name, w.date, w.weight_kg, w.notes
    from public.weight_entries w
    left join auth.users u on u.id = w.user_id
    left join public.profiles p on p.id = w.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(u.email, '') ilike '%' || p_search || '%'
            or coalesce(p.display_name, '') ilike '%' || p_search || '%')
  )
  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_items
  from (
    select * from base
    order by date desc
    limit greatest(p_limit, 0) offset greatest(p_offset, 0)
  ) b;

  -- Platform-wide daily average weight (all users) for the trend chart.
  select coalesce(jsonb_agg(jsonb_build_object(
           'date', t.date, 'avg_weight', t.avg_weight, 'entries', t.entries) order by t.date), '[]'::jsonb)
  into v_trend
  from (
    select w.date, round(avg(w.weight_kg)::numeric, 1) as avg_weight, count(*) as entries
    from public.weight_entries w
    group by w.date
    order by w.date
  ) t;

  return jsonb_build_object('items', v_items, 'total', v_total, 'trend', v_trend);
end;
$$;

revoke all on function public.admin_weight(text, integer, integer) from public;
grant execute on function public.admin_weight(text, integer, integer) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Scan usage
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_scan_usage(
  p_search text default null,
  p_date_from date default null,
  p_date_to date default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_items jsonb;
  v_summary jsonb;
begin
  perform public.assert_admin();

  with base as (
    select su.id, su.user_id, u.email, p.display_name, su.usage_date, su.scans_used,
           public.is_pro_active(su.user_id) as is_pro,
           case when public.is_pro_active(su.user_id) then 500 else 4 end as daily_limit
    from public.scan_usage su
    left join auth.users u on u.id = su.user_id
    left join public.profiles p on p.id = su.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(u.email, '') ilike '%' || p_search || '%'
            or coalesce(p.display_name, '') ilike '%' || p_search || '%')
      and (p_date_from is null or su.usage_date >= p_date_from)
      and (p_date_to is null or su.usage_date <= p_date_to)
  )
  select count(*) into v_total from base;

  with base as (
    select su.id, su.user_id, u.email, p.display_name, su.usage_date, su.scans_used,
           public.is_pro_active(su.user_id) as is_pro,
           case when public.is_pro_active(su.user_id) then 500 else 4 end as daily_limit
    from public.scan_usage su
    left join auth.users u on u.id = su.user_id
    left join public.profiles p on p.id = su.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(u.email, '') ilike '%' || p_search || '%'
            or coalesce(p.display_name, '') ilike '%' || p_search || '%')
      and (p_date_from is null or su.usage_date >= p_date_from)
      and (p_date_to is null or su.usage_date <= p_date_to)
  )
  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_items
  from (
    select * from base
    order by usage_date desc
    limit greatest(p_limit, 0) offset greatest(p_offset, 0)
  ) b;

  select jsonb_build_object(
    'total_scans', coalesce(sum(su.scans_used), 0),
    'active_days', count(*),
    'distinct_users', count(distinct su.user_id)
  )
  into v_summary
  from public.scan_usage su
  where (p_date_from is null or su.usage_date >= p_date_from)
    and (p_date_to is null or su.usage_date <= p_date_to);

  return jsonb_build_object('items', v_items, 'total', v_total, 'summary', v_summary);
end;
$$;

revoke all on function public.admin_scan_usage(text, date, date, integer, integer) from public;
grant execute on function public.admin_scan_usage(text, date, date, integer, integer) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Payments (read-only — PayZapi integration is never modified)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_payments(
  p_search text default null,
  p_status text default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_items jsonb;
  v_stats jsonb;
begin
  perform public.assert_admin();

  with base as (
    select po.id, po.order_id, po.client_order_id, po.user_id, u.email,
           p.display_name, po.amount, po.status, po.utr, po.created_at, po.paid_at
    from public.payment_orders po
    left join auth.users u on u.id = po.user_id
    left join public.profiles p on p.id = po.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(po.order_id, '') ilike '%' || p_search || '%'
            or coalesce(po.client_order_id, '') ilike '%' || p_search || '%'
            or coalesce(u.email, '') ilike '%' || p_search || '%'
            or coalesce(po.utr, '') ilike '%' || p_search || '%')
      and (p_status is null or p_status = '' or p_status = 'all' or po.status = p_status)
  )
  select count(*) into v_total from base;

  with base as (
    select po.id, po.order_id, po.client_order_id, po.user_id, u.email,
           p.display_name, po.amount, po.status, po.utr, po.created_at, po.paid_at
    from public.payment_orders po
    left join auth.users u on u.id = po.user_id
    left join public.profiles p on p.id = po.user_id
    where (p_search is null or btrim(p_search) = ''
            or coalesce(po.order_id, '') ilike '%' || p_search || '%'
            or coalesce(po.client_order_id, '') ilike '%' || p_search || '%'
            or coalesce(u.email, '') ilike '%' || p_search || '%'
            or coalesce(po.utr, '') ilike '%' || p_search || '%')
      and (p_status is null or p_status = '' or p_status = 'all' or po.status = p_status)
  )
  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_items
  from (
    select * from base
    order by created_at desc
    limit greatest(p_limit, 0) offset greatest(p_offset, 0)
  ) b;

  select jsonb_build_object(
    'total', count(*),
    'paid', count(*) filter (where po.status = 'paid'),
    'pending', count(*) filter (where po.status = 'pending'),
    'paid_amount', coalesce(sum(po.amount) filter (where po.status = 'paid'), 0)
  )
  into v_stats
  from public.payment_orders po;

  return jsonb_build_object('items', v_items, 'total', v_total, 'stats', v_stats);
end;
$$;

revoke all on function public.admin_payments(text, text, integer, integer) from public;
grant execute on function public.admin_payments(text, text, integer, integer) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Account deletion requests (read-only — deletion stays a manual process)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_deletion_requests(
  p_search text default null,
  p_status text default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_items jsonb;
begin
  perform public.assert_admin();

  with base as (
    select r.id, r.user_id, r.email, r.full_name, r.reason, r.feedback, r.status,
           r.requested_at, r.notified_at, r.notification_error
    from public.account_deletion_requests r
    where (p_search is null or btrim(p_search) = ''
            or coalesce(r.email, '') ilike '%' || p_search || '%'
            or coalesce(r.full_name, '') ilike '%' || p_search || '%')
      and (p_status is null or p_status = '' or p_status = 'all' or r.status = p_status)
  )
  select count(*) into v_total from base;

  with base as (
    select r.id, r.user_id, r.email, r.full_name, r.reason, r.feedback, r.status,
           r.requested_at, r.notified_at, r.notification_error
    from public.account_deletion_requests r
    where (p_search is null or btrim(p_search) = ''
            or coalesce(r.email, '') ilike '%' || p_search || '%'
            or coalesce(r.full_name, '') ilike '%' || p_search || '%')
      and (p_status is null or p_status = '' or p_status = 'all' or r.status = p_status)
  )
  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_items
  from (
    select * from base
    order by requested_at desc
    limit greatest(p_limit, 0) offset greatest(p_offset, 0)
  ) b;

  return jsonb_build_object('items', v_items, 'total', v_total);
end;
$$;

revoke all on function public.admin_deletion_requests(text, text, integer, integer) from public;
grant execute on function public.admin_deletion_requests(text, text, integer, integer) to authenticated;
