import React, { useState } from 'react';
import {
  TrendingDown,
  Plus,
  Scale,
  Calendar,
  Trash2,
  Target,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { getTodayDateString } from '../services/storageService';

export const ProgressPage: React.FC = () => {
  const { weightEntries, addWeightEntry, deleteWeightEntry, userProfile } = useApp();

  const [timeRange, setTimeRange] = useState<'7D' | '30D' | 'All'>('30D');
  const [newWeight, setNewWeight] = useState(userProfile.current_weight_kg.toString());
  const [newDate, setNewDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState('');
  const [isAddingOpen, setIsAddingOpen] = useState(false);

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

  // Filter chart data
  const chartData = sortedEntries.map((e) => ({
    date: new Date(e.date + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    weight: e.weight_kg,
    notes: e.notes,
  }));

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
    </div>
  );
};
