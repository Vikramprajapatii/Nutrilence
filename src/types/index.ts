export type AppRoute =
  | 'landing'
  | 'signin'
  | 'signup'
  | 'dashboard'
  | 'scanner'
  | 'results'
  | 'diary'
  | 'water'
  | 'progress'
  | 'settings'
  | 'subscription'
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'contact'
  | 'help'
  | 'admin';

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface FoodItemBreakdown {
  id: string;
  name: string;
  portion_size: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export type AnalysisStatus = 'food_detected' | 'no_food_detected' | 'uncertain_image';

export interface FoodAnalysisResult {
  id: string;
  food_name: string;
  portion_size: string;
  total_calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  items: FoodItemBreakdown[];
  image_url: string;
  analyzed_at: string;
  is_demo: boolean;
  confidence_score?: number;
  health_insights?: string[];
  // Non-food / uncertain-image metadata returned by the n8n workflow.
  status?: AnalysisStatus;
  success?: boolean;
  detected_object?: string;
  warning?: string;
}

export interface DiaryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: MealCategory;
  food_name: string;
  portion_size: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  image_url?: string;
  logged_at: string; // ISO string
  items?: FoodItemBreakdown[];
  is_demo?: boolean;
}

export interface WaterLog {
  id: string;
  date: string; // YYYY-MM-DD
  amount_ml: number;
  logged_at: string; // ISO string
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weight_kg: number;
  notes?: string;
}

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type NutritionGoalType = 'lose_weight' | 'maintain' | 'build_muscle';
export type UnitSystem = 'metric' | 'imperial';

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  height_cm: number;
  current_weight_kg: number;
  target_weight_kg: number;
  activity_level: ActivityLevel;
  goal_type: NutritionGoalType;
  unit_system: UnitSystem;
  daily_calorie_goal: number;
  daily_protein_goal_g: number;
  daily_carbs_goal_g: number;
  daily_fat_goal_g: number;
  daily_water_goal_ml: number;
  workouts_per_week?: number;
  is_auto_calculated_targets?: boolean;
  subscription_tier: 'free' | 'premium';
  /** ISO timestamp when the Pro plan lapses; null for Free accounts. */
  pro_expires_at?: string | null;
  is_authenticated: boolean;
  is_demo_mode: boolean;
  created_at: string;
}
