import React, { useState, useMemo, useEffect } from 'react';
import {
  User,
  Sliders,
  Droplets,
  Link2,
  ShieldCheck,
  HelpCircle,
  LogOut,
  Save,
  CheckCircle2,
  CreditCard,
  Sparkles,
  Calculator,
  RotateCcw,
  Info,
  Edit3,
  X,
  Dumbbell,
  Camera,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { foodAnalysisService } from '../services/foodAnalysisService';
import { ActivityLevel, NutritionGoalType, UnitSystem } from '../types';
import { calculatePersonalizedNutrition } from '../utils/nutritionCalculator';

export const SettingsPage: React.FC = () => {
  const { userProfile, updateUserProfile, setCurrentRoute, logout, selectedDateStats } = useApp();

  const [name, setName] = useState(userProfile.display_name);
  const [age, setAge] = useState(userProfile.age.toString());
  const [height, setHeight] = useState(userProfile.height_cm.toString());
  const [currentWeight, setCurrentWeight] = useState(userProfile.current_weight_kg.toString());
  const [targetWeight, setTargetWeight] = useState(userProfile.target_weight_kg.toString());
  const [goalType, setGoalType] = useState<NutritionGoalType>(userProfile.goal_type);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(userProfile.activity_level);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(userProfile.unit_system);
  const [workoutsPerWeek, setWorkoutsPerWeek] = useState<number>(userProfile.workouts_per_week ?? 4);
  const [isAutoCalculated, setIsAutoCalculated] = useState<boolean>(userProfile.is_auto_calculated_targets ?? true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(userProfile.is_demo_mode);

  // Profile Avatar Modal
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const cameraInputRef = React.useRef<HTMLInputElement>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateUserProfile({
          avatar_url: reader.result as string,
        });
        setShowAvatarModal(false);
      };
      reader.readAsDataURL(file);
    }
  };

  // Nutrition targets
  const [calorieGoal, setCalorieGoal] = useState(userProfile.daily_calorie_goal.toString());
  const [proteinGoal, setProteinGoal] = useState(userProfile.daily_protein_goal_g.toString());
  const [carbsGoal, setCarbsGoal] = useState(userProfile.daily_carbs_goal_g.toString());
  const [fatGoal, setFatGoal] = useState(userProfile.daily_fat_goal_g.toString());
  const [waterGoal, setWaterGoal] = useState(userProfile.daily_water_goal_ml.toString());

  // Generate Calories Pop-up Modal state & questionnaire answers
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [modalWorkouts, setModalWorkouts] = useState<number>(workoutsPerWeek);
  const [modalHeight, setModalHeight] = useState<string>(height);
  const [modalWeight, setModalWeight] = useState<string>(currentWeight);
  const [modalGoal, setModalGoal] = useState<NutritionGoalType>(goalType);
  const [modalAge, setModalAge] = useState<string>(age);
  const [modalGender, setModalGender] = useState<'male' | 'female' | 'other'>(userProfile.gender || 'female');
  const [modalActivity, setModalActivity] = useState<ActivityLevel>(activityLevel);

  // Live BMR & TDEE calculation for transparency and knowing calories, protein, carbs, fat
  const liveCalculation = useMemo(() => {
    return calculatePersonalizedNutrition({
      age: parseInt(modalAge, 10) || 25,
      gender: modalGender,
      heightCm: parseInt(modalHeight, 10) || 170,
      currentWeightKg: parseFloat(modalWeight) || 65,
      workoutsPerWeek: modalWorkouts,
      activityLevel: modalActivity,
      goalType: modalGoal,
    });
  }, [modalAge, modalGender, modalHeight, modalWeight, modalWorkouts, modalActivity, modalGoal]);

  const handleOpenGenerateModal = () => {
    setModalWorkouts(workoutsPerWeek);
    setModalHeight(height);
    setModalWeight(currentWeight);
    setModalGoal(goalType);
    setModalAge(age);
    setModalGender(userProfile.gender || 'female');
    setModalActivity(activityLevel);
    setShowGenerateModal(true);
  };

  const handleApplyGeneratedTargets = (e?: React.FormEvent | React.MouseEvent) => {
    if (e && e.preventDefault) e.preventDefault();

    // Update block values directly using BMR & TDEE calculated results
    setCalorieGoal(liveCalculation.targetCalories.toString());
    setProteinGoal(liveCalculation.proteinGrams.toString());
    setCarbsGoal(liveCalculation.carbsGrams.toString());
    setFatGoal(liveCalculation.fatGrams.toString());

    // Sync underlying form metrics
    setHeight(modalHeight);
    setCurrentWeight(modalWeight);
    setAge(modalAge);
    setGoalType(modalGoal);
    setActivityLevel(modalActivity);
    setWorkoutsPerWeek(modalWorkouts);
    setIsAutoCalculated(true);

    setShowGenerateModal(false);
  };

  // Webhook
  const [webhookUrl, setWebhookUrl] = useState(foodAnalysisService.getWebhookUrl());
  const [webhookSaved, setWebhookSaved] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      display_name: name,
      age: parseInt(age, 10) || userProfile.age,
      height_cm: parseInt(height, 10) || userProfile.height_cm,
      current_weight_kg: parseFloat(currentWeight) || userProfile.current_weight_kg,
      target_weight_kg: parseFloat(targetWeight) || userProfile.target_weight_kg,
      goal_type: goalType,
      activity_level: activityLevel,
      unit_system: unitSystem,
      workouts_per_week: workoutsPerWeek,
      is_auto_calculated_targets: isAutoCalculated,
      is_demo_mode: isDemoMode,
      daily_calorie_goal: parseInt(calorieGoal, 10) || userProfile.daily_calorie_goal,
      daily_protein_goal_g: parseInt(proteinGoal, 10) || userProfile.daily_protein_goal_g,
      daily_carbs_goal_g: parseInt(carbsGoal, 10) || userProfile.daily_carbs_goal_g,
      daily_fat_goal_g: parseInt(fatGoal, 10) || userProfile.daily_fat_goal_g,
      daily_water_goal_ml: parseInt(waterGoal, 10) || userProfile.daily_water_goal_ml,
    });
  };

  const handleSaveWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    foodAnalysisService.setWebhookUrl(webhookUrl);
    setWebhookSaved(true);
    setTimeout(() => setWebhookSaved(false), 2500);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 sm:py-6 pb-28">
      {/* Page Title */}
      <div className="mb-6">
        <h1 className="text-2xl font-black tracking-tight text-neutral-900">
          Profile & Settings
        </h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          Manage your personal stats, nutrition macros, and connected integrations.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* User Card */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-100 shadow-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <button
                type="button"
                onClick={() => setShowAvatarModal(true)}
                className="relative cursor-pointer transition-transform active:scale-95 overflow-hidden rounded-full"
              >
                <img
                  src={userProfile.avatar_url}
                  alt={userProfile.display_name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border-2 border-neutral-100 group-hover:opacity-80 transition-opacity"
                />
                <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera size={18} className="text-white" />
                </div>
              </button>
              
              {/* Hidden Inputs */}
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleAvatarChange}
              />
              <input
                type="file"
                ref={cameraInputRef}
                className="hidden"
                accept="image/*"
                capture="user"
                onChange={handleAvatarChange}
              />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                {userProfile.display_name}
              </h2>
              <p className="text-xs text-neutral-500">{userProfile.email}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-emerald-100">
                  {userProfile.subscription_tier} Plan
                </span>
                {userProfile.is_demo_mode && (
                  <span className="text-[11px] font-medium text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-full">
                    Demo Mode Active
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCurrentRoute('subscription')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 bg-neutral-900 text-white rounded-xl text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <CreditCard size={14} />
            Manage Plan
          </button>
        </div>

        {/* Personal Details */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-100 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 uppercase tracking-wider">
            <User size={15} />
            <span>Personal Metrics</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tabular-nums"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Height (cm)</label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tabular-nums"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Current Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={currentWeight}
                onChange={(e) => setCurrentWeight(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tabular-nums"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Target Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={targetWeight}
                onChange={(e) => setTargetWeight(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium tabular-nums"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Primary Goal</label>
              <select
                value={goalType}
                onChange={(e) => setGoalType(e.target.value as NutritionGoalType)}
                className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-medium"
              >
                <option value="lose_weight">Lose Body Fat (Calorie Deficit)</option>
                <option value="maintain">Maintain Current Weight</option>
                <option value="build_muscle">Build Lean Muscle (Surplus)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Daily Nutrition Targets - Simple Display with Pop-up Calculation Questionnaire */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-100 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-neutral-100">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 uppercase tracking-wider">
              <Sliders size={15} />
              <span>Daily Nutrition & Water Targets</span>
            </div>

            <button
              type="button"
              onClick={handleOpenGenerateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-950 text-white rounded-xl text-xs font-semibold hover:bg-neutral-800 transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <Sparkles size={13} className="text-emerald-400" />
              <span>Generate Calories</span>
            </button>
          </div>

          {/* 4 Nutrition Target Cards - Display Only Calories, Protein, Carbs, Fats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {/* Calories Card */}
            <div className="bg-neutral-50/70 rounded-2xl p-3 border border-neutral-100 space-y-2 group hover:border-neutral-200 transition-colors">
              <div className="flex items-center justify-between">
                <label className="text-neutral-600 font-semibold text-[11px]">Calories (kcal)</label>
                <span className="text-[10px] text-neutral-400">Target</span>
              </div>

              <div className="relative">
                <input
                  type="number"
                  value={calorieGoal}
                  onChange={(e) => setCalorieGoal(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums font-extrabold text-sm text-neutral-900 cursor-text"
                  title="Click to edit calories directly"
                />
              </div>

              <div className="pt-1 border-t border-neutral-200/60">
                <div className="flex justify-between items-center text-[10px] text-neutral-500 tabular-nums mb-1">
                  <span>Consumed:</span>
                  <span className="font-semibold text-neutral-900">
                    {selectedDateStats.caloriesConsumed} / {calorieGoal || 0}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-neutral-200/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-neutral-900 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((selectedDateStats.caloriesConsumed / (Number(calorieGoal) || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Protein Card */}
            <div className="bg-neutral-50/70 rounded-2xl p-3 border border-neutral-100 space-y-2 group hover:border-neutral-200 transition-colors">
              <div className="flex items-center justify-between">
                <label className="text-neutral-600 font-semibold text-[11px]">Protein (g)</label>
                <span className="text-[10px] text-neutral-400">Target</span>
              </div>

              <div className="relative">
                <input
                  type="number"
                  value={proteinGoal}
                  onChange={(e) => setProteinGoal(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums font-extrabold text-sm text-neutral-900 cursor-text"
                  title="Click to edit protein directly"
                />
              </div>

              <div className="pt-1 border-t border-neutral-200/60">
                <div className="flex justify-between items-center text-[10px] text-neutral-500 tabular-nums mb-1">
                  <span>Consumed:</span>
                  <span className="font-semibold text-neutral-900">
                    {selectedDateStats.proteinConsumed}g / {proteinGoal || 0}g
                  </span>
                </div>
                <div className="w-full h-1.5 bg-neutral-200/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((selectedDateStats.proteinConsumed / (Number(proteinGoal) || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Carbs Card */}
            <div className="bg-neutral-50/70 rounded-2xl p-3 border border-neutral-100 space-y-2 group hover:border-neutral-200 transition-colors">
              <div className="flex items-center justify-between">
                <label className="text-neutral-600 font-semibold text-[11px]">Carbs (g)</label>
                <span className="text-[10px] text-neutral-400">Target</span>
              </div>

              <div className="relative">
                <input
                  type="number"
                  value={carbsGoal}
                  onChange={(e) => setCarbsGoal(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums font-extrabold text-sm text-neutral-900 cursor-text"
                  title="Click to edit carbs directly"
                />
              </div>

              <div className="pt-1 border-t border-neutral-200/60">
                <div className="flex justify-between items-center text-[10px] text-neutral-500 tabular-nums mb-1">
                  <span>Consumed:</span>
                  <span className="font-semibold text-neutral-900">
                    {selectedDateStats.carbsConsumed}g / {carbsGoal || 0}g
                  </span>
                </div>
                <div className="w-full h-1.5 bg-neutral-200/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((selectedDateStats.carbsConsumed / (Number(carbsGoal) || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Fats Card */}
            <div className="bg-neutral-50/70 rounded-2xl p-3 border border-neutral-100 space-y-2 group hover:border-neutral-200 transition-colors">
              <div className="flex items-center justify-between">
                <label className="text-neutral-600 font-semibold text-[11px]">Fats (g)</label>
                <span className="text-[10px] text-neutral-400">Target</span>
              </div>

              <div className="relative">
                <input
                  type="number"
                  value={fatGoal}
                  onChange={(e) => setFatGoal(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums font-extrabold text-sm text-neutral-900 cursor-text"
                  title="Click to edit fats directly"
                />
              </div>

              <div className="pt-1 border-t border-neutral-200/60">
                <div className="flex justify-between items-center text-[10px] text-neutral-500 tabular-nums mb-1">
                  <span>Consumed:</span>
                  <span className="font-semibold text-neutral-900">
                    {selectedDateStats.fatConsumed}g / {fatGoal || 0}g
                  </span>
                </div>
                <div className="w-full h-1.5 bg-neutral-200/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-500 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((selectedDateStats.fatConsumed / (Number(fatGoal) || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Preserved Water Goal Setting */}
          <div className="pt-2 border-t border-neutral-100">
            <label className="block text-neutral-600 font-semibold text-xs mb-1">
              Daily Water Goal (ml)
            </label>
            <input
              type="number"
              value={waterGoal}
              onChange={(e) => setWaterGoal(e.target.value)}
              className="w-full max-w-xs px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 text-xs tabular-nums font-bold"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Save size={15} />
            <span>Save Nutrition Preferences</span>
          </button>
        </div>
      </form>

      {/* n8n Webhook Integration Box */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-100 shadow-xs mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 uppercase tracking-wider">
            <Link2 size={15} />
            <span>n8n AI Webhook Endpoint</span>
          </div>
          <button
            type="button"
            onClick={() => setIsDemoMode(!isDemoMode)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all border ${
              isDemoMode
                ? 'bg-neutral-100 text-neutral-500 border-neutral-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-100'
            }`}
          >
            {isDemoMode ? (
              <>
                <RotateCcw size={10} />
                Demo Mode
              </>
            ) : (
              <>
                <CheckCircle2 size={10} />
                Live Mode
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-neutral-500 leading-relaxed">
          Connect your custom n8n food-analysis workflow. When configured, photo analysis
          requests will route directly to your webhook URL instead of local simulation.
        </p>

        <form onSubmit={handleSaveWebhook} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Webhook URL
            </label>
            <input
              type="url"
              placeholder="https://your-n8n-instance.com/webhook/food-analysis"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:outline-hidden focus:border-neutral-900 font-mono"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="submit"
              className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Update Webhook
            </button>
            {webhookSaved && (
              <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 size={14} /> Saved!
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Navigation links & Sign out */}
      <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs mt-6 divide-y divide-neutral-100">
        <button
          onClick={() => setCurrentRoute('subscription')}
          className="w-full py-3 px-2 flex items-center justify-between text-xs font-semibold text-neutral-800 hover:text-neutral-950 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <CreditCard size={16} className="text-neutral-500" />
            <span>Subscription & Billing</span>
          </div>
          <span className="text-neutral-400">View</span>
        </button>

        <button
          onClick={() => setCurrentRoute('privacy')}
          className="w-full py-3 px-2 flex items-center justify-between text-xs font-semibold text-neutral-800 hover:text-neutral-950 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={16} className="text-neutral-500" />
            <span>Privacy Policy & Data Security</span>
          </div>
          <span className="text-neutral-400">Read</span>
        </button>

        <button
          onClick={() => setCurrentRoute('help')}
          className="w-full py-3 px-2 flex items-center justify-between text-xs font-semibold text-neutral-800 hover:text-neutral-950 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <HelpCircle size={16} className="text-neutral-500" />
            <span>Help, Scanning Tips & FAQ</span>
          </div>
          <span className="text-neutral-400">Explore</span>
        </button>

        <button
          onClick={logout}
          className="w-full py-3 px-2 flex items-center gap-2.5 text-xs font-semibold text-rose-600 hover:text-rose-700 transition-colors"
        >
          <LogOut size={16} />
          <span>Sign Out of Account</span>
        </button>
      </div>

      {/* POP-UP MODAL: Generate Calories & Macros Questionnaire (Placed outside forms) */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Sparkles size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">
                    Generate Calories & Macros
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    Answer these questions to automatically calculate targets
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGenerateModal(false)}
                className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Question 1: Workouts per week */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-semibold text-neutral-800">
                    1. How many workouts do you do per week?
                  </label>
                  <span className="text-[11px] font-bold text-neutral-900">
                    {modalWorkouts} {modalWorkouts === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <div className="grid grid-cols-8 gap-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setModalWorkouts(num)}
                      className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
                        modalWorkouts === num
                          ? 'bg-neutral-900 text-white shadow-2xs font-bold'
                          : 'bg-neutral-50 text-neutral-600 border border-neutral-200/80 hover:bg-neutral-100'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 2 & 3: Height & Current Weight */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">
                    2. Height (cm)
                  </label>
                  <input
                    type="number"
                    value={modalHeight}
                    onChange={(e) => setModalHeight(e.target.value)}
                    placeholder="170"
                    required
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">
                    3. Current Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={modalWeight}
                    onChange={(e) => setModalWeight(e.target.value)}
                    placeholder="65"
                    required
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums font-semibold"
                  />
                </div>
              </div>

              {/* Question 4: Primary Goal */}
              <div>
                <label className="block font-semibold text-neutral-800 mb-1.5">
                  4. What is your goal?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'lose_weight', label: 'Lose (Deficit)' },
                    { key: 'maintain', label: 'Maintain' },
                    { key: 'build_muscle', label: 'Gain (Surplus)' },
                  ].map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setModalGoal(g.key as NutritionGoalType)}
                      className={`py-2 px-2 text-center rounded-xl font-semibold transition-all ${
                        modalGoal === g.key
                          ? 'bg-neutral-900 text-white shadow-2xs'
                          : 'bg-neutral-50 text-neutral-600 border border-neutral-200 hover:bg-neutral-100'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Age & Gender */}
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-neutral-100">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Age</label>
                  <input
                    type="number"
                    value={modalAge}
                    onChange={(e) => setModalAge(e.target.value)}
                    placeholder="28"
                    required
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Gender</label>
                  <select
                    value={modalGender}
                    onChange={(e) => setModalGender(e.target.value as any)}
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-semibold"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {/* Daily Activity Level */}
              <div>
                <label className="block font-semibold text-neutral-800 mb-1">
                  Daily Activity Level (outside workouts)
                </label>
                <select
                  value={modalActivity}
                  onChange={(e) => setModalActivity(e.target.value as ActivityLevel)}
                  className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 font-semibold"
                >
                  <option value="sedentary">Sedentary (desk job, mostly sitting)</option>
                  <option value="light">Lightly Active (some walking/standing)</option>
                  <option value="moderate">Moderately Active (on feet often)</option>
                  <option value="active">Very Active (physical work)</option>
                </select>
              </div>

              {/* Adolescent Safe Guidance if minor */}
              {parseInt(modalAge, 10) > 0 && parseInt(modalAge, 10) < 18 && (
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] flex items-start gap-1.5">
                  <Info size={13} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>Adolescent safe growth baseline applied without caloric deficits.</span>
                </div>
              )}

              {/* BMR & TDEE Calculation Breakdown Box */}
              <div className="bg-neutral-50 rounded-2xl p-3.5 border border-neutral-200/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                    <Calculator size={13} className="text-emerald-600" />
                    BMR & TDEE Calculation Result
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-500">
                    Mifflin-St Jeor
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-white p-2.5 rounded-xl border border-neutral-100 shadow-2xs">
                    <div className="text-[10px] text-neutral-500 font-medium">BMR (Basal Rate)</div>
                    <div className="text-sm font-black text-neutral-900 tabular-nums">
                      {liveCalculation.bmr.toLocaleString()} <span className="text-[10px] font-normal text-neutral-500">kcal</span>
                    </div>
                    <div className="text-[9px] text-neutral-400 mt-0.5">Energy at rest</div>
                  </div>

                  <div className="bg-white p-2.5 rounded-xl border border-neutral-100 shadow-2xs">
                    <div className="text-[10px] text-neutral-500 font-medium">TDEE (Daily Burn)</div>
                    <div className="text-sm font-black text-neutral-900 tabular-nums">
                      {liveCalculation.tdee.toLocaleString()} <span className="text-[10px] font-normal text-neutral-500">kcal</span>
                    </div>
                    <div className="text-[9px] text-neutral-400 mt-0.5">With {modalWorkouts}x workouts</div>
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-xl border border-neutral-100 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-neutral-400 font-medium">Target Calorie Intake</div>
                      <div className="text-base font-black text-neutral-900 tabular-nums">
                        {liveCalculation.targetCalories.toLocaleString()} <span className="text-xs font-normal text-neutral-500">kcal/day</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 max-w-[200px] text-right truncate">
                      {modalGoal === 'lose_weight' ? 'Deficit (~20%)' : modalGoal === 'build_muscle' ? 'Surplus (+12%)' : 'Maintenance'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center pt-2 border-t border-neutral-100">
                    <div className="bg-emerald-50/70 p-1.5 rounded-lg border border-emerald-100">
                      <div className="font-semibold text-emerald-800 text-[10px]">Protein</div>
                      <div className="text-xs font-black text-emerald-950 tabular-nums">{liveCalculation.proteinGrams}g</div>
                      <div className="text-[9px] text-emerald-700/80 tabular-nums">{liveCalculation.proteinCalories} kcal</div>
                    </div>
                    <div className="bg-amber-50/70 p-1.5 rounded-lg border border-amber-100">
                      <div className="font-semibold text-amber-800 text-[10px]">Carbs</div>
                      <div className="text-xs font-black text-amber-950 tabular-nums">{liveCalculation.carbsGrams}g</div>
                      <div className="text-[9px] text-amber-700/80 tabular-nums">{liveCalculation.carbsCalories} kcal</div>
                    </div>
                    <div className="bg-sky-50/70 p-1.5 rounded-lg border border-sky-100">
                      <div className="font-semibold text-sky-800 text-[10px]">Fat</div>
                      <div className="text-xs font-black text-sky-950 tabular-nums">{liveCalculation.fatGrams}g</div>
                      <div className="text-[9px] text-sky-700/80 tabular-nums">{liveCalculation.fatCalories} kcal</div>
                    </div>
                  </div>

                  <div className="text-[9px] text-neutral-400 text-center pt-0.5">
                    100% matched: ({liveCalculation.proteinGrams}g × 4) + ({liveCalculation.carbsGrams}g × 4) + ({liveCalculation.fatGrams}g × 9) = {liveCalculation.targetCalories} kcal
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2.5 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-neutral-200 font-semibold text-neutral-600 hover:bg-neutral-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyGeneratedTargets}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-neutral-950 text-white font-bold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <Sparkles size={14} className="text-emerald-400" />
                  <span>Calculate & Apply</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Photo Upload Modal */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-100 animate-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-neutral-900">Change Profile Photo</h3>
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-3 p-6 rounded-2xl bg-neutral-50 border border-neutral-100 hover:bg-neutral-100 hover:border-neutral-200 transition-all group"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Camera size={24} />
                </div>
                <span className="text-sm font-bold text-neutral-900">Take Photo</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-3 p-6 rounded-2xl bg-neutral-50 border border-neutral-100 hover:bg-neutral-100 hover:border-neutral-200 transition-all group"
              >
                <div className="w-12 h-12 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Upload size={24} />
                </div>
                <span className="text-sm font-bold text-neutral-900">Upload</span>
              </button>
            </div>
            
            <button
              type="button"
              onClick={() => setShowAvatarModal(false)}
              className="w-full mt-6 py-3 px-4 bg-neutral-100 text-neutral-700 rounded-xl text-sm font-bold hover:bg-neutral-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
