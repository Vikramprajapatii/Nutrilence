import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, Check, Sparkles, Scale, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ActivityLevel, NutritionGoalType } from '../types';

export const OnboardingPage: React.FC = () => {
  const { updateUserProfile, setCurrentRoute } = useApp();

  const [step, setStep] = useState(1);
  const totalSteps = 4;

  // Form states
  const [name, setName] = useState('Alex');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('female');
  const [age, setAge] = useState('28');
  const [heightCm, setHeightCm] = useState('168');
  const [currentWeightKg, setCurrentWeightKg] = useState('65');
  const [targetWeightKg, setTargetWeightKg] = useState('61');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [goalType, setGoalType] = useState<NutritionGoalType>('lose_weight');

  // Calculate Mifflin-St Jeor BMR & TDEE
  const calculateTargets = () => {
    const w = parseFloat(currentWeightKg) || 65;
    const h = parseFloat(heightCm) || 168;
    const a = parseInt(age, 10) || 28;

    // BMR (Mifflin-St Jeor)
    let bmr = 10 * w + 6.25 * h - 5 * a;
    if (gender === 'male') bmr += 5;
    else bmr -= 161;

    // Activity Multiplier
    const multipliers: Record<ActivityLevel, number> = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9,
    };
    const tdee = Math.round(bmr * multipliers[activityLevel]);

    let targetCalories = tdee;
    if (goalType === 'lose_weight') {
      targetCalories = Math.max(1400, Math.round(tdee - 450));
    } else if (goalType === 'build_muscle') {
      targetCalories = Math.round(tdee + 300);
    }

    // Macros: ~2.0g protein / kg bodyweight for fitness
    const proteinG = Math.round(w * 1.8);
    const fatG = Math.round((targetCalories * 0.25) / 9);
    const carbsG = Math.round((targetCalories - (proteinG * 4 + fatG * 9)) / 4);

    return {
      calories: targetCalories,
      protein: proteinG,
      carbs: Math.max(50, carbsG),
      fat: Math.max(30, fatG),
    };
  };

  const calculated = calculateTargets();

  const handleFinish = () => {
    updateUserProfile({
      display_name: name.trim() || 'Alex',
      gender,
      age: parseInt(age, 10) || 28,
      height_cm: parseFloat(heightCm) || 168,
      current_weight_kg: parseFloat(currentWeightKg) || 65,
      target_weight_kg: parseFloat(targetWeightKg) || 61,
      activity_level: activityLevel,
      goal_type: goalType,
      daily_calorie_goal: calculated.calories,
      daily_protein_goal_g: calculated.protein,
      daily_carbs_goal_g: calculated.carbs,
      daily_fat_goal_g: calculated.fat,
      is_authenticated: true,
    });
    setCurrentRoute('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 border border-neutral-100 shadow-sm">
        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-400 mb-2">
            <span>Step {step} of {totalSteps}</span>
            <span>{Math.round((step / totalSteps) * 100)}% completed</span>
          </div>
          <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-neutral-900 transition-all duration-300"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* STEP 1: Basic Info */}
        {step === 1 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-black tracking-tight text-neutral-900">
                Welcome to NutriLens! What should we call you?
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                Let's set up your profile for personalized nutrition recommendations.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Your Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium"
                />
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Biological Gender (for metabolic formulas)</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['female', 'male', 'other'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`py-2 px-3 rounded-xl capitalize font-semibold transition-all ${
                        gender === g
                          ? 'bg-neutral-950 text-white shadow-2xs'
                          : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Age</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tabular-nums"
                />
              </div>
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer mt-4"
            >
              <span>Continue</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}

        {/* STEP 2: Body Measurements */}
        {step === 2 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-black tracking-tight text-neutral-900">
                What are your current body measurements?
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                Used to compute baseline metabolic expenditure (BMR).
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Height (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tabular-nums"
                />
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Current Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={currentWeightKg}
                  onChange={(e) => setCurrentWeightKg(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tabular-nums"
                />
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1">Target Weight (optional, kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={() => setStep(1)}
                className="py-3 px-4 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="flex-1 py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Lifestyle & Goals */}
        {step === 3 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-black tracking-tight text-neutral-900">
                Activity Level & Primary Goal
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                We'll tailor your daily energy budget accordingly.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-700 font-semibold mb-1.5">How active are you daily?</label>
                <div className="space-y-2">
                  {[
                    { key: 'sedentary', label: 'Sedentary', sub: 'Desk work, little exercise' },
                    { key: 'light', label: 'Lightly Active', sub: '1-2 workouts / week' },
                    { key: 'moderate', label: 'Moderately Active', sub: '3-5 workouts / week' },
                    { key: 'active', label: 'Very Active', sub: 'Daily intense training' },
                  ].map((act) => (
                    <button
                      key={act.key}
                      type="button"
                      onClick={() => setActivityLevel(act.key as ActivityLevel)}
                      className={`w-full p-3 rounded-xl text-left border transition-all cursor-pointer ${
                        activityLevel === act.key
                          ? 'border-neutral-900 bg-neutral-50 font-bold'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="text-xs font-bold text-neutral-900">{act.label}</div>
                      <div className="text-[11px] text-neutral-500">{act.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-neutral-700 font-semibold mb-1.5">Primary Nutrition Focus</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'lose_weight', label: 'Fat Loss' },
                    { key: 'maintain', label: 'Maintain' },
                    { key: 'build_muscle', label: 'Muscle Gain' },
                  ].map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setGoalType(g.key as NutritionGoalType)}
                      className={`p-2.5 rounded-xl text-center text-xs font-semibold transition-all ${
                        goalType === g.key
                          ? 'bg-neutral-950 text-white shadow-2xs'
                          : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={() => setStep(2)}
                className="py-3 px-4 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Back
              </button>
              <button
                onClick={() => setStep(4)}
                className="flex-1 py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Calculate Nutrition Plan</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Calculated Recommendations */}
        {step === 4 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-2">
                <Sparkles size={22} />
              </div>
              <h2 className="text-xl font-black tracking-tight text-neutral-900">
                Your Personalized Daily Nutrition Target
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                Computed via Mifflin-St Jeor metabolic model for your goal.
              </p>
            </div>

            {/* Target Breakdown Card */}
            <div className="bg-neutral-50 rounded-2xl p-5 border border-neutral-200 text-center">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                Recommended Daily Energy
              </span>
              <div className="text-3xl font-extrabold text-neutral-900 tabular-nums">
                {calculated.calories}
                <span className="text-xs font-medium text-neutral-500 ml-1">kcal / day</span>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-neutral-200 text-xs">
                <div>
                  <span className="text-neutral-400 text-[10px] block font-semibold uppercase">Protein</span>
                  <span className="font-bold text-neutral-900 tabular-nums">{calculated.protein}g</span>
                </div>
                <div>
                  <span className="text-neutral-400 text-[10px] block font-semibold uppercase">Carbs</span>
                  <span className="font-bold text-neutral-900 tabular-nums">{calculated.carbs}g</span>
                </div>
                <div>
                  <span className="text-neutral-400 text-[10px] block font-semibold uppercase">Fats</span>
                  <span className="font-bold text-neutral-900 tabular-nums">{calculated.fat}g</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-neutral-100/60 rounded-xl flex items-start gap-2 text-[11px] text-neutral-500">
              <Info size={13} className="shrink-0 mt-0.5 text-neutral-400" />
              <span>
                These estimates serve as lifestyle guidance and do not replace personalized medical advice. You can edit targets anytime in settings.
              </span>
            </div>

            <button
              onClick={handleFinish}
              className="w-full py-3.5 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Check size={16} />
              <span>Start Tracking with NutriLens</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
