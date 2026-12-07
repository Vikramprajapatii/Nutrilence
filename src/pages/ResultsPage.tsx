import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit2,
  Sparkles,
  Info,
  Calendar,
  Layers,
  Utensils,
  Camera,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { MealCategory } from '../types';

export const ResultsPage: React.FC = () => {
  const {
    currentAnalysis,
    setCurrentAnalysis,
    setCurrentRoute,
    addDiaryEntry,
    selectedDate,
  } = useApp();

  const [category, setCategory] = useState<MealCategory>('lunch');
  const [isLogged, setIsLogged] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Editable fields
  const [foodName, setFoodName] = useState(currentAnalysis?.food_name || 'Estimated Meal');
  const [portionSize, setPortionSize] = useState(currentAnalysis?.portion_size || '1 serving');
  const [calories, setCalories] = useState(currentAnalysis?.total_calories || 0);
  const [protein, setProtein] = useState(currentAnalysis?.protein_g || 0);
  const [carbs, setCarbs] = useState(currentAnalysis?.carbs_g || 0);
  const [fat, setFat] = useState(currentAnalysis?.fat_g || 0);

  if (!currentAnalysis) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <p className="text-sm text-neutral-500 mb-4">No analysis results found.</p>
        <button
          onClick={() => setCurrentRoute('scanner')}
          className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-semibold"
        >
          Go to Food Scanner
        </button>
      </div>
    );
  }

  // Safety net: a non-food / uncertain result must never render nutrition.
  if (
    currentAnalysis.status === 'no_food_detected' ||
    currentAnalysis.status === 'uncertain_image' ||
    currentAnalysis.success === false
  ) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <p className="text-sm font-bold text-neutral-900 mb-1">
          {currentAnalysis.status === 'uncertain_image'
            ? "We couldn't clearly identify the food in this image."
            : 'No food detected in this image.'}
        </p>
        {currentAnalysis.detected_object && (
          <p className="text-xs text-neutral-600 mb-1">
            Detected Object:{' '}
            <span className="font-semibold">{currentAnalysis.detected_object}</span>
          </p>
        )}
        <p className="text-xs text-neutral-500 mb-4">
          {currentAnalysis.warning || 'Please insert a valid food image.'}
        </p>
        <button
          onClick={() => setCurrentRoute('scanner')}
          className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-semibold"
        >
          Upload a valid food image
        </button>
      </div>
    );
  }

  const handleAddToDiary = () => {
    if (isLogged) return; // Prevent duplicate clicks

    addDiaryEntry({
      date: selectedDate,
      category,
      food_name: foodName,
      portion_size: portionSize,
      calories,
      protein_g: protein,
      carbs_g: carbs,
      fat_g: fat,
      image_url: currentAnalysis.image_url,
      items: currentAnalysis.items,
      is_demo: currentAnalysis.is_demo,
    });

    setIsLogged(true);

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#16a34a', '#22c55e', '#111827'],
      });
    } catch (e) {
      // silent
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 sm:py-6 pb-28">
      {/* Top Bar Navigation */}
      <div className="flex items-center justify-between mb-5">
        <button
          onClick={() => setCurrentRoute('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <button
          onClick={() => setCurrentRoute('scanner')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 hover:text-emerald-700 transition-colors cursor-pointer"
        >
          <Camera size={14} />
          Scan Another
        </button>
      </div>

      {/* Demo mode notification banner */}
      {currentAnalysis.is_demo && (
        <div className="mb-4 p-3 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-center justify-between text-amber-900 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-amber-600 shrink-0" />
            <span>
              <strong>Demonstration Result:</strong> Simulated AI output for preview and testing.
            </span>
          </div>
        </div>
      )}

      {/* Main Analysis Card */}
      <div className="bg-white rounded-3xl border border-neutral-100 shadow-xs overflow-hidden">
        {/* Meal Photo Header */}
        <div className="relative aspect-16/9 w-full bg-neutral-900 overflow-hidden">
          <img
            src={currentAnalysis.image_url}
            alt={foodName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute bottom-4 inset-x-4 sm:inset-x-6 text-white flex items-end justify-between">
            <div className="min-w-0 pr-3">
              <span className="text-[11px] font-medium text-emerald-300 block mb-1">
                Estimated Meal Analysis
              </span>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight truncate">
                {foodName}
              </h1>
              <p className="text-xs text-white/80 mt-0.5">{portionSize}</p>
            </div>

            <button
              onClick={() => setIsEditing(!isEditing)}
              className="p-2 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white transition-colors shrink-0 cursor-pointer"
              title="Edit food details"
            >
              <Edit2 size={16} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-6">
          {/* If Edit mode enabled */}
          {isEditing && (
            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-3">
              <div className="text-xs font-bold text-neutral-900">
                Adjust Food Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Meal Name</label>
                  <input
                    type="text"
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Portion Size</label>
                  <input
                    type="text"
                    value={portionSize}
                    onChange={(e) => setPortionSize(e.target.value)}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Calories</label>
                  <input
                    type="number"
                    value={calories}
                    onChange={(e) => setCalories(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Protein (g)</label>
                  <input
                    type="number"
                    value={protein}
                    onChange={(e) => setProtein(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Carbs (g)</label>
                  <input
                    type="number"
                    value={carbs}
                    onChange={(e) => setCarbs(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Fat (g)</label>
                  <input
                    type="number"
                    value={fat}
                    onChange={(e) => setFat(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Primary Nutrition Summary */}
          <div>
            <div className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-3">
              Total Meal Nutrition
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              <div className="bg-neutral-900 text-white rounded-2xl p-3 sm:p-4 text-center">
                <div className="text-xl sm:text-2xl font-extrabold tabular-nums">
                  {calories}
                </div>
                <div className="text-[11px] font-semibold text-neutral-400 mt-0.5">
                  Calories
                </div>
              </div>

              <div className="bg-neutral-50 border border-neutral-100 rounded-2xl p-3 sm:p-4 text-center">
                <div className="text-lg sm:text-xl font-bold text-neutral-900 tabular-nums">
                  {protein}g
                </div>
                <div className="text-[11px] font-medium text-neutral-500 mt-0.5">
                  Protein
                </div>
              </div>

              <div className="bg-neutral-50 border border-neutral-100 rounded-2xl p-3 sm:p-4 text-center">
                <div className="text-lg sm:text-xl font-bold text-neutral-900 tabular-nums">
                  {carbs}g
                </div>
                <div className="text-[11px] font-medium text-neutral-500 mt-0.5">
                  Carbs
                </div>
              </div>

              <div className="bg-neutral-50 border border-neutral-100 rounded-2xl p-3 sm:p-4 text-center">
                <div className="text-lg sm:text-xl font-bold text-neutral-900 tabular-nums">
                  {fat}g
                </div>
                <div className="text-[11px] font-medium text-neutral-500 mt-0.5">
                  Fats
                </div>
              </div>
            </div>
          </div>

          {/* Individual Detected Items */}
          {currentAnalysis.items && currentAnalysis.items.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={13} />
                  Detected Meal Components
                </span>
                <span className="text-xs text-neutral-500">
                  {currentAnalysis.items.length} items
                </span>
              </div>

              <div className="space-y-2">
                {currentAnalysis.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-neutral-50/70 border border-neutral-100 rounded-2xl flex items-center justify-between gap-3"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-neutral-900">{item.name}</h4>
                      <p className="text-[11px] text-neutral-500">{item.portion_size}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-xs font-bold text-neutral-900">
                        {item.calories} kcal
                      </div>
                      <div className="text-[10px] text-neutral-500">
                        P: {item.protein_g}g · C: {item.carbs_g}g · F: {item.fat_g}g
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Health Insights */}
          {currentAnalysis.health_insights && currentAnalysis.health_insights.length > 0 && (
            <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl">
              <span className="text-xs font-bold text-emerald-900 block mb-1.5">
                Key Nutritional Highlights
              </span>
              <ul className="space-y-1 text-xs text-emerald-800">
                {currentAnalysis.health_insights.map((insight, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-emerald-600 mt-0.5">·</span>
                    <span>{insight}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Category selection & Log to Diary button */}
          <div className="pt-2 border-t border-neutral-100 space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-900 mb-2">
                Log this meal as:
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['breakfast', 'lunch', 'dinner', 'snack'] as MealCategory[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`py-2 px-1 text-xs font-semibold rounded-xl capitalize transition-all cursor-pointer ${
                      category === cat
                        ? 'bg-neutral-900 text-white shadow-2xs'
                        : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleAddToDiary}
              disabled={isLogged}
              className={`w-full py-3.5 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer ${
                isLogged
                  ? 'bg-emerald-600 text-white cursor-default'
                  : 'bg-neutral-950 text-white hover:bg-neutral-800 active:scale-[0.99]'
              }`}
            >
              {isLogged ? (
                <>
                  <Check size={18} />
                  <span>Meal Saved to Food Diary!</span>
                </>
              ) : (
                <>
                  <Utensils size={18} />
                  <span>Add Meal to Food Diary</span>
                </>
              )}
            </button>

            {isLogged && (
              <div className="flex items-center justify-center gap-4 text-xs font-semibold pt-1">
                <button
                  onClick={() => setCurrentRoute('diary')}
                  className="text-neutral-900 hover:text-emerald-700 underline"
                >
                  Go to Food Diary
                </button>
                <span className="text-neutral-300">·</span>
                <button
                  onClick={() => setCurrentRoute('dashboard')}
                  className="text-neutral-600 hover:text-neutral-900"
                >
                  Return to Dashboard
                </button>
              </div>
            )}
          </div>

          {/* Mandatory Disclaimer */}
          <div className="p-3.5 bg-neutral-50 rounded-2xl flex items-start gap-2.5 text-neutral-500 text-[11px] leading-relaxed">
            <Info size={14} className="shrink-0 mt-0.5 text-neutral-400" />
            <p>
              Nutrition values are estimates based on the provided image and portion information.
              Actual values may vary with ingredients, preparation methods, and serving size.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
