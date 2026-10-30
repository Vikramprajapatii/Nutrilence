import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const WeeklyCalendar: React.FC = () => {
  const { selectedDate, setSelectedDate } = useApp();

  // Parse currently selected date
  const selected = new Date(selectedDate + 'T00:00:00');

  // Compute the 7 days of the week containing the selected date
  // Start with Sunday as 0
  const dayOfWeek = selected.getDay();
  const sunday = new Date(selected);
  sunday.setDate(selected.getDate() - dayOfWeek);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate();
    const isSelected = dateStr === selectedDate;
    const isToday =
      dateStr ===
      `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(
        new Date().getDate()
      ).padStart(2, '0')}`;

    return {
      dateStr,
      dayName,
      dayNum,
      isSelected,
      isToday,
    };
  });

  const handlePrevWeek = () => {
    const prev = new Date(selected);
    prev.setDate(selected.getDate() - 7);
    const y = prev.getFullYear();
    const m = String(prev.getMonth() + 1).padStart(2, '0');
    const d = String(prev.getDate()).padStart(2, '0');
    setSelectedDate(`${y}-${m}-${d}`);
  };

  const handleNextWeek = () => {
    const next = new Date(selected);
    next.setDate(selected.getDate() + 7);
    const y = next.getFullYear();
    const m = String(next.getMonth() + 1).padStart(2, '0');
    const d = String(next.getDate()).padStart(2, '0');
    setSelectedDate(`${y}-${m}-${d}`);
  };

  return (
    <div className="w-full flex items-center justify-between gap-1 py-1">
      <button
        onClick={handlePrevWeek}
        aria-label="Previous week"
        className="p-1.5 text-neutral-400 hover:text-neutral-800 rounded-lg transition-colors shrink-0"
      >
        <ChevronLeft size={16} />
      </button>

      <div className="flex-1 grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((day) => (
          <button
            key={day.dateStr}
            onClick={() => setSelectedDate(day.dateStr)}
            className={`flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all duration-150 relative ${
              day.isSelected
                ? 'bg-white shadow-xs border border-neutral-300 ring-2 ring-neutral-900/5'
                : 'hover:bg-neutral-100/70 border border-transparent'
            }`}
          >
            <span
              className={`text-[11px] font-medium tracking-tight mb-1 ${
                day.isSelected ? 'text-neutral-900 font-semibold' : 'text-neutral-500'
              }`}
            >
              {day.dayName}
            </span>
            <div
              className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors ${
                day.isSelected
                  ? 'border-2 border-neutral-900 text-neutral-900 bg-white font-bold'
                  : 'text-neutral-700'
              }`}
            >
              {day.dayNum}
            </div>
            {day.isToday && (
              <span className="w-1 h-1 rounded-full bg-neutral-900 mt-0.5" />
            )}
          </button>
        ))}
      </div>

      <button
        onClick={handleNextWeek}
        aria-label="Next week"
        className="p-1.5 text-neutral-400 hover:text-neutral-800 rounded-lg transition-colors shrink-0"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
};
