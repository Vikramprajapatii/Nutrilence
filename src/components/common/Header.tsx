import React from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { NUTRILENS_LOGO } from '../../services/storageService';

interface HeaderProps {
  variant?: 'app' | 'landing';
}

export const Header: React.FC<HeaderProps> = ({ variant = 'app' }) => {
  const { currentRoute, setCurrentRoute, userProfile, streakDays } = useApp();

  if (variant === 'landing') {
    return (
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text/logo Brand mark */}
          <button
            onClick={() => setCurrentRoute('landing')}
            className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer"
          >
            <img
              src={NUTRILENS_LOGO}
              alt="NutriLens Logo"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain"
            />
            <span className="text-xl font-extrabold tracking-tight text-neutral-900 whitespace-nowrap">
              NutriLens<span className="text-emerald-600">AI</span>
            </span>
          </button>

          {/* Zone 2: 4-5 single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600">
            <button
              onClick={() => setCurrentRoute('landing')}
              className="hover:text-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              Overview
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('how-it-works');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              How It Works
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('features');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              Features
            </button>
            <button
              onClick={() => setCurrentRoute('subscription')}
              className="hover:text-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              Pricing
            </button>
            <button
              onClick={() => setCurrentRoute('help')}
              className="hover:text-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              Support
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setCurrentRoute('signin')}
              className="text-xs sm:text-sm font-semibold text-neutral-700 hover:text-neutral-900 transition-colors px-2 py-1.5"
            >
              Sign In
            </button>
            <button
              onClick={() => setCurrentRoute('dashboard')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-xl transition-all shadow-xs whitespace-nowrap"
            >
              Open App
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Inside App Header
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 bg-[#F8F9FA]/90 backdrop-blur-md border-b border-neutral-200/60 px-4 sm:px-6 py-3">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
        {/* Brand & Greeting */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentRoute('dashboard')}
            className="flex items-center gap-2 cursor-pointer"
          >
            <img
              src={NUTRILENS_LOGO}
              alt="NutriLens Logo"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain"
            />
            <span className="text-lg font-extrabold tracking-tight text-neutral-900 hidden sm:inline">
              NutriLens
            </span>
          </button>

          <div className="h-4 w-px bg-neutral-200 hidden sm:block" />

          <div>
            <div className="text-xs font-medium text-neutral-600">
              {todayFormatted}
            </div>
            <div className="text-sm font-bold text-neutral-900 leading-tight">
              Hi, {userProfile.display_name.split(' ')[0]} 👋
            </div>
          </div>
        </div>

        {/* Right side: Streak and Profile Avatar */}
        <div className="flex items-center gap-3">
          {/* Demo indicator */}
          {userProfile.is_demo_mode && (
            <div className="hidden md:flex items-center gap-1.5 text-xs text-neutral-600 bg-white border border-neutral-200/80 px-2.5 py-1 rounded-full">
              <Sparkles size={12} className="text-emerald-600" />
              <span>Demo Mode</span>
            </div>
          )}

          {/* Streak pill matching Cal AI reference */}
          <div className="flex items-center gap-1.5 bg-white border border-neutral-200/80 rounded-full px-3 py-1 shadow-2xs">
            <Flame size={15} className="text-amber-500 fill-amber-500" />
            <span className="text-xs font-bold text-neutral-900 tabular-nums">
              {streakDays}
            </span>
          </div>

          {/* Profile Avatar */}
          <button
            onClick={() => setCurrentRoute('settings')}
            className="w-9 h-9 rounded-full overflow-hidden border border-neutral-200 ring-2 ring-transparent hover:ring-neutral-900 transition-all cursor-pointer shrink-0"
            aria-label="Profile and Settings"
          >
            <img
              src={userProfile.avatar_url}
              alt={userProfile.display_name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </div>
    </header>
  );
};
