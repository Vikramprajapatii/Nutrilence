import React, { useState } from 'react';
import {
  Home,
  Camera,
  BookOpen,
  Droplets,
  LineChart,
  Settings,
  CreditCard,
  HelpCircle,
  ShieldCheck,
  FileText,
  RefreshCcw,
  Mail,
  Plus,
  LogOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppRoute } from '../../types';
import { NUTRILENS_LOGO } from '../../services/storageService';
import { SignOutConfirmModal } from './SignOutConfirmModal';

export const Sidebar: React.FC = () => {
  const { currentRoute, setCurrentRoute, userProfile, logout } = useApp();
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  const mainLinks: { route: AppRoute; label: string; icon: React.ReactNode }[] = [
    { route: 'dashboard', label: 'Dashboard', icon: <Home size={18} /> },
    { route: 'scanner', label: 'AI Food Scanner', icon: <Camera size={18} /> },
    { route: 'diary', label: 'Food Diary', icon: <BookOpen size={18} /> },
    { route: 'water', label: 'Water Tracker', icon: <Droplets size={18} /> },
    { route: 'progress', label: 'Progress Tracking', icon: <LineChart size={18} /> },
  ];

  const secondaryLinks: { route: AppRoute; label: string; icon: React.ReactNode }[] = [
    { route: 'subscription', label: 'Subscription & Plans', icon: <CreditCard size={18} /> },
    { route: 'settings', label: 'Profile & Goals', icon: <Settings size={18} /> },
    { route: 'contact', label: 'Contact Us', icon: <Mail size={18} /> },
    { route: 'privacy', label: 'Privacy Policy', icon: <ShieldCheck size={18} /> },
    { route: 'terms', label: 'Terms & Conditions', icon: <FileText size={18} /> },
    { route: 'refund', label: 'Refund & Cancellation', icon: <RefreshCcw size={18} /> },
    { route: 'help', label: 'Help & FAQ', icon: <HelpCircle size={18} /> },
  ];

  return (
    <>
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-neutral-200/80 h-screen sticky top-0 shrink-0 p-5">
      {/* Brand */}
      <button
        onClick={() => setCurrentRoute('landing')}
        className="flex items-center gap-3 text-left pb-6 border-b border-neutral-100 cursor-pointer"
      >
        <img
          src={NUTRILENS_LOGO}
          alt="NutriLens Logo"
          referrerPolicy="no-referrer"
          className="w-9 h-9 object-contain"
        />
        <div>
          <span className="text-lg font-extrabold tracking-tight text-neutral-900 block leading-tight">
            NutriLens<span className="text-emerald-600">AI</span>
          </span>
          <span className="text-[11px] text-neutral-400 font-medium">Smart Nutrition Engine</span>
        </div>
      </button>

      {/* Primary Action Button */}
      <div className="my-5">
        <button
          onClick={() => setCurrentRoute('scanner')}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-neutral-950 text-white rounded-2xl text-sm font-semibold hover:bg-neutral-800 transition-all shadow-xs cursor-pointer group"
        >
          <Plus size={18} className="group-hover:rotate-90 transition-transform duration-200" />
          <span>Scan Food</span>
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto space-y-6 pr-1">
        <div>
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block px-3 mb-2">
            Workspace
          </span>
          <nav className="space-y-1">
            {mainLinks.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  onClick={() => setCurrentRoute(item.route)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-neutral-900 text-white shadow-2xs'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100/70'
                  }`}
                >
                  <span className={isActive ? 'text-white' : 'text-neutral-500'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block px-3 mb-2">
            Account & Support
          </span>
          <nav className="space-y-1">
            {secondaryLinks.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  onClick={() => setCurrentRoute(item.route)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-neutral-900 text-white shadow-2xs'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100/70'
                  }`}
                >
                  <span className={isActive ? 'text-white' : 'text-neutral-500'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* User footer */}
      <div className="pt-4 border-t border-neutral-100 flex items-center justify-between">
        <div
          onClick={() => setCurrentRoute('settings')}
          className="flex items-center gap-2.5 cursor-pointer min-w-0"
        >
          <img
            src={userProfile.avatar_url}
            alt={userProfile.display_name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-neutral-200"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-neutral-900 truncate">
              {userProfile.display_name}
            </p>
            <p className="text-[10px] text-neutral-400 uppercase font-semibold">
              {userProfile.subscription_tier} Plan
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowSignOutConfirm(true)}
          title="Sign out"
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors"
        >
          <LogOut size={16} />
        </button>
      </div>
      </aside>

      <SignOutConfirmModal
        open={showSignOutConfirm}
        onCancel={() => setShowSignOutConfirm(false)}
        onConfirm={() => {
          setShowSignOutConfirm(false);
          logout();
        }}
      />
    </>
  );
};
