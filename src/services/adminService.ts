import { supabase } from './supabaseClient';

/* ──────────────────────────────────────────────────────────────────────────
 * Super Admin data service.
 *
 * Every function here calls a SECURITY DEFINER RPC that re-verifies the caller
 * is the designated Super Admin on the server. The browser never holds the
 * Service Role Key and never reads cross-user rows directly — RLS is untouched.
 * ────────────────────────────────────────────────────────────────────────── */

export interface AdminIdentity {
  is_admin: boolean;
  email: string | null;
}

export interface AdminOverviewStats {
  total_users: number;
  free_users: number;
  pro_users: number;
  total_analyses: number;
  scans_today: number;
  total_payments: number;
  paid_payments: number;
  paid_amount: number;
  total_deletion_requests: number;
}

export interface AdminChartPoint {
  date: string;
  count: number;
}

export interface AdminRecentUser {
  id: string;
  email: string | null;
  display_name: string | null;
  registered_at: string;
  plan: 'free' | 'pro';
}

export interface AdminRecentPayment {
  order_id: string;
  amount: number;
  status: string;
  created_at: string;
  paid_at: string | null;
  email: string | null;
}

export interface AdminRecentDeletion {
  id: string;
  email: string;
  full_name: string | null;
  reason: string;
  status: string;
  requested_at: string;
  has_notification_error: boolean;
}

export interface AdminOverview {
  stats: AdminOverviewStats;
  registration_chart: AdminChartPoint[];
  analysis_chart: AdminChartPoint[];
  recent_users: AdminRecentUser[];
  recent_payments: AdminRecentPayment[];
  recent_deletions: AdminRecentDeletion[];
}

export interface AdminPaged<T> {
  items: T[];
  total: number;
}

export interface AdminUserRow {
  id: string;
  email: string | null;
  registered_at: string;
  display_name: string | null;
  avatar_url: string | null;
  subscription_tier: string | null;
  pro_expires_at: string | null;
  gender: string | null;
  age: number | null;
  height_cm: number | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
  goal_type: string | null;
  activity_level: string | null;
  onboarding_completed: boolean | null;
  is_pro: boolean;
}

export interface AdminFoodAnalysis {
  id: string;
  user_id: string;
  email: string | null;
  display_name: string | null;
  food_name: string | null;
  total_calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  image_url: string | null;
  confidence_score: number | null;
  analyzed_at: string;
}

export interface AdminDiaryEntry {
  id: string;
  user_id: string;
  email: string | null;
  display_name: string | null;
  date: string;
  category: string;
  food_name: string;
  portion_size: string | null;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  image_url: string | null;
  logged_at: string;
}

export interface AdminWaterLog {
  id: string;
  user_id: string;
  email: string | null;
  display_name: string | null;
  date: string;
  amount_ml: number;
  logged_at: string;
}

export interface AdminWeightEntry {
  id: string;
  user_id: string;
  email: string | null;
  display_name: string | null;
  date: string;
  weight_kg: number;
  notes: string | null;
}

export interface AdminScanUsage {
  id: string;
  user_id: string;
  email: string | null;
  display_name: string | null;
  usage_date: string;
  scans_used: number;
  is_pro: boolean;
  daily_limit: number;
}

export interface AdminPayment {
  id: string;
  order_id: string;
  client_order_id: string | null;
  user_id: string;
  email: string | null;
  display_name: string | null;
  amount: number;
  status: string;
  utr: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface AdminDeletionRequest {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  reason: string;
  feedback: string | null;
  status: string;
  requested_at: string;
  notified_at: string | null;
  notification_error: string | null;
}

export interface AdminWaterResult extends AdminPaged<AdminWaterLog> {
  summary: { total_ml: number; entries: number; distinct_days: number };
}
export interface AdminWeightResult extends AdminPaged<AdminWeightEntry> {
  trend: { date: string; avg_weight: number; entries: number }[];
}
export interface AdminScanResult extends AdminPaged<AdminScanUsage> {
  summary: { total_scans: number; active_days: number; distinct_users: number };
}
export interface AdminPaymentsResult extends AdminPaged<AdminPayment> {
  stats: { total: number; paid: number; pending: number; paid_amount: number };
}

// PostgREST treats an empty string as an argument value; normalise to null so
// the SQL `is null` branches take over and no rows are filtered unintentionally.
const nz = (v: string | null | undefined): string | null => {
  const t = (v ?? '').trim();
  return t === '' ? null : t;
};

interface Pager {
  limit?: number;
  offset?: number;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data as unknown as T;
}

export const adminService = {
  /** Server-verified identity. Only drives which UI entry points are shown. */
  async checkAdmin(): Promise<AdminIdentity> {
    return rpc<AdminIdentity>('admin_me', {});
  },

  async overview(): Promise<AdminOverview> {
    return rpc<AdminOverview>('admin_overview', {});
  },

  async users(
    opts: Pager & { search?: string; plan?: 'all' | 'free' | 'pro' } = {}
  ): Promise<AdminPaged<AdminUserRow>> {
    return rpc('admin_users', {
      p_search: nz(opts.search),
      p_plan: opts.plan && opts.plan !== 'all' ? opts.plan : null,
      p_limit: opts.limit ?? 20,
      p_offset: opts.offset ?? 0,
    });
  },

  async foodAnalyses(
    opts: Pager & { search?: string } = {}
  ): Promise<AdminPaged<AdminFoodAnalysis>> {
    return rpc('admin_food_analyses', {
      p_search: nz(opts.search),
      p_limit: opts.limit ?? 20,
      p_offset: opts.offset ?? 0,
    });
  },

  async diary(
    opts: Pager & { search?: string; dateFrom?: string; dateTo?: string; userId?: string } = {}
  ): Promise<AdminPaged<AdminDiaryEntry>> {
    return rpc('admin_diary', {
      p_search: nz(opts.search),
      p_date_from: nz(opts.dateFrom),
      p_date_to: nz(opts.dateTo),
      p_user_id: nz(opts.userId),
      p_limit: opts.limit ?? 20,
      p_offset: opts.offset ?? 0,
    });
  },

  async water(
    opts: Pager & { search?: string; dateFrom?: string; dateTo?: string; userId?: string } = {}
  ): Promise<AdminWaterResult> {
    return rpc('admin_water', {
      p_search: nz(opts.search),
      p_date_from: nz(opts.dateFrom),
      p_date_to: nz(opts.dateTo),
      p_user_id: nz(opts.userId),
      p_limit: opts.limit ?? 20,
      p_offset: opts.offset ?? 0,
    });
  },

  async weight(opts: Pager & { search?: string } = {}): Promise<AdminWeightResult> {
    return rpc('admin_weight', {
      p_search: nz(opts.search),
      p_limit: opts.limit ?? 20,
      p_offset: opts.offset ?? 0,
    });
  },

  async scanUsage(
    opts: Pager & { search?: string; dateFrom?: string; dateTo?: string } = {}
  ): Promise<AdminScanResult> {
    return rpc('admin_scan_usage', {
      p_search: nz(opts.search),
      p_date_from: nz(opts.dateFrom),
      p_date_to: nz(opts.dateTo),
      p_limit: opts.limit ?? 20,
      p_offset: opts.offset ?? 0,
    });
  },

  async payments(
    opts: Pager & { search?: string; status?: string } = {}
  ): Promise<AdminPaymentsResult> {
    return rpc('admin_payments', {
      p_search: nz(opts.search),
      p_status: opts.status && opts.status !== 'all' ? opts.status : null,
      p_limit: opts.limit ?? 20,
      p_offset: opts.offset ?? 0,
    });
  },

  async deletionRequests(
    opts: Pager & { search?: string; status?: string } = {}
  ): Promise<AdminPaged<AdminDeletionRequest>> {
    return rpc('admin_deletion_requests', {
      p_search: nz(opts.search),
      p_status: opts.status && opts.status !== 'all' ? opts.status : null,
      p_limit: opts.limit ?? 20,
      p_offset: opts.offset ?? 0,
    });
  },
};
