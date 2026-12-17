import React, { useCallback, useEffect, useState } from 'react';
import { X, Share, Plus } from 'lucide-react';
import { NUTRILENS_LOGO } from '../../services/storageService';

/** Chrome/Edge/Android `beforeinstallprompt` event shape. */
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

const DISMISS_KEY = 'nutrilens_pwa_install_dismissed_at';
const DISMISS_DAYS = 14;
const IOS_PROMPT_DELAY_MS = 8000;

/** True when the app is already running installed (standalone / iOS home-screen). */
function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaStandalone || iosStandalone;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/** iOS Safari is the only iOS browser that supports "Add to Home Screen". */
function isIosSafari(): boolean {
  if (!isIosDevice()) return false;
  return !/crios|fxios|edgios|opios|brave/i.test(navigator.userAgent);
}

const IosInstallGuide: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    className="nl-modal-overlay-in fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/40 px-4"
    onClick={onClose}
  >
    <div
      className="nl-modal-card-in w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-lg font-extrabold tracking-tight text-neutral-900">
          Install NutriLens
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="text-neutral-400 transition-colors hover:text-neutral-700 cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>
      <p className="mt-1 text-sm text-neutral-500">
        Add NutriLens to your iPhone or iPad home screen in three steps:
      </p>
      <ol className="mt-4 space-y-3 text-sm text-neutral-700">
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
            1
          </span>
          <span>
            Open this page in <strong>Safari</strong>.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
            2
          </span>
          <span>
            Tap the <Share size={14} className="-mt-0.5 inline" /> <strong>Share</strong> icon in
            the toolbar.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
            3
          </span>
          <span>
            Choose <Plus size={14} className="-mt-0.5 inline" />{' '}
            <strong>Add to Home Screen</strong>.
          </span>
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="mt-6 w-full rounded-xl bg-neutral-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 cursor-pointer"
      >
        Got it
      </button>
    </div>
  </div>
);

/**
 * Professional "Install App" experience.
 * - Uses `beforeinstallprompt` where supported (Android Chrome, desktop Chrome/Edge).
 * - Falls back to step-by-step instructions on iOS Safari.
 * - Never shows when already installed, and remembers dismissals for 14 days.
 */
export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [canShow, setCanShow] = useState(false);
  const [iosEligible, setIosEligible] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    // Already installed / running standalone → never prompt.
    if (isStandaloneDisplay()) return;

    // Respect a recent dismissal so users are never nagged.
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_DAYS * 24 * 60 * 60 * 1000) return;
    } catch {
      /* localStorage may be unavailable (private mode) — continue without it */
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setCanShow(true);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setCanShow(false);
      try {
        localStorage.removeItem(DISMISS_KEY);
      } catch {
        /* ignore */
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    // iOS Safari never fires beforeinstallprompt, so offer manual instructions
    // after the user has had a moment to explore the page.
    let iosTimer: number | undefined;
    if (isIosSafari()) {
      setIosEligible(true);
      iosTimer = window.setTimeout(() => setCanShow(true), IOS_PROMPT_DELAY_MS);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      if (iosTimer) window.clearTimeout(iosTimer);
    };
  }, []);

  const rememberDismissal = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setDismissed(true);
  }, []);

  const handleInstallClick = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        setCanShow(false);
        if (choice.outcome === 'accepted') {
          try {
            localStorage.removeItem(DISMISS_KEY);
          } catch {
            /* ignore */
          }
        } else {
          rememberDismissal();
        }
      } catch {
        rememberDismissal();
      }
      return;
    }
    // iOS (or any browser without the native prompt) → show instructions.
    setShowIosGuide(true);
  }, [deferredPrompt, rememberDismissal]);

  if (dismissed || !canShow) return null;
  if (!deferredPrompt && !iosEligible) return null;

  const hasNativePrompt = Boolean(deferredPrompt);

  return (
    <>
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
            onClick={handleInstallClick}
            className="shrink-0 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 cursor-pointer"
          >
            {hasNativePrompt ? 'Install' : 'How to'}
          </button>
          <button
            type="button"
            onClick={rememberDismissal}
            aria-label="Dismiss install prompt"
            className="shrink-0 text-neutral-400 transition-colors hover:text-neutral-700 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {showIosGuide && (
        <IosInstallGuide
          onClose={() => {
            setShowIosGuide(false);
            rememberDismissal();
          }}
        />
      )}
    </>
  );
};
