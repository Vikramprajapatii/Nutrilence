import React, { useState } from 'react';
import {
  Droplets,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Sliders,
  Edit2,
  X,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NutritionRing } from '../components/common/NutritionRing';

const QUICK_AMOUNTS = [
  { label: 'Glass', amount: 250 },
  { label: 'Small Bottle', amount: 350 },
  { label: 'Standard Bottle', amount: 500 },
  { label: 'Large Tumbler', amount: 750 },
];

export const WaterPage: React.FC = () => {
  const {
    waterLogs,
    addWaterLog,
    deleteWaterLog,
    selectedDate,
    setSelectedDate,
    selectedDateStats,
    userProfile,
    updateUserProfile,
  } = useApp();

  const [customAmount, setCustomAmount] = useState('');
  const [showTargetModal, setShowTargetModal] = useState(false);
  const [targetInput, setTargetInput] = useState('');

  const dayLogs = waterLogs.filter((w) => w.date === selectedDate);
  const { waterConsumed, waterGoal, waterLeft } = selectedDateStats;

  // Click the hero card to flip between "Water Left" and "Water Consumed",
  // mirroring the Dashboard Calories card.
  const [waterDisplayMode, setWaterDisplayMode] = useState<'left' | 'consumed'>('left');
  const toggleWaterDisplayMode = () => {
    setWaterDisplayMode((prev) => (prev === 'left' ? 'consumed' : 'left'));
  };

  const isWaterLeftMode = waterDisplayMode === 'left';
  const displayWaterValue = isWaterLeftMode ? Math.max(0, waterLeft) : waterConsumed;
  const displayWaterLabel = isWaterLeftMode ? 'Water Left' : 'Water Consumed';

  const handleOpenTargetModal = () => {
    setTargetInput(waterGoal.toString());
    setShowTargetModal(true);
  };

  const handleSaveTarget = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseInt(targetInput, 10);
    if (!isNaN(parsed) && parsed >= 500 && parsed <= 10000) {
      updateUserProfile({ daily_water_goal_ml: parsed });
      setShowTargetModal(false);
    }
  };

  const changeDateBy = (offset: number) => {
    const cur = new Date(selectedDate + 'T00:00:00');
    cur.setDate(cur.getDate() + offset);
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    setSelectedDate(`${y}-${m}-${d}`);
  };

  const handleCustomAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customAmount, 10);
    if (!isNaN(parsed) && parsed > 0) {
      addWaterLog(parsed);
      setCustomAmount('');
    }
  };

  const formattedDate = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 sm:py-6 pb-28">
      {/* Date Header */}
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
            Hydration Tracker
          </span>
          <h1 className="text-base font-bold text-neutral-900">{formattedDate}</h1>
        </div>

        <button
          onClick={() => changeDateBy(1)}
          className="p-2 text-neutral-500 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors"
          aria-label="Next day"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Main Hydration Hero Card */}
      <div
        onClick={toggleWaterDisplayMode}
        className="bg-white rounded-3xl p-6 sm:p-7 border border-neutral-100 shadow-xs mb-6 text-center flex flex-col items-center cursor-pointer select-none transition-all duration-200 hover:shadow-sm"
      >
        <div className="relative my-2">
          <NutritionRing
            current={waterConsumed}
            goal={waterGoal}
            size={140}
            strokeWidth={10}
            color="#0284c7" // Clean fresh water blue
            bgColor="#f0f9ff"
            icon={<Droplets size={36} className="text-sky-600 fill-sky-600/20" />}
          />
        </div>

        <div className="mt-4">
          <div className="text-3xl sm:text-4xl font-extrabold text-neutral-900 tabular-nums">
            {displayWaterValue}
            <span className="text-lg font-semibold text-neutral-500 ml-1">ml</span>
          </div>
          <p className="text-xs font-medium text-neutral-500 mt-0.5">
            {displayWaterLabel}
          </p>
        </div>

        <div className="w-full max-w-xs mt-5 pt-4 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-600 tabular-nums">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenTargetModal();
            }}
            className="group text-left cursor-pointer hover:opacity-85 transition-opacity"
            title="Click to change daily water intake target"
          >
            <span className="text-[10px] text-neutral-400 group-hover:text-sky-600 font-semibold uppercase flex items-center gap-1">
              Target <Edit2 size={10} />
            </span>
            <span className="font-bold text-neutral-900 group-hover:text-sky-600">
              {waterGoal} ml
            </span>
          </button>
          <div className="w-px h-6 bg-neutral-200" />
          <div>
            <span className="text-[10px] text-neutral-400 font-semibold uppercase block">Logged Entries</span>
            <span className="font-bold text-neutral-900">{dayLogs.length} times</span>
          </div>
          <div className="w-px h-6 bg-neutral-200" />
          <div>
            <span className="text-[10px] text-neutral-400 font-semibold uppercase block">Completion</span>
            <span className="font-bold text-neutral-900">
              {Math.min(100, Math.round((waterConsumed / (waterGoal || 1)) * 100))}%
            </span>
          </div>
        </div>
      </div>

      {/* Quick Add Buttons */}
      <div className="bg-white rounded-3xl p-5 border border-neutral-100 shadow-xs mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
            Quick Add Water
          </h2>
          <button
            type="button"
            onClick={handleOpenTargetModal}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-800 transition-colors cursor-pointer"
          >
            <Sliders size={13} />
            <span>Set Water Target</span>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {QUICK_AMOUNTS.map((item) => (
            <button
              key={item.amount}
              onClick={() => addWaterLog(item.amount)}
              className="p-3 rounded-2xl bg-sky-50/70 hover:bg-sky-100/80 border border-sky-100/60 text-sky-950 flex flex-col items-center justify-center transition-all cursor-pointer group active:scale-95"
            >
              <span className="text-xs font-bold group-hover:text-sky-900">
                +{item.amount} ml
              </span>
              <span className="text-[10px] text-sky-700/80 mt-0.5">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Custom Input */}
        <form onSubmit={handleCustomAdd} className="mt-4 flex items-center gap-2">
          <input
            type="number"
            placeholder="Custom amount (ml)"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            className="flex-1 px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:outline-hidden focus:border-neutral-900 tabular-nums"
          />
          <button
            type="submit"
            className="px-4 py-2.5 bg-neutral-950 text-white rounded-xl text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
          >
            Add Log
          </button>
        </form>
      </div>

      {/* Today's Water Log History */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold text-neutral-900 uppercase tracking-wider px-1">
          Hydration Log for this Date
        </h2>

        {dayLogs.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-neutral-100 text-xs text-neutral-400">
            No water logged yet for this date.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-neutral-100 divide-y divide-neutral-100 overflow-hidden shadow-xs">
            {dayLogs.map((log) => {
              const timeStr = new Date(log.logged_at).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              });
              return (
                <div
                  key={log.id}
                  className="p-3.5 flex items-center justify-between text-xs hover:bg-neutral-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center">
                      <Droplets size={16} />
                    </div>
                    <div>
                      <span className="font-bold text-neutral-900 tabular-nums">
                        +{log.amount_ml} ml
                      </span>
                      <span className="text-[11px] text-neutral-400 block">{timeStr}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => deleteWaterLog(log.id)}
                    className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                    title="Remove entry"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Minimal Pop-up Modal: Set Water Intake Target */}
      {showTargetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-100 animate-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Droplets size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">Set Water Target</h3>
                  <p className="text-[11px] text-neutral-500">Daily hydration goal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTargetModal(false)}
                className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveTarget} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Target Intake Amount (ml)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="50"
                    min="500"
                    max="10000"
                    required
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    placeholder="2500"
                    className="w-full px-3.5 py-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-sm font-bold text-neutral-900 focus:outline-hidden focus:border-neutral-900 tabular-nums pr-12"
                    autoFocus
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400">
                    ml
                  </span>
                </div>
              </div>

              {/* Quick Preset Goals */}
              <div>
                <span className="text-[11px] font-medium text-neutral-400 block mb-1.5">
                  Preset Goals
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[2000, 2500, 3000, 3500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTargetInput(preset.toString())}
                      className={`py-1.5 px-1 text-center rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        targetInput === preset.toString()
                          ? 'bg-neutral-900 text-white shadow-2xs font-bold'
                          : 'bg-neutral-50 text-neutral-600 border border-neutral-200/70 hover:bg-neutral-100'
                      }`}
                    >
                      {preset} ml
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowTargetModal(false)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-neutral-200 font-semibold text-xs text-neutral-600 hover:bg-neutral-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-neutral-950 text-white font-bold text-xs hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <Check size={14} className="text-emerald-400" />
                  <span>Save Target</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
