import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  User,
  Ruler,
  Weight,
  TrendingDown,
  Minus,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  Camera,
  AlertCircle,
  Activity,
  Calendar,
  Loader2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ActivityLevel, NutritionGoalType } from '../../types';
import { calculatePersonalizedNutrition } from '../../utils/nutritionCalculator';

type GoalOption = {
  key: NutritionGoalType;
  title: string;
  description: string;
  icon: React.ReactNode;
};

const GOAL_OPTIONS: GoalOption[] = [
  {
    key: 'lose_weight',
    title: 'Lose Weight',
    description: 'Burn fat with a sustainable calorie deficit.',
    icon: <TrendingDown size={18} />,
  },
  {
    key: 'maintain',
    title: 'Maintain Weight',
    description: 'Keep your current weight and stay healthy.',
    icon: <Minus size={18} />,
  },
  {
    key: 'build_muscle',
    title: 'Build Muscle',
    description: 'Gain lean mass with a controlled surplus.',
    icon: <TrendingUp size={18} />,
  },
];

const ACTIVITY_OPTIONS: { key: ActivityLevel; title: string; description: string }[] = [
  { key: 'sedentary', title: 'Sedentary', description: 'Little or no exercise, desk job' },
  { key: 'light', title: 'Lightly Active', description: 'Light exercise 1–3 days / week' },
  { key: 'moderate', title: 'Moderately Active', description: 'Moderate exercise 3–5 days / week' },
  { key: 'active', title: 'Very Active', description: 'Hard exercise 6–7 days / week' },
  { key: 'very_active', title: 'Athlete', description: 'Athlete or physical job + training' },
];

const GENDER_OPTIONS: { key: 'male' | 'female' | 'other'; label: string }[] = [
  { key: 'male', label: 'Male' },
  { key: 'female', label: 'Female' },
  { key: 'other', label: 'Other' },
];

/**
 * First-time profile setup modal.
 *
 * Shown over the dashboard only when the signed-in user's Supabase profile has
 * no core details yet. Collects name, age, height, weight, gender, fitness goal
 * and activity level, uploads the profile picture to Storage and persists
 * everything to the `profiles` table using the authenticated user's UUID.
 */
export const ProfileSetupModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { userProfile, completeProfileSetup, showToast } = useApp();

  const [name, setName] = useState(userProfile.display_name ?? '');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | null>(null);
  const [goal, setGoal] = useState<NutritionGoalType | null>(null);
  const [activity, setActivity] = useState<ActivityLevel | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ageNum = parseInt(age, 10);
  const heightNum = parseFloat(height);
  const weightNum = parseFloat(weight);

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Please enter your name.';
    if (!age || isNaN(ageNum) || ageNum < 5 || ageNum > 120) e.age = 'Enter a valid age (5–120).';
    if (!height || isNaN(heightNum) || heightNum < 20 || heightNum > 300)
      e.height = 'Enter a valid height (20–300 cm).';
    if (!weight || isNaN(weightNum) || weightNum < 10 || weightNum > 300)
      e.weight = 'Enter a valid weight (10–300 kg).';
    if (!gender) e.gender = 'Select your gender.';
    if (!goal) e.goal = 'Select your fitness goal.';
    if (!activity) e.activity = 'Select your activity level.';
    return e;
  }, [name, age, ageNum, height, heightNum, weight, weightNum, gender, goal, activity]);

  const isValid = Object.keys(errors).length === 0;

  const handleAvatarPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (!isValid || saving) return;

    setSaving(true);
    try {
      const result = calculatePersonalizedNutrition({
        age: ageNum,
        gender: gender!,
        heightCm: heightNum,
        currentWeightKg: weightNum,
        workoutsPerWeek: userProfile.workouts_per_week ?? 3,
        activityLevel: activity!,
        goalType: goal!,
      });

      await completeProfileSetup(
        {
          display_name: name.trim(),
          age: ageNum,
          height_cm: heightNum,
          current_weight_kg: weightNum,
          gender: gender!,
          goal_type: goal!,
          activity_level: activity!,
          daily_calorie_goal: result.targetCalories,
          daily_protein_goal_g: result.proteinGrams,
          daily_carbs_goal_g: result.carbsGrams,
          daily_fat_goal_g: result.fatGrams,
        },
        avatarPreview ?? undefined
      );

      showToast('Your profile has been saved successfully!');
      onClose();
    } catch (err) {
      console.error('Profile setup failed', err);
      setError('Could not save your profile. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass = (hasError: boolean) =>
    `w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border text-xs font-medium focus:outline-hidden transition-colors ${
      touched && hasError
        ? 'border-rose-300 focus:border-rose-500'
        : 'border-neutral-200 focus:border-emerald-600'
    }`;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-neutral-100 max-h-[94vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="relative p-6 sm:p-7 pb-4 bg-gradient-to-br from-neutral-50 to-white rounded-t-3xl border-b border-neutral-100">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/20">
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-neutral-900">
                Set Up Your Profile
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                A few details so NutriLens can personalize your nutrition.
              </p>
            </div>
          </div>

          {/* Avatar uploader */}
          <div className="flex items-center gap-4 mt-5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative group cursor-pointer transition-transform active:scale-95"
            >
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-neutral-100 bg-neutral-100 flex items-center justify-center">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Profile preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User size={30} className="text-neutral-400" />
                )}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-neutral-900 text-white flex items-center justify-center border-2 border-white shadow-sm">
                <Camera size={13} />
              </span>
            </button>
            <div>
              <p className="text-xs font-bold text-neutral-900">Profile picture</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                Optional — tap to upload a photo.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Choose image
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarPick}
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 pt-5 space-y-5">
          {/* Name */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mb-1.5">
              <User size={13} className="text-neutral-400" /> Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className={inputClass(!!errors.name)}
            />
            {touched && errors.name && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>
            )}
          </div>

          {/* Age + Gender */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mb-1.5">
                <Calendar size={13} className="text-neutral-400" /> Age
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="28"
                  className={`${inputClass(!!errors.age)} pr-12 tabular-nums`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-neutral-400 font-semibold">
                  YRS
                </span>
              </div>
              {touched && errors.age && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.age}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Gender</label>
              <div className="grid grid-cols-3 gap-2">
                {GENDER_OPTIONS.map((g) => {
                  const active = gender === g.key;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setGender(g.key)}
                      className={`py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                        active
                          ? 'bg-neutral-950 text-white border-neutral-950 shadow-2xs'
                          : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
              {touched && errors.gender && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.gender}</p>
              )}
            </div>
          </div>

          {/* Height + Weight */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mb-1.5">
                <Ruler size={13} className="text-neutral-400" /> Height
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="170"
                  className={`${inputClass(!!errors.height)} pr-12 tabular-nums`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-neutral-400 font-semibold">
                  CM
                </span>
              </div>
              {touched && errors.height && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.height}</p>
              )}
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mb-1.5">
                <Weight size={13} className="text-neutral-400" /> Weight
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="65"
                  className={`${inputClass(!!errors.weight)} pr-12 tabular-nums`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-neutral-400 font-semibold">
                  KG
                </span>
              </div>
              {touched && errors.weight && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.weight}</p>
              )}
            </div>
          </div>

          {/* Fitness Goal */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-2">
              Fitness Goal
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {GOAL_OPTIONS.map((opt) => {
                const active = goal === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setGoal(opt.key)}
                    className={`text-left p-3.5 rounded-2xl border transition-all ${
                      active
                        ? 'bg-neutral-900 border-neutral-900 text-white shadow-md scale-[1.01]'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-100'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                        active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white text-neutral-500'
                      }`}
                    >
                      {opt.icon}
                    </div>
                    <div className="text-xs font-bold">{opt.title}</div>
                    <div
                      className={`text-[10px] mt-0.5 leading-snug ${
                        active ? 'text-neutral-300' : 'text-neutral-500'
                      }`}
                    >
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>
            {touched && errors.goal && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.goal}</p>
            )}
          </div>

          {/* Activity Level */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mb-2">
              <Activity size={13} className="text-neutral-400" /> Activity Level
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ACTIVITY_OPTIONS.map((opt) => {
                const active = activity === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setActivity(opt.key)}
                    className={`p-3 rounded-xl text-left border transition-all ${
                      active
                        ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600/30'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-900">{opt.title}</span>
                      {active && <CheckCircle2 size={14} className="text-emerald-600" />}
                    </div>
                    <div className="text-[10px] text-neutral-500 mt-0.5">{opt.description}</div>
                  </button>
                );
              })}
            </div>
            {touched && errors.activity && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.activity}</p>
            )}
          </div>

          {/* Error banner */}
          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] rounded-xl font-medium">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 px-4 bg-neutral-950 text-white rounded-xl text-sm font-bold hover:bg-neutral-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving your profile…
              </>
            ) : (
              <>
                <CheckCircle2 size={16} className="text-emerald-400" />
                Save & Continue
              </>
            )}
          </button>

          <p className="text-[10px] text-neutral-400 text-center">
            You can edit these details anytime from your Profile page.
          </p>
        </form>
      </div>
    </div>
  );
};
