import { ActivityLevel, NutritionGoalType } from '../types';

export interface NutritionCalculatorInputs {
  age: number;
  gender: 'male' | 'female' | 'other';
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg?: number;
  workoutsPerWeek: number; // 0 to 7
  activityLevel: ActivityLevel;
  goalType: NutritionGoalType;
}

export interface NutritionCalculationResult {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  proteinCalories: number;
  carbsCalories: number;
  fatCalories: number;
  activityMultiplier: number;
  isMinor: boolean;
  notes: string;
}

/**
 * Deterministic personalized nutrition calculation using Mifflin-St Jeor BMR,
 * TDEE with workout frequency factor, and internally consistent macronutrient splits.
 */
export function calculatePersonalizedNutrition(
  inputs: NutritionCalculatorInputs
): NutritionCalculationResult {
  const {
    age,
    gender,
    heightCm,
    currentWeightKg,
    targetWeightKg,
    workoutsPerWeek,
    activityLevel,
    goalType,
  } = inputs;

  const validAge = Math.max(10, Math.min(100, age || 25));
  const validWeight = Math.max(30, Math.min(250, currentWeightKg || 65));
  const validHeight = Math.max(100, Math.min(230, heightCm || 170));
  const validWorkouts = Math.max(0, Math.min(7, workoutsPerWeek ?? 3));
  const isMinor = validAge < 18;

  // 1. Mifflin-St Jeor Equation for BMR (Basal Metabolic Rate)
  let bmr: number;
  if (gender === 'male') {
    bmr = 10 * validWeight + 6.25 * validHeight - 5 * validAge + 5;
  } else if (gender === 'female') {
    bmr = 10 * validWeight + 6.25 * validHeight - 5 * validAge - 161;
  } else {
    // Other / Non-binary: midpoint reference
    bmr = 10 * validWeight + 6.25 * validHeight - 5 * validAge - 78;
  }
  bmr = Math.round(bmr);

  // 2. TDEE Activity Multiplier based on daily NEAT + weekly workouts
  const baseMultipliers: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.28,
    moderate: 1.36,
    active: 1.45,
    very_active: 1.55,
  };

  const baseMultiplier = baseMultipliers[activityLevel] || 1.2;
  // Each weekly workout session (approx. 45-60 min) adds ~0.065 to the activity coefficient
  const workoutModifier = validWorkouts * 0.065;
  const rawMultiplier = baseMultiplier + workoutModifier;
  const activityMultiplier = Math.min(2.1, Math.max(1.2, Number(rawMultiplier.toFixed(3))));

  // 3. TDEE (Total Daily Energy Expenditure)
  const tdee = Math.round(bmr * activityMultiplier);

  // 4. Goal-specific Calorie Target
  let baseTargetCalories: number;
  let notes = '';

  if (isMinor) {
    // Safety guidance: No caloric deficits for minors/adolescents
    baseTargetCalories = tdee;
    notes = 'Adolescent safe growth baseline: 100% of TDEE applied without caloric restriction.';
  } else {
    const minSafeCalories = gender === 'female' ? 1200 : 1500;

    if (goalType === 'lose_weight') {
      // Sustainable ~20% deficit (capped between 300 and 550 kcal)
      const deficit = Math.min(550, Math.max(300, Math.round(tdee * 0.20)));
      baseTargetCalories = Math.max(minSafeCalories, tdee - deficit);
      notes = `Calorie deficit target (-${tdee - baseTargetCalories} kcal below TDEE) for steady, healthy fat loss.`;
    } else if (goalType === 'build_muscle') {
      // Controlled lean surplus of ~10-12% of TDEE
      const surplus = Math.min(450, Math.max(200, Math.round(tdee * 0.12)));
      baseTargetCalories = tdee + surplus;
      notes = `Hypertrophy surplus (+${surplus} kcal above TDEE) for muscle repair and growth.`;
    } else {
      baseTargetCalories = tdee;
      notes = 'Maintenance target (100% of TDEE) to preserve current weight and vitality.';
    }
  }

  // 5. Macronutrient distribution (4 kcal/g protein, 4 kcal/g carbs, 9 kcal/g fat):
  // - Protein: 1.8g to 2.0g per kg body weight depending on goal and training
  let proteinFactor = 1.7;
  if (goalType === 'lose_weight' || goalType === 'build_muscle') {
    proteinFactor = validWorkouts >= 3 ? 2.0 : 1.85;
  }
  let proteinGrams = Math.round(validWeight * proteinFactor);
  // Keep protein within safe & realistic bounds (min 50g, max 35% of calories)
  proteinGrams = Math.max(50, Math.min(Math.round((baseTargetCalories * 0.35) / 4), proteinGrams));
  const proteinCalories = proteinGrams * 4;

  // - Fat: ~25% of target calories for healthy hormonal balance and essential fatty acids
  const fatCaloriesRaw = Math.round(baseTargetCalories * 0.25);
  const fatGrams = Math.max(30, Math.round(fatCaloriesRaw / 9));
  const fatCalories = fatGrams * 9;

  // - Carbohydrates: Remaining calories for glycogen and daily physical energy
  const remainingCaloriesForCarbs = Math.max(160, baseTargetCalories - (proteinCalories + fatCalories));
  const carbsGrams = Math.max(30, Math.round(remainingCaloriesForCarbs / 4));
  const carbsCalories = carbsGrams * 4;

  // 6. Guarantee 100% mathematical consistency: targetCalories = (P*4) + (C*4) + (F*9)
  const finalConsistentCalories = proteinCalories + carbsCalories + fatCalories;

  return {
    bmr,
    tdee,
    targetCalories: finalConsistentCalories,
    proteinGrams,
    carbsGrams,
    fatGrams,
    proteinCalories,
    carbsCalories,
    fatCalories,
    activityMultiplier,
    isMinor,
    notes,
  };
}
