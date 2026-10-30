import React from 'react';
import { Camera, ChevronRight, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DiaryEntry } from '../../types';

interface RecentMealsListProps {
  onOpenMealDetails?: (entry: DiaryEntry) => void;
}

export const RecentMealsList: React.FC<RecentMealsListProps> = ({ onOpenMealDetails }) => {
  const { diaryEntries, selectedDate, setCurrentRoute } = useApp();
  const dayMeals = diaryEntries.filter((m) => m.date === selectedDate);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold tracking-tight text-neutral-900">
          Recently uploaded
        </h2>
        {dayMeals.length > 0 && (
          <button
            onClick={() => setCurrentRoute('diary')}
            className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            See all ({dayMeals.length})
          </button>
        )}
      </div>

      {dayMeals.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-neutral-100 shadow-xs text-center flex flex-col items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-neutral-50 border border-neutral-100 flex items-center justify-center mb-3 text-neutral-400">
            <UtensilsCrossed size={24} />
          </div>
          <p className="text-sm font-semibold text-neutral-800">
            No meals logged for this day
          </p>
          <p className="text-xs text-neutral-400 mt-1 mb-4 max-w-xs">
            Tap + to scan your food or upload a photo to estimate nutrition in seconds.
          </p>
          <button
            onClick={() => setCurrentRoute('scanner')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-semibold hover:bg-neutral-800 transition-colors shadow-xs"
          >
            <Camera size={14} />
            Scan Food Now
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {dayMeals.map((meal) => (
            <div
              key={meal.id}
              onClick={() => onOpenMealDetails ? onOpenMealDetails(meal) : setCurrentRoute('diary')}
              className="bg-white rounded-2xl p-3.5 border border-neutral-100 shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:border-neutral-200 transition-all duration-150"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-neutral-200/60 relative">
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
                  <h3 className="text-sm font-semibold text-neutral-900 truncate">
                    {meal.food_name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 mt-0.5">
                    <span className="capitalize">{meal.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{meal.portion_size}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-sm font-bold text-neutral-900 tabular-nums">
                    {meal.calories}{' '}
                    <span className="text-[11px] font-normal text-neutral-500">kcal</span>
                  </div>
                  <div className="text-[11px] text-neutral-400 tabular-nums">
                    P: {meal.protein_g}g · C: {meal.carbs_g}g · F: {meal.fat_g}g
                  </div>
                </div>
                <ChevronRight size={16} className="text-neutral-400" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
