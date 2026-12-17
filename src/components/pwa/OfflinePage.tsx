import React, { useEffect, useState } from 'react';
import { WifiOff, RotateCw } from 'lucide-react';
import { NUTRILENS_LOGO } from '../../services/storageService';

/**
 * Tracks the browser online/offline state.
 * `navigator.onLine` is well supported on every browser the PWA targets.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  );

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return online;
}

/**
 * Offline fallback screen. Shown whenever the device has no connection so the
 * user sees a clear, on-brand message instead of a broken/blank app. The static
 * app shell itself is served from the service worker cache.
 */
export const OfflinePage: React.FC = () => (
  <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center px-6 text-center">
    <img
      src={NUTRILENS_LOGO}
      alt="NutriLens"
      referrerPolicy="no-referrer"
      className="w-14 h-14 object-contain mb-6"
    />
    <div className="w-14 h-14 rounded-2xl bg-white border border-neutral-200 shadow-sm flex items-center justify-center mb-5">
      <WifiOff className="text-neutral-400" size={24} />
    </div>
    <h1 className="text-xl font-extrabold tracking-tight text-neutral-900">You&apos;re offline</h1>
    <p className="mt-2 max-w-sm text-sm leading-relaxed text-neutral-500">
      NutriLens needs an internet connection to sign you in, analyse meals with AI and
      process payments. Reconnect to continue tracking.
    </p>
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="mt-6 inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 cursor-pointer"
    >
      <RotateCw size={16} />
      Try again
    </button>
  </div>
);
