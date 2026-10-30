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
    <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-lg border-t border-neutral-200/80 px-4 py-2 sm:hidden shadow-lg">
      <div className="flex items-center justify-around relative max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = currentRoute === item.route;
          return (
            <button
              key={item.route}
              onClick={() => setCurrentRoute(item.route)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors ${
                isActive ? 'text-neutral-900 font-bold' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <div className="mb-0.5">{item.icon}</div>
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}

        {/* Floating Scan Food Action Button */}
        <button
          onClick={() => setCurrentRoute('scanner')}
          aria-label="Scan food photo"
          className="absolute -top-6 right-3 w-13 h-13 rounded-full bg-neutral-950 text-white shadow-xl flex items-center justify-center hover:bg-neutral-800 active:scale-95 transition-all ring-4 ring-white cursor-pointer"
        >
          <Plus size={26} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
};
