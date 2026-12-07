import { supabase } from './supabaseClient';
import type {
  DiaryEntry,
  FoodAnalysisResult,
  MealCategory,
  UserProfile,
  WaterLog,
  WeightEntry,
} from '../types';

/* ──────────────────────────────────────────────────────────────────────────
 * Row shapes returned by Supabase (snake_case, DB types).
 * ────────────────────────────────────────────────────────────────────────── */

export interface ProfileRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  age: number | null;
  gender: string | null;
  height_cm: number | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
  activity_level: string | null;
  goal_type: string | null;
  unit_system: string | null;
  daily_calorie_goal: number | null;
  daily_protein_goal_g: number | null;
  daily_carbs_goal_g: number | null;
  daily_fat_goal_g: number | null;
  daily_water_goal_ml: number | null;
  subscription_tier: string | null;
  pro_expires_at: string | null;
  onboarding_completed: boolean | null;
  created_at: string | null;
  updated_at: string | null;
}

interface DiaryRow {
  id: string;
  date: string;
  category: string;
  food_name: string;
  portion_size: string | null;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  image_url: string | null;
  items: DiaryEntry['items'] | null;
  is_demo: boolean | null;
  logged_at: string;
}

interface WaterRow {
  id: string;
  date: string;
  amount_ml: number;
  logged_at: string;
}

interface WeightRow {
  id: string;
  date: string;
  weight_kg: number;
  notes: string | null;
}

/**
 * Result of the server-side scan-credit RPCs. All values are computed in the
 * database (never sent by the client), so plan/limit cannot be spoofed.
 */
export interface ScanCredits {
  plan: 'free' | 'premium';
  limit: number;
  used: number;
  remaining: number;
  usage_date: string;
}

export interface ScanCreditConsumption extends ScanCredits {
  allowed: boolean;
}

/* ──────────────────────────────────────────────────────────────────────────
 * Mapping helpers (DB rows ↔ app models)
 * ────────────────────────────────────────────────────────────────────────── */

const num = (v: number | null | undefined, fallback = 0): number =>
  v === null || v === undefined ? fallback : Number(v);

/**
 * Pro entitlement is time-bound: a 'premium' row only counts while its
 * pro_expires_at is in the future. Mirrors the server-side
 * public.is_pro_active() check so the UI can never present a lapsed plan as Pro.
 */
export function isProActive(proExpiresAt: string | null | undefined): boolean {
  if (!proExpiresAt) return false;
  const ts = Date.parse(proExpiresAt);
  return Number.isFinite(ts) && ts > Date.now();
}

export function profileRowToProfile(row: ProfileRow, base: UserProfile): UserProfile {
  return {
    ...base,
    id: row.id,
    display_name: row.display_name ?? base.display_name,
    avatar_url: row.avatar_url ?? base.avatar_url,
    age: num(row.age, base.age),
    gender: (row.gender as UserProfile['gender']) ?? base.gender,
    height_cm: num(row.height_cm, base.height_cm),
    current_weight_kg: num(row.current_weight_kg, base.current_weight_kg),
    target_weight_kg: num(row.target_weight_kg, base.target_weight_kg),
    activity_level: (row.activity_level as UserProfile['activity_level']) ?? base.activity_level,
    goal_type: (row.goal_type as UserProfile['goal_type']) ?? base.goal_type,
    unit_system: (row.unit_system as UserProfile['unit_system']) ?? base.unit_system,
    daily_calorie_goal: num(row.daily_calorie_goal, base.daily_calorie_goal),
    daily_protein_goal_g: num(row.daily_protein_goal_g, base.daily_protein_goal_g),
    daily_carbs_goal_g: num(row.daily_carbs_goal_g, base.daily_carbs_goal_g),
    daily_fat_goal_g: num(row.daily_fat_goal_g, base.daily_fat_goal_g),
    daily_water_goal_ml: num(row.daily_water_goal_ml, base.daily_water_goal_ml),
    subscription_tier:
      row.subscription_tier === 'premium' && isProActive(row.pro_expires_at)
        ? 'premium'
        : 'free',
    pro_expires_at: row.pro_expires_at,
    is_authenticated: true,
    is_demo_mode: false,
    created_at: row.created_at ?? base.created_at,
  };
}

/**
 * Only the columns that map to the profiles table (excludes auth/demo flags).
 * Subscription columns are deliberately omitted: the client must never write
 * subscription_tier / pro_expires_at (enforced server-side too).
 */
export function profilePatchToRow(patch: Partial<UserProfile>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  const keys: (keyof UserProfile)[] = [
    'display_name', 'avatar_url', 'age', 'gender', 'height_cm', 'current_weight_kg',
    'target_weight_kg', 'activity_level', 'goal_type', 'unit_system',
    'daily_calorie_goal', 'daily_protein_goal_g', 'daily_carbs_goal_g',
    'daily_fat_goal_g', 'daily_water_goal_ml',
  ];
  for (const k of keys) {
    if (patch[k] !== undefined) row[k] = patch[k];
  }
  return row;
}

function diaryRowToEntry(row: DiaryRow): DiaryEntry {
  return {
    id: row.id,
    date: row.date,
    category: row.category as MealCategory,
    food_name: row.food_name,
    portion_size: row.portion_size ?? '',
    calories: num(row.calories),
    protein_g: num(row.protein_g),
    carbs_g: num(row.carbs_g),
    fat_g: num(row.fat_g),
    image_url: row.image_url ?? undefined,
    items: row.items ?? undefined,
    is_demo: row.is_demo ?? false,
    logged_at: row.logged_at,
  };
}

/* ──────────────────────────────────────────────────────────────────────────
 * Storage helpers
 * ────────────────────────────────────────────────────────────────────────── */

function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(';base64,');
  const contentType = meta.split(':')[1] || 'image/jpeg';
  const raw = window.atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Blob([bytes], { type: contentType });
}

/* ──────────────────────────────────────────────────────────────────────────
 * Public data service
 * ────────────────────────────────────────────────────────────────────────── */

export const supabaseDataService = {
  /* ---------- profiles ---------- */
  async fetchProfile(userId: string): Promise<ProfileRow | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return (data as ProfileRow) ?? null;
  },

  async upsertProfile(userId: string, patch: Partial<UserProfile>): Promise<void> {
    const row = profilePatchToRow(patch);
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...row }, { onConflict: 'id' });
    if (error) throw error;
  },

  async markOnboardingComplete(userId: string, completed: boolean): Promise<void> {
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: userId, onboarding_completed: completed }, { onConflict: 'id' });
    if (error) throw error;
  },

  /* ---------- diary ---------- */
  async fetchDiary(userId: string): Promise<DiaryEntry[]> {
    const { data, error } = await supabase
      .from('diary_entries')
      .select('*')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false });
    if (error) throw error;
    return (data as DiaryRow[]).map(diaryRowToEntry);
  },

  async upsertDiary(userId: string, entry: DiaryEntry): Promise<void> {
    const { error } = await supabase.from('diary_entries').upsert(
      {
        id: entry.id,
        user_id: userId,
        date: entry.date,
        category: entry.category,
        food_name: entry.food_name,
        portion_size: entry.portion_size,
        calories: entry.calories,
        protein_g: entry.protein_g,
        carbs_g: entry.carbs_g,
        fat_g: entry.fat_g,
        image_url: entry.image_url ?? null,
        items: entry.items ?? null,
        is_demo: entry.is_demo ?? false,
        logged_at: entry.logged_at,
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
  },

  async updateDiary(id: string, patch: Partial<DiaryEntry>): Promise<void> {
    const row: Record<string, unknown> = {};
    if (patch.category !== undefined) row.category = patch.category;
    if (patch.food_name !== undefined) row.food_name = patch.food_name;
    if (patch.portion_size !== undefined) row.portion_size = patch.portion_size;
    if (patch.calories !== undefined) row.calories = patch.calories;
    if (patch.protein_g !== undefined) row.protein_g = patch.protein_g;
    if (patch.carbs_g !== undefined) row.carbs_g = patch.carbs_g;
    if (patch.fat_g !== undefined) row.fat_g = patch.fat_g;
    if (patch.image_url !== undefined) row.image_url = patch.image_url;
    if (patch.items !== undefined) row.items = patch.items;
    if (Object.keys(row).length === 0) return;
    const { error } = await supabase.from('diary_entries').update(row).eq('id', id);
    if (error) throw error;
  },

  async deleteDiary(id: string): Promise<void> {
    const { error } = await supabase.from('diary_entries').delete().eq('id', id);
    if (error) throw error;
  },

  /* ---------- water ---------- */
  async fetchWater(userId: string): Promise<WaterLog[]> {
    const { data, error } = await supabase
      .from('water_logs')
      .select('*')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false });
    if (error) throw error;
    return (data as WaterRow[]).map((r) => ({
      id: r.id,
      date: r.date,
      amount_ml: num(r.amount_ml),
      logged_at: r.logged_at,
    }));
  },

  async upsertWater(userId: string, log: WaterLog): Promise<void> {
    const { error } = await supabase.from('water_logs').upsert(
      {
        id: log.id,
        user_id: userId,
        date: log.date,
        amount_ml: log.amount_ml,
        logged_at: log.logged_at,
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
  },

  async deleteWater(id: string): Promise<void> {
    const { error } = await supabase.from('water_logs').delete().eq('id', id);
    if (error) throw error;
  },

  /* ---------- weight ---------- */
  async fetchWeight(userId: string): Promise<WeightEntry[]> {
    const { data, error } = await supabase
      .from('weight_entries')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: true });
    if (error) throw error;
    return (data as WeightRow[]).map((r) => ({
      id: r.id,
      date: r.date,
      weight_kg: num(r.weight_kg),
      notes: r.notes ?? undefined,
    }));
  },

  async upsertWeight(userId: string, entry: WeightEntry): Promise<void> {
    const { error } = await supabase.from('weight_entries').upsert(
      {
        id: entry.id,
        user_id: userId,
        date: entry.date,
        weight_kg: entry.weight_kg,
        notes: entry.notes ?? null,
      },
      { onConflict: 'user_id,date' }
    );
    if (error) throw error;
  },

  async deleteWeight(id: string): Promise<void> {
    const { error } = await supabase.from('weight_entries').delete().eq('id', id);
    if (error) throw error;
  },

  /* ---------- storage ---------- */
  /**
   * Upload a meal photo and return its public URL.
   * Accepts a data URL or Blob; non-data URLs (existing assets/links) pass through.
   */
  async uploadFoodImage(userId: string, source: string | Blob): Promise<string> {
    if (typeof source === 'string' && !source.startsWith('data:')) return source;

    const blob = typeof source === 'string' ? dataUrlToBlob(source) : source;
    const ext = blob.type.includes('png') ? 'png' : 'jpg';
    const path = `${userId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from('food-images')
      .upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
    if (error) throw error;

    const { data } = supabase.storage.from('food-images').getPublicUrl(path);
    return data.publicUrl;
  },

  /**
   * Upload a profile picture to the existing `food-images` storage bucket
   * (owned folder `${userId}/avatar_*`) and return its public URL.
   */
  async uploadAvatar(userId: string, source: string | Blob): Promise<string> {
    const blob = typeof source === 'string' ? dataUrlToBlob(source) : source;
    const ext = blob.type.includes('png') ? 'png' : 'jpg';
    const path = `${userId}/avatar_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from('food-images')
      .upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: true });
    if (error) throw error;

    const { data } = supabase.storage.from('food-images').getPublicUrl(path);
    return data.publicUrl;
  },

  /* ---------- AI analysis cache ---------- */
  async cacheAnalysis(userId: string, result: FoodAnalysisResult): Promise<void> {
    const { error } = await supabase.from('food_analyses').upsert(
      {
        id: result.id,
        user_id: userId,
        image_url: result.image_url ?? null,
        food_name: result.food_name,
        total_calories: result.total_calories,
        protein_g: result.protein_g,
        carbs_g: result.carbs_g,
        fat_g: result.fat_g,
        result: result,
        confidence_score: result.confidence_score ?? null,
        health_insights: result.health_insights ?? null,
        analyzed_at: result.analyzed_at,
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
  },

  /* ---------- scan credits (server-authoritative, Asia/Kolkata daily reset) ---------- */
  /**
   * Read the caller's daily credit state. Plan + limit are resolved inside the
   * database from the profile's subscription, so the frontend cannot influence them.
   */
  async getScanCredits(): Promise<ScanCredits> {
    const { data, error } = await supabase.rpc('get_scan_credits');
    if (error) throw error;
    return data as unknown as ScanCredits;
  },

  /**
   * Atomically consume one credit for the current Indian calendar day.
   * Only call this after a successful food analysis — failures must not deduct.
   * Returns `allowed: false` (with remaining = 0) when the daily cap is reached.
   */
  async consumeScanCredit(): Promise<ScanCreditConsumption> {
    const { data, error } = await supabase.rpc('consume_scan_credit');
    if (error) throw error;
    return data as unknown as ScanCreditConsumption;
  },

  /* ---------- realtime ---------- */
  /**
   * Subscribe to live changes on the signed-in user's own rows and invoke
   * `onChange` whenever any of them is inserted/updated/deleted.
   *
   * Realtime Postgres Changes enforces RLS, so only rows this user is allowed to
   * read are delivered (and the server-side filters narrow it further). Returns
   * an unsubscribe function — call it on sign-out or unmount to close the socket
   * subscription and avoid leaks.
   */
  subscribeToUserData(userId: string, onChange: () => void): () => void {
    const channel = supabase
      .channel(`nutrilens-user-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'diary_entries', filter: `user_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'water_logs', filter: `user_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'weight_entries', filter: `user_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'scan_usage', filter: `user_id=eq.${userId}` },
        onChange
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};
