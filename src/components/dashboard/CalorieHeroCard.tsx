import React from 'react';
import { Flame, ArrowUpRight } from 'lucide-react';
import { NutritionRing } from '../common/NutritionRing';
import { useApp } from '../../context/AppContext';

interface CalorieHeroCardProps {
  displayMode?: 'left' | 'eaten';
  onToggle?: () => void;
}

export const CalorieHeroCard: React.FC<CalorieHeroCardProps> = ({
  displayMode = 'left',
  onToggle,
}) => {
  const { selectedDateStats, setCurrentRoute } = useApp();
  const { caloriesConsumed, caloriesGoal } = selectedDateStats;
  const left = Math.max(0, caloriesGoal - caloriesConsumed);

  const isLeft = displayMode === 'left';
  const displayValue = isLeft ? left : caloriesConsumed;
  const displayLabel = isLeft ? 'Calories left' : 'Calories eaten';

  return (
    <div
      onClick={onToggle}
      className="bg-white rounded-3xl p-6 sm:p-7 border border-neutral-100 shadow-xs relative overflow-hidden transition-all duration-200 hover:shadow-sm cursor-pointer select-none"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider block mb-1">
            Energy Balance
          </span>
          <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-neutral-900 tabular-nums">
            {displayValue}
          </div>
          <p className="text-sm font-medium text-neutral-500 mt-1">
            {displayLabel}
          </p>

          <div className="flex items-center gap-4 mt-5 text-xs text-neutral-600 tabular-nums">
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Consumed</span>
              <span className="font-semibold text-neutral-900">{caloriesConsumed} kcal</span>
            </div>
            <div className="w-px h-6 bg-neutral-200" />
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase font-semibold">Daily Goal</span>
              <span className="font-semibold text-neutral-900">{caloriesGoal} kcal</span>
            </div>
          </div>
        </div>

        <div className="relative shrink-0">
          <NutritionRing
            current={caloriesConsumed}
            goal={caloriesGoal}
            size={110}
            strokeWidth={9}
            color="#16a34a"
            bgColor="#f1f5f9"
            icon={<Flame size={28} className="text-neutral-900" />}
          />
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-neutral-100 flex items-center justify-between text-xs">
        <span className="text-neutral-500">
          {caloriesConsumed >= caloriesGoal
            ? 'Daily calorie goal reached!'
            : `${Math.round((caloriesConsumed / (caloriesGoal || 1)) * 100)}% of daily allowance consumed`}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setCurrentRoute('diary');
          }}
          className="inline-flex items-center gap-1 font-semibold text-neutral-900 hover:text-emerald-700 transition-colors"
        >
          View Diary <ArrowUpRight size={13} />
        </button>
      </div>
    </div>
  );
};
