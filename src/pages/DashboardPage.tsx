import React, { useState } from 'react';
import {
  Plus,
  Drumstick,
  Wheat,
  Salad,
  Droplets,
  ArrowRight,
  Sparkles,
  Camera,
  Calendar,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WeeklyCalendar } from '../components/dashboard/WeeklyCalendar';
import { CalorieHeroCard } from '../components/dashboard/CalorieHeroCard';
import { MacroCard } from '../components/common/MacroCard';
import { RecentMealsList } from '../components/dashboard/RecentMealsList';
import { DiaryEntry } from '../types';
import { ProfileSetupModal } from '../components/common/ProfileSetupModal';

export const DashboardPage: React.FC = () => {
  const {
    selectedDateStats,
    addWaterLog,
    setCurrentRoute,
    selectedDate,
    needsProfileSetup,
  } = useApp();

  // Shown until the user completes (or dismisses) the first-time setup.
  const [setupDismissed, setSetupDismissed] = useState(false);
  const showProfileSetup = needsProfileSetup && !setupDismissed;

  const [selectedMealForModal, setSelectedMealForModal] = useState<DiaryEntry | null>(null);
  const [nutritionDisplayMode, setNutritionDisplayMode] = useState<'left' | 'eaten'>('left');

  const toggleNutritionDisplayMode = () => {
    setNutritionDisplayMode((prev) => (prev === 'left' ? 'eaten' : 'left'));
  };

  const {
    proteinConsumed,
    proteinGoal,
    carbsConsumed,
    carbsGoal,
    fatConsumed,
    fatGoal,
    waterConsumed,
    waterGoal,
  } = selectedDateStats;

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 sm:py-6 pb-28 space-y-5">
      {/* 1. Weekly Calendar Strip */}
      <div className="bg-white/80 backdrop-blur-md rounded-3xl p-3 border border-neutral-100 shadow-2xs">
        <WeeklyCalendar />
      </div>

      {/* 2. Hero Calorie Card */}
      <CalorieHeroCard
        displayMode={nutritionDisplayMode}
        onToggle={toggleNutritionDisplayMode}
      />

      {/* 3. Macronutrient Cards (3 across matching the reference image) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <MacroCard
          label="Protein"
          consumed={proteinConsumed}
          goal={proteinGoal}
          accentColor="#16a34a"
          icon={<Drumstick size={16} className="text-neutral-700" />}
          displayMode={nutritionDisplayMode}
          onClick={toggleNutritionDisplayMode}
        />
        <MacroCard
          label="Carbs"
          consumed={carbsConsumed}
          goal={carbsGoal}
          accentColor="#eab308"
          icon={<Wheat size={16} className="text-neutral-700" />}
          displayMode={nutritionDisplayMode}
          onClick={toggleNutritionDisplayMode}
        />
        <MacroCard
          label="Fats"
          consumed={fatConsumed}
          goal={fatGoal}
          accentColor="#0ea5e9"
          icon={<Salad size={16} className="text-neutral-700" />}
          displayMode={nutritionDisplayMode}
          onClick={toggleNutritionDisplayMode}
        />
      </div>

      {/* 4. Hydration Water Summary Widget */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-neutral-100 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Droplets size={22} className="fill-sky-600/20" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-neutral-900">Hydration</span>
              <span className="text-xs font-semibold text-neutral-500 tabular-nums">
                {waterConsumed} / {waterGoal} ml
              </span>
            </div>
            <div className="w-36 sm:w-48 h-1.5 bg-neutral-100 rounded-full overflow-hidden mt-1.5">
              <div
                className="h-full bg-sky-500 transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((waterConsumed / (waterGoal || 1)) * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => addWaterLog(250)}
            className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-100 text-sky-900 text-xs font-bold transition-all active:scale-95 cursor-pointer"
          >
            +250 ml
          </button>
          <button
            onClick={() => setCurrentRoute('water')}
            className="p-1.5 rounded-xl hover:bg-neutral-100 text-neutral-400 hover:text-neutral-800 transition-colors"
            title="Open Water Tracker"
          >
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* 5. Recently Uploaded Food Meals */}
      <RecentMealsList onOpenMealDetails={(meal) => setSelectedMealForModal(meal)} />

      {/* Meal Detail Modal if clicked */}
      {selectedMealForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-neutral-100 animate-in fade-in zoom-in-95">
            {selectedMealForModal.image_url && (
              <div className="w-full aspect-16/9 rounded-2xl overflow-hidden mb-4 bg-neutral-100 border border-neutral-100">
                <img
                  src={selectedMealForModal.image_url}
                  alt={selectedMealForModal.food_name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider capitalize">
                {selectedMealForModal.category}
              </span>
              <span className="text-xs font-extrabold text-neutral-900 tabular-nums">
                {selectedMealForModal.calories} kcal
              </span>
            </div>

            <h3 className="text-base font-bold text-neutral-900 mb-1">
              {selectedMealForModal.food_name}
            </h3>
            <p className="text-xs text-neutral-500 mb-4">
              Portion: {selectedMealForModal.portion_size}
            </p>

            <div className="grid grid-cols-3 gap-2 p-3 bg-neutral-50 rounded-2xl border border-neutral-100 text-center text-xs mb-5">
              <div>
                <span className="text-[10px] text-neutral-400 block font-semibold uppercase">Protein</span>
                <span className="font-bold text-neutral-900 tabular-nums">{selectedMealForModal.protein_g}g</span>
              </div>
              <div>
                <span className="text-[10px] text-neutral-400 block font-semibold uppercase">Carbs</span>
                <span className="font-bold text-neutral-900 tabular-nums">{selectedMealForModal.carbs_g}g</span>
              </div>
              <div>
                <span className="text-[10px] text-neutral-400 block font-semibold uppercase">Fats</span>
                <span className="font-bold text-neutral-900 tabular-nums">{selectedMealForModal.fat_g}g</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedMealForModal(null)}
                className="flex-1 py-2.5 bg-neutral-900 text-white rounded-xl text-xs font-semibold hover:bg-neutral-800"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setSelectedMealForModal(null);
                  setCurrentRoute('diary');
                }}
                className="py-2.5 px-4 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                View in Diary
              </button>
            </div>
          </div>
        </div>
      )}

      {showProfileSetup && (
        <ProfileSetupModal onClose={() => setSetupDismissed(true)} />
      )}
    </div>
  );
};
