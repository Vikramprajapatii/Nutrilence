import React from 'react';

interface MacroCardProps {
  label: string;
  consumed: number;
  goal: number;
  unit?: string;
  icon: React.ReactNode;
  accentColor?: string; // restrained accent
  displayMode?: 'left' | 'eaten';
  onClick?: () => void;
}

export const MacroCard: React.FC<MacroCardProps> = ({
  label,
  consumed,
  goal,
  unit = 'g',
  icon,
  accentColor = '#16a34a',
  displayMode = 'left',
  onClick,
}) => {
  const left = Math.max(0, goal - consumed);
  const percent = goal > 0 ? Math.min(100, Math.round((consumed / goal) * 100)) : 0;

  const isLeft = displayMode === 'left';
  const displayValue = isLeft ? left : consumed;
  const displayLabel = isLeft ? `${label} left` : `${label} eaten`;

  // Mini ring calculations
  const ringSize = 48;
  const strokeWidth = 4;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl p-4 border border-neutral-100 shadow-xs flex flex-col justify-between items-center text-center transition-all duration-200 hover:border-neutral-200 cursor-pointer select-none"
    >
      <div className="w-full text-center">
        <div className="text-xl font-bold tracking-tight text-neutral-900 tabular-nums">
          {displayValue}
          <span className="text-sm font-semibold ml-0.5">{unit}</span>
        </div>
        <p className="text-xs text-neutral-500 font-medium mt-0.5 whitespace-nowrap">
          {displayLabel}
        </p>
      </div>

      <div className="relative my-3 flex items-center justify-center">
        <svg width={ringSize} height={ringSize} className="transform -rotate-90">
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            stroke={accentColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-neutral-700">
          {icon}
        </div>
      </div>

      <div className="w-full flex justify-between items-center text-[11px] text-neutral-600 tabular-nums px-1">
        <span>{consumed}{unit}</span>
        <span>/</span>
        <span className="text-neutral-500">{goal}{unit}</span>
      </div>
    </div>
  );
};
