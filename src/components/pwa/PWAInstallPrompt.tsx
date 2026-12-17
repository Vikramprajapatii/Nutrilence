import React from 'react';
import { X } from 'lucide-react';
import { NUTRILENS_LOGO } from '../../services/storageService';
import { usePWAInstall } from './PWAInstallProvider';

/**
 * The original floating "Install NutriLens" popup.
 * Behaviour is unchanged — it only renders when the shared install state says
 * the auto-prompt should be visible, and it reuses the same install action and
 * dismissal logic as the navbar "Install App" button.
 */
export const PWAInstallPrompt: React.FC = () => {
  const { showFloatingPopup, canInstallNatively, requestInstall, dismissFloatingPopup } =
    usePWAInstall();

  if (!showFloatingPopup) return null;

  return (
    <div className="fixed bottom-20 sm:bottom-6 left-4 sm:left-6 z-50 w-[min(21rem,calc(100vw-2rem))] animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-3 shadow-xl">
        <img
          src={NUTRILENS_LOGO}
          alt=""
          referrerPolicy="no-referrer"
          className="h-10 w-10 shrink-0 rounded-xl object-contain"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-neutral-900">Install NutriLens</p>
          <p className="text-xs text-neutral-500">
            Add it to your home screen for a faster, full-screen app.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void requestInstall('float');
          }}
          className="shrink-0 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 cursor-pointer"
        >
          {canInstallNatively ? 'Install' : 'How to'}
        </button>
        <button
          type="button"
          onClick={dismissFloatingPopup}
          aria-label="Dismiss install prompt"
          className="shrink-0 text-neutral-400 transition-colors hover:text-neutral-700 cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
