import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  AlertCircle,
  Mail,
  FileText,
  RefreshCcw,
  Trash2,
  LayoutDashboard,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { foodAnalysisService } from '../services/foodAnalysisService';
import { ActivityLevel, NutritionGoalType, UnitSystem } from '../types';
import { calculatePersonalizedNutrition } from '../utils/nutritionCalculator';
import { SignOutConfirmModal } from '../components/common/SignOutConfirmModal';
import { DeleteAccountModal } from '../components/common/DeleteAccountModal';
import {
  PROFILE_LINKS_SECTION_ID,
  isProfileLinksScrollPending,
  clearProfileLinksScroll,
} from '../utils/profileNav';

export const SettingsPage: React.FC = () => {
  const { userProfile, updateUserProfile, setCurrentRoute, logout, selectedDateStats, uploadAvatar, showToast, isAdmin } =
    useApp();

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

  // ---- Personal Metrics: validation + debounced auto-save ----
  const metricsSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const metricsResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const metricsDidMount = useRef(false);
  const [metricsSaveStatus, setMetricsSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  // Prevents a background-refresh adoption from re-triggering the debounced save.
  const suppressMetricsAutoSave = useRef(false);
  // Snapshot of the previously-synced profile, used to detect external changes.
  const syncedProfileRef = useRef(userProfile);

  const cwNum = parseFloat(currentWeight);
  const twNum = parseFloat(targetWeight);
  const ageNum = parseInt(age, 10);

  const metricsErrors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Please enter your name.';
    if (!age || isNaN(ageNum) || ageNum < 5 || ageNum > 120)
      e.age = 'Enter a valid age (5–120).';
    const h = parseFloat(height);
    if (!height || isNaN(h) || h < 20 || h > 300) e.height = 'Enter a valid height (20–300 cm).';
    if (!currentWeight || isNaN(cwNum) || cwNum < 10 || cwNum > 300)
      e.currentWeight = 'Enter a valid weight (10–300 kg).';
    if (!targetWeight || isNaN(twNum) || twNum < 10 || twNum > 300)
      e.targetWeight = 'Enter a valid target (10–300 kg).';
    if (!e.currentWeight && !e.targetWeight) {
      const diff = Math.abs(cwNum - twNum);
      if (goalType === 'lose_weight' && twNum >= cwNum)
        e.targetWeight = 'To lose weight, target must be lower than current weight.';
      else if (goalType === 'maintain' && diff > 5)
        e.targetWeight = 'For maintenance, target should be within ±5 kg of current weight.';
      else if (goalType === 'build_muscle' && twNum <= cwNum)
        e.targetWeight = 'To gain weight, target must be higher than current weight.';
    }
    return e;
  }, [name, age, ageNum, height, currentWeight, targetWeight, goalType, cwNum, twNum]);

  const metricsValid = Object.keys(metricsErrors).length === 0;

  // Refs always hold the latest values so the unmount flush can persist them.
  const latestMetrics = useRef({ name, age, height, currentWeight, targetWeight, goalType });
  latestMetrics.current = { name, age, height, currentWeight, targetWeight, goalType };
  const latestValid = useRef(metricsValid);
  latestValid.current = metricsValid;

  // Persists the current Personal Metrics to centralized state (→ localStorage).
  const flushMetrics = () => {
    if (!latestValid.current) return;
    const m = latestMetrics.current;
    updateUserProfile(
      {
        display_name: m.name.trim(),
        age: parseInt(m.age, 10),
        height_cm: parseFloat(m.height),
        current_weight_kg: parseFloat(m.currentWeight),
        target_weight_kg: parseFloat(m.targetWeight),
        goal_type: m.goalType,
      },
      true
    );
  };

  // Debounced auto-save for Personal Metrics.
  useEffect(() => {
    if (suppressMetricsAutoSave.current) {
      // Values were just adopted from a background refresh — nothing to save.
      suppressMetricsAutoSave.current = false;
      return;
    }
    if (!metricsDidMount.current) {
      metricsDidMount.current = true;
      return;
    }
    if (metricsSaveTimer.current) clearTimeout(metricsSaveTimer.current);
    if (metricsResetTimer.current) clearTimeout(metricsResetTimer.current);

    if (!metricsValid) {
      setMetricsSaveStatus('idle');
      return;
    }

    setMetricsSaveStatus('saving');
    metricsSaveTimer.current = setTimeout(() => {
      flushMetrics();
      setMetricsSaveStatus('saved');
      metricsResetTimer.current = setTimeout(() => setMetricsSaveStatus('idle'), 1800);
    }, 650);

    return () => {
      if (metricsSaveTimer.current) clearTimeout(metricsSaveTimer.current);
      if (metricsResetTimer.current) clearTimeout(metricsResetTimer.current);
    };
  }, [name, age, height, currentWeight, targetWeight, goalType, metricsValid]); // eslint-disable-line react-hooks/exhaustive-deps

  // Flush any pending save on unmount so navigating away never loses edits.
  useEffect(() => {
    return () => {
      if (metricsSaveTimer.current) {
        clearTimeout(metricsSaveTimer.current);
        flushMetrics();
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Profile Avatar Modal
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);

  // When arriving via an information page's "Back to Profile" button, scroll
  // down to the navigation-links section instead of landing at the top.
  useEffect(() => {
    if (!isProfileLinksScrollPending()) return;
    // Defer so the app's route-change scroll-to-top effect runs first, then
    // bring the links section into view.
    const timer = setTimeout(() => {
      document
        .getElementById(PROFILE_LINKS_SECTION_ID)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      clearProfileLinksScroll();
    }, 80);
    return () => clearTimeout(timer);
  }, []);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const cameraInputRef = React.useRef<HTMLInputElement>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        // Upload to Storage (owned folder) and store the resulting public URL,
        // rather than persisting a large base64 data URL in the database.
        const url = await uploadAvatar(reader.result as string);
        updateUserProfile({ avatar_url: url }, true);
        showToast('Profile photo updated');
        setShowAvatarModal(false);
      } catch (err) {
        console.warn('Failed to upload profile photo', err);
        showToast('Could not update your profile photo. Please try again.', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  // Nutrition targets
  const [calorieGoal, setCalorieGoal] = useState(userProfile.daily_calorie_goal.toString());
  const [proteinGoal, setProteinGoal] = useState(userProfile.daily_protein_goal_g.toString());
  const [carbsGoal, setCarbsGoal] = useState(userProfile.daily_carbs_goal_g.toString());
  const [fatGoal, setFatGoal] = useState(userProfile.daily_fat_goal_g.toString());
  const [waterGoal, setWaterGoal] = useState(userProfile.daily_water_goal_ml.toString());

  // ── Mirror background Supabase refreshes into the form ────────────────────
  // A value edited directly in the Supabase Dashboard (or by another device) is
  // picked up by the context's refresh/Realtime layer and lands in `userProfile`.
  // Copy those new values into the form so the fields always show the database
  // truth — but never overwrite a field the user has edited locally and not yet
  // saved: a field is only replaced while it still holds the previously-synced
  // value (i.e. the user has not diverged from it).
  useEffect(() => {
    const prev = syncedProfileRef.current;
    if (prev === userProfile) return;
    syncedProfileRef.current = userProfile;

    const str = (v: unknown) => (v == null ? '' : String(v));
    let metricsChanged = false;

    // Personal Metrics (debounced auto-save fields).
    if (userProfile.display_name !== prev.display_name && name === str(prev.display_name)) {
      setName(str(userProfile.display_name));
      metricsChanged = true;
    }
    if (userProfile.age !== prev.age && age === str(prev.age)) {
      setAge(str(userProfile.age));
      metricsChanged = true;
    }
    if (userProfile.height_cm !== prev.height_cm && height === str(prev.height_cm)) {
      setHeight(str(userProfile.height_cm));
      metricsChanged = true;
    }
    if (
      userProfile.current_weight_kg !== prev.current_weight_kg &&
      currentWeight === str(prev.current_weight_kg)
    ) {
      setCurrentWeight(str(userProfile.current_weight_kg));
      metricsChanged = true;
    }
    if (
      userProfile.target_weight_kg !== prev.target_weight_kg &&
      targetWeight === str(prev.target_weight_kg)
    ) {
      setTargetWeight(str(userProfile.target_weight_kg));
      metricsChanged = true;
    }
    if (userProfile.goal_type !== prev.goal_type && goalType === prev.goal_type) {
      setGoalType(userProfile.goal_type);
      metricsChanged = true;
    }

    // Other account preferences (saved only on explicit submit).
    if (userProfile.activity_level !== prev.activity_level && activityLevel === prev.activity_level)
      setActivityLevel(userProfile.activity_level);
    if (userProfile.unit_system !== prev.unit_system && unitSystem === prev.unit_system)
      setUnitSystem(userProfile.unit_system);
    const prevWorkouts = prev.workouts_per_week ?? 4;
    if (
      (userProfile.workouts_per_week ?? 4) !== prevWorkouts &&
      workoutsPerWeek === prevWorkouts
    )
      setWorkoutsPerWeek(userProfile.workouts_per_week ?? 4);
    const prevAuto = prev.is_auto_calculated_targets ?? true;
    if (
      (userProfile.is_auto_calculated_targets ?? true) !== prevAuto &&
      isAutoCalculated === prevAuto
    )
      setIsAutoCalculated(userProfile.is_auto_calculated_targets ?? true);
    if (userProfile.is_demo_mode !== prev.is_demo_mode && isDemoMode === prev.is_demo_mode)
      setIsDemoMode(userProfile.is_demo_mode);

    // Daily nutrition & water targets.
    if (
      userProfile.daily_calorie_goal !== prev.daily_calorie_goal &&
      calorieGoal === str(prev.daily_calorie_goal)
    )
      setCalorieGoal(str(userProfile.daily_calorie_goal));
    if (
      userProfile.daily_protein_goal_g !== prev.daily_protein_goal_g &&
      proteinGoal === str(prev.daily_protein_goal_g)
    )
      setProteinGoal(str(userProfile.daily_protein_goal_g));
    if (
      userProfile.daily_carbs_goal_g !== prev.daily_carbs_goal_g &&
      carbsGoal === str(prev.daily_carbs_goal_g)
    )
      setCarbsGoal(str(userProfile.daily_carbs_goal_g));
    if (
      userProfile.daily_fat_goal_g !== prev.daily_fat_goal_g &&
      fatGoal === str(prev.daily_fat_goal_g)
    )
      setFatGoal(str(userProfile.daily_fat_goal_g));
    if (
      userProfile.daily_water_goal_ml !== prev.daily_water_goal_ml &&
      waterGoal === str(prev.daily_water_goal_ml)
    )
      setWaterGoal(str(userProfile.daily_water_goal_ml));

    // Adopted metric values came from the database — do not echo them back.
    if (metricsChanged) suppressMetricsAutoSave.current = true;
  }, [
    userProfile,
    name,
    age,
    height,
    currentWeight,
    targetWeight,
    goalType,
    activityLevel,
    unitSystem,
    workoutsPerWeek,
    isAutoCalculated,
    isDemoMode,
    calorieGoal,
    proteinGoal,
    carbsGoal,
    fatGoal,
    waterGoal,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  // Generate Calories Pop-up Modal state & questionnaire answers
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [modalWorkouts, setModalWorkouts] = useState<number>(workoutsPerWeek);
  const [modalHeight, setModalHeight] = useState<string>(height);
  const [modalWeight, setModalWeight] = useState<string>(currentWeight);
  const [modalGoal, setModalGoal] = useState<NutritionGoalType>(goalType);
  const [modalAge, setModalAge] = useState<string>(age);
  const [modalGender, setModalGender] = useState<'male' | 'female' | 'other'>('male');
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
    setModalGender(userProfile.gender);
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
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-neutral-900 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    <ShieldCheck size={11} />
                    Admin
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 uppercase tracking-wider">
              <User size={15} />
              <span>Personal Metrics</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              {metricsSaveStatus === 'saving' && (
                <span className="text-amber-600 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Saving...
                </span>
              )}
              {metricsSaveStatus === 'saved' && (
                <span className="text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 size={13} />
                  Saved
                </span>
              )}
              {metricsSaveStatus === 'idle' && !metricsValid && (
                <span className="text-rose-500 flex items-center gap-1">
                  <AlertCircle size={13} />
                  Fix errors
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border font-medium focus:outline-hidden transition-colors ${
                  metricsErrors.name
                    ? 'border-rose-300 focus:border-rose-500'
                    : 'border-neutral-200 focus:border-neutral-900'
                }`}
              />
              {metricsErrors.name && (
                <p className="text-[11px] text-rose-600 mt-1">{metricsErrors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className={`w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border font-medium tabular-nums focus:outline-hidden transition-colors ${
                  metricsErrors.age
                    ? 'border-rose-300 focus:border-rose-500'
                    : 'border-neutral-200 focus:border-neutral-900'
                }`}
              />
              {metricsErrors.age && (
                <p className="text-[11px] text-rose-600 mt-1">{metricsErrors.age}</p>
              )}
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Height (cm)</label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className={`w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border font-medium tabular-nums focus:outline-hidden transition-colors ${
                  metricsErrors.height
                    ? 'border-rose-300 focus:border-rose-500'
                    : 'border-neutral-200 focus:border-neutral-900'
                }`}
              />
              {metricsErrors.height && (
                <p className="text-[11px] text-rose-600 mt-1">{metricsErrors.height}</p>
              )}
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Current Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={currentWeight}
                onChange={(e) => setCurrentWeight(e.target.value)}
                className={`w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border font-medium tabular-nums focus:outline-hidden transition-colors ${
                  metricsErrors.currentWeight
                    ? 'border-rose-300 focus:border-rose-500'
                    : 'border-neutral-200 focus:border-neutral-900'
                }`}
              />
              {metricsErrors.currentWeight && (
                <p className="text-[11px] text-rose-600 mt-1">{metricsErrors.currentWeight}</p>
              )}
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Target Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={targetWeight}
                onChange={(e) => setTargetWeight(e.target.value)}
                className={`w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border font-medium tabular-nums focus:outline-hidden transition-colors ${
                  metricsErrors.targetWeight
                    ? 'border-rose-300 focus:border-rose-500'
                    : 'border-neutral-200 focus:border-neutral-900'
                }`}
              />
              {metricsErrors.targetWeight && (
                <p className="text-[11px] text-rose-600 mt-1">{metricsErrors.targetWeight}</p>
              )}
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
      <div
        id={PROFILE_LINKS_SECTION_ID}
        className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs mt-6 divide-y divide-neutral-100"
      >
        {isAdmin && (
          <button
            onClick={() => setCurrentRoute('admin')}
            className="w-full py-3 px-2 flex items-center justify-between text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <LayoutDashboard size={16} className="text-emerald-600" />
              <span>Admin Dashboard</span>
            </div>
            <span className="text-emerald-500">Open</span>
          </button>
        )}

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
          onClick={() => setCurrentRoute('contact')}
          className="w-full py-3 px-2 flex items-center justify-between text-xs font-semibold text-neutral-800 hover:text-neutral-950 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Mail size={16} className="text-neutral-500" />
            <span>Contact Us</span>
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
          onClick={() => setCurrentRoute('terms')}
          className="w-full py-3 px-2 flex items-center justify-between text-xs font-semibold text-neutral-800 hover:text-neutral-950 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <FileText size={16} className="text-neutral-500" />
            <span>Terms & Conditions</span>
          </div>
          <span className="text-neutral-400">Read</span>
        </button>

        <button
          onClick={() => setCurrentRoute('refund')}
          className="w-full py-3 px-2 flex items-center justify-between text-xs font-semibold text-neutral-800 hover:text-neutral-950 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <RefreshCcw size={16} className="text-neutral-500" />
            <span>Refund & Cancellation</span>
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
          onClick={() => setShowSignOutConfirm(true)}
          className="w-full py-3 px-2 flex items-center gap-2.5 text-xs font-semibold text-rose-600 hover:text-rose-700 transition-colors"
        >
          <LogOut size={16} />
          <span>Sign Out of Account</span>
        </button>

        <button
          onClick={() => setShowDeleteAccountModal(true)}
          className="w-full py-3 px-2 flex items-center gap-2.5 text-xs font-semibold text-rose-600 hover:text-rose-700 transition-colors"
        >
          <Trash2 size={16} />
          <span>Delete Account</span>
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
                    onChange={(e) => {
                      const g = e.target.value as 'male' | 'female' | 'other';
                      setModalGender(g);
                      // Persist the explicit gender change to the account.
                      updateUserProfile({ gender: g });
                    }}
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

      {/* Sign Out Confirmation Modal */}
      <SignOutConfirmModal
        open={showSignOutConfirm}
        onCancel={() => setShowSignOutConfirm(false)}
        onConfirm={() => {
          setShowSignOutConfirm(false);
          logout();
        }}
      />

      {/* Manual Account Deletion Request Modal (never deletes or signs out) */}
      <DeleteAccountModal
        open={showDeleteAccountModal}
        onClose={() => setShowDeleteAccountModal(false)}
      />
    </div>
  );
};
