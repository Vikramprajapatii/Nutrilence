import React, { useEffect, useState } from 'react';
import { RefreshCw, CheckCircle2, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Registers the service worker (via vite-plugin-pwa) and surfaces a safe,
 * non-blocking update prompt. Updates never reload the page on their own, so an
 * in-progress login or payment flow can never be interrupted.
 */
export const PWAReloadPrompt: React.FC = () => {
  const [hidden, setHidden] = useState(false);
  const [showOfflineReady, setShowOfflineReady] = useState(false);

  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisterError(error) {
      // A service-worker failure must never break the app.
      console.warn('[PWA] Service worker registration failed:', error);
    },
  });

  // The "ready offline" note is informational only and auto-hides.
  useEffect(() => {
    if (!offlineReady) return;
    setShowOfflineReady(true);
    const timer = window.setTimeout(() => setShowOfflineReady(false), 4000);
    return () => window.clearTimeout(timer);
  }, [offlineReady]);

  if (hidden) return null;
  if (!needRefresh && !showOfflineReady) return null;

  return (
    <div className="fixed bottom-20 sm:bottom-6 left-4 sm:left-6 z-50 w-[min(20rem,calc(100vw-2rem))] animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-xl">
        {needRefresh ? (
          <>
            <RefreshCw size={18} className="mt-0.5 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-neutral-900">Update available</p>
              <p className="mt-0.5 text-xs text-neutral-500">Reload to get the latest version.</p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHidden(true);
                    updateServiceWorker(true);
                  }}
                  className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 cursor-pointer"
                >
                  Reload
                </button>
                <button
                  type="button"
                  onClick={() => setHidden(true)}
                  className="rounded-lg px-2 py-1.5 text-xs font-semibold text-neutral-500 transition-colors hover:text-neutral-900 cursor-pointer"
                >
                  Later
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHidden(true)}
              aria-label="Dismiss update notice"
              className="shrink-0 text-neutral-400 transition-colors hover:text-neutral-700 cursor-pointer"
            >
              <X size={14} />
            </button>
          </>
        ) : (
          <>
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
            <p className="text-sm font-semibold text-neutral-900">
              NutriLens is ready to work offline.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
