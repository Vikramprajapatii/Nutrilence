import React from 'react';
import { Home, LineChart, BookOpen, Droplets, User, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppRoute } from '../../types';

export const BottomNav: React.FC = () => {
  const { currentRoute, setCurrentRoute } = useApp();

  const navItems: { route: AppRoute; label: string; icon: React.ReactNode }[] = [
    { route: 'dashboard', label: 'Home', icon: <Home size={20} /> },
    { route: 'diary', label: 'Diary', icon: <BookOpen size={20} /> },
    { route: 'water', label: 'Water', icon: <Droplets size={20} /> },
    { route: 'progress', label: 'Progress', icon: <LineChart size={20} /> },
    { route: 'settings', label: 'Profile', icon: <User size={20} /> },
  ];

  return (
    <div className="fixed bottom-6 inset-x-0 z-40 px-6 sm:hidden pointer-events-none">
      <div className="flex items-center justify-center gap-3 max-w-md mx-auto pointer-events-auto">
        {/* Navigation Pill */}
        <div className="bg-white shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-full px-2 py-1.5 flex items-center gap-1 border border-neutral-100">
          {navItems.map((item) => {
            const isActive = currentRoute === item.route;
            return (
              <button
                key={item.route}
                onClick={() => setCurrentRoute(item.route)}
                className={`flex flex-col items-center justify-center min-w-[56px] py-1.5 px-1 rounded-full transition-all duration-200 ${
                  isActive ? 'bg-neutral-100 text-neutral-950 font-semibold' : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <div className="mb-0.5">{item.icon}</div>
                <span className="text-[10px] tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Floating Scan Food Action Button */}
        <button
          onClick={() => setCurrentRoute('scanner')}
          aria-label="Scan food photo"
          className="w-14 h-14 rounded-full bg-[#1A1A1E] text-white shadow-lg flex items-center justify-center hover:bg-neutral-800 active:scale-95 transition-all cursor-pointer border-4 border-white"
        >
          <Plus size={28} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
};
