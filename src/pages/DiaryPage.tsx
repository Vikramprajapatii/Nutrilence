import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Edit3,
  UtensilsCrossed,
  Layers,
  Camera,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DiaryEntry, MealCategory } from '../types';
import { ConfirmModal } from '../components/common/ConfirmModal';

const CATEGORIES: { key: MealCategory; label: string; time: string }[] = [
  { key: 'breakfast', label: 'Breakfast', time: 'Morning' },
  { key: 'lunch', label: 'Lunch', time: 'Midday' },
  { key: 'dinner', label: 'Dinner', time: 'Evening' },
  { key: 'snack', label: 'Snacks', time: 'Anytime' },
];

export const DiaryPage: React.FC = () => {
  const {
    diaryEntries,
    selectedDate,
    setSelectedDate,
    deleteDiaryEntry,
    updateDiaryEntry,
    selectedDateStats,
    setCurrentRoute,
  } = useApp();

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<DiaryEntry | null>(null);

  // Edit modal fields
  const [editName, setEditName] = useState('');
  const [editCalories, setEditCalories] = useState(0);
  const [editProtein, setEditProtein] = useState(0);
  const [editCarbs, setEditCarbs] = useState(0);
  const [editFat, setEditFat] = useState(0);

  const selectedDayMeals = diaryEntries.filter((e) => e.date === selectedDate);

  // Date shifting
  const changeDateBy = (offset: number) => {
    const cur = new Date(selectedDate + 'T00:00:00');
    cur.setDate(cur.getDate() + offset);
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    setSelectedDate(`${y}-${m}-${d}`);
  };

  const handleEditOpen = (entry: DiaryEntry) => {
    setEditingEntry(entry);
    setEditName(entry.food_name);
    setEditCalories(entry.calories);
    setEditProtein(entry.protein_g);
    setEditCarbs(entry.carbs_g);
    setEditFat(entry.fat_g);
  };

  const handleSaveEdit = () => {
    if (!editingEntry) return;
    updateDiaryEntry(editingEntry.id, {
      food_name: editName,
      calories: editCalories,
      protein_g: editProtein,
      carbs_g: editCarbs,
      fat_g: editFat,
    });
    setEditingEntry(null);
  };

  const handleDeleteConfirm = () => {
    if (deletingId) {
      deleteDiaryEntry(deletingId);
      setDeletingId(null);
    }
  };

  const formattedDate = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 sm:py-6 pb-28">
      {/* Date Header Strip */}
      <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs mb-5 flex items-center justify-between">
        <button
          onClick={() => changeDateBy(-1)}
          className="p-2 text-neutral-500 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors"
          aria-label="Previous day"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="text-center">
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block">
            Food Diary
          </span>
          <h1 className="text-base font-bold text-neutral-900">
            {formattedDate}
          </h1>
        </div>

        <button
          onClick={() => changeDateBy(1)}
          className="p-2 text-neutral-500 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors"
          aria-label="Next day"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Daily Macro Summary Strip */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-neutral-100 shadow-xs mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-neutral-900 tracking-tight">
            Daily Nutrition Summary
          </span>
          <span className="text-xs font-semibold text-neutral-600 tabular-nums">
            {selectedDateStats.caloriesConsumed} / {selectedDateStats.caloriesGoal} kcal
          </span>
        </div>

        {/* Calorie progress bar */}
        <div className="w-full h-2 rounded-full bg-neutral-100 overflow-hidden mb-4">
          <div
            className="h-full bg-emerald-600 transition-all duration-500"
            style={{
              width: `${Math.min(
                100,
                (selectedDateStats.caloriesConsumed / (selectedDateStats.caloriesGoal || 1)) * 100
              )}%`,
            }}
          />
        </div>

        {/* 3 Macro breakdown */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-neutral-50 rounded-xl p-2.5 border border-neutral-100">
            <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Protein</span>
            <span className="font-bold text-neutral-900 tabular-nums">
              {selectedDateStats.proteinConsumed}g
            </span>
            <span className="text-neutral-400 text-[10px]"> / {selectedDateStats.proteinGoal}g</span>
          </div>

          <div className="bg-neutral-50 rounded-xl p-2.5 border border-neutral-100">
            <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Carbs</span>
            <span className="font-bold text-neutral-900 tabular-nums">
              {selectedDateStats.carbsConsumed}g
            </span>
            <span className="text-neutral-400 text-[10px]"> / {selectedDateStats.carbsGoal}g</span>
          </div>

          <div className="bg-neutral-50 rounded-xl p-2.5 border border-neutral-100">
            <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Fats</span>
            <span className="font-bold text-neutral-900 tabular-nums">
              {selectedDateStats.fatConsumed}g
            </span>
            <span className="text-neutral-400 text-[10px]"> / {selectedDateStats.fatGoal}g</span>
          </div>
        </div>
      </div>

      {/* Categorized Meal Groups */}
      <div className="space-y-5">
        {CATEGORIES.map(({ key, label, time }) => {
          const categoryMeals = selectedDayMeals.filter((m) => m.category === key);
          const totalCategoryCalories = categoryMeals.reduce((sum, m) => sum + (m.calories || 0), 0);

          return (
            <div key={key} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">{label}</h3>
                  <span className="text-[11px] text-neutral-400">{time}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-neutral-800 tabular-nums">
                    {totalCategoryCalories} kcal
                  </span>
                  <button
                    onClick={() => setCurrentRoute('scanner')}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-900 hover:bg-white transition-colors"
                    title={`Add to ${label}`}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {categoryMeals.length === 0 ? (
                <div className="bg-white/60 rounded-2xl p-4 border border-dashed border-neutral-200/90 flex items-center justify-between text-xs text-neutral-400">
                  <span>No meals logged for {label.toLowerCase()}</span>
                  <button
                    onClick={() => setCurrentRoute('scanner')}
                    className="text-xs font-semibold text-neutral-900 hover:text-emerald-700 cursor-pointer"
                  >
                    + Log food
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {categoryMeals.map((meal) => (
                    <div
                      key={meal.id}
                      className="bg-white rounded-2xl p-3.5 border border-neutral-100 shadow-xs flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-neutral-200/50">
                          {meal.image_url ? (
                            <img
                              src={meal.image_url}
                              alt={meal.food_name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-neutral-400">
                              <UtensilsCrossed size={16} />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-neutral-900 truncate">
                            {meal.food_name}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-neutral-500 mt-0.5">
                            <span>{meal.portion_size}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              P: {meal.protein_g}g · C: {meal.carbs_g}g · F: {meal.fat_g}g
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right mr-1">
                          <div className="text-xs font-bold text-neutral-900 tabular-nums">
                            {meal.calories} kcal
                          </div>
                        </div>

                        <button
                          onClick={() => handleEditOpen(meal)}
                          className="p-1.5 text-neutral-400 hover:text-neutral-800 rounded-lg transition-colors cursor-pointer"
                          title="Edit meal"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => setDeletingId(meal.id)}
                          className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                          title="Delete meal"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Edit Entry Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-neutral-100 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-neutral-900 mb-4">
              Edit Meal Entry
            </h3>

            <div className="space-y-3 text-xs mb-6">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Food Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Calories</label>
                  <input
                    type="number"
                    value={editCalories}
                    onChange={(e) => setEditCalories(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Protein (g)</label>
                  <input
                    type="number"
                    value={editProtein}
                    onChange={(e) => setEditProtein(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Carbs (g)</label>
                  <input
                    type="number"
                    value={editCarbs}
                    onChange={(e) => setEditCarbs(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Fat (g)</label>
                  <input
                    type="number"
                    value={editFat}
                    onChange={(e) => setEditFat(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setEditingEntry(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-neutral-950 hover:bg-neutral-800 transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingId)}
        title="Delete Food Entry"
        message="Are you sure you want to remove this meal from your diary? This will update your daily calories and macronutrient totals."
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
