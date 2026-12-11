import { DiaryEntry, UserProfile, WaterLog, WeightEntry } from '../types';
import sampleChickenSalad from '../assets/images/sample_chicken_salad_1793349370126.jpg';
import sampleSalmonQuinoa from '../assets/images/sample_salmon_quinoa_1793349371929.jpg';
import sampleAvocadoToast from '../assets/images/sample_avocado_toast_1793349372022.jpg';

export const DEFAULT_AVATAR = '/assets/images/default-avatar.svg';
export const SAMPLE_CHICKEN_SALAD = sampleChickenSalad;
export const SAMPLE_SALMON_QUINOA = sampleSalmonQuinoa;
export const SAMPLE_AVOCADO_TOAST = sampleAvocadoToast;
export const NUTRILENS_LOGO = '/assets/aistudio/NutriLens_Food_Scanning_Logo_1367c0a8.png';

const PROFILE_KEY = 'nutrilens_user_profile';
const DIARY_KEY = 'nutrilens_diary_entries';
const WATER_KEY = 'nutrilens_water_logs';
const WEIGHT_KEY = 'nutrilens_weight_entries';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export const INITIAL_USER_PROFILE: UserProfile = {
  id: 'usr_demo_101',
  email: 'alex.rivera@example.com',
  display_name: 'Alex Rivera',
  avatar_url: DEFAULT_AVATAR,
  age: 28,
  gender: 'female',
  height_cm: 168,
  current_weight_kg: 64.5,
  target_weight_kg: 61.0,
  activity_level: 'moderate',
  goal_type: 'lose_weight',
  unit_system: 'metric',
  daily_calorie_goal: 1850,
  daily_protein_goal_g: 115,
  daily_carbs_goal_g: 195,
  daily_fat_goal_g: 55,
  daily_water_goal_ml: 2500,
  subscription_tier: 'free',
  is_authenticated: true,
  is_demo_mode: true,
  created_at: new Date().toISOString(),
};

export const INITIAL_DIARY_ENTRIES: DiaryEntry[] = [
  {
    id: 'entry_today_1',
    date: getTodayDateString(),
    category: 'breakfast',
    food_name: 'Sourdough Avocado Toast & Poached Egg',
    portion_size: '1 slice (180g)',
    calories: 380,
    protein_g: 16,
    carbs_g: 34,
    fat_g: 22,
    image_url: SAMPLE_AVOCADO_TOAST,
    logged_at: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(),
    is_demo: true,
    items: [
      { id: 'item_1', name: 'Toasted Sourdough Bread', portion_size: '1 thick slice', calories: 150, protein_g: 5, carbs_g: 28, fat_g: 1 },
      { id: 'item_2', name: 'Fresh Hass Avocado Mash', portion_size: '1/2 medium avocado', calories: 160, protein_g: 2, carbs_g: 5, fat_g: 15 },
      { id: 'item_3', name: 'Poached Free-Range Egg', portion_size: '1 large egg', calories: 70, protein_g: 6, carbs_g: 1, fat_g: 5 },
    ],
  },
  {
    id: 'entry_today_2',
    date: getTodayDateString(),
    category: 'lunch',
    food_name: 'Grilled Herb Chicken & Grain Bowl',
    portion_size: '1 full bowl (340g)',
    calories: 520,
    protein_g: 44,
    carbs_g: 48,
    fat_g: 16,
    image_url: SAMPLE_CHICKEN_SALAD,
    logged_at: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
    is_demo: true,
    items: [
      { id: 'item_4', name: 'Grilled Chicken Breast', portion_size: '160g', calories: 260, protein_g: 38, carbs_g: 0, fat_g: 6 },
      { id: 'item_5', name: 'Brown Rice & Quinoa', portion_size: '120g', calories: 180, protein_g: 4, carbs_g: 38, fat_g: 3 },
      { id: 'item_6', name: 'Garden Veggies & Pepitas', portion_size: '60g', calories: 80, protein_g: 2, carbs_g: 10, fat_g: 7 },
    ],
  },
];

export const INITIAL_WATER_LOGS: WaterLog[] = [
  { id: 'w1', date: getTodayDateString(), amount_ml: 500, logged_at: new Date(Date.now() - 4 * 3600 * 1000).toISOString() },
  { id: 'w2', date: getTodayDateString(), amount_ml: 250, logged_at: new Date(Date.now() - 2.5 * 3600 * 1000).toISOString() },
  { id: 'w3', date: getTodayDateString(), amount_ml: 500, logged_at: new Date(Date.now() - 1 * 3600 * 1000).toISOString() },
];

export const INITIAL_WEIGHT_ENTRIES: WeightEntry[] = [
  { id: 'wt1', date: '2026-10-10', weight_kg: 66.2, notes: 'Starting fitness phase' },
  { id: 'wt2', date: '2026-10-17', weight_kg: 65.6, notes: 'Feeling higher energy' },
  { id: 'wt3', date: '2026-10-24', weight_kg: 65.0, notes: 'Steady progress' },
  { id: 'wt4', date: '2026-10-30', weight_kg: 64.5, notes: 'Weighed in early morning' },
];

export const storageService = {
  loadProfile(): UserProfile {
    try {
      const data = localStorage.getItem(PROFILE_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.warn('Could not read user profile from storage', e);
    }
    return INITIAL_USER_PROFILE;
  },

  saveProfile(profile: UserProfile): void {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch (e) {
      console.error('Failed to save profile', e);
    }
  },

  loadDiary(): DiaryEntry[] {
    try {
      const data = localStorage.getItem(DIARY_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.warn('Could not read diary from storage', e);
    }
    return INITIAL_DIARY_ENTRIES;
  },

  saveDiary(entries: DiaryEntry[]): void {
    try {
      localStorage.setItem(DIARY_KEY, JSON.stringify(entries));
    } catch (e) {
      console.error('Failed to save diary', e);
    }
  },

  loadWater(): WaterLog[] {
    try {
      const data = localStorage.getItem(WATER_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.warn('Could not read water logs from storage', e);
    }
    return INITIAL_WATER_LOGS;
  },

  saveWater(logs: WaterLog[]): void {
    try {
      localStorage.setItem(WATER_KEY, JSON.stringify(logs));
    } catch (e) {
      console.error('Failed to save water logs', e);
    }
  },

  loadWeight(): WeightEntry[] {
    try {
      const data = localStorage.getItem(WEIGHT_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.warn('Could not read weight entries from storage', e);
    }
    return INITIAL_WEIGHT_ENTRIES;
  },

  saveWeight(entries: WeightEntry[]): void {
    try {
      localStorage.setItem(WEIGHT_KEY, JSON.stringify(entries));
    } catch (e) {
      console.error('Failed to save weight entries', e);
    }
  },

  resetToDemo(): void {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(DIARY_KEY);
    localStorage.removeItem(WATER_KEY);
    localStorage.removeItem(WEIGHT_KEY);
  },
};
