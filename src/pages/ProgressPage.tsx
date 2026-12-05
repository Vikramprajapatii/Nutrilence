import React, { useState } from 'react';
import {
  TrendingDown,
  Plus,
  Scale,
  Calendar,
  Trash2,
  Target,
  Award,
  Drumstick,
  Wheat,
  Droplets,
  Flame,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { getTodayDateString } from '../services/storageService';

// Formats a Date as YYYY-MM-DD using LOCAL time (must match how diary dates are stored).
const toLocalDateString = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const ProgressPage: React.FC = () => {
  const { weightEntries, addWeightEntry, deleteWeightEntry, userProfile, diaryEntries, setCurrentRoute } = useApp();

  const isPro = userProfile.subscription_tier === 'premium';

  const [timeRange, setTimeRange] = useState<'7D' | '30D' | 'All'>('30D');
  const [newWeight, setNewWeight] = useState(userProfile.current_weight_kg.toString());
  const [newDate, setNewDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState('');
  const [isAddingOpen, setIsAddingOpen] = useState(false);

  // Nutrition Progress State
  const [nutritionMetric, setNutritionMetric] = useState<'calories' | 'protein' | 'carbs' | 'fat'>('calories');
  const [weekOffset, setWeekOffset] = useState<0 | 1 | 2 | 3>(0);

  // Compute weight change
  const sortedEntries = [...weightEntries].sort((a, b) => a.date.localeCompare(b.date));
  const startingWeight = sortedEntries.length > 0 ? sortedEntries[0].weight_kg : userProfile.current_weight_kg;
  const currentWeight = sortedEntries.length > 0 ? sortedEntries[sortedEntries.length - 1].weight_kg : userProfile.current_weight_kg;
  const targetWeight = userProfile.target_weight_kg;
  const totalChange = currentWeight - startingWeight;
  const toGoal = currentWeight - targetWeight;

  // Calculate BMI
  const heightInMeters = (userProfile.height_cm || 170) / 100;
  const bmi = (currentWeight / (heightInMeters * heightInMeters)).toFixed(1);

  // Filter weight chart data
  const chartData = sortedEntries.map((e) => ({
    date: new Date(e.date + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    weight: e.weight_kg,
    notes: e.notes,
  }));

  // Nutrition Weekly Logic
  const getNutritionWeeklyData = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const resultData = [];
    
    const today = new Date();
    // Get to Sunday of the current week
    const currentDay = today.getDay();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - currentDay - (weekOffset * 7));
    startOfWeek.setHours(0, 0, 0, 0);

    let totalValue = 0;

    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayMeals = diaryEntries.filter(e => e.date === dateStr);
      let dayValue = 0;
      
      if (nutritionMetric === 'calories') {
        dayValue = dayMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
      } else if (nutritionMetric === 'protein') {
        dayValue = dayMeals.reduce((acc, m) => acc + (m.protein_g || 0), 0);
      } else if (nutritionMetric === 'carbs') {
        dayValue = dayMeals.reduce((acc, m) => acc + (m.carbs_g || 0), 0);
      } else if (nutritionMetric === 'fat') {
        dayValue = dayMeals.reduce((acc, m) => acc + (m.fat_g || 0), 0);
      }

      totalValue += dayValue;

      resultData.push({
        day: days[i],
        value: dayValue,
      });
    }

    const average = Math.round(totalValue / 7);

    return { data: resultData, average };
  };

  const { data: nutritionData, average: nutritionAvg } = getNutritionWeeklyData();
  const unit = nutritionMetric === 'calories' ? 'cals' : 'g';
  const metricLabel = nutritionMetric.charAt(0).toUpperCase() + nutritionMetric.slice(1);
  const chartColor = 
    nutritionMetric === 'calories' ? '#000000' : 
    nutritionMetric === 'protein' ? '#ef4444' : 
    nutritionMetric === 'carbs' ? '#f59e0b' : '#3b82f6';

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(newWeight);
    if (!isNaN(parsed) && parsed > 20 && parsed < 300) {
      addWeightEntry(parsed, notes.trim() || undefined, newDate);
      setIsAddingOpen(false);
      setNotes('');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 sm:py-6 pb-28">
      {!isPro && (
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-neutral-200/80 shadow-sm text-center">
          <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
            <Lock size={24} className="text-neutral-900" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-neutral-900">
            Progress Tracking
          </h1>
          <p className="text-xs text-neutral-500 mt-2 max-w-sm mx-auto">
            Historical weight & calories trend analytics and full Progress Tracking are available
            on the Pro plan.
          </p>
          <div className="mt-5 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 rounded-full text-[11px] font-bold text-emerald-700 border border-emerald-100">
            <Sparkles size={12} />
            Pro Feature
          </div>
          <div className="mt-6">
            <button
              onClick={() => setCurrentRoute('subscription')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors shadow-xs cursor-pointer"
            >
              Upgrade to Pro — ₹50/mo
            </button>
          </div>
        </div>
      )}

      {isPro && (
      <>
      {/* Page Title */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-neutral-900">
            Progress Tracking
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Monitor your weight journey, trends, and milestone targets.
          </p>
        </div>

        <button
          onClick={() => setIsAddingOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors shadow-xs cursor-pointer"
        >
          <Plus size={14} />
          Log Weight
        </button>
      </div>

      {/* Weight Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-2xl p-4 border border-neutral-100 shadow-xs">
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
            Current
          </span>
          <div className="text-xl font-extrabold text-neutral-900 tabular-nums mt-1">
            {currentWeight}
            <span className="text-xs font-normal text-neutral-500 ml-1">kg</span>
          </div>
          <span className="text-[11px] text-neutral-400 mt-1 block">BMI: {bmi}</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-neutral-100 shadow-xs">
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
            Starting
          </span>
          <div className="text-xl font-extrabold text-neutral-900 tabular-nums mt-1">
            {startingWeight}
            <span className="text-xs font-normal text-neutral-500 ml-1">kg</span>
          </div>
          <span className="text-[11px] text-neutral-400 mt-1 block">Day 1</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-neutral-100 shadow-xs">
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
            Target Goal
          </span>
          <div className="text-xl font-extrabold text-neutral-900 tabular-nums mt-1">
            {targetWeight}
            <span className="text-xs font-normal text-neutral-500 ml-1">kg</span>
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
            {toGoal > 0 ? `${toGoal.toFixed(1)} kg left` : 'Goal achieved!'}
          </span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-neutral-100 shadow-xs">
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
            Total Change
          </span>
          <div className="text-xl font-extrabold tabular-nums mt-1 flex items-center gap-1 text-emerald-600">
            <TrendingDown size={18} />
            {totalChange > 0 ? `+${totalChange.toFixed(1)}` : totalChange.toFixed(1)}
            <span className="text-xs font-normal text-neutral-500">kg</span>
          </div>
          <span className="text-[11px] text-neutral-400 mt-1 block">Since tracking</span>
        </div>
      </div>

      {/* Interactive Weight Trend Chart */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-100 shadow-xs mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Weight Progression Curve
            </h2>
            <p className="text-xs text-neutral-400">Steady calorie deficit trend</p>
          </div>

          <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-xl text-xs font-semibold">
            {(['7D', '30D', 'All'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  timeRange === r
                    ? 'bg-white text-neutral-900 shadow-2xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis
                domain={['dataMin - 1', 'dataMax + 1']}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111827',
                  borderRadius: '12px',
                  border: 'none',
                  color: '#fff',
                  fontSize: '12px',
                }}
                formatter={(val: any) => [`${val} kg`, 'Weight']}
              />
              <Area
                type="monotone"
                dataKey="weight"
                stroke="#16a34a"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#weightGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Log History Table */}
      <div className="bg-white rounded-3xl p-5 border border-neutral-100 shadow-xs">
        <h2 className="text-xs font-bold text-neutral-900 uppercase tracking-wider mb-3">
          Weight History Logs
        </h2>

        <div className="divide-y divide-neutral-100">
          {sortedEntries.slice().reverse().map((entry) => (
            <div
              key={entry.id}
              className="py-3 flex items-center justify-between text-xs hover:bg-neutral-50/50 transition-colors"
            >
              <div>
                <span className="font-bold text-neutral-900 tabular-nums">
                  {entry.weight_kg} kg
                </span>
                <span className="text-[11px] text-neutral-400 block mt-0.5">
                  {entry.date} {entry.notes ? `· ${entry.notes}` : ''}
                </span>
              </div>

              {sortedEntries.length > 1 && (
                <button
                  onClick={() => deleteWeightEntry(entry.id)}
                  className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg transition-colors"
                  title="Delete entry"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Daily Nutrition Progress Section */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-neutral-100 shadow-xs mt-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Daily Average {metricLabel}
            </h2>
            <p className="text-xs text-neutral-400">Weekly nutrition intake trend</p>
          </div>

          <div className="flex items-baseline gap-1">
            <span className="text-xl font-extrabold text-neutral-900 tabular-nums">
              {nutritionAvg}
            </span>
            <span className="text-[10px] font-medium text-neutral-400">{unit}</span>
          </div>
        </div>

        {/* Weekly Nutrition Chart */}
        <div className="h-56 w-full mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={nutritionData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="day" 
                tickLine={false} 
                axisLine={false} 
                tick={{ fontSize: 11, fill: '#94a3b8' }}
              />
              <YAxis 
                tickLine={false} 
                axisLine={false} 
                tick={{ fontSize: 11, fill: '#94a3b8' }}
              />
              <Tooltip
                cursor={{ fill: '#f8fafc', radius: 8 }}
                contentStyle={{
                  backgroundColor: '#111827',
                  borderRadius: '12px',
                  border: 'none',
                  color: '#fff',
                  fontSize: '12px',
                }}
                formatter={(val: any) => [`${val} ${unit}`, metricLabel]}
              />
              <Bar 
                dataKey="value" 
                radius={[4, 4, 4, 4]}
                barSize={24}
              >
                {nutritionData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={nutritionMetric === 'calories' ? '#16a34a' : chartColor} 
                    fillOpacity={0.8} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Metric Selector */}
        <div className="flex items-center justify-center gap-4 mb-6">
          <button
            onClick={() => setNutritionMetric('calories')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all ${
              nutritionMetric === 'calories' ? 'bg-neutral-100 text-neutral-900 shadow-2xs' : 'opacity-50'
            }`}
          >
            <Flame size={14} className={nutritionMetric === 'calories' ? 'text-emerald-600' : ''} />
            <span className="text-[11px] font-bold">Calories</span>
          </button>
          
          <button
            onClick={() => setNutritionMetric('protein')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all ${
              nutritionMetric === 'protein' ? 'bg-neutral-100 text-neutral-900 shadow-2xs' : 'opacity-50'
            }`}
          >
            <Drumstick size={14} className={nutritionMetric === 'protein' ? 'text-rose-500' : ''} />
            <span className="text-[11px] font-bold">Protein</span>
          </button>

          <button
            onClick={() => setNutritionMetric('carbs')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all ${
              nutritionMetric === 'carbs' ? 'bg-neutral-100 text-neutral-900 shadow-2xs' : 'opacity-50'
            }`}
          >
            <Wheat size={14} className={nutritionMetric === 'carbs' ? 'text-amber-500' : ''} />
            <span className="text-[11px] font-bold">Carbs</span>
          </button>

          <button
            onClick={() => setNutritionMetric('fat')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all ${
              nutritionMetric === 'fat' ? 'bg-neutral-100 text-neutral-900 shadow-2xs' : 'opacity-50'
            }`}
          >
            <Droplets size={14} className={nutritionMetric === 'fat' ? 'text-blue-500' : ''} />
            <span className="text-[11px] font-bold">Fats</span>
          </button>
        </div>

        {/* Week Filter Selector */}
        <div className="flex items-center justify-between bg-neutral-100 p-1 rounded-xl">
          {(
            [
              { label: 'This wk', offset: 0 },
              { label: 'Last wk', offset: 1 },
              { label: '2 wk ago', offset: 2 },
              { label: '3 wk ago', offset: 3 },
            ] as const
          ).map((w) => (
            <button
              key={w.offset}
              onClick={() => setWeekOffset(w.offset)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold transition-all ${
                weekOffset === w.offset
                  ? 'bg-white text-neutral-900 shadow-2xs'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add Weight Modal */}
      {isAddingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-neutral-100 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-neutral-900 mb-4">
              Log Weight Entry
            </h3>

            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs mb-6">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900"
                  required
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900 tabular-nums"
                  required
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Notes (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Morning fasting weight"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-neutral-900"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-neutral-950 hover:bg-neutral-800"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};
