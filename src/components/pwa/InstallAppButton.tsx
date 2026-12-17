import React from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from './PWAInstallProvider';

/**
 * Permanent "Install App" action for the public website navbar.
 * Reuses the shared PWA install state/action (same `beforeinstallprompt`
 * listener as the floating popup) — it is never an auto-appearing popup and it
 * simply hides itself once NutriLens is already installed.
 */
export const InstallAppButton: React.FC = () => {
  const { installed, requestInstall } = usePWAInstall();

  // Already installed → nothing to install, so don't show the action.
  if (installed) return null;

  return (
    <button
      type="button"
      onClick={() => {
        void requestInstall('nav');
      }}
      aria-label="Install NutriLens app"
      className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 rounded-xl transition-all whitespace-nowrap cursor-pointer"
    >
      <Download size={16} strokeWidth={2.25} />
      <span className="hidden sm:inline">Install App</span>
    </button>
  );
};
